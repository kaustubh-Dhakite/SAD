import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If specific roles are required, verify access
  if (allowedRoles && allowedRoles.length > 0) {
    // SUPER_ADMIN has access to everything
    if (user.role === "SUPER_ADMIN") {
      return children;
    }

    if (!allowedRoles.includes(user.role)) {
      // Redirect to user's appropriate default dashboard
      if (user.role === "ADMIN") return <Navigate to="/admin" replace />;
      if (user.role === "MUNICIPAL_AUTHORITY") return <Navigate to="/municipal" replace />;
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
