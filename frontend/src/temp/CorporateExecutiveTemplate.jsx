// File: CorporateExecutiveTemplate.jsx
import React from 'react';

const CorporateExecutiveTemplate = ({ resumeData }) => {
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
        .corporate-resume {
          width: 210mm;
          min-height: 297mm;
          background: white;
          margin: 0 auto;
          font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
        }

        .corporate-header {
          background: #1e40af;
          color: white;
          padding: 40px 50px;
        }

        .corporate-name {
          font-size: 38px;
          font-weight: 700;
          margin: 0 0 5px 0;
        }

        .corporate-title {
          font-size: 20px;
          opacity: 0.9;
          font-weight: 300;
        }

        .corporate-contact {
          display: flex;
          gap: 25px;
          margin-top: 20px;
          font-size: 14px;
        }

        .corporate-body {
          padding: 40px 50px;
        }

        .corporate-section {
          margin-bottom: 35px;
        }

        .corporate-section-title {
          font-size: 16px;
          font-weight: 700;
          color: #1e40af;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 20px;
          padding-bottom: 10px;
          border-bottom: 3px solid #1e40af;
        }

        .corporate-exp-item {
          margin-bottom: 25px;
          display: flex;
          gap: 20px;
        }

        .corporate-exp-date {
          width: 130px;
          flex-shrink: 0;
          font-size: 13px;
          color: #666;
          font-weight: 600;
        }

        .corporate-exp-content {
          flex: 1;
        }

        .corporate-exp-title {
          font-size: 17px;
          font-weight: 700;
          color: #1a1a1a;
          margin-bottom: 3px;
        }

        .corporate-exp-company {
          font-size: 15px;
          color: #1e40af;
          font-weight: 600;
          margin-bottom: 8px;
        }

        .corporate-exp-desc {
          font-size: 14px;
          line-height: 1.7;
          color: #4a4a4a;
        }

        .corporate-skills-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 15px;
        }

        .corporate-skill {
          padding: 12px;
          background: #f0f4f8;
          border-left: 4px solid #1e40af;
          font-size: 14px;
          font-weight: 500;
        }

        .corporate-summary {
          font-size: 15px;
          line-height: 1.9;
          color: #4a4a4a;
          background: #f0f4f8;
          padding: 20px;
          border-radius: 4px;
        }
      `}</style>

      <div className="corporate-resume">
        {/* Header */}
        <div className="corporate-header">
          <h1 className="corporate-name">
            {personalDetails.firstName} {personalDetails.lastName}
          </h1>
          <p className="corporate-title">{personalDetails.jobTitle}</p>
          <div className="corporate-contact">
            {personalDetails.email && <span>📧 {personalDetails.email}</span>}
            {personalDetails.phone && <span>📱 {personalDetails.phone}</span>}
            {personalDetails.address && <span>📍 {personalDetails.address}</span>}
          </div>
        </div>

        {/* Body */}
        <div className="corporate-body">
          {/* Summary */}
          {summary && (
            <div className="corporate-section">
              <h2 className="corporate-section-title">Executive Summary</h2>
              <p className="corporate-summary">{summary}</p>
            </div>
          )}

          {/* Experience */}
          {experiences.length > 0 && (
            <div className="corporate-section">
              <h2 className="corporate-section-title">Professional Experience</h2>
              {experiences.map((exp, index) => (
                <div key={index} className="corporate-exp-item">
                  <div className="corporate-exp-date">
                    {exp.startDate && new Date(exp.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    {' - '}
                    {exp.endDate ? new Date(exp.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Present'}
                  </div>
                  <div className="corporate-exp-content">
                    <div className="corporate-exp-title">{exp.title}</div>
                    <div className="corporate-exp-company">
                      {exp.companyName}
                      {(exp.city || exp.state) && ` | ${exp.city}${exp.city && exp.state ? ', ' : ''}${exp.state}`}
                    </div>
                    {exp.workSummery && <p className="corporate-exp-desc">{exp.workSummery}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Education */}
          {educations.length > 0 && (
            <div className="corporate-section">
              <h2 className="corporate-section-title">Education</h2>
              {educations.map((edu, index) => (
                <div key={index} className="corporate-exp-item">
                  <div className="corporate-exp-date">
                    {edu.startDate && new Date(edu.startDate).getFullYear()}
                    {' - '}
                    {edu.endDate ? new Date(edu.endDate).getFullYear() : 'Present'}
                  </div>
                  <div className="corporate-exp-content">
                    <div className="corporate-exp-title">
                      {edu.degree} {edu.major && `in ${edu.major}`}
                    </div>
                    <div className="corporate-exp-company">{edu.universityName}</div>
                    {edu.description && <p className="corporate-exp-desc">{edu.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Skills */}
          {skills.length > 0 && (
            <div className="corporate-section">
              <h2 className="corporate-section-title">Core Competencies</h2>
              <div className="corporate-skills-grid">
                {skills.map((skill, index) => (
                  <div key={index} className="corporate-skill">{skill.name}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default CorporateExecutiveTemplate;
