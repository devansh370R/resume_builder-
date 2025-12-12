// src/components/AvatarUpload.jsx
import React, { useState, useRef, useEffect } from "react";
import api from "../api";
import defaultAvatar from "../assets/avtar.jpg";
import { useToaster } from '../components/resume/components/ui/Toaster';

export default function AvatarUpload({ 
  currentUser, 
  onAvatarChange, 
  size = 128,
  showUploadButton = true 
}) {
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const previewUrlRef = useRef(null);
  const { showToast } = useToaster();

  // Update preview when currentUser changes
  useEffect(() => {
    const avatarSrc = currentUser?.avatar || defaultAvatar;
    setAvatarPreview(avatarSrc);
    console.log("Avatar src set:", avatarSrc);
  }, [currentUser?.avatar]);

  const handleAvatarSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please select an image file", { type: "error" });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast("Please select an image smaller than 10MB", { type: "error" });
      return;
    }

    // Clean up previous preview URL
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    // Create new preview URL
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setAvatarPreview(url);
    setAvatarFile(file);
    showToast("Image selected, click upload to save", { type: "info" });
  };

  const handleAvatarUpload = async () => {
    if (!avatarFile) {
      showToast("Please select an image first", { type: "warning" });
      return;
    }

    setAvatarLoading(true);
    try {
      const fd = new FormData();
      fd.append("avatar", avatarFile);

      const response = await api.post("/user/avatar", fd);

      const newAvatarUrl = response.data.url; // e.g., "/assets/abc123.jpg"
      const updatedUser = response.data.user;

      console.log("Avatar updated to:", newAvatarUrl);

      // Update preview with new URL
      setAvatarPreview(newAvatarUrl);
      
      // Notify parent component of user change
      if (onAvatarChange) {
        onAvatarChange(updatedUser);
      }

      // Clean up
      setAvatarFile(null);
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }

      showToast("Profile picture uploaded successfully!", { type: "success" });
    } catch (err) {
      console.error("Avatar upload failed:", err);
      const errorMessage = err?.response?.data?.error || err?.message || "Failed to upload avatar";
      showToast(errorMessage, { type: "error" });
    } finally {
      setAvatarLoading(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  return (
    <div className="avatar-upload-component">
      <div className="avatar-container">
        <img
          src={avatarPreview || defaultAvatar}
          alt="Profile"
          className="dashboard-avatar"
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            objectFit: 'cover'
          }}
          onError={(e) => {
            console.error("Failed to load avatar at:", e.target.src);
            e.target.onerror = null; // Prevent infinite loop
            e.target.src = defaultAvatar;
          }}
        />
        
        <label className="avatar-upload-label">
          <input
            type="file"
            accept="image/*"
            onChange={handleAvatarSelect}
            className="avatar-input"
            aria-label="Upload profile picture"
          />
          <span className="upload-text">Choose Picture</span>
        </label>
      </div>

      {showUploadButton && (
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <button
            className={`btn btn-primary ${avatarFile ? "btn-ready" : "btn-disabled"}`}
            onClick={handleAvatarUpload}
            disabled={!avatarFile || avatarLoading}
          >
            {avatarLoading ? "Uploading..." : "Upload Profile Picture"}
          </button>
        </div>
      )}
    </div>
  );
}
