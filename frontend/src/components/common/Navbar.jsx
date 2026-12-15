import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useNotifications } from "../../context/NotificationContext";
import { 
  Building2, 
  Bell, 
  Menu, 
  X, 
  User, 
  LogOut, 
  PlusCircle, 
  MapPin, 
  Shield, 
  CheckCircle2,
  PhoneCall,
  ExternalLink,
  ChevronDown
} from "lucide-react";

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const getDashboardLink = () => {
    if (!user) return "/login";
    if (user.role === "SUPER_ADMIN") return "/super-admin";
    if (user.role === "ADMIN") return "/admin";
    if (user.role === "MUNICIPAL_AUTHORITY") return "/municipal";
    return "/dashboard";
  };

  const roleLabels = {
    RESIDENT: "Citizen Resident",
    ADMIN: "District Administrator",
    MUNICIPAL_AUTHORITY: "Municipal Officer",
    SUPER_ADMIN: "Super Administrator",
  };

  return (
    <header className="sticky top-0 z-50 shadow-sm border-b border-slate-200">
      
      {/* Official Government Top Bar */}
      <div className="bg-slate-900 text-slate-300 text-[11px] font-medium border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span className="tracking-wide uppercase text-slate-300 font-semibold">
              Central Municipal Corporation • Citizen Services & Public Works
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-4 text-slate-300">
            <span className="flex items-center gap-1.5 text-amber-300 font-semibold">
              <PhoneCall className="w-3 h-3 text-amber-400" />
              <span>Civic Helpline: 1800-11-FIX-CITY (24x7 Toll-Free)</span>
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-400">Time-Bound Redressal SLA Active</span>
          </div>
        </div>
      </div>

      {/* Main Official Navbar */}
      <nav className="bg-white text-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-18">
            
            {/* Official Brand Logo */}
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-11 h-11 rounded-lg bg-blue-900 text-white flex items-center justify-center shadow-md border border-blue-950 group-hover:bg-blue-800 transition-colors">
                <Building2 className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-xl tracking-tight text-blue-950">
                    Street<span className="text-blue-700">Fix</span>
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                    Official Portal
                  </span>
                </div>
                <p className="text-[11px] font-medium text-slate-500">
                  Municipal Infrastructure Grievance & Crowd Confirmation Platform
                </p>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center gap-7 text-xs font-bold uppercase tracking-wider">
              <Link 
                to="/" 
                className={`py-1 transition-colors hover:text-blue-800 ${
                  location.pathname === "/" ? "text-blue-900 border-b-2 border-blue-900" : "text-slate-600"
                }`}
              >
                Home
              </Link>
              <Link 
                to="/explore" 
                className={`py-1 transition-colors hover:text-blue-800 flex items-center gap-1 ${
                  location.pathname === "/explore" ? "text-blue-900 border-b-2 border-blue-900" : "text-slate-600"
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-blue-700" />
                <span>GIS Issues Map</span>
              </Link>
              
              {isAuthenticated && (
                <Link 
                  to={getDashboardLink()} 
                  className={`py-1 transition-colors hover:text-blue-800 ${
                    location.pathname.startsWith("/dashboard") || 
                    location.pathname.startsWith("/admin") || 
                    location.pathname.startsWith("/municipal") ||
                    location.pathname.startsWith("/super-admin")
                      ? "text-blue-900 border-b-2 border-blue-900" 
                      : "text-slate-600"
                  }`}
                >
                  Dashboard
                </Link>
              )}
            </div>

            {/* Right Side Actions */}
            <div className="hidden md:flex items-center gap-3.5">
              {isAuthenticated ? (
                <>
                  {/* Lodge Complaint Button (Resident) */}
                  {user?.role === "RESIDENT" && (
                    <Link
                      to="/report"
                      className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-blue-900 hover:bg-blue-800 text-white shadow-xs transition-colors"
                    >
                      <PlusCircle className="w-4 h-4 text-amber-300" />
                      <span>Lodge Grievance</span>
                    </Link>
                  )}

                  {/* Notifications Bell */}
                  <div className="relative">
                    <button
                      onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                      className="relative p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition"
                      title="Notifications"
                    >
                      <Bell className="w-5 h-5" />
                      {unreadCount > 0 && (
                        <span className="absolute top-1 right-1 w-4 h-4 bg-rose-600 text-[10px] font-bold text-white rounded-full flex items-center justify-center">
                          {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                      )}
                    </button>

                    {/* Notifications Dropdown */}
                    {notifDropdownOpen && (
                      <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-50">
                        <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                          <span className="font-bold text-xs uppercase tracking-wider text-slate-800">
                            Civic Notifications ({unreadCount} New)
                          </span>
                          {unreadCount > 0 && (
                            <button
                              onClick={markAllAsRead}
                              className="text-xs text-blue-700 hover:underline font-semibold"
                            >
                              Mark all read
                            </button>
                          )}
                        </div>
                        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                          {notifications.length === 0 ? (
                            <div className="p-6 text-center text-xs text-slate-400">
                              No notifications yet
                            </div>
                          ) : (
                            notifications.slice(0, 6).map((n) => (
                              <div
                                key={n.id || n._id}
                                onClick={() => {
                                  markAsRead(n.id || n._id);
                                  if (n.issue_id) {
                                    navigate(`/issues/${n.issue_id}`);
                                    setNotifDropdownOpen(false);
                                  }
                                }}
                                className={`p-3.5 text-xs cursor-pointer hover:bg-slate-50 transition ${
                                  !n.is_read ? "bg-blue-50/40 font-medium" : ""
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="font-bold text-slate-900">{n.title}</span>
                                  {!n.is_read && (
                                    <span className="w-2 h-2 rounded-full bg-blue-700 shrink-0 mt-1"></span>
                                  )}
                                </div>
                                <p className="text-slate-600 mt-1 line-clamp-2">{n.message}</p>
                              </div>
                            ))
                          )}
                        </div>
                        <Link
                          to="/notifications"
                          onClick={() => setNotifDropdownOpen(false)}
                          className="block text-center py-2.5 text-xs font-bold text-blue-800 bg-slate-50 hover:bg-slate-100 border-t border-slate-200"
                        >
                          View all in notification center
                        </Link>
                      </div>
                    )}
                  </div>

                  {/* User Profile */}
                  <div className="relative">
                    <button
                      onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                      className="flex items-center gap-2.5 p-1.5 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition text-left"
                    >
                      <div className="w-8 h-8 rounded bg-blue-900 text-white flex items-center justify-center font-bold text-xs">
                        {user.full_name ? user.full_name.charAt(0).toUpperCase() : "U"}
                      </div>
                      <div className="hidden lg:block text-xs">
                        <div className="font-bold text-slate-800 leading-tight">
                          {user.full_name}
                        </div>
                        <div className="text-[10px] text-blue-700 font-semibold uppercase tracking-wider">
                          {roleLabels[user.role] || user.role}
                        </div>
                      </div>
                    </button>

                    {userDropdownOpen && (
                      <div className="absolute right-0 mt-2 w-56 bg-white text-slate-900 rounded-xl shadow-xl border border-slate-200 overflow-hidden py-1 z-50">
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
                          <p className="text-xs font-bold text-slate-900">{user.full_name}</p>
                          <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                          <span className="mt-1.5 inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200">
                            {roleLabels[user.role] || user.role}
                          </span>
                        </div>
                        <Link
                          to={getDashboardLink()}
                          onClick={() => setUserDropdownOpen(false)}
                          className="block px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Go to Dashboard
                        </Link>
                        <Link
                          to="/profile"
                          onClick={() => setUserDropdownOpen(false)}
                          className="block px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Profile & Settings
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="w-full text-left px-4 py-2.5 text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-1.5 border-t border-slate-100"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2.5">
                  <Link
                    to="/login"
                    className="px-4 py-2 text-xs font-bold text-blue-900 hover:bg-blue-50 border border-slate-300 rounded-lg transition"
                  >
                    Officer / Citizen Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="px-4 py-2 text-xs font-bold bg-blue-900 hover:bg-blue-800 text-white rounded-lg transition shadow-xs"
                  >
                    Register as Resident
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile menu toggle */}
            <div className="md:hidden flex items-center gap-2">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-slate-200 px-4 pt-3 pb-5 space-y-2 text-xs">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 font-bold text-slate-800"
            >
              Home
            </Link>
            <Link
              to="/explore"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 font-bold text-slate-800"
            >
              GIS Issues Map
            </Link>

            {isAuthenticated ? (
              <>
                <Link
                  to={getDashboardLink()}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 font-bold text-blue-800"
                >
                  My Dashboard
                </Link>
                {user?.role === "RESIDENT" && (
                  <Link
                    to="/report"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 font-bold text-blue-700"
                  >
                    + Lodge Grievance
                  </Link>
                )}
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-slate-600"
                >
                  Profile & Settings
                </Link>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="block w-full text-left py-2 font-bold text-rose-600"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="pt-2 flex flex-col gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 font-bold text-blue-900 border border-slate-300 rounded-lg"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 font-bold text-white bg-blue-900 rounded-lg"
                >
                  Register Citizen Account
                </Link>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  );
};

export default Navbar;
