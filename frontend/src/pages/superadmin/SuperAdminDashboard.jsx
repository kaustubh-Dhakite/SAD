import React, { useState, useEffect } from "react";
import { superAdminService, adminService, departmentService } from "../../services/api";
import { 
  ShieldAlert, 
  Users, 
  Settings, 
  Building, 
  Plus, 
  Check, 
  X, 
  Lock, 
  Unlock, 
  SlidersHorizontal,
  Mail,
  Save,
  CheckCircle2,
  TrendingUp,
  FileText
} from "lucide-react";

const SuperAdminDashboard = () => {
  const [overview, setOverview] = useState({});
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [settings, setSettings] = useState({
    duplicate_radius_meters: 50,
    confirmation_threshold: 10,
    nearby_radius_meters: 5000,
    email_alerts_enabled: false,
  });

  const [activeTab, setActiveTab] = useState("overview"); // 'overview', 'users', 'departments', 'settings'
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState(null);

  // New official user modal
  const [createUserModalOpen, setCreateUserModalOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    full_name: "",
    email: "",
    role: "ADMIN",
    password: "Admin@123",
    department_id: "",
    locality: "Headquarters",
  });

  const fetchData = async () => {
    try {
      const [overviewRes, usersRes, deptsRes] = await Promise.all([
        superAdminService.getOverview(),
        adminService.getUsers(),
        departmentService.getDepartments(),
      ]);

      setOverview(overviewRes.data.metrics || {});
      if (overviewRes.data.settings) {
        setSettings(overviewRes.data.settings);
      }
      setUsers(usersRes.data.users || []);
      setDepartments(deptsRes.data.departments || []);
    } catch (err) {
      console.error("Failed to load super admin data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleUser = async (userId) => {
    try {
      await superAdminService.toggleUserStatus(userId);
      setStatusMessage("User account status updated.");
      fetchData();
    } catch (err) {
      alert("Status change failed: " + (err.response?.data?.error || err.message));
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await superAdminService.createOfficialUser(newUser);
      setCreateUserModalOpen(false);
      setNewUser({
        full_name: "",
        email: "",
        role: "ADMIN",
        password: "Admin@123",
        department_id: "",
        locality: "Headquarters",
      });
      setStatusMessage("Official user account provisioned successfully!");
      fetchData();
    } catch (err) {
      alert("User creation failed: " + (err.response?.data?.error || err.message));
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await superAdminService.updateSettings(settings);
      setStatusMessage("System configuration updated successfully!");
    } catch (err) {
      alert("Settings update failed: " + (err.response?.data?.error || err.message));
    }
  };

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-rose-600 uppercase tracking-wider">
            Super Administrator Command
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Platform Master Console
          </h1>
          <p className="text-xs text-slate-500">
            System-wide configuration, official user provisioning, municipal departments, and governance thresholds.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl self-start sm:self-auto text-xs font-bold">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-3 py-1.5 rounded-xl transition ${
              activeTab === "overview" ? "bg-white text-blue-600 shadow-xs" : "text-slate-600"
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab("users")}
            className={`px-3 py-1.5 rounded-xl transition ${
              activeTab === "users" ? "bg-white text-blue-600 shadow-xs" : "text-slate-600"
            }`}
          >
            Users ({users.length})
          </button>
          <button
            onClick={() => setActiveTab("departments")}
            className={`px-3 py-1.5 rounded-xl transition ${
              activeTab === "departments" ? "bg-white text-blue-600 shadow-xs" : "text-slate-600"
            }`}
          >
            Departments ({departments.length})
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`px-3 py-1.5 rounded-xl transition ${
              activeTab === "settings" ? "bg-white text-blue-600 shadow-xs" : "text-slate-600"
            }`}
          >
            Settings
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{statusMessage}</span>
          </div>
          <button onClick={() => setStatusMessage(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tab 1: Overview */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-xs text-slate-500 font-medium">Platform Resolution Rate</span>
              <span className="text-3xl font-black text-emerald-600 block">
                {overview.resolution_rate || 0}%
              </span>
              <span className="text-[10px] text-slate-400">Fixed complaints</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-xs text-slate-500 font-medium">Total Registered Users</span>
              <span className="text-3xl font-black text-slate-900 block">{overview.total_users || 0}</span>
              <span className="text-[10px] text-slate-400">Citizens & Officials</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-xs text-slate-500 font-medium">District Administrators</span>
              <span className="text-3xl font-black text-indigo-600 block">{overview.total_admins || 0}</span>
              <span className="text-[10px] text-slate-400">Verifiers & dispatchers</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-xs text-slate-500 font-medium">Municipal Officers</span>
              <span className="text-3xl font-black text-amber-600 block">{overview.total_municipal || 0}</span>
              <span className="text-[10px] text-slate-400">Department field leads</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: User Management */}
      {activeTab === "users" && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-slate-900">Platform Users Directory</h3>
              <p className="text-xs text-slate-500">
                Super administrators can provision new administrators and municipal officers, or deactivate accounts.
              </p>
            </div>
            <button
              onClick={() => setCreateUserModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Create Official Account</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-3">User</th>
                  <th className="py-3 px-3">Email</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Department / Locality</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Toggle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id || u._id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-3 font-bold text-slate-900">
                      {u.full_name || u.name}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{u.email}</td>
                    <td className="py-3 px-3">
                      <span className="font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-500">
                      {u.department_name || u.locality || "—"}
                    </td>
                    <td className="py-3 px-3">
                      {u.is_active !== false ? (
                        <span className="text-emerald-700 font-semibold">Active</span>
                      ) : (
                        <span className="text-rose-600 font-semibold">Suspended</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {u.role !== "SUPER_ADMIN" && (
                        <button
                          onClick={() => handleToggleUser(u.id || u._id)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                            u.is_active !== false
                              ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                              : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          {u.is_active !== false ? "Deactivate" : "Activate"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Municipal Departments */}
      {activeTab === "departments" && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div>
            <h3 className="font-bold text-base text-slate-900">Registered Municipal Departments</h3>
            <p className="text-xs text-slate-500">
              Departments responsible for receiving and resolving escalated civic problems.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departments.map((dept) => (
              <div key={dept.code} className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {dept.code}
                  </span>
                  <span className="text-[11px] text-slate-400">{dept.contact_email}</span>
                </div>
                <h4 className="font-bold text-sm text-slate-900">{dept.name}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{dept.description}</p>
                <div className="pt-2 flex flex-wrap gap-1">
                  {dept.categories?.map((c) => (
                    <span key={c} className="text-[10px] font-medium bg-white px-2 py-0.5 rounded border border-slate-200">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: System Settings */}
      {activeTab === "settings" && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-6 max-w-2xl">
          <div>
            <h3 className="font-bold text-base text-slate-900">Governance & Detection Configuration</h3>
            <p className="text-xs text-slate-500">
              Configure duplicate detection distance, crowd threshold triggers, and radius rules.
            </p>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
            <div>
              <label className="font-bold block mb-1">
                Duplicate Issue Detection Radius (Meters)
              </label>
              <input
                type="number"
                min="10"
                max="500"
                value={settings.duplicate_radius_meters}
                onChange={(e) => setSettings({ ...settings, duplicate_radius_meters: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
              <span className="text-[11px] text-slate-400 block mt-1">
                Standard: 50 meters. Prevents multiple complaints for the same road spot.
              </span>
            </div>

            <div>
              <label className="font-bold block mb-1">
                Crowd Confirmation Auto-Escalation Threshold
              </label>
              <input
                type="number"
                min="1"
                max="100"
                value={settings.confirmation_threshold}
                onChange={(e) => setSettings({ ...settings, confirmation_threshold: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
              <span className="text-[11px] text-slate-400 block mt-1">
                When an issue hits this confirmation count, admins are immediately alerted.
              </span>
            </div>

            <div>
              <label className="font-bold block mb-1">
                Default Nearby Discovery Radius (Meters)
              </label>
              <input
                type="number"
                min="500"
                max="25000"
                value={settings.nearby_radius_meters}
                onChange={(e) => setSettings({ ...settings, nearby_radius_meters: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>Save Platform Settings</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Official Account Modal */}
      {createUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <form onSubmit={handleCreateUser} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <h3 className="font-bold text-base text-slate-900">Provision Official Account</h3>
            
            <div>
              <label className="font-bold block mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={newUser.full_name}
                onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
                placeholder="Officer Name"
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="font-bold block mb-1">Official Email Address *</label>
              <input
                type="email"
                required
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                placeholder="officer@streetfix.gov"
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="font-bold block mb-1">Role Type *</label>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
              >
                <option value="ADMIN">District Administrator</option>
                <option value="MUNICIPAL_AUTHORITY">Municipal Authority Officer</option>
                <option value="SUPER_ADMIN">Super Administrator</option>
              </select>
            </div>

            {newUser.role === "MUNICIPAL_AUTHORITY" && (
              <div>
                <label className="font-bold block mb-1">Assigned Department</label>
                <select
                  value={newUser.department_id}
                  onChange={(e) => setNewUser({ ...newUser, department_id: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => (
                    <option key={d.id || d._id} value={d.id || d._id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="font-bold block mb-1">Temporary Password</label>
              <input
                type="text"
                required
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateUserModalOpen(false)}
                className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 font-bold bg-blue-600 text-white rounded-xl"
              >
                Create Account
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default SuperAdminDashboard;
