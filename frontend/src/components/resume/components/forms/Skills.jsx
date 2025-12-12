import React, { useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Rating } from '@smastrom/react-rating';
import { 
  Award, 
  Save, 
  LoaderCircle, 
  Plus, 
  Minus, 
  Star,
  Target
} from 'lucide-react';
import api from '@/api';
import { ResumeInfoContext } from '@/contexts/ResumeInfoContext';
import { useToaster } from '@/components/resume/components/ui/Toaster';

function Skills() {
  const { resumeId } = useParams();
  const { resumeInfo, setResumeInfo } = useContext(ResumeInfoContext);
  const { showToast } = useToaster();

  const [skillsList, setSkillsList] = useState([
    { name: '', rating: 0 },
  ]);
  const [loading, setLoading] = useState(false);
  
  // 🔧 FIX: Use ref to prevent initialization loop
  const initializedRef = useRef(false);

  // 🔧 FIX: Initialize from context ONLY ONCE on mount
  useEffect(() => {
    if (!initializedRef.current && resumeInfo?.skills?.length) {
      console.log('📥 Initializing skills from context:', resumeInfo.skills);
      setSkillsList(resumeInfo.skills.map(s => ({ ...s })));
      initializedRef.current = true;
    }
  }, [resumeInfo?.skills]);

  // 🔧 FIX: Debounced context updates to prevent flickering
  useEffect(() => {
    if (!initializedRef.current) return; // Don't update context during initialization
    
    const timeoutId = setTimeout(() => {
      console.log('🔄 Updating context with skills:', skillsList);
      setResumeInfo(prev => ({ ...prev, skills: skillsList }));
    }, 300); // 300ms debounce

    return () => clearTimeout(timeoutId);
  }, [skillsList, setResumeInfo]);

  // 🔧 FIX: Use useCallback to prevent unnecessary re-renders
  const handleChange = useCallback((idx, key, value) => {
    console.log(`✏️ Updating skill ${idx}: ${key} = ${value}`);
    setSkillsList(prevSkills => {
      const newSkills = [...prevSkills];
      newSkills[idx] = { ...newSkills[idx], [key]: value };
      return newSkills;
    });
  }, []);

  const addSkill = useCallback(() => {
    console.log('➕ Adding new skill');
    setSkillsList(prevSkills => [...prevSkills, { name: '', rating: 0 }]);
    showToast('New skill added', { type: 'success' });
  }, [showToast]);

  const removeSkill = useCallback(() => {
    setSkillsList(prevSkills => {
      if (prevSkills.length > 1) {
        console.log('➖ Removing last skill');
        showToast('Skill removed', { type: 'success' });
        return prevSkills.slice(0, -1);
      } else {
        showToast('At least one skill is required', { type: 'error' });
        return prevSkills;
      }
    });
  }, [showToast]);

  const saveSkills = useCallback(async () => {
    if (loading) return;

    const validSkills = skillsList.filter(skill => skill.name.trim() !== '');
    if (validSkills.length === 0) {
      showToast('Please add at least one skill with a name', { type: 'error' });
      return;
    }

    setLoading(true);
    try {
      console.log('💾 Saving skills:', validSkills);
      
      // 🔧 FIX: Update context immediately on save (not during typing)
      setResumeInfo(prev => ({ ...prev, skills: validSkills }));

      // Try dedicated skills endpoint first
      await api.put(`/resumes/${resumeId}/skills`, { skills: validSkills });
      showToast('Skills saved successfully!', { type: 'success' });
    } catch (err) {
      console.error("Skills save error:", err);
      
      // Fallback to generic endpoint
      try {
        await api.put(`/resumes/${resumeId}`, { data: { skills: validSkills } });
        showToast('Skills saved successfully!', { type: 'success' });
      } catch (fallbackErr) {
        console.error("Fallback error:", fallbackErr);
        showToast('Server error, please try again', { type: 'error' });
      }
    } finally {
      setLoading(false);
    }
  }, [loading, skillsList, resumeId, setResumeInfo, showToast]);

  // 🔧 FIX: Memoized calculations to prevent unnecessary re-calculations
  const skillsStats = React.useMemo(() => {
    const validSkills = skillsList.filter(s => s.name.trim());
    const totalSkills = validSkills.length;
    const skillsWithRating = validSkills.filter(s => s.rating > 0);
    const averageRating = skillsWithRating.length > 0 
      ? (skillsWithRating.reduce((sum, s) => sum + s.rating, 0) / skillsWithRating.length).toFixed(1)
      : 0;
    
    return { totalSkills, averageRating, hasRatings: skillsWithRating.length > 0 };
  }, [skillsList]);

  return (
    <div className="mt-4">
      <div className="card shadow-sm border-0">
        <div className="card-body">
          <h2 className="h5 mb-1 d-flex align-items-center">
            <Award size={20} className="me-2 text-warning" />
            Skills
          </h2>
          <p className="text-muted mb-4">
            Add your top professional key skills and rate your proficiency
          </p>

          <div className="mb-4">
            {skillsList.map((item, idx) => (
              <div key={idx} className="card border shadow-sm mb-3">
                <div className="card-body py-3">
                  <div className="row align-items-center">
                    <div className="col-auto">
                      <div className="d-flex align-items-center justify-content-center bg-primary text-white rounded-circle" 
                           style={{ width: '32px', height: '32px', fontSize: '0.875rem' }}>
                        {idx + 1}
                      </div>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label mb-1 fw-semibold d-flex align-items-center">
                        <Target size={16} className="me-2 text-muted" />
                        Skill Name
                      </label>
                      <input
                        type="text"
                        value={item.name}
                        onChange={e => handleChange(idx, 'name', e.target.value)}
                        className="form-control"
                        placeholder="e.g. JavaScript, Marketing, Design"
                      />
                    </div>

                    <div className="col-md-4">
                      <label className="form-label mb-1 fw-semibold d-flex align-items-center">
                        <Star size={16} className="me-2 text-muted" />
                        Proficiency
                      </label>
                      <div className="d-flex align-items-center">
                        <Rating
                          style={{ maxWidth: 120 }}
                          value={item.rating}
                          onChange={val => handleChange(idx, 'rating', val)}
                        />
                        <span className="ms-2 text-muted small">
                          {item.rating}/5
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="d-flex justify-content-between align-items-center">
            <div className="d-flex gap-2">
              <button 
                type="button" 
                onClick={addSkill}
                className="btn btn-outline-primary btn-sm d-inline-flex align-items-center"
              >
                <Plus size={16} className="me-2" />
                Add Skill
              </button>
              
              <button 
                type="button" 
                onClick={removeSkill}
                disabled={skillsList.length <= 1}
                className="btn btn-outline-danger btn-sm d-inline-flex align-items-center"
              >
                <Minus size={16} className="me-2" />
                Remove
              </button>
            </div>

            <button 
              type="button" 
              disabled={loading} 
              onClick={saveSkills}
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
                  Save Skills
                </>
              )}
            </button>
          </div>

          {skillsList.length > 0 && (
            <div className="mt-3 p-3 bg-light rounded">
              <small className="text-muted d-flex align-items-center">
                <Award size={14} className="me-2" />
                Total Skills: <strong className="ms-1">{skillsStats.totalSkills}</strong>
                {skillsStats.hasRatings && (
                  <>
                    <span className="ms-3">
                      Average Rating: <strong>{skillsStats.averageRating}/5</strong>
                    </span>
                  </>
                )}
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

export default Skills;
