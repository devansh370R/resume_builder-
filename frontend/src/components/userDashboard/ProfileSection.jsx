// src/components/ProfileSection.jsx
import React, { useState } from 'react';
import { useToaster } from '@/components/resume/components/ui/Toaster';
import api from '@/api';

export default function ProfileSection({ user, onUserUpdate }) {
  const { showToast } = useToaster();
  const [editingUsername, setEditingUsername] = useState(false);
  const [usernameValue, setUsernameValue] = useState(user?.username || '');
  const [usernameSaving, setUsernameSaving] = useState(false);

  const handleSaveUsername = async () => {
    const newUsername = usernameValue.trim();
    if (!newUsername) {
      showToast("Username cannot be empty", { type: "error" });
      return;
    }

    setUsernameSaving(true);
    try {
      const res = await api.put("/user/profile", { username: newUsername });
      onUserUpdate(res.data);
      showToast("Username updated successfully", { type: "success" });
      setEditingUsername(false);
    } catch (err) {
      showToast("Failed to update username", { type: "error" });
    } finally {
      setUsernameSaving(false);
    }
  };

  return (
    <section className="settings-section">
      <h2>Profile Settings</h2>

      {/* Username */}
      <div className="form-group">
        <label className="form-label">Username</label>
        {!editingUsername ? (
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <div className="form-input" style={{ flex: 1, padding: 12 }}>
              {user?.username || "(no username)"}
            </div>
            <button 
              className="btn-primary-action" 
              onClick={() => setEditingUsername(true)}
            >
              Change
            </button>
          </div>
        ) : (
          <div className="input-group">
            <input 
              type="text" 
              value={usernameValue} 
              onChange={e => setUsernameValue(e.target.value)}
              className="form-input"
              disabled={usernameSaving}
            />
            <button 
              className="btn-primary-action" 
              onClick={handleSaveUsername}
              disabled={usernameSaving}
            >
              {usernameSaving ? "Saving..." : "Save"}
            </button>
            <button 
              className="btn btn-secondary" 
              onClick={() => setEditingUsername(false)}
              disabled={usernameSaving}
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Email */}
      <div className="form-group">
        <label className="form-label">Email</label>
        <div className="form-input" style={{ background: "#f9f9f9", color: "#666" }}>
          {user?.email || "(no email)"}
        </div>
        <small style={{ color: "#666" }}>Read only</small>
      </div>
    </section>
  );
}
