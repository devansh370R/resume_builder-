// frontend/src/components/resume/components/ui/Toaster.jsx
import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import "./Toaster.css";

const ToasterContext = createContext(null);

export function ToasterProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback(
    (message, { id, duration = 3500, type = "default" } = {}) => {
      const toastId = id || Math.random().toString(36).slice(2, 9);
      const newToast = { id: toastId, message, type, duration };
      setToasts((t) => [...t, newToast]);

      // Auto-dismiss timer
      if (duration > 0) {
        setTimeout(() => {
          setToasts((t) => t.filter((x) => x.id !== toastId));
        }, duration);
      }

      return toastId;
    },
    []
  );

  const dismissToast = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  // Defensive check: keep toasts as array
  const toastList = Array.isArray(toasts) ? toasts : [];

  // Portal target fallback if document.body not ready
  const portalTarget = typeof document !== "undefined" ? document.body : null;

  return (
    <ToasterContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {portalTarget &&
        createPortal(
          <div className="custom-toaster-root" aria-live="polite" aria-atomic="true">
            {toastList.map((t) => (
              <div
                key={t.id}
                className={`custom-toast ${
                  t.type === "error"
                    ? "toast-error"
                    : t.type === "success"
                    ? "toast-success"
                    : ""
                }`}
              >
                <div className="toast-message">{t.message}</div>
                <button
                  className="toast-close"
                  onClick={() => dismissToast(t.id)}
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>,
          portalTarget
        )}
    </ToasterContext.Provider>
  );
}

export function useToaster() {
  const ctx = useContext(ToasterContext);
  if (!ctx) throw new Error("useToaster must be used within ToasterProvider");
  return ctx;
}

export default function Toaster() {
  // This component is unused because ToasterProvider handles render
  return null;
}
