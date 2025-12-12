// src/components/DangerZoneSection.jsx
import React from 'react';

export default function DangerZoneSection({ onDeleteAccount, deleteAccountLoading }) {
  return (
    <section className="danger-section">
      <h2 className="danger-text">Danger Zone</h2>
      <p>Permanently delete your account and all associated data.</p>
      <button 
        className="btn btn-danger" 
        onClick={onDeleteAccount}
        disabled={deleteAccountLoading}
      >
        {deleteAccountLoading ? "Deleting..." : "Delete My Account"}
      </button>
    </section>
  );
}
