// src/components/PasswordSection.jsx
import React, { useState } from 'react';
import { useToaster } from '@/components/resume/components/ui/Toaster';
import api from '@/api';

export default function PasswordSection({ user }) {
  const { showToast } = useToaster();
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordValue, setPasswordValue] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);

  const handleSavePassword = async () => {
    if (!passwordValue) {
      showToast("Enter a new password", { type: "error" });
      return;
    }
    if (passwordValue.length < 6) {
      showToast("Password must be at least 6 characters", { type: "error" });
      return;
    }
    if (passwordValue !== passwordConfirm) {
      showToast("Passwords do not match", { type: "error" });
      return;
    }

    setPasswordSaving(true);
    try {
      await api.put("/auth/update-password", { password: passwordValue });
      showToast("Password updated successfully", { type: "success" });
      setChangingPassword(false);
      setPasswordValue("");
      setPasswordConfirm("");
    } catch (err) {
      showToast("Failed to update password", { type: "error" });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!user?.email) {
      showToast("No email on record", { type: "error" });
      return;
    }
    try {
      await api.post("/auth/forgot-password", { email: user.email });
      showToast("Password reset instructions sent", { type: "success" });
    } catch (err) {
      showToast("Failed to send reset email", { type: "error" });
    }
  };

  return (
    <div className="form-group">
      <label className="form-label">Password</label>
      {!changingPassword ? (
        <div style={{ display: "flex", gap: 8 }}>
          <button 
            className="btn-primary-action" 
            onClick={() => setChangingPassword(true)}
          >
            Change Password
          </button>
          <button 
            className="btn btn-secondary" 
            onClick={handleForgotPassword}
          >
            Forgot Password
          </button>
        </div>
      ) : (
        <div className="input-group">
          <input 
            type="password" 
            placeholder="New password (min 6 chars)" 
            value={passwordValue}
            onChange={e => setPasswordValue(e.target.value)}
            className="form-input"
            disabled={passwordSaving}
          />
          <input 
            type="password" 
            placeholder="Confirm password" 
            value={passwordConfirm}
            onChange={e => setPasswordConfirm(e.target.value)}
            className="form-input"
            disabled={passwordSaving}
          />
          <button 
            className="btn-primary-action" 
            onClick={handleSavePassword}
            disabled={passwordSaving}
          >
            {passwordSaving ? "Updating..." : "Save"}
          </button>
          <button 
            className="btn btn-secondary" 
            onClick={() => setChangingPassword(false)}
            disabled={passwordSaving}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
