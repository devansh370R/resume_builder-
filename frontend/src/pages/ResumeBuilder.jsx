import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../contexts/AuthContext";

export default function ResumeBuilder() {
  const { id } = useParams();
  const nav = useNavigate();
  const { logout } = useAuth();
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadResume = async () => {
      try {
        const response = await api.get(`/resumes/${id}`);
        setResume(response.data);
        setTitle(response.data.title);
        setContent(response.data.content || "");
      } catch (err) {
        console.error("Failed to load resume:", err);
        alert("Resume not found");
        nav("/dashboard");
      } finally {
        setLoading(false);
      }
    };
    
    loadResume();
  }, [id, nav]);

  const handleSave = async () => {
    if (!resume) return;
    
    try {
      setSaving(true);
      await api.put(`/resumes/${id}`, {
        title,
        content
      });
      alert("Resume saved successfully!");
    } catch (err) {
      console.error("Save error:", err);
      alert("Failed to save resume: " + (err.response?.data?.error || "Server error"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="container mt-5">Loading resume...</div>;
  }

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3>
          <input
            type="text"
            className="form-control"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Resume title"
          />
        </h3>
        <div>
          <button 
            className="btn btn-primary me-2"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Resume"}
          </button>
          <button 
            className="btn btn-outline-secondary me-2"
            onClick={() => nav("/dashboard")}
          >
            Dashboard
          </button>
          <button className="btn btn-outline-danger" onClick={logout}>
            Logout
          </button>
        </div>
      </div>

      <div className="mb-3">
        <textarea
          className="form-control"
          rows={20}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Enter your resume content here..."
        />
      </div>

      <div className="d-flex justify-content-between">
        <button className="btn btn-success">Export to PDF</button>
        <button className="btn btn-danger">Delete Resume</button>
      </div>
    </div>
  );
}