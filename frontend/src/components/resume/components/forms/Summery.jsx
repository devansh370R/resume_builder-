import React, { useContext, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Brain, Save, LoaderCircle, MousePointer2, Sparkles } from "lucide-react";

import api from "@/api";
import { ResumeInfoContext } from "@/contexts/ResumeInfoContext";
import { AIChatSession } from "@/service/AIModal"; // remove if you don't have it
import { useToaster } from "@/components/resume/components/ui/Toaster";

const PROMPT =
  'Job Title: {jobTitle}. Based on the title, give me a JSON array of summaries for three experience levels (Senior, Mid, Fresher). Each item must have "summary" and "experience_level" fields, each summary in 3-4 lines.';

function Summery({ enabledNext }) {
  const { resumeId } = useParams();
  const { resumeInfo, setResumeInfo } = useContext(ResumeInfoContext);
  const { showToast } = useToaster();

  const [summary, setSummary] = useState("");
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  // Initialize summary from context
  useEffect(() => {
    if (resumeInfo?.summery) {
      setSummary(resumeInfo.summery);
    }
  }, [resumeInfo]);

  // Keep context in sync
  useEffect(() => {
    if (summary !== undefined) {
      setResumeInfo(prev => ({ ...prev, summery: summary }));
    }
  }, [summary, setResumeInfo]);

  // AI helper
  async function generateWithAI() {
    setGenerating(true);
    try {
      const prompt = PROMPT.replace("{jobTitle}", resumeInfo?.jobTitle || "");
      const result = await AIChatSession.sendMessage(prompt);

      const text =
        typeof result?.response?.text === "function"
          ? await result.response.text()
          : result?.response || "";

      const json = JSON.parse(text);
      setAiSuggestions(json);
      showToast("AI suggestions ready", { type: "success" });
    } catch (err) {
      console.error(err);
      showToast("AI generation failed", { type: "error" });
    } finally {
      setGenerating(false);
    }
  }

  // Save to backend
  async function handleSave(e) {
    e.preventDefault();
    if (saving) return;

    if (!summary.trim()) {
      showToast("Please enter a summary", { type: "error" });
      return;
    }

    setSaving(true);
    try {
      // Try the dedicated summary endpoint first
      await api.put(`/resumes/${resumeId}/summary`, { summery: summary });
      showToast("Summary updated successfully!", { type: "success" });
      enabledNext?.(true);
    } catch (err) {
      console.error("Summary save error:", err);
      
      // Fallback to generic endpoint
      try {
        await api.put(`/resumes/${resumeId}`, { data: { summery: summary } });
        showToast("Summary updated successfully!", { type: "success" });
        enabledNext?.(true);
      } catch (fallbackErr) {
        console.error("Fallback error:", fallbackErr);
        showToast("Server error, please try again", { type: "error" });
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4">
      <div className="card shadow-sm border-0">
        <div className="card-body">
          <h2 className="h5 mb-1 d-flex align-items-center">
            <Sparkles size={20} className="me-2 text-primary" />
            Summary
          </h2>
          <p className="text-muted mb-3">Add a professional summary for your job title</p>

          <form onSubmit={handleSave}>
            <div className="d-flex justify-content-between align-items-end mb-2">
              <label className="form-label mb-0 fw-semibold">Summary</label>

              <button
                type="button"
                onClick={generateWithAI}
                disabled={generating}
                className="btn btn-outline-primary btn-sm d-inline-flex align-items-center"
                title="Generate with AI"
              >
                {generating ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Brain size={16} className="me-2" />
                    Generate with AI
                  </>
                )}
              </button>
            </div>

            <textarea
              required
              rows="5"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="form-control"
              style={{ resize: "vertical" }}
              placeholder="Write a professional summary that highlights your key skills and experience..."
            />

            <div className="d-flex justify-content-between align-items-center mt-3">
              <small className="text-muted">
                {summary.length} characters
              </small>

              <button
                type="submit"
                disabled={saving}
                className="btn btn-success d-inline-flex align-items-center"
              >
                {saving ? (
                  <>
                    <LoaderCircle size={16} className="me-2 spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={16} className="me-2" />
                    Save Summary
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* AI suggestions */}
      {Array.isArray(aiSuggestions) && aiSuggestions.length > 0 && (
        <div className="mt-4">
          <h3 className="h6 mb-3 d-flex align-items-center">
            <Brain size={18} className="me-2 text-info" />
            AI Suggestions
            <span className="badge bg-info ms-2">{aiSuggestions.length}</span>
          </h3>

          <div className="row g-3">
            {aiSuggestions.map((item, idx) => (
              <div key={idx} className="col-12">
                <div
                  role="button"
                  onClick={() => setSummary(item.summary)}
                  className="card border-0 shadow-sm suggestion-card h-100"
                  style={{ cursor: "pointer", transition: "all 0.2s ease" }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "";
                  }}
                >
                  <div className="card-body p-3">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <span className="badge bg-primary">
                        {item.experience_level}
                      </span>
                      <MousePointer2 size={14} className="text-muted" />
                    </div>
                    <p className="mb-0 text-dark" style={{ whiteSpace: "pre-line", lineHeight: "1.5" }}>
                      {item.summary}
                    </p>
                    <div className="mt-2 pt-2 border-top">
                      <small className="text-primary fw-semibold d-flex align-items-center">
                        <MousePointer2 size={12} className="me-1" />
                        Click to use this summary
                      </small>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        .spin {
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        .suggestion-card:hover {
          border-color: #0d6efd !important;
        }
      `}</style>
    </div>
  );
}

export default Summery;
