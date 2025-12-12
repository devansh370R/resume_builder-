// src/components/userDashboard/ResumesSection.jsx - Works with global modal
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

export default function ResumesSection({ resumes, loading, onDeleteResume, onReload, onCloseModal }) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  // Debug logging
  useEffect(() => {
    console.log("ResumesSection - resumes:", resumes?.length);
  }, [resumes]);

  const filteredResumes = useMemo(() => {
    if (!Array.isArray(resumes)) return [];
    const query = searchTerm.trim().toLowerCase();
    if (!query) return resumes;
    return resumes.filter(r => 
      (r?.title || "").toLowerCase().includes(query)
    );
  }, [resumes, searchTerm]);

  // 🔧 Close modal and navigate
  const handleNavigateAndClose = (path) => {
    console.log('🔀 Navigating to:', path, '- Closing modal first');
    if (onCloseModal) {
      onCloseModal(); // Close modal first
    }
    // Small delay to ensure modal closes before navigation
    setTimeout(() => {
      navigate(path);
    }, 100);
  };

  return (
    <section className="resumes-section">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>My Resumes ({Array.isArray(resumes) ? resumes.length : 0} total)</h2>
        <button 
          className="btn btn-outline-primary btn-sm"
          onClick={onReload}
          disabled={loading}
        >
          {loading ? "Loading..." : "🔄 Refresh"}
        </button>
      </div>
      
      <div className="search-container mb-3">
        <input 
          type="text" 
          placeholder="Search resumes..." 
          className="form-control"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="resumes-list">
        {loading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-2">Loading your resumes...</p>
          </div>
        ) : filteredResumes.length === 0 ? (
          <div className="alert alert-info">
            <h5>
              {searchTerm 
                ? `No resumes match "${searchTerm}"`
                : "No resumes found"
              }
            </h5>
            <p>
              {searchTerm 
                ? "Try adjusting your search terms."
                : "Create your first resume to get started!"
              }
            </p>
            {!searchTerm && (
              <button 
                className="btn btn-primary"
                onClick={() => handleNavigateAndClose('/dashboard')}
              >
                Go to Dashboard to Create Resume
              </button>
            )}
          </div>
        ) : (
          <div className="row g-3">
            {filteredResumes.map(resume => (
              <div key={resume.id} className="col-md-6 col-lg-4">
                <div className="card h-100">
                  <div className="card-body">
                    <h5 className="card-title">
                      {resume.title || "Untitled Resume"}
                    </h5>
                    <p className="card-text">
                      <small className="text-muted">
                        Created: {new Date(resume.created_at || resume.createdAt || Date.now()).toLocaleDateString()}
                      </small>
                    </p>
                  </div>
                  <div className="card-footer">
                    <div className="btn-group w-100" role="group">
                      <button 
                        className="btn btn-outline-primary btn-sm" 
                        onClick={() => handleNavigateAndClose(`/resume/${resume.id}/edit`)}
                      >
                        Edit
                      </button>
                      <button 
                        className="btn btn-outline-info btn-sm" 
                        onClick={() => handleNavigateAndClose(`/my-resume/${resume.id}/view`)}
                      >
                        View
                      </button>
                      <button 
                        className="btn btn-outline-danger btn-sm" 
                        onClick={() => {
                          if (window.confirm(`Delete "${resume.title}"?`)) {
                            onDeleteResume?.(resume.id);
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
