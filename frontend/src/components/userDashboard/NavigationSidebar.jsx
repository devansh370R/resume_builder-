// src/components/NavigationSidebar.jsx
import React from 'react';
import AvatarUpload from '../AvatarUpload';

export default function NavigationSidebar({ 
  user, 
  activeSection, 
  setActiveSection, 
  mobileMenuOpen, 
  setMobileMenuOpen,
  onAvatarChange,
  onLogout 
}) {
  return (
    <aside className={`dashboard-sidebar ${mobileMenuOpen ? 'mobile-active' : ''}`}>
      <div className="profile-section">
        <AvatarUpload 
          currentUser={user} 
          onAvatarChange={onAvatarChange} 
          size={128} 
          showUploadButton 
        />
      </div>

      <div className="sidebar-nav">
        <div className="list-group list-group-flush">
          <button
            type="button"
            className={`list-group-item ${activeSection === "profile" ? "active" : ""}`}
            onClick={() => { setActiveSection("profile"); setMobileMenuOpen(false); }}
          >
            Profile Settings
          </button>

          <button
            type="button"
            className={`list-group-item ${activeSection === "resumes" ? "active" : ""}`}
            onClick={() => { setActiveSection("resumes"); setMobileMenuOpen(false); }}
          >
            My Resumes
          </button>

          <button
            type="button"
            className={`list-group-item ${activeSection === "danger" ? "active" : ""}`}
            onClick={() => { setActiveSection("danger"); setMobileMenuOpen(false); }}
          >
            Danger Zone
          </button>
        </div>
      </div>

      <div className="sidebar-footer">
        <button className="btn btn-outline-secondary w-100" onClick={onLogout}>
          Logout
        </button>
      </div>
    </aside>
  );
}
