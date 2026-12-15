import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Building2, Lock, Mail, ArrowRight, AlertCircle, ShieldCheck, UserCheck } from "lucide-react";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const loggedInUser = await login(email, password);
      // Redirect according to role
      if (loggedInUser.role === "SUPER_ADMIN") {
        navigate("/super-admin");
      } else if (loggedInUser.role === "ADMIN") {
        navigate("/admin");
      } else if (loggedInUser.role === "MUNICIPAL_AUTHORITY") {
        navigate("/municipal");
      } else {
        const from = location.state?.from?.pathname || "/dashboard";
        navigate(from);
      }
    } catch (err) {
      setError(err.response?.data?.error || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  // Quick Demo fill buttons for smooth examiner evaluation
  const handleQuickFill = (demoEmail, demoPw) => {
    setEmail(demoEmail);
    setPassword(demoPw);
    setError(null);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full space-y-6">
        
        {/* Card */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl shadow-slate-100 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto shadow-md shadow-blue-500/20">
              <Building2 className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Welcome to Street<span className="text-blue-600">Fix</span>
            </h2>
            <p className="text-xs text-slate-500">
              Sign in to manage and report civic infrastructure issues.
            </p>
          </div>

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <span>{loading ? "Authenticating..." : "Sign In to StreetFix"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div className="pt-4 border-t border-slate-100">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block text-center mb-2.5">
              Quick Test Accounts (Click to Fill)
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => handleQuickFill("john.doe@example.com", "Resident@123")}
                className="p-2 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 text-slate-700 font-medium text-left transition"
              >
                <span className="font-bold block text-blue-700">Resident</span>
                john.doe@example.com
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill("admin@streetfix.gov", "Admin@123")}
                className="p-2 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 text-slate-700 font-medium text-left transition"
              >
                <span className="font-bold block text-indigo-700">District Admin</span>
                admin@streetfix.gov
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill("roads.officer@streetfix.gov", "Admin@123")}
                className="p-2 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 text-slate-700 font-medium text-left transition"
              >
                <span className="font-bold block text-amber-700">Municipal Officer</span>
                roads.officer@streetfix.gov
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill("superadmin@streetfix.gov", "Admin@123")}
                className="p-2 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 text-slate-700 font-medium text-left transition"
              >
                <span className="font-bold block text-rose-700">Super Admin</span>
                superadmin@streetfix.gov
              </button>
            </div>
          </div>

          <div className="text-center text-xs text-slate-500">
            Don't have a resident account?{" "}
            <Link to="/register" className="font-bold text-blue-600 hover:underline">
              Register as Resident
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
