// File: App.jsx - COMPLETE with Hero on Maintenance Page
import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Hero from './Hero/Hero';
import Dashboard from "./pages/Dashboard";
import UserDashboard from "./pages/UserDashboard";
import EditResume from "./components/resume/[resumeId]/edit/index";
import Export from "./pages/Export";
import Header from "./components/Header/Header";
import AdminPanel from "./pages/AdminPanel";
import Maintenance from "./pages/Maintenance";
import { loadTokensFromStorage, setAuthToken } from "./api";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ToasterProvider } from "./components/resume/components/ui/Toaster";
import { ResumeInfoProvider } from "./contexts/ResumeInfoContext";
import api from "./api";
import "./index.css";
import "bootstrap/dist/css/bootstrap.min.css";

// Initialize tokens
const _initialTokens = loadTokensFromStorage();
if (_initialTokens?.access_token) {
  setAuthToken(_initialTokens.access_token);
}

// ==================================================================================
// MAINTENANCE MODE WRAPPER
// ==================================================================================
function MaintenanceModeWrapper({ children }) {
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const { isAdmin, user } = useAuth();

  useEffect(() => {
    checkMaintenanceMode();
  }, []);

  const checkMaintenanceMode = async () => {
    try {
      const { data } = await api.get('/admin/settings/maintenance');
      setMaintenanceMode(data.maintenanceMode || false);
    } catch (err) {
      console.error('Error checking maintenance mode:', err);
      setMaintenanceMode(false);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-content">
          <div className="lds-ripple text-primary">
            <div></div>
            <div></div>
          </div>
          <div className="loading-text">Loading...</div>
        </div>
      </div>
    );
  }

  // Allow admins to bypass maintenance mode
  const hasAdminAccess = isAdmin || 
                        user?.role === 'admin' || 
                        user?.is_admin === true ||
                        user?.email === 'admin@123.com';

  if (maintenanceMode && !hasAdminAccess) {
    // Show maintenance page WITH Hero background
    return (
      <div className="app-layout">
        <Hero />
        <main className="main-content">
          <Maintenance />
        </main>
      </div>
    );
  }

  return children;
}

// ==================================================================================
// PROTECTED ROUTE COMPONENT
// ==================================================================================
function PrivateRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading || isAuthenticated === null) {
    return (
      <div className="loading-container">
        <div className="loading-content">
          <div className="lds-ripple text-primary">
            <div></div>
            <div></div>
          </div>
          <div className="loading-text">Checking session...</div>
        </div>
      </div>
    );
  }

  return isAuthenticated ? (
    <MaintenanceModeWrapper>
      <Outlet />
    </MaintenanceModeWrapper>
  ) : <Navigate to="/login" replace />;
}

// ==================================================================================
// ADMIN ROUTE PROTECTION
// ==================================================================================
function AdminRoute() {
  const { isAuthenticated, isLoading, user, isAdmin } = useAuth();
  
  if (isLoading || isAuthenticated === null) {
    return (
      <div className="loading-container">
        <div className="loading-content">
          <div className="lds-ripple text-primary">
            <div></div>
            <div></div>
          </div>
          <div className="loading-text">Checking admin access...</div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Check admin privileges
  const hasAdminAccess = isAdmin || 
                        user?.role === 'admin' || 
                        user?.is_admin === true ||
                        user?.email === 'admin@123.com';

  if (!hasAdminAccess) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="text-center">
          <h3 className="text-danger mb-3">🚫 Access Denied</h3>
          <p className="text-muted mb-4">You don't have administrator privileges.</p>
          <button 
            className="btn btn-primary"
            onClick={() => window.location.href = '/dashboard'}
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return <Outlet />;
}

// ==================================================================================
// LAYOUT COMPONENTS
// ==================================================================================
function LayoutWithHeroAndHeader() {
  return (
    <div className="app-layout">
      <Hero />
      <Header />
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

function LayoutWithHeroNoHeader() {
  return (
    <div className="app-layout">
      <Hero />
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

function AdminLayout() {
  return (
    <div className="admin-layout">
      <main className="admin-main-content">
        <Outlet />
      </main>
    </div>
  );
}

// ==================================================================================
// MAIN APP COMPONENT
// ==================================================================================
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ResumeInfoProvider>
          <ToasterProvider>
            <Routes>
              {/* PUBLIC ROUTES - Always accessible */}
              <Route element={<LayoutWithHeroNoHeader />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
              </Route>

              {/* PRIVATE ROUTES - Maintenance mode applies */}
              <Route element={<PrivateRoute />}>
                <Route element={<LayoutWithHeroAndHeader />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/user-dashboard" element={<UserDashboard />} />
                  <Route path="/my-resume/:id/view" element={<Export />} />
                  <Route path="/resume/:resumeId/edit" element={<EditResume />} />
                </Route>
              </Route>

              {/* ADMIN ROUTES - Bypass maintenance mode */}
              <Route element={<AdminRoute />}>
                <Route element={<AdminLayout />}>
                  <Route path="/admin-panel" element={<AdminPanel />} />
                </Route>
              </Route>

              {/* DEFAULT ROUTES */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </ToasterProvider>
        </ResumeInfoProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
