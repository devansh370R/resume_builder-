import React, { useEffect, useContext } from "react";
import { Link, useParams } from "react-router-dom";
import { Home } from "lucide-react";
import { ResumeInfoContext } from "@/contexts/ResumeInfoContext";
import FormSection from "@/components/resume/components/FormSection";
import ResumePreview from "@/components/resume/components/ResumePreview";
import ThemeColor from "@/components/resume/components/ThemeColor";
import "@/components/resume/[resumeId]/edit/EditResume.css";

export default function Index() {
  const { resumeId } = useParams();
  const { loadResume, isLoading, error } = useContext(ResumeInfoContext);

  useEffect(() => {
    if (resumeId) loadResume(resumeId);
  }, [resumeId, loadResume]);

  if (isLoading) return <div className="p-4 text-center">Loading resume…</div>;
  if (error) return <div className="p-4 text-center text-danger">Error: {error}</div>;

  return (
    <div className="resume-grid">
      {/* Left - Editor */}
      <div className="resume-form">
        <h2 className="form-title mb-1">Edit Resume</h2>
        <p className="form-sub mb-3">Customize your resume details</p>

        {/* Top actions */}
        <div className="d-flex align-items-center gap-2 mb-4">
          <Link
            to="/dashboard"
            className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center"
            aria-label="Back to Dashboard"
            title="Dashboard"
          >
            <Home size={16} className="me-2" />
            Home
          </Link>
          <ThemeColor className="btn btn-outline-dark btn-sm" />
        </div>

        {/* Form section */}
        <FormSection showTopBar={false} />
      </div>

      {/* Right - Preview */}
      <div className="resume-preview">
        <div className="preview-header">
          <h2 className="form-title">Preview</h2>
          <p className="form-sub">See how your resume will look</p>
        </div>
        <ResumePreview />
      </div>
    </div>
  );
}
