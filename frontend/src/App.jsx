import React from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";

// Common
import Navbar from "./components/common/Navbar";
import Sidebar from "./components/common/Sidebar";
import Footer from "./components/common/Footer";
import ProtectedRoute from "./components/common/ProtectedRoute";

// Pages
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import ExploreMapPage from "./pages/ExploreMapPage";
import NotificationsPage from "./pages/NotificationsPage";
import ProfilePage from "./pages/ProfilePage";

// Issues
import IssueDetailPage from "./pages/issues/IssueDetailPage";

// Resident
import ResidentDashboard from "./pages/resident/ResidentDashboard";
import ReportIssuePage from "./pages/resident/ReportIssuePage";
import MyReportsPage from "./pages/resident/MyReportsPage";
import NearbyIssuesPage from "./pages/resident/NearbyIssuesPage";
import ConfirmedIssuesPage from "./pages/resident/ConfirmedIssuesPage";

// Admin & Municipal & Super Admin
import AdminDashboard from "./pages/admin/AdminDashboard";
import MunicipalDashboard from "./pages/municipal/MunicipalDashboard";
import SuperAdminDashboard from "./pages/superadmin/SuperAdminDashboard";

const Layout = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  // Determine if current route should display sidebar
  const dashboardRoutes = [
    "/dashboard",
    "/report",
    "/my-reports",
    "/nearby",
    "/my-confirmations",
    "/admin",
    "/municipal",
    "/super-admin",
    "/notifications",
    "/profile",
  ];

  const showSidebar =
    isAuthenticated &&
    dashboardRoutes.some((route) => location.pathname.startsWith(route));

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      <Navbar />
      
      {showSidebar ? (
        <div className="flex-1 flex max-w-7xl w-full mx-auto">
          <Sidebar />
          <main className="flex-1 min-w-0 bg-slate-50/50 pb-12">
            {children}
          </main>
        </div>
      ) : (
        <main className="flex-1">
          {children}
        </main>
      )}

      {!showSidebar && <Footer />}
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <Layout>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/explore" element={<ExploreMapPage />} />
              <Route path="/issues/:id" element={<IssueDetailPage />} />

              {/* Protected Resident Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["RESIDENT", "ADMIN", "SUPER_ADMIN"]}>
                    <ResidentDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/report"
                element={
                  <ProtectedRoute allowedRoles={["RESIDENT", "ADMIN", "SUPER_ADMIN"]}>
                    <ReportIssuePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-reports"
                element={
                  <ProtectedRoute allowedRoles={["RESIDENT", "ADMIN", "SUPER_ADMIN"]}>
                    <MyReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/nearby"
                element={
                  <ProtectedRoute allowedRoles={["RESIDENT", "ADMIN", "SUPER_ADMIN"]}>
                    <NearbyIssuesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-confirmations"
                element={
                  <ProtectedRoute allowedRoles={["RESIDENT", "ADMIN", "SUPER_ADMIN"]}>
                    <ConfirmedIssuesPage />
                  </ProtectedRoute>
                }
              />

              {/* Protected Admin Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={["ADMIN", "SUPER_ADMIN"]}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/issues"
                element={
                  <ProtectedRoute allowedRoles={["ADMIN", "SUPER_ADMIN"]}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={["ADMIN", "SUPER_ADMIN"]}>
                    <SuperAdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/departments"
                element={
                  <ProtectedRoute allowedRoles={["ADMIN", "SUPER_ADMIN"]}>
                    <SuperAdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/audit-logs"
                element={
                  <ProtectedRoute allowedRoles={["ADMIN", "SUPER_ADMIN"]}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Protected Municipal Routes */}
              <Route
                path="/municipal"
                element={
                  <ProtectedRoute allowedRoles={["MUNICIPAL_AUTHORITY", "ADMIN", "SUPER_ADMIN"]}>
                    <MunicipalDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/municipal/complaints"
                element={
                  <ProtectedRoute allowedRoles={["MUNICIPAL_AUTHORITY", "ADMIN", "SUPER_ADMIN"]}>
                    <MunicipalDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Protected Super Admin Routes */}
              <Route
                path="/super-admin"
                element={
                  <ProtectedRoute allowedRoles={["SUPER_ADMIN"]}>
                    <SuperAdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/super-admin/users"
                element={
                  <ProtectedRoute allowedRoles={["SUPER_ADMIN"]}>
                    <SuperAdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/super-admin/settings"
                element={
                  <ProtectedRoute allowedRoles={["SUPER_ADMIN"]}>
                    <SuperAdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Universal Protected Routes */}
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute>
                    <NotificationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<LandingPage />} />
            </Routes>
          </Layout>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
