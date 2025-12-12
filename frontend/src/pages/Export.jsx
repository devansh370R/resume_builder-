// src/pages/Export.jsx - Complete version without context or reusable components
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';
import { useToaster } from '../components/resume/components/ui/Toaster';

function ExportComponent() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToaster();
  
  const resumeContentRef = useRef(null);
  
  const [resumeData, setResumeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);
  const [selectedFormat, setSelectedFormat] = useState('');

  // Load resume data
  useEffect(() => {
    const fetchResume = async () => {
      try {
        const token = localStorage.getItem('access_token');
        const response = await fetch(`http://localhost:5001/api/resumes/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        const data = await response.json();
        if (data.success) {
          setResumeData(data.data);
          showToast('Resume loaded successfully!', { type: 'success' });
        } else {
          throw new Error('Failed to load resume');
        }
      } catch (err) {
        console.error('Error loading resume:', err);
        setError(err.message);
        showToast(`Error loading resume: ${err.message}`, { type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchResume();
    }
  }, [id, showToast]);

  // Frontend image export using html2canvas
  const exportAsImage = async (format) => {
    if (!resumeContentRef.current) {
      showToast('Resume content not ready for export', { type: 'error' });
      return;
    }

    showToast(`Capturing ${format.toUpperCase()} image...`, { type: 'info' });

    try {
      const element = resumeContentRef.current;
      
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#ffffff',
        width: element.offsetWidth,
        height: element.offsetHeight,
        scrollX: 0,
        scrollY: 0,
      });

      let mimeType, quality;
      if (format === 'png') {
        mimeType = 'image/png';
        quality = undefined;
      } else {
        mimeType = 'image/jpeg';
        quality = 0.95;
      }

      const dataUrl = canvas.toDataURL(mimeType, quality);
      
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = getFileName(format);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showToast(`${format.toUpperCase()} exported successfully!`, { type: 'success' });
    } catch (error) {
      console.error('Image export error:', error);
      showToast(`Image export failed: ${error.message}`, { type: 'error' });
      throw error;
    }
  };

  // Backend export for PDF/DOCX
  const exportViaBackend = async (format) => {
    showToast(`Starting ${format.toUpperCase()} export...`, { type: 'info' });

    const endpoint = getExportEndpoint(format);
    if (!endpoint) {
      throw new Error('Unsupported export format');
    }

    const token = localStorage.getItem('access_token');
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(resumeData)
    });

    if (response.ok) {
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = getFileName(format);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      showToast(`${format.toUpperCase()} exported successfully!`, { type: 'success' });
    } else {
      const errorData = await response.json();
      throw new Error(errorData.error || `Export failed: ${response.statusText}`);
    }
  };

  // Main export handler
  const handleExport = async () => {
    if (!selectedFormat) {
      showToast('Please select an export format', { type: 'warning' });
      return;
    }

    if (!resumeData) {
      showToast('No resume data available for export', { type: 'warning' });
      return;
    }

    setExporting(true);

    try {
      if (selectedFormat === 'png' || selectedFormat === 'jpg') {
        await exportAsImage(selectedFormat);
      } else {
        await exportViaBackend(selectedFormat);
      }
    } catch (error) {
      console.error('Export error:', error);
      showToast(`Export failed: ${error.message}`, { type: 'error' });
    } finally {
      setExporting(false);
      setSelectedFormat('');
    }
  };

  // Helper functions
  const getExportEndpoint = (format) => {
    switch (format) {
      case 'pdf':
        return 'http://localhost:5001/api/export/pdf';
      case 'docx':
        return 'http://localhost:5001/api/export/docx';
      default:
        return null;
    }
  };

  const getFileName = (format) => {
    if (!resumeData) return `resume.${format}`;
    const firstName = resumeData.firstName || 'Resume';
    const lastName = resumeData.lastName || 'Document';
    const baseName = `${firstName}_${lastName}`.replace(/\s+/g, '_');
    return `${baseName}.${format}`;
  };

  const handlePrint = () => {
    showToast('Opening print dialog...', { type: 'info' });
    window.print();
  };

  const formatDate = (date) => {
    if (!date) return "";
    return new Date(date).getFullYear();
  };

  const parseWorkSummary = (summary) => {
    if (!summary) return [];
    if (Array.isArray(summary)) return summary;
    return summary.split('\n').filter(item => item.trim().length > 0);
  };

  // Loading state
  if (loading) {
    return (
      <div className="container mt-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-3">Loading resume {id}...</p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="container mt-5">
        <div className="alert alert-danger">
          <h4>Error Loading Resume</h4>
          <p>{error}</p>
          <button 
            className="btn btn-primary" 
            onClick={() => {
              showToast('Returning to dashboard...', { type: 'info' });
              navigate('/dashboard');
            }}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // No data state
  if (!resumeData) {
    return (
      <div className="container mt-5">
        <div className="alert alert-warning">
          <h4>Resume Not Found</h4>
          <button 
            className="btn btn-primary" 
            onClick={() => {
              showToast('Returning to dashboard...', { type: 'info' });
              navigate('/dashboard');
            }}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid bg-light min-vh-100">
      {/* Navigation and export controls */}
      <div className="bg-white shadow-sm border-bottom sticky-top">
        <div className="container py-3">
          <div className="row align-items-center">
            <div className="col-md-4">
              <button 
                className="btn btn-outline-secondary"
                onClick={() => {
                  showToast('Returning to dashboard...', { type: 'info' });
                  navigate('/dashboard');
                }}
              >
                &larr; Back to Dashboard
              </button>
            </div>
            
            <div className="col-md-4 text-center">
              <h5 className="mb-0">
                {resumeData.firstName} {resumeData.lastName}'s Resume
              </h5>
            </div>
            
            <div className="col-md-4 text-end">
              <button 
                className="btn btn-outline-primary me-2"
                onClick={handlePrint}
              >
                🖨️ Print
              </button>
              
              <div className="btn-group">
                <select
                  className="form-select form-select-sm"
                  value={selectedFormat}
                  onChange={(e) => {
                    setSelectedFormat(e.target.value);
                    if (e.target.value) {
                      const method = (e.target.value === 'png' || e.target.value === 'jpg') ? 'Client' : 'Server';
                      showToast(`${e.target.value.toUpperCase()} format selected (${method})`, { type: 'info' });
                    }
                  }}
                  disabled={exporting}
                  style={{ minWidth: '140px' }}
                >
                  <option value="">Export as...</option>
                  <option value="pdf">📄 PDF (Server)</option>
                  <option value="docx">📝 Word (Server)</option>
                  <option value="png">🖼️ PNG (Client)</option>
                  <option value="jpg">📷 JPG (Client)</option>
                </select>
                
                <button
                  className="btn btn-success btn-sm"
                  onClick={handleExport}
                  disabled={!selectedFormat || exporting}
                >
                  {exporting ? (
                    <>
                      <div className="spinner-border spinner-border-sm me-1" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      Exporting...
                    </>
                  ) : (
                    <>
                      ⬇️ Export
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Resume content display */}
      <div className="py-4">
        <div className="d-flex justify-content-center">
          <div 
            ref={resumeContentRef}
            id="resume-content"
            style={{
              width: '800px',
              background: '#fff',
              padding: '40px',
              fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
              boxShadow: '0 0 10px rgba(0,0,0,0.1)',
              marginBottom: '20px'
            }}
          >
            
            {/* Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              marginBottom: '30px'
            }}>
              <div style={{ fontSize: '28px', fontWeight: '700' }}>
                {resumeData.firstName || "First Name"} {resumeData.lastName || "Last Name"}
              </div>
              <div style={{ fontSize: '18px', fontWeight: '400' }}>
                {resumeData.jobTitle || "Job Title"}
              </div>
            </div>

            {/* Contact */}
            <div style={{ marginBottom: '30px' }}>
              <div style={{
                fontSize: '14px',
                textTransform: 'uppercase',
                fontWeight: '700',
                marginBottom: '10px'
              }}>
                Contact
              </div>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '20px',
                fontSize: '14px',
                marginBottom: '20px'
              }}>
                <div>
                  <strong>Phone:</strong> {resumeData.phone || "Not provided"}<br/>
                  <strong>Email:</strong> {resumeData.email || "Not provided"}
                </div>
                <div>
                  <strong>Address:</strong> {resumeData.address || "Not provided"}
                </div>
              </div>
            </div>

            {/* Summary */}
            {(resumeData.summery || resumeData.summary) && (
              <div style={{ marginBottom: '30px' }}>
                <div style={{
                  fontSize: '14px',
                  textTransform: 'uppercase',
                  fontWeight: '700',
                  marginBottom: '10px'
                }}>
                  Summary
                </div>
                <div style={{ fontSize: '14px', lineHeight: '1.5' }}>
                  {resumeData.summery || resumeData.summary}
                </div>
              </div>
            )}

            {/* Professional Experience */}
            <div style={{ marginBottom: '30px' }}>
              <div style={{
                fontSize: '14px',
                textTransform: 'uppercase',
                fontWeight: '700',
                marginBottom: '10px'
              }}>
                Professional Experience
              </div>
              
              {resumeData.Experience && resumeData.Experience.length > 0 ? (
                resumeData.Experience.map((exp, idx) => (
                  <div key={idx} style={{ marginBottom: '20px' }}>
                    <div style={{ fontWeight: '700', marginBottom: '3px' }}>
                      {exp.title || "Position Title"} | {formatDate(exp.startDate)} – {formatDate(exp.endDate) || "Present"}
                    </div>
                    <div style={{ marginBottom: '5px' }}>
                      {exp.companyName || "Company Name"}
                    </div>
                    {exp.city && exp.state && (
                      <div style={{ fontStyle: 'italic', color: '#444', marginBottom: '8px' }}>
                        {exp.city}, {exp.state}
                      </div>
                    )}
                    {exp.workSummery && (
                      <ul style={{ marginLeft: '20px', marginTop: '8px' }}>
                        {parseWorkSummary(exp.workSummery).map((item, i) => (
                          <li key={i} style={{ marginBottom: '6px' }}>
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))
              ) : (
                <div style={{ fontStyle: 'italic', color: '#666' }}>
                  No professional experience added yet.
                </div>
              )}
              
              <hr style={{ border: 'none', borderTop: '1px solid #ccc', margin: '15px 0' }}/>
            </div>

            {/* Education */}
            <div style={{ marginBottom: '30px' }}>
              <div style={{
                fontSize: '14px',
                textTransform: 'uppercase',
                fontWeight: '700',
                marginBottom: '10px'
              }}>
                Education
              </div>
              
              {resumeData.education && resumeData.education.length > 0 ? (
                resumeData.education.map((edu, idx) => (
                  <div key={idx} style={{ marginBottom: '20px' }}>
                    <div style={{ fontWeight: '700', marginBottom: '3px' }}>
                      {edu.degree || "Degree"}{edu.major && ` in ${edu.major}`}
                    </div>
                    <div style={{ marginBottom: '5px' }}>
                      {edu.universityName || "University Name"} | {formatDate(edu.startDate)} – {formatDate(edu.endDate) || "Present"}
                    </div>
                    {edu.description && (
                      <ul style={{ marginLeft: '20px', marginTop: '8px' }}>
                        {parseWorkSummary(edu.description).map((item, i) => (
                          <li key={i} style={{ marginBottom: '6px' }}>
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))
              ) : (
                <div style={{ fontStyle: 'italic', color: '#666' }}>
                  No education information added yet.
                </div>
              )}
            </div>

            {/* Skills */}
            {resumeData.skills && resumeData.skills.length > 0 && (
              <div style={{ marginBottom: '30px' }}>
                <div style={{
                  fontSize: '14px',
                  textTransform: 'uppercase',
                  fontWeight: '700',
                  marginBottom: '10px'
                }}>
                  Skills
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  {resumeData.skills.map((skill, idx) => (
                    <div key={idx}>
                      <strong>{skill.name}</strong>
                      {skill.rating && ` - ${skill.rating}/5`}
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* Print styles */}
      <style jsx>{`
        @media print {
          .container-fluid, .bg-white.shadow-sm, .sticky-top {
            display: none !important;
          }
          
          #resume-content {
            box-shadow: none !important;
            margin: 0 !important;
            padding: 20px !important;
            width: 100% !important;
          }
          
          body {
            background: white !important;
          }
        }
      `}</style>
    </div>
  );
}

export default function Export() {
  return <ExportComponent />;
}
