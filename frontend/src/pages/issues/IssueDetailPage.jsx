import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { issueService, confirmationService, adminService, municipalService, departmentService } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import StatusTimeline from "../../components/issues/StatusTimeline";
import StatusBadge from "../../components/common/StatusBadge";
import CategoryBadge from "../../components/common/CategoryBadge";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { 
  MapPin, 
  ThumbsUp, 
  Calendar, 
  User, 
  CheckCircle2, 
  AlertTriangle, 
  Building, 
  ArrowLeft,
  RotateCcw,
  ShieldCheck,
  Wrench,
  Camera,
  XCircle,
  FileCheck
} from "lucide-react";

const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const IssueDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, isMunicipal } = useAuth();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [hasConfirmed, setHasConfirmed] = useState(false);

  // Modals for admin/municipal workflows
  const [reopenModalOpen, setReopenModalOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState("");

  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [verifyRemarks, setVerifyRemarks] = useState("Issue inspected and verified by district administration.");

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  const [escalateModalOpen, setEscalateModalOpen] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState("");
  const [escalatePriority, setEscalatePriority] = useState("HIGH");
  const [escalateNotes, setEscalateNotes] = useState("");

  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [resolutionRemarks, setResolutionRemarks] = useState("");
  const [resolutionFiles, setResolutionFiles] = useState([]);

  const fetchIssue = async () => {
    try {
      const res = await issueService.getIssueDetail(id);
      const data = res.data.issue;
      setIssue(data);

      const userId = user?.id || user?._id;
      if (userId && data.confirmed_by_users?.includes(userId)) {
        setHasConfirmed(true);
      }
    } catch (err) {
      setError(err.response?.data?.error || "Issue not found.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssue();
  }, [id, user]);

  useEffect(() => {
    if (isAdmin) {
      departmentService.getDepartments().then((res) => {
        setDepartments(res.data.departments || []);
        if (res.data.departments?.length > 0) {
          setSelectedDeptId(res.data.departments[0].id || res.data.departments[0]._id);
        }
      });
    }
  }, [isAdmin]);

  // Confirmation toggle
  const handleToggleConfirm = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    setIsConfirming(true);
    try {
      if (hasConfirmed) {
        await confirmationService.unconfirmIssue(issue.issue_id);
        setHasConfirmed(false);
        setIssue((prev) => ({
          ...prev,
          confirmation_count: Math.max(0, (prev.confirmation_count || 1) - 1),
        }));
      } else {
        await confirmationService.confirmIssue(issue.issue_id);
        setHasConfirmed(true);
        setIssue((prev) => ({
          ...prev,
          confirmation_count: (prev.confirmation_count || 0) + 1,
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsConfirming(false);
    }
  };

  // Reopening request
  const handleReopenSubmit = async (e) => {
    e.preventDefault();
    try {
      await issueService.reopenIssue(issue.issue_id, reopenReason);
      setReopenModalOpen(false);
      setReopenReason("");
      fetchIssue();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to submit reopen request.");
    }
  };

  // Admin Actions
  const handleVerify = async () => {
    try {
      await adminService.verifyIssue(issue.issue_id, verifyRemarks);
      setVerifyModalOpen(false);
      fetchIssue();
    } catch (err) {
      alert(err.response?.data?.error || "Verification failed");
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      alert("A rejection reason is strictly required.");
      return;
    }
    try {
      await adminService.rejectIssue(issue.issue_id, rejectionReason);
      setRejectModalOpen(false);
      fetchIssue();
    } catch (err) {
      alert(err.response?.data?.error || "Rejection failed");
    }
  };

  const handleEscalate = async () => {
    try {
      const dept = departments.find((d) => (d.id || d._id) === selectedDeptId);
      await adminService.escalateIssue(issue.issue_id, {
        department_id: selectedDeptId,
        department_name: dept ? dept.name : "Public Works",
        priority: escalatePriority,
        admin_notes: escalateNotes,
      });
      setEscalateModalOpen(false);
      fetchIssue();
    } catch (err) {
      alert(err.response?.data?.error || "Escalation failed");
    }
  };

  // Municipal Actions
  const handleAcknowledge = async () => {
    try {
      await municipalService.acknowledgeComplaint(issue.issue_id, "Complaint acknowledged and queued for crew assignment.");
      fetchIssue();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to acknowledge");
    }
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!resolutionRemarks.trim()) {
      alert("Resolution remarks are required.");
      return;
    }
    try {
      const formData = new FormData();
      formData.append("resolution_remarks", resolutionRemarks);
      resolutionFiles.forEach((f) => formData.append("resolution_images", f));
      await municipalService.resolveComplaint(issue.issue_id, formData);
      setResolveModalOpen(false);
      fetchIssue();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to resolve complaint");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">Issue Not Found</h2>
        <p className="text-xs text-slate-500">{error || "The requested issue does not exist."}</p>
        <Link to="/" className="inline-block px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold">
          Return Home
        </Link>
      </div>
    );
  }

  const coords = issue.location?.coordinates;
  const lat = coords && coords.length >= 2 ? coords[1] : 12.9716;
  const lng = coords && coords.length >= 2 ? coords[0] : 77.5946;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      
      {/* Top Breadcrumb & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        {/* Dynamic Workflow Actions based on Role and Status */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Admin Verification / Escalation Buttons */}
          {isAdmin && (
            <>
              {issue.status === "REPORTED" && (
                <>
                  <button
                    onClick={() => setVerifyModalOpen(true)}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-xs transition"
                  >
                    Verify Issue
                  </button>
                  <button
                    onClick={() => setRejectModalOpen(true)}
                    className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shadow-xs transition"
                  >
                    Reject Issue
                  </button>
                </>
              )}

              {["REPORTED", "VERIFIED", "REOPENED"].includes(issue.status) && (
                <button
                  onClick={() => setEscalateModalOpen(true)}
                  className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold shadow-xs transition"
                >
                  Escalate to Municipal Dept
                </button>
              )}
            </>
          )}

          {/* Municipal Authority Buttons */}
          {isMunicipal && (
            <>
              {issue.status === "ESCALATED" && (
                <button
                  onClick={handleAcknowledge}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-xs transition"
                >
                  Acknowledge Complaint
                </button>
              )}

              {["ACKNOWLEDGED", "IN_PROGRESS"].includes(issue.status) && (
                <button
                  onClick={() => setResolveModalOpen(true)}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-xs transition"
                >
                  Mark Resolved + Upload Proof
                </button>
              )}
            </>
          )}

          {/* Resident Reopening Button (If Resolved) */}
          {issue.status === "RESOLVED" && (
            <button
              onClick={() => setReopenModalOpen(true)}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Request Reopening</span>
            </button>
          )}

          {/* Crowd Confirmation Button */}
          <button
            onClick={handleToggleConfirm}
            disabled={isConfirming}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition shadow-xs ${
              hasConfirmed
                ? "bg-blue-100 text-blue-800 border border-blue-300"
                : "bg-blue-600 hover:bg-blue-500 text-white"
            }`}
          >
            <ThumbsUp className="w-3.5 h-3.5" />
            <span>
              {hasConfirmed
                ? `Confirmed (${issue.confirmation_count})`
                : `Confirm Issue (+1)`}
            </span>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Details, Gallery, Location, Proof */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Issue Header Card */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CategoryBadge category={issue.category} />
                <span className="font-mono text-xs font-bold text-blue-600">
                  {issue.issue_id}
                </span>
              </div>
              <StatusBadge status={issue.status} />
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {issue.title}
            </h1>

            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed whitespace-pre-line">
              {issue.description}
            </p>

            <div className="pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Reported On</span>
                <span className="font-semibold text-slate-800">
                  {new Date(issue.created_at).toLocaleDateString()}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Assigned Dept</span>
                <span className="font-semibold text-slate-800">
                  {issue.assigned_department_name || "Pending Assignment"}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Priority</span>
                <span className="font-semibold text-amber-600">
                  {issue.priority || "MEDIUM"}
                </span>
              </div>
            </div>
          </div>

          {/* Photo Gallery */}
          {issue.images && issue.images.length > 0 && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Camera className="w-4 h-4 text-blue-600" />
                <span>Uploaded Citizen Photographs ({issue.images.length})</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {issue.images.map((imgUrl, i) => (
                  <a key={i} href={imgUrl} target="_blank" rel="noopener noreferrer">
                    <img
                      src={imgUrl}
                      alt={`Issue proof ${i + 1}`}
                      className="w-full h-40 object-cover rounded-xl border border-slate-200 hover:opacity-90 transition"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Resolution Evidence Box (If Resolved) */}
          {issue.status === "RESOLVED" && (
            <div className="bg-emerald-50/50 p-6 rounded-3xl border border-emerald-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 text-emerald-800">
                <FileCheck className="w-6 h-6 text-emerald-600 shrink-0" />
                <div>
                  <h3 className="font-bold text-sm text-emerald-950">
                    Municipal Resolution Completed
                  </h3>
                  <p className="text-[11px] text-emerald-700">
                    Resolved by {issue.resolved_by_name || "Municipal Officer"} on{" "}
                    {issue.resolved_at ? new Date(issue.resolved_at).toLocaleString() : "Recently"}
                  </p>
                </div>
              </div>

              {issue.resolution_remarks && (
                <div className="bg-white p-4 rounded-2xl border border-emerald-100 text-xs text-slate-700">
                  <span className="font-bold block text-emerald-800 text-[11px] uppercase tracking-wider mb-1">
                    Completion Remarks
                  </span>
                  "{issue.resolution_remarks}"
                </div>
              )}

              {issue.resolution_images && issue.resolution_images.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-emerald-900 block">
                    Post-Repair Proof Photographs:
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {issue.resolution_images.map((imgUrl, i) => (
                      <a key={i} href={imgUrl} target="_blank" rel="noopener noreferrer">
                        <img
                          src={imgUrl}
                          alt="Resolution evidence"
                          className="w-full h-32 object-cover rounded-xl border border-emerald-200"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* GPS Location & Map */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600" />
              <span>Location Coordinates & Address</span>
            </h3>

            <p className="text-xs text-slate-800 font-semibold bg-slate-50 p-3 rounded-xl border border-slate-200">
              {issue.location?.address}
            </p>

            <div className="h-64 rounded-2xl overflow-hidden border border-slate-200">
              <MapContainer center={[lat, lng]} zoom={16} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={[lat, lng]} icon={markerIcon}>
                  <Popup>
                    <div className="text-xs p-1">
                      <strong>{issue.issue_id}</strong>
                      <p>{issue.title}</p>
                    </div>
                  </Popup>
                </Marker>
              </MapContainer>
            </div>
          </div>
        </div>

        {/* Right Col: Lifecycle Progress Tracker & History */}
        <div className="space-y-6">
          <StatusTimeline status={issue.status} statusHistory={issue.status_history} />

          {/* Crowd Confirmations Box */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs text-center space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
              <ThumbsUp className="w-5 h-5" />
            </div>
            <span className="text-2xl font-black text-slate-900 block">
              {issue.confirmation_count || 0}
            </span>
            <span className="text-xs font-bold text-slate-700 block">
              Resident Confirmations
            </span>
            <p className="text-[11px] text-slate-400">
              Every confirmation increases the urgency score for municipal prioritization.
            </p>
          </div>
        </div>
      </div>

      {/* Admin Verify Modal */}
      {verifyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900">Verify Complaint</h3>
            <p className="text-xs text-slate-500">
              Confirm that this issue report is authentic and ready for municipal department dispatch.
            </p>
            <textarea
              rows={3}
              value={verifyRemarks}
              onChange={(e) => setVerifyRemarks(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 text-xs"
              placeholder="Admin remarks..."
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setVerifyModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleVerify}
                className="px-4 py-2 text-xs font-bold bg-emerald-600 text-white rounded-xl"
              >
                Confirm Verification
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Reject Modal */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900 text-rose-600">Reject Complaint</h3>
            <p className="text-xs text-slate-500">
              Please enter a mandatory rejection reason to notify the citizen.
            </p>
            <textarea
              rows={3}
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 text-xs"
              placeholder="e.g. Duplicate submission, private property issue, or insufficient evidence..."
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRejectModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                className="px-4 py-2 text-xs font-bold bg-rose-600 text-white rounded-xl"
              >
                Reject Complaint
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Escalate Modal */}
      {escalateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900">Escalate to Municipal Department</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Target Department</label>
                <select
                  value={selectedDeptId}
                  onChange={(e) => setSelectedDeptId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  {departments.map((d) => (
                    <option key={d.id || d._id} value={d.id || d._id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Priority</label>
                <select
                  value={escalatePriority}
                  onChange={(e) => setEscalatePriority(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="MEDIUM">Medium Priority</option>
                  <option value="HIGH">High Priority</option>
                  <option value="URGENT">Urgent Hazard</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Escalation Instructions</label>
                <textarea
                  rows={3}
                  value={escalateNotes}
                  onChange={(e) => setEscalateNotes(e.target.value)}
                  placeholder="Notes for the municipal executive..."
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setEscalateModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleEscalate}
                className="px-4 py-2 text-xs font-bold bg-amber-600 text-white rounded-xl"
              >
                Dispatch Escalation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Municipal Resolve Modal */}
      {resolveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <form onSubmit={handleResolve} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900 text-emerald-700">
              Mark Resolved & Upload Proof
            </h3>
            <p className="text-xs text-slate-500">
              Document the repairs completed and attach completion evidence photographs for public transparency.
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Work Description & Resolution Remarks *</label>
                <textarea
                  required
                  rows={3}
                  value={resolutionRemarks}
                  onChange={(e) => setResolutionRemarks(e.target.value)}
                  placeholder="Describe the completed repair..."
                  className="w-full p-3 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Upload Completion Evidence Photos</label>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setResolutionFiles(Array.from(e.target.files))}
                  className="text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResolveModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold bg-emerald-600 text-white rounded-xl"
              >
                Submit Resolution Proof
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Resident Reopening Modal */}
      {reopenModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <form onSubmit={handleReopenSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900">Request Issue Reopening</h3>
            <p className="text-xs text-slate-500">
              Explain why this problem has recurred or was not satisfactorily repaired.
            </p>
            <textarea
              required
              rows={3}
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="e.g. Patch broke again after rainfall, water is still leaking..."
              className="w-full p-3 rounded-xl border border-slate-200 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReopenModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold bg-blue-600 text-white rounded-xl"
              >
                Submit Reopen Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default IssueDetailPage;
