import React, { useContext, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Palette } from "lucide-react";
import { ResumeInfoContext } from "@/contexts/ResumeInfoContext";
import { useToaster } from "@/components/resume/components/ui/Toaster";
import api from "@/api";
import "@/components/resume/components/ui/ThemeColor.css";

const COLORS = [
  "#FF5733", "#33FF57", "#3357FF", "#FF33A1", "#A133FF",
  "#33FFA1", "#FF7133", "#71FF33", "#7133FF", "#FF3371",
  "#33FF71", "#3371FF", "#A1FF33", "#33A1FF", "#FF5733",
  "#5733FF", "#33FF5A", "#5A33FF", "#FF335A", "#335AFF",
];

export default function ThemeColor({ className = "btn btn-outline-dark btn-sm", buttonText = "Theme" }) {
  const { resumeId } = useParams();
  const { resumeInfo, setResumeInfo } = useContext(ResumeInfoContext);
  const { showToast } = useToaster();

  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState(resumeInfo?.themeColor || "");

  const wrapRef = useRef(null);
  const btnId = "theme-color-btn";
  const menuId = "theme-color-menu";

  // Keep local selected in sync if resumeInfo changes elsewhere
  useEffect(() => {
    if (resumeInfo?.themeColor && resumeInfo.themeColor !== selected) {
      setSelected(resumeInfo.themeColor);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeInfo?.themeColor]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleOutside(e) {
      if (!open) return;
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  async function handleSelect(color) {
    if (saving) return;
    setSelected(color);
    setResumeInfo({ ...resumeInfo, themeColor: color });
    setOpen(false);

    try {
      setSaving(true);
      await api.put(`/resumes/${resumeId}`, { data: { themeColor: color } });
      showToast("Theme color updated", { type: "success" });
    } catch (err) {
      // Revert on failure
      setSelected(resumeInfo?.themeColor || "");
      setResumeInfo({ ...resumeInfo });
      showToast("Unable to save color", { type: "error" });
      // eslint-disable-next-line no-console
      console.error("Failed to update theme color", err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="position-relative d-inline-block" ref={wrapRef}>
      {/* Trigger button */}
      <button
        id={btnId}
        type="button"
        className={`${className} d-inline-flex align-items-center`}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        disabled={saving}
        title="Select theme color"
      >
        <Palette size={16} className="me-2" />
        {buttonText}
      </button>

      {/* Dropdown palette */}
      {open && (
        <div
          id={menuId}
          className="dropdown-menu show p-3 shadow theme-popover"
          aria-labelledby={btnId}
          role="menu"
        >
          <div className="d-flex justify-content-between align-items-center mb-2">
            <strong className="small m-0">Select Theme Color</strong>
            {saving && (
              <span className="spinner-border spinner-border-sm text-secondary" role="status" aria-hidden="true" />
            )}
          </div>

          <div className="color-grid">
            {COLORS.map((col) => {
              const isSelected = selected === col;
              return (
                <button
                  key={col}
                  type="button"
                  className={`swatch ${isSelected ? "swatch-selected" : ""}`}
                  style={{ backgroundColor: col }}
                  onClick={() => handleSelect(col)}
                  title={col}
                  aria-label={`Choose ${col}`}
                  disabled={saving}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
