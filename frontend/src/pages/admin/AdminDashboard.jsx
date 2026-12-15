import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { adminService, analyticsService } from "../../services/api";
import StatusBadge from "../../components/common/StatusBadge";
import CategoryBadge from "../../components/common/CategoryBadge";
import { 
  Users, 
  FileText, 
  Clock, 
  CheckCircle, 
  ArrowUpRight, 
  Wrench, 
  CheckCircle2, 
  XCircle, 
  Filter, 
  Search, 
  Eye, 
  History,
  TrendingUp,
  Building
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const COLORS = ["#3b82f6", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4"];

const AdminDashboard = () => {
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get("status") || "ALL";

  const [metrics, setMetrics] = useState({});
  const [issues, setIssues] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [categoriesData, setCategoriesData] = useState([]);
  const [monthlyTrends, setMonthlyTrends] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter state
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  const fetchData = async () => {
    try {
      const [dashRes, issuesRes, catRes, monthRes] = await Promise.all([
        adminService.getDashboard(),
        adminService.getIssues(),
        analyticsService.getCategories(),
        analyticsService.getMonthly(),
      ]);

      setMetrics(dashRes.data.metrics || {});
      setAuditLogs(dashRes.data.recent_activity || []);
      setIssues(issuesRes.data.issues || []);
      setCategoriesData(catRes.data.categories || []);
      setMonthlyTrends(monthRes.data.trends || []);
    } catch (err) {
      console.error("Failed to load admin dashboard", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredIssues = issues.filter((i) => {
    const matchStatus = statusFilter === "ALL" || i.status === statusFilter;
    const matchCat = categoryFilter === "ALL" || i.category === categoryFilter;
    const matchSearch =
      !searchTerm.trim() ||
      i.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.issue_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.location?.address?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchStatus && matchCat && matchSearch;
  });

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
            Command Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            District Administration Dashboard
          </h1>
          <p className="text-xs text-slate-500">
            Real-time civic grievance oversight, complaint verification, escalation routing, and audit logs.
          </p>
        </div>

        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition self-start sm:self-auto"
        >
          <span>Open Interactive Map</span>
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-xs">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase">Total Users</span>
          <span className="text-xl font-black text-slate-900 block">{metrics.total_users || 0}</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase">Total Issues</span>
          <span className="text-xl font-black text-blue-600 block">{metrics.total_issues || 0}</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase">Pending</span>
          <span className="text-xl font-black text-amber-500 block">{metrics.pending_verification || 0}</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase">Verified</span>
          <span className="text-xl font-black text-sky-600 block">{metrics.verified || 0}</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase">Escalated</span>
          <span className="text-xl font-black text-orange-600 block">{metrics.escalated || 0}</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase">In Progress</span>
          <span className="text-xl font-black text-purple-600 block">{metrics.in_progress || 0}</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase">Resolved</span>
          <span className="text-xl font-black text-emerald-600 block">{metrics.resolved || 0}</span>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase">Rejected</span>
          <span className="text-xl font-black text-rose-600 block">{metrics.rejected || 0}</span>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Monthly Trend Chart */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-600" />
            <span>Monthly Reporting & Resolution Trends</span>
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrends}>
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="reported" fill="#3b82f6" name="Reported Issues" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" fill="#10b981" name="Resolved Issues" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown Chart */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Filter className="w-4 h-4 text-blue-600" />
            <span>Category-wise Grievance Volume</span>
          </h3>
          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoriesData.filter((c) => c.count > 0)}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ label, count }) => `${label} (${count})`}
                >
                  {categoriesData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Issues Management Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden space-y-4 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-base text-slate-900">
              Grievance Administration Queue ({filteredIssues.length})
            </h3>
            <p className="text-xs text-slate-500">
              Filter, inspect photo evidence, verify authenticity, or escalate to municipal departments.
            </p>
          </div>

          {/* Filter controls */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search issues..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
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

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3 px-3">Issue ID</th>
                <th className="py-3 px-3">Title & Location</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Confirms</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredIssues.map((issue) => (
                <tr key={issue.issue_id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3 px-3 font-mono font-bold text-blue-600">
                    {issue.issue_id}
                  </td>
                  <td className="py-3 px-3 max-w-xs">
                    <span className="font-bold text-slate-900 block truncate">{issue.title}</span>
                    <span className="text-[11px] text-slate-400 block truncate">
                      {issue.location?.address}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <CategoryBadge category={issue.category} />
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={issue.status} size="sm" />
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-700">
                    {issue.confirmation_count || 0}
                  </td>
                  <td className="py-3 px-3 text-slate-500 text-[11px]">
                    {new Date(issue.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <Link
                      to={`/issues/${issue.issue_id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-bold hover:bg-blue-100 transition text-[11px]"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Review</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Activity Feed */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
          <History className="w-4 h-4 text-blue-600" />
          <span>Recent Administrative Audit Logs</span>
        </h3>

        <div className="divide-y divide-slate-100">
          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No audit actions recorded yet.</p>
          ) : (
            auditLogs.slice(0, 5).map((log, idx) => (
              <div key={idx} className="py-3 flex items-start justify-between text-xs gap-3">
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-800">
                    {log.action} on {log.target_type} {log.target_id}
                  </span>
                  <p className="text-[11px] text-slate-500">
                    by {log.user_name} ({log.role}) from IP {log.ip_address}
                  </p>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
