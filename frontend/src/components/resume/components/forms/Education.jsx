import React, { useContext, useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { 
  GraduationCap, 
  Save, 
  LoaderCircle, 
  Plus, 
  Minus, 
  School,
  BookOpen,
  Calendar,
  FileText
} from 'lucide-react';

import api from '@/api';
import { ResumeInfoContext } from '@/contexts/ResumeInfoContext';
import { useToaster } from '@/components/resume/components/ui/Toaster';

function Education() {
  const { resumeId } = useParams();
  const { resumeInfo, setResumeInfo } = useContext(ResumeInfoContext);
  const { showToast } = useToaster();

  const [loading, setLoading] = useState(false);
  const [educationalList, setEducationalList] = useState([
    {
      id: 'edu-default',
      universityName: '',
      degree: '',
      major: '',
      startDate: '',
      endDate: '',
      description: ''
    }
  ]);

  /* COMPLETELY FIXED: Only load from context once, never update context automatically */
  useEffect(() => {
    if (resumeInfo?.education?.length > 0) {
      const educationWithIds = resumeInfo.education.map((e, index) => ({
        ...e,
        id: e.id || `edu-${index}-${Date.now()}`
      }));
      setEducationalList(educationWithIds);
    }
    // Only run when resumeId changes (component mount)
  }, [resumeId]);

  /* ---------------------- handlers ------------------------- */
  const handleChange = useCallback((e, idx) => {
    const { name, value } = e.target;
    setEducationalList(prevList => {
      const newList = [...prevList];
      newList[idx] = { ...newList[idx], [name]: value };
      return newList;
    });
  }, []);

  const addEducation = useCallback(() => {
    const newEducation = {
      id: `edu-${Date.now()}-${Math.random()}`,
      universityName: '',
      degree: '',
      major: '',
      startDate: '',
      endDate: '',
      description: ''
    };
    
    setEducationalList(prevList => [...prevList, newEducation]);
    showToast('New education added', { type: 'success' });
  }, [showToast]);

  const removeEducation = useCallback(() => {
    setEducationalList(prevList => {
      if (prevList.length > 1) {
        const newList = prevList.slice(0, -1);
        showToast('Education removed', { type: 'success' });
        return newList;
      } else {
        showToast('At least one education entry is required', { type: 'error' });
        return prevList;
      }
    });
  }, [showToast]);

  const saveEducation = useCallback(async () => {
    if (loading) return;

    const validEducation = educationalList.filter(edu => 
      edu.universityName?.trim() && edu.degree?.trim()
    );
    
    if (validEducation.length === 0) {
      showToast('Please add at least one education with university and degree', { type: 'error' });
      return;
    }

    setLoading(true);
    try {
      // Remove IDs for API
      const educationForApi = educationalList.map(({ id, ...rest }) => rest);
      
      // Update context ONLY when saving
      setResumeInfo(prev => ({ ...prev, education: educationForApi }));
      
      await api.put(`/resumes/${resumeId}`, {
        data: { education: educationForApi }
      });
      showToast('Education details updated successfully!', { type: 'success' });
    } catch (err) {
      console.error(err);
      showToast('Server error, please try again', { type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [educationalList, loading, resumeId, showToast, setResumeInfo]);

  // Calculate completed count without causing re-renders
  const completedCount = educationalList.filter(edu => 
    edu.universityName?.trim() && edu.degree?.trim()
  ).length;

  /* ------------------------ UI ----------------------------- */
  return (
    <div className="mt-4">
      {/* Main card container */}
      <div className="card shadow-sm border-0">
        <div className="card-body">
          <h2 className="h5 mb-1 d-flex align-items-center">
            <GraduationCap size={20} className="me-2 text-success" />
            Education
          </h2>
          <p className="text-muted mb-4">
            Add your educational qualifications and achievements
          </p>

          {/* Education list */}
          {educationalList.map((item, idx) => (
            <div key={item.id} className="mb-4">
              <div className="card border shadow-sm">
                <div className="card-header bg-light py-2">
                  <div className="d-flex align-items-center">
                    <div className="d-flex align-items-center justify-content-center bg-success text-white rounded-circle me-3" 
                         style={{ width: '32px', height: '32px', fontSize: '0.875rem' }}>
                      {idx + 1}
                    </div>
                    <h6 className="mb-0 text-success">
                      Education #{idx + 1}
                    </h6>
                  </div>
                </div>

                <div className="card-body">
                  <div className="row g-3">
                    {/* University Name - Full Width */}
                    <div className="col-12">
                      <label className="form-label fw-semibold d-flex align-items-center">
                        <School size={16} className="me-2 text-muted" />
                        University Name
                      </label>
                      <input
                        name="universityName"
                        value={item.universityName || ''}
                        onChange={e => handleChange(e, idx)}
                        className="form-control"
                        placeholder="e.g. Harvard University, MIT, Stanford"
                      />
                    </div>

                    {/* Degree */}
                    <div className="col-md-6">
                      <label className="form-label fw-semibold d-flex align-items-center">
                        <GraduationCap size={16} className="me-2 text-muted" />
                        Degree
                      </label>
                      <input
                        name="degree"
                        value={item.degree || ''}
                        onChange={e => handleChange(e, idx)}
                        className="form-control"
                        placeholder="e.g. Bachelor of Science, Master of Arts"
                      />
                    </div>

                    {/* Major */}
                    <div className="col-md-6">
                      <label className="form-label fw-semibold d-flex align-items-center">
                        <BookOpen size={16} className="me-2 text-muted" />
                        Major / Field of Study
                      </label>
                      <input
                        name="major"
                        value={item.major || ''}
                        onChange={e => handleChange(e, idx)}
                        className="form-control"
                        placeholder="e.g. Computer Science, Business Administration"
                      />
                    </div>

                    {/* Start Date */}
                    <div className="col-md-6">
                      <label className="form-label fw-semibold d-flex align-items-center">
                        <Calendar size={16} className="me-2 text-muted" />
                        Start Date
                      </label>
                      <input
                        type="date"
                        name="startDate"
                        value={item.startDate || ''}
                        onChange={e => handleChange(e, idx)}
                        className="form-control"
                      />
                    </div>

                    {/* End Date */}
                    <div className="col-md-6">
                      <label className="form-label fw-semibold d-flex align-items-center">
                        <Calendar size={16} className="me-2 text-muted" />
                        End Date
                      </label>
                      <input
                        type="date"
                        name="endDate"
                        value={item.endDate || ''}
                        onChange={e => handleChange(e, idx)}
                        className="form-control"
                      />
                      <div className="form-text">
                        Leave empty if currently studying
                      </div>
                    </div>

                    {/* Description - Full Width */}
                    <div className="col-12">
                      <label className="form-label fw-semibold d-flex align-items-center">
                        <FileText size={16} className="me-2 text-muted" />
                        Description & Achievements
                      </label>
                      <textarea
                        name="description"
                        rows="3"
                        value={item.description || ''}
                        onChange={e => handleChange(e, idx)}
                        className="form-control"
                        style={{ resize: 'vertical' }}
                        placeholder="Describe relevant coursework, projects, honors, GPA, extracurricular activities..."
                      />
                      <div className="form-text">
                        Include GPA (if 3.5+), honors, relevant projects, or activities
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Action buttons */}
          <div className="d-flex justify-content-between align-items-center">
            <div className="d-flex gap-2">
              <button 
                type="button" 
                onClick={addEducation}
                className="btn btn-outline-success btn-sm d-inline-flex align-items-center"
              >
                <Plus size={16} className="me-2" />
                Add Education
              </button>
              
              <button 
                type="button" 
                onClick={removeEducation}
                disabled={educationalList.length <= 1}
                className="btn btn-outline-danger btn-sm d-inline-flex align-items-center"
              >
                <Minus size={16} className="me-2" />
                Remove
              </button>
            </div>

            {/* Save button */}
            <button 
              type="button" 
              disabled={loading} 
              onClick={saveEducation}
              className="btn btn-success d-inline-flex align-items-center"
            >
              {loading ? (
                <>
                  <LoaderCircle size={16} className="me-2 spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={16} className="me-2" />
                  Save Education
                </>
              )}
            </button>
          </div>

          {/* Education summary */}
          {educationalList.length > 0 && (
            <div className="mt-3 p-3 bg-light rounded">
              <small className="text-muted d-flex align-items-center">
                <GraduationCap size={14} className="me-2" />
                Total Education: <strong className="ms-1">{educationalList.length}</strong>
                <span className="ms-3">
                  Completed: <strong>{completedCount}</strong>
                </span>
              </small>
            </div>
          )}
        </div>
      </div>

      {/* Custom CSS for animations */}
      <style jsx>{`
        .spin {
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default Education;
