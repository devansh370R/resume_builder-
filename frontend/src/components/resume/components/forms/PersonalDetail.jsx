import React, { useContext, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { User, Save, LoaderCircle, Mail, Phone, MapPin, Briefcase } from 'lucide-react';

import api from '@/api';
import { ResumeInfoContext } from '@/contexts/ResumeInfoContext';
import { useToaster } from '@/components/resume/components/ui/Toaster';

function PersonalDetail({ enabledNext }) {
  const { resumeId } = useParams();
  const { resumeInfo, setResumeInfo } = useContext(ResumeInfoContext);
  const { showToast } = useToaster();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    jobTitle: '',
    address: '',
    phone: '',
    email: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (resumeInfo) {
      setFormData({
        firstName: resumeInfo.firstName || '',
        lastName: resumeInfo.lastName || '',
        jobTitle: resumeInfo.jobTitle || '',
        address: resumeInfo.address || '',
        phone: resumeInfo.phone || '',
        email: resumeInfo.email || ''
      });
    }
  }, [resumeInfo]);

  const handleInputChange = (e) => {
    enabledNext(false);
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setResumeInfo(prev => ({ ...prev, [name]: value }));
  };

  const onSave = async (e) => {
    e.preventDefault();
    if (loading) return;

    if (!formData.firstName || !formData.lastName || !formData.jobTitle || 
        !formData.address || !formData.phone || !formData.email) {
      showToast('Please fill in all required fields', { type: 'error' });
      return;
    }

    setLoading(true);
    try {
      console.log('Saving personal details:', formData);
      
      const response = await api.put(`/resumes/${resumeId}/personal-details`, formData);
      console.log('API Response:', response);
      
      showToast('Details updated successfully!', { type: 'success' });
      enabledNext(true);
    } catch (err) {
      console.error('Save error:', err.response?.data || err);
      
      try {
        await api.put(`/resumes/${resumeId}`, { data: formData });
        showToast('Details updated successfully!', { type: 'success' });
        enabledNext(true);
      } catch (fallbackErr) {
        console.error('Fallback error:', fallbackErr.response?.data || fallbackErr);
        showToast('Server error, please try again', { type: 'error' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-4">
      <div className="card shadow-sm border-0" style={{ borderTop: '4px solid #0d6efd' }}>
        <div className="card-body">
          <h2 className="h5 mb-1 d-flex align-items-center">
            <User size={20} className="me-2 text-primary" />
            Personal Details
          </h2>
          <p className="text-muted mb-4">Get started with the basic information</p>

          <form onSubmit={onSave}>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label fw-semibold d-flex align-items-center">
                  <User size={16} className="me-2 text-muted" />
                  First Name
                </label>
                <input
                  type="text"
                  name="firstName"
                  required
                  value={formData.firstName}
                  onChange={handleInputChange}
                  className="form-control"
                  placeholder="Enter your first name"
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold d-flex align-items-center">
                  <User size={16} className="me-2 text-muted" />
                  Last Name
                </label>
                <input
                  type="text"
                  name="lastName"
                  required
                  value={formData.lastName}
                  onChange={handleInputChange}
                  className="form-control"
                  placeholder="Enter your last name"
                />
              </div>

              <div className="col-12">
                <label className="form-label fw-semibold d-flex align-items-center">
                  <Briefcase size={16} className="me-2 text-muted" />
                  Job Title
                </label>
                <input
                  type="text"
                  name="jobTitle"
                  required
                  value={formData.jobTitle}
                  onChange={handleInputChange}
                  className="form-control"
                  placeholder="e.g. Software Engineer, Marketing Manager"
                />
              </div>

              <div className="col-12">
                <label className="form-label fw-semibold d-flex align-items-center">
                  <MapPin size={16} className="me-2 text-muted" />
                  Address
                </label>
                <input
                  type="text"
                  name="address"
                  required
                  value={formData.address}
                  onChange={handleInputChange}
                  className="form-control"
                  placeholder="Enter your full address"
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold d-flex align-items-center">
                  <Phone size={16} className="me-2 text-muted" />
                  Phone
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="form-control"
                  placeholder="+1 (555) 123-4567"
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold d-flex align-items-center">
                  <Mail size={16} className="me-2 text-muted" />
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                  className="form-control"
                  placeholder="your.email@example.com"
                />
              </div>
            </div>

            <div className="d-flex justify-content-end mt-4">
              <button
                type="submit"
                disabled={loading}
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
                    Save Details
                  </>
                )}
              </button>
            </div>
          </form>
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

export default PersonalDetail;
