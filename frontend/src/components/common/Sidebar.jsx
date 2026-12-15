import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { 
  LayoutDashboard, 
  PlusCircle, 
  FileText, 
  MapPin, 
  Compass, 
  ThumbsUp, 
  Bell, 
  User, 
  LogOut, 
  CheckCircle, 
  Clock, 
  XCircle, 
  ArrowUpRight, 
  Users, 
  Building, 
  BarChart3, 
  ShieldAlert, 
  Wrench, 
  SlidersHorizontal,
  History
} from "lucide-react";

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Nav configurations by role
  const getNavItems = () => {
    if (!user) return [];

    if (user.role === "RESIDENT") {
      return [
        { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { to: "/report", label: "Report New Issue", icon: PlusCircle, highlight: true },
        { to: "/my-reports", label: "My Reports", icon: FileText },
        { to: "/nearby", label: "Nearby Issues", icon: MapPin },
        { to: "/explore", label: "Explore Map", icon: Compass },
        { to: "/my-confirmations", label: "Confirmed Issues", icon: ThumbsUp },
        { to: "/notifications", label: "Notifications", icon: Bell },
        { to: "/profile", label: "My Profile", icon: User },
      ];
    }

    if (user.role === "ADMIN") {
      return [
        { to: "/admin", label: "Dashboard Overview", icon: LayoutDashboard },
        { to: "/admin/issues", label: "All Issues", icon: FileText },
        { to: "/admin/issues?status=PENDING_VERIFICATION", label: "Pending Verification", icon: Clock },
        { to: "/admin/issues?status=VERIFIED", label: "Verified Issues", icon: CheckCircle },
        { to: "/admin/issues?status=ESCALATED", label: "Escalated Issues", icon: ArrowUpRight },
        { to: "/admin/issues?status=RESOLVED", label: "Resolved Issues", icon: CheckCircle },
        { to: "/admin/issues?status=REJECTED", label: "Rejected Issues", icon: XCircle },
        { to: "/explore", label: "Interactive Map", icon: Compass },
        { to: "/admin/users", label: "User Management", icon: Users },
        { to: "/admin/departments", label: "Municipal Departments", icon: Building },
        { to: "/admin/audit-logs", label: "Audit Logs", icon: History },
        { to: "/notifications", label: "Notifications", icon: Bell },
        { to: "/profile", label: "Profile", icon: User },
      ];
    }

    if (user.role === "MUNICIPAL_AUTHORITY") {
      return [
        { to: "/municipal", label: "Overview", icon: LayoutDashboard },
        { to: "/municipal/complaints", label: "Assigned Complaints", icon: FileText },
        { to: "/municipal/complaints?status=ESCALATED", label: "New Escalations", icon: ArrowUpRight },
        { to: "/municipal/complaints?status=ACKNOWLEDGED", label: "Acknowledged", icon: Clock },
        { to: "/municipal/complaints?status=IN_PROGRESS", label: "Work In Progress", icon: Wrench },
        { to: "/municipal/complaints?status=RESOLVED", label: "Resolved Issues", icon: CheckCircle },
        { to: "/explore", label: "Interactive Map", icon: Compass },
        { to: "/notifications", label: "Notifications", icon: Bell },
        { to: "/profile", label: "Officer Profile", icon: User },
      ];
    }

    if (user.role === "SUPER_ADMIN") {
      return [
        { to: "/super-admin", label: "Super Admin Command", icon: ShieldAlert },
        { to: "/admin/issues", label: "Platform-wide Reports", icon: FileText },
        { to: "/explore", label: "Interactive Map", icon: Compass },
        { to: "/super-admin/users", label: "Official User Accounts", icon: Users },
        { to: "/admin/departments", label: "Municipal Departments", icon: Building },
        { to: "/super-admin/settings", label: "System Configuration", icon: SlidersHorizontal },
        { to: "/admin/audit-logs", label: "Audit Logs", icon: History },
        { to: "/notifications", label: "Notifications", icon: Bell },
        { to: "/profile", label: "Profile", icon: User },
      ];
    }

    return [];
  };

  const navItems = getNavItems();

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-[calc(100vh-4rem)] flex flex-col justify-between shrink-0">
      <div className="p-4 space-y-1">
        {/* User Card */}
        <div className="px-3 py-3 mb-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
            {user?.full_name ? user.full_name.charAt(0).toUpperCase() : "U"}
          </div>
          <div className="overflow-hidden">
            <h4 className="text-xs font-bold text-slate-900 truncate">{user?.full_name}</h4>
            <p className="text-[11px] text-slate-500 truncate">{user?.locality || user?.email}</p>
            <span className="inline-block mt-0.5 text-[9px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
              {user?.role?.replace("_", " ")}
            </span>
          </div>
        </div>

        {/* Links */}
        <div className="space-y-0.5">
          {navItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={idx}
                to={item.to}
                end={item.to === "/dashboard" || item.to === "/admin" || item.to === "/municipal" || item.to === "/super-admin"}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? "bg-blue-50 text-blue-700 font-semibold border-l-4 border-blue-600 shadow-xs"
                      : item.highlight
                      ? "bg-blue-600 text-white hover:bg-blue-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`
                }
              >
                <Icon className={`w-4 h-4 shrink-0 ${item.highlight ? "text-white" : ""}`} />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </div>

      {/* Logout bottom */}
      <div className="p-4 border-t border-slate-100">
        <button
          onClick={handleLogout}
          className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
