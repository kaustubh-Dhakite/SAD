import axios from "axios";

const API_BASE = "/api";

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor: attach JWT token if present
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("streetfix_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 unauth
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token invalid or expired
      if (localStorage.getItem("streetfix_token")) {
        localStorage.removeItem("streetfix_token");
        localStorage.removeItem("streetfix_user");
        window.location.href = "/login?expired=true";
      }
    }
    return Promise.reject(error);
  }
);

// API methods
export const authService = {
  login: (credentials) => api.post("/auth/login", credentials),
  register: (userData) => api.post("/auth/register", userData),
  getMe: () => api.get("/auth/me"),
  updateProfile: (profileData) => api.put("/auth/profile", profileData),
};

export const issueService = {
  getIssues: (params) => api.get("/issues", { params }),
  getIssueDetail: (id) => api.get(`/issues/${id}`),
  checkDuplicate: (data) => api.post("/issues/check-duplicate", data),
  createIssue: (formData) => {
    return api.post("/issues", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  getNearbyIssues: (lat, lng, radius) =>
    api.get("/issues/nearby", { params: { latitude: lat, longitude: lng, radius } }),
  getMyReports: () => api.get("/issues/my-reports"),
  reopenIssue: (id, reason) => api.post(`/issues/${id}/reopen`, { reason }),
};

export const confirmationService = {
  confirmIssue: (issueId) => api.post(`/issues/${issueId}/confirm`),
  unconfirmIssue: (issueId) => api.delete(`/issues/${issueId}/confirm`),
  getMyConfirmations: () => api.get("/issues/my-confirmations"),
};

export const adminService = {
  getDashboard: () => api.get("/admin/dashboard"),
  getIssues: (params) => api.get("/admin/issues", { params }),
  verifyIssue: (issueId, remarks) => api.put(`/admin/issues/${issueId}/verify`, { remarks }),
  rejectIssue: (issueId, reason) => api.put(`/admin/issues/${issueId}/reject`, { reason }),
  escalateIssue: (issueId, data) => api.post(`/admin/issues/${issueId}/escalate`, data),
  getUsers: (params) => api.get("/admin/users", { params }),
  getAuditLogs: (params) => api.get("/admin/audit-logs", { params }),
};

export const municipalService = {
  getDashboard: () => api.get("/municipal/dashboard"),
  getComplaints: (params) => api.get("/municipal/complaints", { params }),
  acknowledgeComplaint: (issueId, remarks) =>
    api.put(`/municipal/complaints/${issueId}/acknowledge`, { remarks }),
  assignComplaint: (issueId, data) =>
    api.put(`/municipal/complaints/${issueId}/assign`, data),
  updateProgress: (issueId, remarks) =>
    api.put(`/municipal/complaints/${issueId}/progress`, { remarks }),
  resolveComplaint: (issueId, formData) =>
    api.put(`/municipal/complaints/${issueId}/resolve`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
};

export const superAdminService = {
  getOverview: () => api.get("/super-admin/overview"),
  createOfficialUser: (userData) => api.post("/super-admin/users", userData),
  toggleUserStatus: (userId) => api.put(`/super-admin/users/${userId}/toggle-status`),
  updateSettings: (settingsData) => api.put("/super-admin/settings", settingsData),
};

export const departmentService = {
  getDepartments: () => api.get("/departments"),
  createDepartment: (deptData) => api.post("/departments", deptData),
};

export const notificationService = {
  getNotifications: (limit = 40) => api.get("/notifications", { params: { limit } }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put("/notifications/read-all"),
};

export const analyticsService = {
  getOverview: () => api.get("/analytics/overview"),
  getCategories: () => api.get("/analytics/categories"),
  getMonthly: () => api.get("/analytics/monthly"),
  getLocalities: () => api.get("/analytics/localities"),
};

export default api;
