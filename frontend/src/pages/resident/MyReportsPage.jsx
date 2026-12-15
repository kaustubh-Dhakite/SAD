import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { issueService } from "../../services/api";
import IssueCard from "../../components/issues/IssueCard";
import { FileText, PlusCircle, Filter, Search } from "lucide-react";

const MyReportsPage = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchMyReports = async () => {
      try {
        const res = await issueService.getMyReports();
        setReports(res.data.issues || []);
      } catch (err) {
        console.error("Failed to load my reports", err);
      } finally {
        setLoading(false);
      }
    };
    fetchMyReports();
  }, []);

  const filtered = reports.filter((issue) => {
    const matchesStatus = statusFilter === "ALL" || issue.status === statusFilter;
    const matchesSearch =
      !search.trim() ||
      issue.title?.toLowerCase().includes(search.toLowerCase()) ||
      issue.issue_id?.toLowerCase().includes(search.toLowerCase()) ||
      issue.location?.address?.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
            Resident Dashboard
          </span>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            My Reported Issues ({reports.length})
          </h1>
          <p className="text-xs text-slate-500">
            Track real-time progress, municipal assignments, and resolution proof for your reports.
          </p>
        </div>

        <Link
          to="/report"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Report New Problem</span>
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, keyword, address..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
          >
            <option value="ALL">All Statuses</option>
            <option value="REPORTED">Reported</option>
            <option value="VERIFIED">Verified</option>
            <option value="ESCALATED">Escalated</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {/* Issues Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
          <FileText className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">No issues found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {reports.length === 0
              ? "You haven't reported any civic issues yet. Click below to register your first report."
              : "No issues match the selected filter criteria."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((issue) => (
            <IssueCard key={issue.issue_id} issue={issue} />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyReportsPage;
