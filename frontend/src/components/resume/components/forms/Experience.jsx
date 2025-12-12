import React, { useContext, useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { 
  Briefcase, 
  Save, 
  LoaderCircle, 
  Plus, 
  Minus, 
  Building2,
  MapPin,
  Calendar,
  FileText
} from 'lucide-react';

import api from '@/api';
import { ResumeInfoContext } from '@/contexts/ResumeInfoContext';
import { useToaster } from '@/components/resume/components/ui/Toaster';
import RichTextEditor from '../RichTextEditor';

function Experience() {
  const { resumeId } = useParams();
  const { resumeInfo, setResumeInfo } = useContext(ResumeInfoContext);
  const { showToast } = useToaster();

  const [experienceList, setExperienceList] = useState([
    {
      id: Date.now(),
      title: '',
      companyName: '',
      city: '',
      state: '',
      startDate: '',
      endDate: '',
      workSummery: '',
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // Initialize from context
  useEffect(() => {
    if (resumeInfo?.Experience?.length && !initialized) {
      const experiencesWithIds = resumeInfo.Experience.map((e, index) => ({
        ...e,
        id: e.id || `exp-${index}-${Date.now()}`
      }));
      setExperienceList(experiencesWithIds);
      setInitialized(true);
    }
  }, [resumeInfo?.Experience, initialized]);

  const handleChange = useCallback((idx, e) => {
    const { name, value } = e.target;
    setExperienceList(prevList => {
      const newList = [...prevList];
      newList[idx] = { ...newList[idx], [name]: value };
      return newList;
    });
  }, []);

  const handleRich = useCallback((idx, e) => {
    const value = e.target.value;
    setExperienceList(prevList => {
      const newList = [...prevList];
      newList[idx] = { ...newList[idx], workSummery: value };
      return newList;
    });
  }, []);

  const addExperience = useCallback(() => {
    const newExperience = {
      id: Date.now() + Math.random(),
      title: '',
      companyName: '',
      city: '',
      state: '',
      startDate: '',
      endDate: '',
      workSummery: '',
    };
    
    setExperienceList(prevList => [...prevList, newExperience]);
    showToast('New experience added', { type: 'success' });
  }, [showToast]);

  const removeExperience = useCallback(() => {
    setExperienceList(prevList => {
      if (prevList.length > 1) {
        showToast('Experience removed', { type: 'success' });
        return prevList.slice(0, -1);
      } else {
        showToast('At least one experience is required', { type: 'error' });
        return prevList;
      }
    });
  }, [showToast]);

  const saveExperience = useCallback(async () => {
    if (loading) return;

    const validExperiences = experienceList.filter(exp => 
      exp.title.trim() && exp.companyName.trim()
    );
    
    if (validExperiences.length === 0) {
      showToast('Please add at least one experience with title and company', { type: 'error' });
      return;
    }

    setLoading(true);
    try {
      const experiencesForApi = experienceList.map(({ id, ...rest }) => rest);
      
      // Update context
      setResumeInfo(prev => ({ ...prev, Experience: experiencesForApi }));
      
      // Try dedicated experiences endpoint first
      await api.put(`/resumes/${resumeId}/experiences`, { experiences: experiencesForApi });
      showToast('Experience details updated successfully!', { type: 'success' });
    } catch (err) {
      console.error("Experience save error:", err);
      
      // Fallback to generic endpoint
      try {
        const experiencesForApi = experienceList.map(({ id, ...rest }) => rest);
        await api.put(`/resumes/${resumeId}`, { data: { Experience: experiencesForApi } });
        showToast('Experience details updated successfully!', { type: 'success' });
      } catch (fallbackErr) {
        console.error("Fallback error:", fallbackErr);
        showToast('Server error, please try again', { type: 'error' });
      }
    } finally {
      setLoading(false);
    }
  }, [experienceList, loading, resumeId, showToast, setResumeInfo]);

  const completedCount = experienceList.filter(exp => 
    exp.title.trim() && exp.companyName.trim()
  ).length;

  return (
    <div className="mt-4">
      <div className="card shadow-sm border-0">
        <div className="card-body">
          <h2 className="h5 mb-1 d-flex align-items-center">
            <Briefcase size={20} className="me-2 text-success" />
            Professional Experience
          </h2>
          <p className="text-muted mb-4">
            Add your previous job experience and key achievements
          </p>

          {experienceList.map((item, idx) => (
            <div key={item.id} className="mb-4">
              <div className="card border shadow-sm">
                <div className="card-header bg-light py-2">
                  <div className="d-flex align-items-center">
                    <div className="d-flex align-items-center justify-content-center bg-success text-white rounded-circle me-3" 
                         style={{ width: '32px', height: '32px', fontSize: '0.875rem' }}>
                      {idx + 1}
                    </div>
                    <h6 className="mb-0 text-success">
                      Experience #{idx + 1}
                    </h6>
                  </div>
                </div>

                <div className="card-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold d-flex align-items-center">
                        <Briefcase size={16} className="me-2 text-muted" />
                        Position Title
                      </label>
                      <input
                        name="title"
                        value={item.title || ''}
                        onChange={e => handleChange(idx, e)}
                        className="form-control"
                        placeholder="e.g. Software Engineer, Marketing Manager"
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold d-flex align-items-center">
                        <Building2 size={16} className="me-2 text-muted" />
                        Company Name
                      </label>
                      <input
                        name="companyName"
                        value={item.companyName || ''}
                        onChange={e => handleChange(idx, e)}
                        className="form-control"
                        placeholder="e.g. Google, Microsoft, ABC Corp"
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold d-flex align-items-center">
                        <MapPin size={16} className="me-2 text-muted" />
                        City
                      </label>
                      <input
                        name="city"
                        value={item.city || ''}
                        onChange={e => handleChange(idx, e)}
                        className="form-control"
                        placeholder="e.g. New York, London"
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold d-flex align-items-center">
                        <MapPin size={16} className="me-2 text-muted" />
                        State
                      </label>
                      <input
                        name="state"
                        value={item.state || ''}
                        onChange={e => handleChange(idx, e)}
                        className="form-control"
                        placeholder="e.g. NY, CA, TX"
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold d-flex align-items-center">
                        <Calendar size={16} className="me-2 text-muted" />
                        Start Date
                      </label>
                      <input
                        type="date"
                        name="startDate"
                        value={item.startDate || ''}
                        onChange={e => handleChange(idx, e)}
                        className="form-control"
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold d-flex align-items-center">
                        <Calendar size={16} className="me-2 text-muted" />
                        End Date
                      </label>
                      <input
                        type="date"
                        name="endDate"
                        value={item.endDate || ''}
                        onChange={e => handleChange(idx, e)}
                        className="form-control"
                      />
                      <div className="form-text">
                        Leave empty if this is your current position
                      </div>
                    </div>

                    <div className="col-12">
                      <label className="form-label fw-semibold d-flex align-items-center">
                        <FileText size={16} className="me-2 text-muted" />
                        Work Summary & Achievements
                      </label>
                      <div className="border rounded p-2">
                        <RichTextEditor
                          index={idx}
                          defaultValue={item.workSummery || ''}
                          onRichTextEditorChange={e => handleRich(idx, e)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div className="d-flex justify-content-between align-items-center">
            <div className="d-flex gap-2">
              <button 
                type="button" 
                onClick={addExperience}
                className="btn btn-outline-success btn-sm d-inline-flex align-items-center"
              >
                <Plus size={16} className="me-2" />
                Add Experience
              </button>
              
              <button 
                type="button" 
                onClick={removeExperience}
                disabled={experienceList.length <= 1}
                className="btn btn-outline-danger btn-sm d-inline-flex align-items-center"
              >
                <Minus size={16} className="me-2" />
                Remove
              </button>
            </div>

            <button 
              type="button" 
              disabled={loading} 
              onClick={saveExperience}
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
                  Save Experience
                </>
              )}
            </button>
          </div>

          {experienceList.length > 0 && (
            <div className="mt-3 p-3 bg-light rounded">
              <small className="text-muted d-flex align-items-center">
                <Briefcase size={14} className="me-2" />
                Total Experiences: <strong className="ms-1">{experienceList.length}</strong>
                <span className="ms-3">
                  Completed: <strong>{completedCount}</strong>
                </span>
              </small>
            </div>
          )}
        </div>
      </div>

      <style>{`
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

export default Experience;
