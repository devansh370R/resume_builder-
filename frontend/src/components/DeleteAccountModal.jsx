import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";

export default function DeleteAccountModal({
  isOpen,
  loading,
  onCancel,
  onConfirm
}) {
  const [confirmationText, setConfirmationText] = useState("");
  const [error, setError] = useState("");
  const containerRef = useRef(null);

  // Define all styles as JavaScript objects
  const styles = {
    overlay: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10000
    },
    modal: {
      background: '#fff',
      borderRadius: '12px',
      padding: '20px',
      width: '100%',
      maxWidth: '420px',
      maxHeight: '90vh',
      overflowY: 'auto',
      boxShadow: '0 20px 60px rgba(2,6,23,0.2)',
      margin: '20px',
      zIndex: 10001
    },
    modalHeader: {
      borderBottom: '1px solid #eef2f7',
      paddingBottom: '12px',
      marginBottom: '16px'
    },
    modalTitle: {
      margin: 0,
      fontSize: '1.2rem',
      fontWeight: 700,
      color: '#c53030'
    },
    modalBody: {
      marginBottom: '16px'
    },
    modalInput: {
      width: '100%',
      padding: '10px 12px',
      borderRadius: '8px',
      border: '1px solid #e2e8f0',
      fontSize: '1rem',
      marginTop: '8px'
    },
    errorMessage: {
      color: '#f56565',
      fontSize: '0.9rem',
      marginTop: '8px'
    },
    modalFooter: {
      display: 'flex',
      justifyContent: 'flex-end',
      gap: '10px',
      paddingTop: '16px',
      borderTop: '1px solid #f1f5f9'
    },
    button: {
      border: 'none',
      cursor: 'pointer',
      borderRadius: '8px',
      padding: '10px 16px',
      fontWeight: 600
    },
    cancelButton: {
      background: '#e2e8f0',
      color: '#4a5568'
    },
    confirmButton: {
      background: '#e53e3e',
      color: 'white'
    },
    disabledButton: {
      opacity: 0.7,
      cursor: 'not-allowed'
    }
  };

  useEffect(() => {
    if (typeof document !== "undefined" && !containerRef.current) {
      const el = document.createElement("div");
      el.className = "react-modal-portal";
      containerRef.current = el;
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof document === "undefined") return;

    if (isOpen) {
      document.body.appendChild(el);
      document.body.style.overflow = "hidden";
    }

    return () => {
      if (el && el.parentNode === document.body) {
        document.body.removeChild(el);
      }
      document.body.style.overflow = "auto";
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setConfirmationText("");
      setError("");
    }
  }, [isOpen]);

  const handleConfirm = () => {
    if (confirmationText.trim().toUpperCase() !== "DELETE") {
      setError('Please type "DELETE" to confirm deletion');
      return;
    }
    
    setError("");
    onConfirm();
  };

  if (!isOpen) return null;

  const modalContent = (
    <div className="container-fluid" style={styles.overlay} onClick={onCancel}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h3 style={styles.modalTitle}>Delete Account?</h3>
        </div>
        <div style={styles.modalBody}>
          <p>This action cannot be undone. All your data will be lost.</p>
          <p>Type <strong>"DELETE"</strong> to confirm:</p>
          
          <input
            type="text"
            style={styles.modalInput}
            value={confirmationText}
            onChange={(e) => {
              setConfirmationText(e.target.value);
              setError("");
            }}
            placeholder="Type DELETE to confirm"
            disabled={loading}
          />
          
          {error && <p style={styles.errorMessage}>{error}</p>}
        </div>
        <div style={styles.modalFooter}>
          <button 
            style={{
              ...styles.button,
              ...styles.cancelButton,
              ...(loading ? styles.disabledButton : {})
            }}
            onClick={onCancel} 
            disabled={loading}
          >
            Cancel
          </button>
          <button 
            style={{
              ...styles.button,
              ...styles.confirmButton,
              ...(loading || confirmationText.trim().toUpperCase() !== "DELETE" 
                ? styles.disabledButton 
                : {})
            }}
            onClick={handleConfirm} 
            disabled={loading || confirmationText.trim().toUpperCase() !== "DELETE"}
          >
            {loading ? "Deleting..." : "Delete Account"}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, containerRef.current);
}
