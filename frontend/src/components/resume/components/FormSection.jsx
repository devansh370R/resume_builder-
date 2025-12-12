import React, { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Home } from "lucide-react";
import { useToaster } from "@/components/resume/components/ui/Toaster";

import PersonalDetail from "./forms/PersonalDetail";
import Summery from "./forms/Summery";
import Experience from "./forms/Experience";
import Education from "./forms/Education";
import Skills from "./forms/Skills";
import ThemeColor from "./ThemeColor";

function FormSection({ showTopBar = false }) {
  const [activeFormIndex, setActiveFormIndex] = useState(1);
  const [enableNext, setEnableNext] = useState(true);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const { resumeId } = useParams();
  const { showToast } = useToaster();

  // Reset next-enabled per step. Default true; child can override to false until valid.
  useEffect(() => {
    setEnableNext(true);
  }, [activeFormIndex]);

  const nextStep = async () => {
    if (!enableNext || isAdvancing) {
      if (!enableNext) {
        showToast("Please complete the current step before continuing", { type: "error" });
      }
      return;
    }
    setIsAdvancing(true);
    const next = activeFormIndex + 1;
    setActiveFormIndex(next);
    if (next <= 5) showToast(`Moved to step ${next} of 5`, { type: "success" });
    if (next === 6) showToast("All steps completed. Redirecting to preview…", { type: "success" });
    // Tiny delay so spinner is visible; optional
    setTimeout(() => setIsAdvancing(false), 120);
  };

  const prevStep = () => {
    if (activeFormIndex <= 1) return;
    const prev = activeFormIndex - 1;
    setActiveFormIndex(prev);
    showToast(`Returned to step ${prev} of 5`, { type: "success" });
  };

  return (
    <div className="form-section-inner">
      {/* Optional compact top bar; hidden by default because page header provides actions */}
      {showTopBar && (
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div className="d-flex align-items-center gap-2">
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

          <div className="d-flex gap-2">
            {activeFormIndex > 1 && (
              <button
                type="button"
                onClick={prevStep}
                className="btn btn-outline-secondary d-inline-flex align-items-center"
                aria-label="Previous step"
                title="Previous"
              >
                <ArrowLeft size={16} className="me-1" />
                Previous
              </button>
            )}
            <button
              type="button"
              disabled={!enableNext || isAdvancing}
              onClick={nextStep}
              className="btn btn-primary d-inline-flex align-items-center"
              aria-label="Next step"
              title={enableNext ? "Next" : "Complete this step to continue"}
            >
              {isAdvancing && (
                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
              )}
              Next
              <ArrowRight size={16} className="ms-2" />
            </button>
          </div>
        </div>
      )}

      {/* Step content */}
      {activeFormIndex === 1 ? (
        <PersonalDetail enabledNext={setEnableNext} />
      ) : activeFormIndex === 2 ? (
        <Summery enabledNext={setEnableNext} />
      ) : activeFormIndex === 3 ? (
        <Experience />
      ) : activeFormIndex === 4 ? (
        <Education />
      ) : activeFormIndex === 5 ? (
        <Skills />
      ) : activeFormIndex === 6 ? (
        <Navigate to={`/my-resume/${resumeId}/view`} replace />
      ) : null}

      {/* Bottom action bar — full-width Bootstrap buttons */}
      <div className="mt-4">
        <div className="d-grid gap-2">
          <button
            type="button"
            onClick={prevStep}
            className="btn btn-outline-secondary w-100 d-flex align-items-center justify-content-center"
            disabled={activeFormIndex <= 1}
          >
            <ArrowLeft size={16} className="me-2" />
            Previous
          </button>

          <button
            type="button"
            disabled={!enableNext || isAdvancing}
            onClick={nextStep}
            className="btn btn-primary w-100 d-flex align-items-center justify-content-center"
          >
            {isAdvancing && (
              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
            )}
            Next
            <ArrowRight size={16} className="ms-2" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default FormSection;
