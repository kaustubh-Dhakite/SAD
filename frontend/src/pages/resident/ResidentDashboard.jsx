import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { issueService, confirmationService } from "../../services/api";
import IssueCard from "../../components/issues/IssueCard";
import StatusBadge from "../../components/common/StatusBadge";
import CategoryBadge from "../../components/common/CategoryBadge";
import { 
  PlusCircle, 
  FileText, 
  CheckCircle2, 
  Clock, 
  ThumbsUp, 
  MapPin, 
  ArrowRight,
  TrendingUp,
  AlertCircle
} from "lucide-react";

const ResidentDashboard = () => {
  const { user } = useAuth();
  const [myReports, setMyReports] = useState([]);
  const [nearbyIssues, setNearbyIssues] = useState([]);
  const [confirmedCount, setConfirmedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const [reportsRes, confirmsRes] = await Promise.all([
          issueService.getMyReports(),
          confirmationService.getMyConfirmations(),
        ]);

        const reports = reportsRes.data.issues || [];
        setMyReports(reports);
        setConfirmedCount(confirmsRes.data.count || 0);

        // Fetch nearby issues if geolocation available
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              try {
                const nearRes = await issueService.getNearbyIssues(
                  pos.coords.latitude,
                  pos.coords.longitude,
                  5000
                );
                setNearbyIssues(nearRes.data.issues.slice(0, 3));
              } catch (e) {
                console.warn(e);
              }
            },
            () => {}
          );
        }
      } catch (err) {
        console.error("Dashboard data load error", err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  // Compute metrics
  const totalReported = myReports.length;
  const pendingCount = myReports.filter((r) => ["REPORTED", "PENDING_VERIFICATION"].includes(r.status)).length;
  const verifiedCount = myReports.filter((r) => ["VERIFIED", "ESCALATED", "IN_PROGRESS"].includes(r.status)).length;
  const resolvedCount = myReports.filter((r) => r.status === "RESOLVED").length;

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="space-y-2 max-w-xl relative z-10">
          <span className="text-[11px] uppercase tracking-wider font-bold text-cyan-400 bg-cyan-950/60 px-3 py-1 rounded-full border border-cyan-800/60 inline-block">
            Resident Civic Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Welcome back, {user?.full_name || "Citizen"}!
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Your neighborhood voice matters. Report infrastructure issues, track repair timelines, and help keep our city clean and safe.
          </p>
        </div>

        <Link
          to="/report"
          className="relative z-10 flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-blue-600/30 transition-all hover:scale-105 shrink-0"
        >
          <PlusCircle className="w-5 h-5" />
          <span>Report New Issue</span>
        </Link>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">My Reports</span>
            <FileText className="w-4 h-4 text-blue-600" />
          </div>
          <span className="text-2xl sm:text-3xl font-black text-slate-900 block">{totalReported}</span>
          <span className="text-[10px] text-slate-400 font-medium">Total logged issues</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Pending Review</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <span className="text-2xl sm:text-3xl font-black text-amber-600 block">{pendingCount}</span>
          <span className="text-[10px] text-slate-400 font-medium">Awaiting verification</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Under Action</span>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </div>
          <span className="text-2xl sm:text-3xl font-black text-purple-600 block">{verifiedCount}</span>
          <span className="text-[10px] text-slate-400 font-medium">Verified or in-progress</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Resolved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-2xl sm:text-3xl font-black text-emerald-600 block">{resolvedCount}</span>
          <span className="text-[10px] text-slate-400 font-medium">Fixed by municipality</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Issues Confirmed</span>
            <ThumbsUp className="w-4 h-4 text-cyan-600" />
          </div>
          <span className="text-2xl sm:text-3xl font-black text-cyan-600 block">{confirmedCount}</span>
          <span className="text-[10px] text-slate-400 font-medium">Crowd upvotes cast</span>
        </div>
      </div>

      {/* Main Grid: My Recent Reports & Nearby Issues */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: My Recent Reports Table */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              <span>My Recent Reports</span>
            </h2>
            <Link
              to="/my-reports"
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {myReports.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                  <PlusCircle className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-sm text-slate-800">No issues reported yet</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Notice a pothole, open manhole, or broken streetlight? Report it with live GPS coordinates to alert authorities.
                </p>
                <Link
                  to="/report"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-xs transition"
                >
                  <PlusCircle className="w-4 h-4" />
                  Report Your First Issue
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {myReports.slice(0, 5).map((issue) => (
                  <div
                    key={issue.issue_id}
                    className="p-4 hover:bg-slate-50/70 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 max-w-md">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-600 text-[11px]">
                          {issue.issue_id}
                        </span>
                        <CategoryBadge category={issue.category} />
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 line-clamp-1">
                        {issue.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        {issue.location?.address}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <StatusBadge status={issue.status} size="sm" />
                      <div className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                        <ThumbsUp className="w-3 h-3 text-blue-600" />
                        {issue.confirmation_count || 0}
                      </div>
                      <Link
                        to={`/issues/${issue.issue_id}`}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-blue-700 font-semibold transition text-xs"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Nearby Issues Preview */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-cyan-600" />
              <span>Issues Near You</span>
            </h2>
            <Link
              to="/nearby"
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <span>Explore</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-4">
            {nearbyIssues.length === 0 ? (
              <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
                <MapPin className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                No nearby issues reported within 5km, or enable GPS to discover local reports.
              </div>
            ) : (
              nearbyIssues.map((issue) => (
                <IssueCard key={issue.issue_id} issue={issue} />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResidentDashboard;
