import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { municipalService } from "../../services/api";
import StatusBadge from "../../components/common/StatusBadge";
import CategoryBadge from "../../components/common/CategoryBadge";
import { 
  Wrench, 
  Clock, 
  ArrowUpRight, 
  CheckCircle2, 
  AlertTriangle, 
  Eye, 
  Search, 
  Calendar, 
  UserCheck, 
  FileText,
  MapPin,
  Camera
} from "lucide-react";

const MunicipalDashboard = () => {
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get("status") || "ALL";

  const [metrics, setMetrics] = useState({});
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [searchTerm, setSearchTerm] = useState("");

  // Action Modals state
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [contractorName, setContractorName] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [assignRemarks, setAssignRemarks] = useState("");

  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [resolveRemarks, setResolveRemarks] = useState("");
  const [resolveFiles, setResolveFiles] = useState([]);

  const fetchData = async () => {
    try {
      const [dashRes, complaintsRes] = await Promise.all([
        municipalService.getDashboard(),
        municipalService.getComplaints(),
      ]);
      setMetrics(dashRes.data.metrics || {});
      setComplaints(complaintsRes.data.complaints || []);
    } catch (err) {
      console.error("Failed to load municipal dashboard", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Fast action handlers
  const handleAcknowledge = async (issueId) => {
    try {
      await municipalService.acknowledgeComplaint(issueId, "Complaint acknowledged by municipal board.");
      fetchData();
    } catch (err) {
      alert("Failed to acknowledge: " + (err.response?.data?.error || err.message));
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!contractorName.trim()) {
      alert("Please specify contractor or staff name.");
      return;
    }
    try {
      await municipalService.assignComplaint(selectedIssue.issue_id, {
        contractor_name: contractorName.trim(),
        target_completion_date: targetDate,
        remarks: assignRemarks,
      });
      setAssignModalOpen(false);
      setSelectedIssue(null);
      setContractorName("");
      setTargetDate("");
      setAssignRemarks("");
      fetchData();
    } catch (err) {
      alert("Failed to assign: " + (err.response?.data?.error || err.message));
    }
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!resolveRemarks.trim()) {
      alert("Resolution remarks are required.");
      return;
    }
    try {
      const formData = new FormData();
      formData.append("resolution_remarks", resolveRemarks.trim());
      resolveFiles.forEach((f) => formData.append("resolution_images", f));

      await municipalService.resolveComplaint(selectedIssue.issue_id, formData);
      setResolveModalOpen(false);
      setSelectedIssue(null);
      setResolveRemarks("");
      setResolveFiles([]);
      fetchData();
    } catch (err) {
      alert("Failed to resolve: " + (err.response?.data?.error || err.message));
    }
  };

  const filteredComplaints = complaints.filter((c) => {
    const matchStatus = statusFilter === "ALL" || c.status === statusFilter;
    const matchSearch =
      !searchTerm.trim() ||
      c.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.issue_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.location?.address?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">
            Municipal Department Terminal
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Municipal Corporation Operations
          </h1>
          <p className="text-xs text-slate-500">
            Field work orders, contractor assignments, progress updates, and verified proof-of-resolution.
          </p>
        </div>

        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition self-start sm:self-auto"
        >
          <span>View Interactive Field Map</span>
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-medium text-slate-500">Total Assigned</span>
          <span className="text-2xl font-black text-slate-900 block">{metrics.total_assigned || 0}</span>
          <span className="text-[10px] text-slate-400">Under department scope</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-medium text-slate-500">New Escalations</span>
          <span className="text-2xl font-black text-orange-600 block">{metrics.new_escalations || 0}</span>
          <span className="text-[10px] text-slate-400">Awaiting acknowledgement</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-medium text-slate-500">Acknowledged</span>
          <span className="text-2xl font-black text-yellow-600 block">{metrics.acknowledged || 0}</span>
          <span className="text-[10px] text-slate-400">Ready for contractor</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-medium text-slate-500">Work In Progress</span>
          <span className="text-2xl font-black text-purple-600 block">{metrics.in_progress || 0}</span>
          <span className="text-[10px] text-slate-400">Active repairs underway</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-medium text-slate-500">Resolved</span>
          <span className="text-2xl font-black text-emerald-600 block">{metrics.resolved || 0}</span>
          <span className="text-[10px] text-slate-400">With evidence uploaded</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-medium text-slate-500">Overdue SLA</span>
          <span className="text-2xl font-black text-rose-600 block">{metrics.overdue || 0}</span>
          <span className="text-[10px] text-slate-400">Needs prompt intervention</span>
        </div>
      </div>

      {/* Complaints Work Queue */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-base text-slate-900">
              Department Assigned Complaints ({filteredComplaints.length})
            </h3>
            <p className="text-xs text-slate-500">
              Complaints escalated by administration requiring physical municipal action.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search complaints..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="ESCALATED">New Escalations</option>
              <option value="ACKNOWLEDGED">Acknowledged</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>
        </div>

        {/* Complaints Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3 px-3">Complaint ID</th>
                <th className="py-3 px-3">Problem & Address</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Assigned Crew</th>
                <th className="py-3 px-3 text-right">Municipal Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredComplaints.map((issue) => (
                <tr key={issue.issue_id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3 px-3 font-mono font-bold text-blue-600">
                    {issue.issue_id}
                  </td>
                  <td className="py-3 px-3 max-w-xs">
                    <span className="font-bold text-slate-900 block truncate">{issue.title}</span>
                    <span className="text-[11px] text-slate-400 block truncate flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {issue.location?.address}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <CategoryBadge category={issue.category} />
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={issue.status} size="sm" />
                  </td>
                  <td className="py-3 px-3">
                    {issue.assigned_officer_or_contractor ? (
                      <span className="font-semibold text-slate-700">
                        {issue.assigned_officer_or_contractor}
                      </span>
                    ) : (
                      <span className="text-slate-400 italic">Unassigned</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {issue.status === "ESCALATED" && (
                        <button
                          onClick={() => handleAcknowledge(issue.issue_id)}
                          className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-[11px] shadow-xs transition"
                        >
                          Acknowledge
                        </button>
                      )}

                      {["ESCALATED", "ACKNOWLEDGED"].includes(issue.status) && (
                        <button
                          onClick={() => {
                            setSelectedIssue(issue);
                            setAssignModalOpen(true);
                          }}
                          className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-bold text-[11px] shadow-xs transition"
                        >
                          Assign Crew
                        </button>
                      )}

                      {issue.status === "IN_PROGRESS" && (
                        <button
                          onClick={() => {
                            setSelectedIssue(issue);
                            setResolveModalOpen(true);
                          }}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[11px] shadow-xs transition"
                        >
                          Mark Resolved
                        </button>
                      )}

                      <Link
                        to={`/issues/${issue.issue_id}`}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-[11px] transition"
                      >
                        Inspect
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assign Crew Modal */}
      {assignModalOpen && selectedIssue && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <form onSubmit={handleAssignSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              Assign Field Contractor / Staff
            </h3>
            <p className="text-xs text-slate-500">
              Assign work for {selectedIssue.issue_id}: '{selectedIssue.title}'. Status will move to IN_PROGRESS.
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Contractor / Agency Name *</label>
                <input
                  type="text"
                  required
                  value={contractorName}
                  onChange={(e) => setContractorName(e.target.value)}
                  placeholder="e.g. Apex Road Contractors Ltd"
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">Target Completion Date</label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">Work Instructions</label>
                <textarea
                  rows={2}
                  value={assignRemarks}
                  onChange={(e) => setAssignRemarks(e.target.value)}
                  placeholder="Notes for the repair crew..."
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold bg-blue-600 text-white rounded-xl"
              >
                Confirm Assignment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Resolve Complaint Modal */}
      {resolveModalOpen && selectedIssue && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <form onSubmit={handleResolveSubmit} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900 text-emerald-700">
              Mark Complaint Resolved
            </h3>
            <p className="text-xs text-slate-500">
              Provide resolution remarks and upload proof photographs for {selectedIssue.issue_id}.
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Resolution Description *</label>
                <textarea
                  required
                  rows={3}
                  value={resolveRemarks}
                  onChange={(e) => setResolveRemarks(e.target.value)}
                  placeholder="Detail the repairs completed..."
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">Upload Completion Evidence Photos</label>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setResolveFiles(Array.from(e.target.files))}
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
                Complete & Resolve
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default MunicipalDashboard;
