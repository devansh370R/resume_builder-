// File: ModernCreativeTemplate.jsx
import React from 'react';

const ModernCreativeTemplate = ({ resumeData }) => {
  const {
    personalDetails = {},
    experiences = [],
    educations = [],
    skills = [],
    summary = ''
  } = resumeData || {};

  return (
    <>
      <style>{`
        .modern-resume {
          width: 210mm;
          min-height: 297mm;
          background: white;
          margin: 0 auto;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          display: flex;
        }

        .modern-sidebar {
          width: 35%;
          background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 40px 30px;
        }

        .modern-main {
          width: 65%;
          padding: 40px;
          background: white;
        }

        .modern-photo {
          width: 120px;
          height: 120px;
          border-radius: 50%;
          background: white;
          margin: 0 auto 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 48px;
          color: #667eea;
          font-weight: bold;
        }

        .modern-name {
          font-size: 28px;
          font-weight: 700;
          margin-bottom: 5px;
          text-align: center;
        }

        .modern-title {
          font-size: 16px;
          text-align: center;
          opacity: 0.9;
          margin-bottom: 30px;
        }

        .modern-contact {
          margin-bottom: 30px;
        }

        .modern-contact-item {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 12px;
          font-size: 14px;
        }

        .modern-section-title {
          font-size: 20px;
          font-weight: 600;
          margin-bottom: 20px;
          color: #2d3748;
          border-bottom: 3px solid #667eea;
          padding-bottom: 8px;
        }

        .modern-sidebar .modern-section-title {
          color: white;
          border-bottom-color: rgba(255,255,255,0.3);
        }

        .modern-exp-item {
          margin-bottom: 25px;
        }

        .modern-exp-title {
          font-size: 18px;
          font-weight: 600;
          color: #667eea;
          margin-bottom: 5px;
        }

        .modern-exp-company {
          font-size: 16px;
          font-weight: 600;
          color: #2d3748;
          margin-bottom: 3px;
        }

        .modern-exp-date {
          font-size: 13px;
          color: #718096;
          margin-bottom: 8px;
        }

        .modern-exp-desc {
          font-size: 14px;
          color: #4a5568;
          line-height: 1.6;
        }

        .modern-edu-item {
          margin-bottom: 20px;
        }

        .modern-skill-item {
          margin-bottom: 15px;
        }

        .modern-skill-name {
          font-size: 14px;
          margin-bottom: 5px;
        }

        .modern-skill-bar {
          width: 100%;
          height: 8px;
          background: rgba(255,255,255,0.2);
          border-radius: 10px;
          overflow: hidden;
        }

        .modern-skill-fill {
          height: 100%;
          background: white;
          border-radius: 10px;
          transition: width 0.3s;
        }

        .modern-summary {
          font-size: 14px;
          line-height: 1.8;
          color: #4a5568;
          margin-bottom: 30px;
        }
      `}</style>

      <div className="modern-resume">
        {/* Sidebar */}
        <div className="modern-sidebar">
          <div className="modern-photo">
            {personalDetails.firstName?.[0]}{personalDetails.lastName?.[0]}
          </div>
          
          <h1 className="modern-name">
            {personalDetails.firstName} {personalDetails.lastName}
          </h1>
          <p className="modern-title">{personalDetails.jobTitle}</p>

          {/* Contact */}
          <div className="modern-contact">
            <h3 className="modern-section-title">Contact</h3>
            {personalDetails.email && (
              <div className="modern-contact-item">
                <span>✉</span>
                <span>{personalDetails.email}</span>
              </div>
            )}
            {personalDetails.phone && (
              <div className="modern-contact-item">
                <span>☎</span>
                <span>{personalDetails.phone}</span>
              </div>
            )}
            {personalDetails.address && (
              <div className="modern-contact-item">
                <span>📍</span>
                <span>{personalDetails.address}</span>
              </div>
            )}
          </div>

          {/* Skills */}
          {skills.length > 0 && (
            <div>
              <h3 className="modern-section-title">Skills</h3>
              {skills.map((skill, index) => (
                <div key={index} className="modern-skill-item">
                  <div className="modern-skill-name">{skill.name}</div>
                  <div className="modern-skill-bar">
                    <div className="modern-skill-fill" style={{ width: `${(skill.rating / 5) * 100}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Main Content */}
        <div className="modern-main">
          {/* Summary */}
          {summary && (
            <div style={{ marginBottom: '30px' }}>
              <h2 className="modern-section-title">About Me</h2>
              <p className="modern-summary">{summary}</p>
            </div>
          )}

          {/* Experience */}
          {experiences.length > 0 && (
            <div style={{ marginBottom: '30px' }}>
              <h2 className="modern-section-title">Experience</h2>
              {experiences.map((exp, index) => (
                <div key={index} className="modern-exp-item">
                  <div className="modern-exp-title">{exp.title}</div>
                  <div className="modern-exp-company">{exp.companyName}</div>
                  <div className="modern-exp-date">
                    {exp.startDate && new Date(exp.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    {' - '}
                    {exp.endDate ? new Date(exp.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Present'}
                    {(exp.city || exp.state) && ` • ${exp.city}${exp.city && exp.state ? ', ' : ''}${exp.state}`}
                  </div>
                  {exp.workSummery && <p className="modern-exp-desc">{exp.workSummery}</p>}
                </div>
              ))}
            </div>
          )}

          {/* Education */}
          {educations.length > 0 && (
            <div>
              <h2 className="modern-section-title">Education</h2>
              {educations.map((edu, index) => (
                <div key={index} className="modern-edu-item">
                  <div className="modern-exp-title">
                    {edu.degree} {edu.major && `in ${edu.major}`}
                  </div>
                  <div className="modern-exp-company">{edu.universityName}</div>
                  <div className="modern-exp-date">
                    {edu.startDate && new Date(edu.startDate).getFullYear()}
                    {' - '}
                    {edu.endDate ? new Date(edu.endDate).getFullYear() : 'Present'}
                  </div>
                  {edu.description && <p className="modern-exp-desc">{edu.description}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ModernCreativeTemplate;
