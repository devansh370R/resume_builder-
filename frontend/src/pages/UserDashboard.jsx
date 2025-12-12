// src/pages/UserDashboard.jsx - Updated as full page component
import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useToaster } from '../components/resume/components/ui/Toaster';
import NavigationSidebar from "../components/userDashboard/NavigationSidebar";
import ProfileSection from "../components/userDashboard/ProfileSection";
import PasswordSection from "../components/userDashboard/PasswordSection";
import ResumesSection from "../components/userDashboard/ResumesSection";
import DangerZoneSection from "../components/userDashboard/DangerZoneSection";
import DeleteAccountModal from "../components/DeleteAccountModal";
import api from "../api";
import "../components/CSS/UserDashboard.css";

export default function UserDashboard() { // 🔧 REMOVED onClose prop
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToaster();
  
  const [resumes, setResumes] = useState([]);
  const [resumesLoading, setResumesLoading] = useState(true);
  const [activeSection, setActiveSection] = useState("resumes");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmDeleteAccountOpen, setConfirmDeleteAccountOpen] = useState(false);
  const [deleteAccountLoading, setDeleteAccountLoading] = useState(false);

  // Load resumes for UserDashboard
  const loadResumes = async () => {
    setResumesLoading(true);
    try {
      console.log("🔄 UserDashboard loading resumes...");
      const res = await api.get("/resumes");
      
      if (res.data?.success && Array.isArray(res.data.resumes)) {
        console.log("✅ UserDashboard loaded resumes:", res.data.resumes);
        setResumes(res.data.resumes);
      } else if (res.data?.ok && Array.isArray(res.data.resumes)) {
        console.log("✅ UserDashboard loaded resumes (fallback):", res.data.resumes);
        setResumes(res.data.resumes);
      } else {
        console.error("❌ UserDashboard unexpected response:", res.data);
        setResumes([]);
      }
    } catch (err) {
      console.error('UserDashboard load resumes error:', err);
      setResumes([]);
      
      if (err?.response?.status === 401) {
        try { logout(); } catch (e) {}
        navigate("/login");
        return;
      }
      showToast("Failed to load resumes", { type: "error" });
    } finally {
      setResumesLoading(false);
    }
  };

  const deleteResumes = async (ids) => {
    try {
      console.log("🗑️ UserDashboard deleting resumes:", ids);
      await Promise.all(ids.map(id => api.delete(`/resumes/${id}`)));
      await loadResumes();
      showToast("Resume(s) deleted", { type: "success" });
    } catch (err) {
      console.error('UserDashboard delete resumes error:', err);
      
      if (err?.response?.status === 401) {
        try { logout(); } catch (e) {}
        navigate("/login");
        return;
      }
      showToast("Failed to delete resume(s)", { type: "error" });
    }
  };

  useEffect(() => {
    loadResumes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUserUpdate = (updatedUser) => {
    setUser(updatedUser);
    showToast("Profile updated successfully", { type: "success" });
  };

  const handleAvatarChange = (updatedUser) => {
    setUser(updatedUser);
    showToast("Avatar updated successfully", { type: "success" });
  };

  const handleDeleteAccount = async () => {
    setDeleteAccountLoading(true);
    try {
      logout();
      navigate("/login");
      showToast("Account deleted successfully", { type: "success" });
    } catch (err) {
      showToast("Failed to delete account", { type: "error" });
    } finally {
      setDeleteAccountLoading(false);
      setConfirmDeleteAccountOpen(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // 🔧 FULL PAGE LAYOUT - No modal wrapper
  return (
    <div className="container-fluid p-0"> {/* Bootstrap container for full page */}
      <div className="dashboard-wrapper">
        {/* Mobile menu toggle */}
        <button
          className="mobile-menu-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? '×' : '☰'}
        </button>
        
        <div className="dashboard-container">
          <NavigationSidebar
            user={user}
            activeSection={activeSection}
            setActiveSection={setActiveSection}
            mobileMenuOpen={mobileMenuOpen}
            setMobileMenuOpen={setMobileMenuOpen}
            onAvatarChange={handleAvatarChange}
            onLogout={handleLogout}
          />
          
          <main className="dashboard-main">
            <div className="dashboard-content">
              {activeSection === "profile" && (
                <div>
                  <ProfileSection user={user} onUserUpdate={handleUserUpdate} />
                  <PasswordSection user={user} />
                </div>
              )}
              
              {activeSection === "resumes" && (
                <ResumesSection 
                  resumes={resumes} 
                  loading={resumesLoading}
                  onDeleteResume={(id) => deleteResumes([id])}
                  onReload={loadResumes}
                  // 🔧 REMOVED onCloseModal prop since it's now a page
                />
              )}
              
              {activeSection === "danger" && (
                <DangerZoneSection 
                  onDeleteAccount={() => setConfirmDeleteAccountOpen(true)}
                  deleteAccountLoading={deleteAccountLoading}
                />
              )}
            </div>
          </main>
        </div>
        
        <DeleteAccountModal
          isOpen={confirmDeleteAccountOpen}
          loading={deleteAccountLoading}
          onCancel={() => setConfirmDeleteAccountOpen(false)}
          onConfirm={handleDeleteAccount}
        />
      </div>
    </div>
  );
}
