// src/components/Header.jsx - Fixed Avatar Display
import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import defaultAvatar from '../../assets/avtar.jpg';

function getAvatarSrc(ctxUser, defaultImg) {
  if (!ctxUser) return defaultImg;

  const candidate =
    ctxUser.avatar ?? ctxUser.profilePicture ?? ctxUser.picture ?? ctxUser.image;

  if (!candidate) return defaultImg;
  
  // Handle default avatar case
  if (candidate === 'avtar.jpg') return defaultImg;

  if (typeof candidate === "string") {
    const s = candidate.trim();
    if (!s) return defaultImg;
    
    // If it's a relative path from backend, convert to full URL
    if (s.startsWith('/api/auth/uploads/')) {
      return `http://localhost:5001${s}`; // Update port if different
    }
    
    return s;
  }

  if (typeof candidate === "object") {
    if (typeof candidate.url === "string" && candidate.url.trim()) return candidate.url;
    if (typeof candidate.path === "string" && candidate.path.trim()) return candidate.path;
    if (typeof candidate.data === "string" && candidate.data.startsWith("data:")) return candidate.data;
  }

  return defaultImg;
}

// 🚀 NEW: Generate user initials for fallback
function getUserInitials(user) {
  if (!user) return '?';
  
  if (user.username) {
    const names = user.username.split(/[s._-]+/);
    if (names.length >= 2) {
      return (names[0][0] + names[1][0]).toUpperCase();
    }
    return user.username.substring(0, 2).toUpperCase();
  }
  
  if (user.email) {
    const emailPrefix = user.email.split('@')[0];
    if (emailPrefix.length >= 2) {
      return emailPrefix.substring(0, 2).toUpperCase();
    }
  }
  
  return '?';
}

export default function Header() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [imageError, setImageError] = useState(false);

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'Your Resumes';
    if (path === '/user-dashboard') return 'User Dashboard';
    if (path.includes('/resume/') && path.includes('/edit')) return 'Edit Resume';
    if (path.includes('/my-resume/') && path.includes('/view')) return 'Resume Preview';
    return 'Dashboard';
  };

  const avatarSrc = getAvatarSrc(user, defaultAvatar);
  const userInitials = getUserInitials(user);

  // Handle avatar click to navigate to UserDashboard page
  const handleAvatarClick = () => {
    console.log("🟢 Avatar clicked on page:", location.pathname);
    navigate('/user-dashboard');
  };

  // Handle image load error
  const handleImageError = () => {
    console.log("❌ Avatar image failed to load:", avatarSrc);
    setImageError(true);
  };

  // Reset image error when avatar changes
  React.useEffect(() => {
    setImageError(false);
  }, [avatarSrc]);

  // 🚀 IMPROVED: Avatar styles for consistent circular shape
  const avatarStyles = {
    width: 40,
    height: 40,
    cursor: "pointer",
    objectFit: "cover",
    objectPosition: "center",
    border: location.pathname === '/user-dashboard' ? '2px solid #0d6efd' : '2px solid #e9ecef',
    transition: 'all 0.2s ease-in-out',
    backgroundColor: '#f8f9fa',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '14px',
    fontWeight: '600',
    color: '#495057'
  };

  return (
    <div className="bg-white shadow-sm border-bottom">
      <div className="container py-3">
        <div className="d-flex justify-content-between align-items-center">
          {/* Logo/Brand */}
          <div className="d-flex align-items-center">
            <button 
              className="btn btn-link text-decoration-none p-0 me-3"
              onClick={() => navigate('/dashboard')}
              style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#0d6efd' }}
            >
              Resume Builder
            </button>
          </div>

          {/* Page Title */}
          <h4 className="text-primary m-0 flex-grow-1 text-center">
            {getPageTitle()}
          </h4>
          
          {/* 🚀 IMPROVED: User Avatar with Fallback */}
          {isAuthenticated && (
            <div className="position-relative">
              {!imageError && avatarSrc ? (
                <img
                  src={avatarSrc}
                  className="rounded-circle shadow-sm user-avatar-header"
                  alt="Profile"
                  title="Open user dashboard"
                  style={avatarStyles}
                  onClick={handleAvatarClick}
                  onError={handleImageError}
                  onLoad={() => console.log("✅ Avatar loaded successfully:", avatarSrc)}
                />
              ) : (
                // Fallback to initials when image fails or no avatar
                <div
                  className="rounded-circle shadow-sm user-avatar-header d-flex align-items-center justify-content-center"
                  title="Open user dashboard"
                  style={{
                    ...avatarStyles,
                    backgroundColor: '#007bff',
                    color: 'white',
                    fontSize: '14px',
                    fontWeight: 'bold'
                  }}
                  onClick={handleAvatarClick}
                >
                  {userInitials}
                </div>
              )}
              
              {/* Active state indicator */}
              {location.pathname === '/user-dashboard' && (
                <div 
                  className="position-absolute top-0 end-0 bg-primary rounded-circle"
                  style={{ 
                    width: '12px', 
                    height: '12px', 
                    transform: 'translate(25%, -25%)',
                    border: '2px solid white'
                  }}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}