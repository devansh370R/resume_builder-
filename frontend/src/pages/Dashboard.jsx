// src/pages/Dashboard.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../contexts/AuthContext";
import { useToaster } from "../components/resume/components/ui/Toaster";
import TemplateChooser from "../components/TemplateChooser";
import "../components/CSS/Dashboard.css";

export default function Dashboard() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTemplateChooser, setShowTemplateChooser] = useState(false);
  const [resumeTitle, setResumeTitle] = useState("");

  const nav = useNavigate();
  const { isAuthenticated, isLoading: authLoading, logout } = useAuth();
  const { showToast } = useToaster();

  // Load resumes
  const loadResumes = async () => {
    setLoading(true);
    try {
      const res = await api.get("/resumes");
      
      if (res.data?.success && Array.isArray(res.data.resumes)) {
        setResumes(res.data.resumes);
      } else if (res.data?.ok && Array.isArray(res.data.resumes)) {
        setResumes(res.data.resumes);
      } else {
        setResumes([]);
        console.error('Unexpected response format:', res.data);
        showToast("Unexpected response format", { type: "error" });
      }
    } catch (err) {
      console.error('Load resumes error:', err);
      
      if (err?.response?.status === 401) {
        try { logout(); } catch (e) {}
        return nav("/login");
      }
      showToast(err?.response ? `Server error: ${err.response.status}` : "Network error", { type: "error" });
      setResumes([]);
    } finally {
      setLoading(false);
    }
  };

  // Initiate resume creation - open template chooser
  const initiateResumeCreation = () => {
    const title = prompt("Resume title?") || "Untitled Resume";
    if (!title) return;
    
    setResumeTitle(title);
    setShowTemplateChooser(true);
  };

  // Create resume with selected template
  const createResumeWithTemplate = async (templateId) => {
    try {
      const res = await api.post("/resumes", { 
        title: resumeTitle,
        template_id: templateId  // Adjust field name to match your backend
      });
      
      if (res.data?.success && res.data.resume) {
        setResumes(prev => [...prev, res.data.resume]);
        showToast(`Resume "${resumeTitle}" created successfully`, { type: "success" });
        setShowTemplateChooser(false);
        
        // Optionally navigate to edit the new resume
        // nav(`/resume/${res.data.resume.id}/edit`);
      } else if (res.data?.ok && res.data.resume) {
        setResumes(prev => [...prev, res.data.resume]);
        showToast(`Resume "${resumeTitle}" created successfully`, { type: "success" });
        setShowTemplateChooser(false);
      } else {
        console.error('Unexpected create response format:', res.data);
        showToast("Unexpected response format", { type: "error" });
      }
    } catch (err) {
      console.error('Create resume error:', err);
      
      if (err?.response?.status === 401) {
        try { logout(); } catch (e) {}
        return nav("/login");
      }
      showToast(
        err?.response?.data?.message || 
        (err?.response ? `Server error: ${err.response.status}` : "Network error"), 
        { type: "error" }
      );
    }
  };

  // Delete resumes and reload
  const deleteResumes = async (ids) => {
    try {
      await Promise.all(ids.map(id => api.delete(`/resumes/${id}`)));
      await loadResumes();
      showToast("Resume(s) deleted", { type: "success" });
    } catch (err) {
      console.error('Delete resumes error:', err);
      
      if (err?.response?.status === 401) {
        try { logout(); } catch (e) {}
        return nav("/login");
      }
      showToast("Failed to delete resume(s)", { type: "error" });
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) return nav("/login");
    loadResumes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, authLoading]);

  if (authLoading) return <div className="container mt-5">Checking authentication...</div>;

  return (
    <div className="container">
      {/* Template Chooser Modal */}
      <TemplateChooser 
        show={showTemplateChooser}
        onHide={() => setShowTemplateChooser(false)}
        onSelectTemplate={createResumeWithTemplate}
      />

      {/* Resumes grid */}
      <div className="mt-3">
        {loading ? (
          <div className="d-flex flex-column justify-content-center align-items-center py-5">
            <div className="lds-ripple text-primary"><div></div><div></div></div>
            <div className="mt-4 text-center">
              <h4 className="text-primary">Loading Your Resumes</h4>
              <p className="text-muted">We're preparing your documents...</p>
            </div>
          </div>
        ) : (
          <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
            {resumes.map(r => (
              <div className="col" key={r.id}>
                <div
                  className="card text-bg-light h-100"
                  style={{ cursor: "pointer" }}
                  onClick={() => nav(`/resume/${r.id}/edit`)}
                >
                  <div className="card-header">Resume</div>
                  <div className="card-body d-flex flex-column">
                    <h5 className="card-title">{r.title}</h5>
                    <p className="card-text flex-grow-1">Click to open and edit</p>
                    <small className="text-muted">
                      Created:&nbsp;
                      {new Date(r.created_at || r.createdAt || Date.now()).toLocaleDateString()}
                    </small>
                  </div>
                </div>
              </div>
            ))}

            {/* Add new resume card */}
            <div className="col">
              <div
                className="card text-bg-light h-100"
                style={{ cursor: "pointer" }}
                onClick={initiateResumeCreation}
              >
                <div className="card-body d-flex flex-column justify-content-center align-items-center text-center">
                  <div style={{ fontSize: "3rem", lineHeight: 1 }}>+</div>
                  <h5 className="card-title mt-2">Add New Resume</h5>
                  <p className="text-muted mt-2">Create a new resume</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
