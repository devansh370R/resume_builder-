// File: MinimalistCleanTemplate.jsx
import React from 'react';

const MinimalistCleanTemplate = ({ resumeData }) => {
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
        .minimal-resume {
          width: 210mm;
          min-height: 297mm;
          background: white;
          margin: 0 auto;
          padding: 50px 60px;
          font-family: 'Georgia', serif;
          color: #1a1a1a;
        }

        .minimal-header {
          text-align: center;
          margin-bottom: 40px;
          padding-bottom: 30px;
          border-bottom: 1px solid #e0e0e0;
        }

        .minimal-name {
          font-size: 42px;
          font-weight: 300;
          letter-spacing: 2px;
          margin: 0 0 10px 0;
          text-transform: uppercase;
        }

        .minimal-title {
          font-size: 16px;
          color: #666;
          font-weight: 400;
          margin-bottom: 15px;
        }

        .minimal-contact {
          display: flex;
          justify-content: center;
          gap: 20px;
          font-size: 13px;
          color: #666;
        }

        .minimal-section {
          margin-bottom: 35px;
        }

        .minimal-section-title {
          font-size: 14px;
          font-weight: 600;
          letter-spacing: 3px;
          text-transform: uppercase;
          margin-bottom: 20px;
          color: #1a1a1a;
        }

        .minimal-item {
          margin-bottom: 25px;
          padding-left: 20px;
          border-left: 2px solid #e0e0e0;
        }

        .minimal-item-title {
          font-size: 18px;
          font-weight: 600;
          margin-bottom: 5px;
        }

        .minimal-item-subtitle {
          font-size: 15px;
          color: #666;
          margin-bottom: 5px;
        }

        .minimal-item-date {
          font-size: 13px;
          color: #999;
          font-style: italic;
          margin-bottom: 10px;
        }

        .minimal-item-desc {
          font-size: 14px;
          line-height: 1.7;
          color: #4a4a4a;
        }

        .minimal-skills {
          display: flex;
          flex-wrap: wrap;
          gap: 15px;
        }

        .minimal-skill {
          padding: 8px 16px;
          background: #f5f5f5;
          border-radius: 4px;
          font-size: 13px;
          color: #333;
        }

        .minimal-summary {
          font-size: 15px;
          line-height: 1.8;
          color: #4a4a4a;
          text-align: justify;
        }
      `}</style>

      <div className="minimal-resume">
        {/* Header */}
        <div className="minimal-header">
          <h1 className="minimal-name">
            {personalDetails.firstName} {personalDetails.lastName}
          </h1>
          <p className="minimal-title">{personalDetails.jobTitle}</p>
          <div className="minimal-contact">
            {personalDetails.email && <span>{personalDetails.email}</span>}
            {personalDetails.phone && <span>{personalDetails.phone}</span>}
            {personalDetails.address && <span>{personalDetails.address}</span>}
          </div>
        </div>

        {/* Summary */}
        {summary && (
          <div className="minimal-section">
            <h2 className="minimal-section-title">Profile</h2>
            <p className="minimal-summary">{summary}</p>
          </div>
        )}

        {/* Experience */}
        {experiences.length > 0 && (
          <div className="minimal-section">
            <h2 className="minimal-section-title">Experience</h2>
            {experiences.map((exp, index) => (
              <div key={index} className="minimal-item">
                <div className="minimal-item-title">{exp.title}</div>
                <div className="minimal-item-subtitle">{exp.companyName}</div>
                <div className="minimal-item-date">
                  {exp.startDate && new Date(exp.startDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  {' – '}
                  {exp.endDate ? new Date(exp.endDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Present'}
                </div>
                {exp.workSummery && <p className="minimal-item-desc">{exp.workSummery}</p>}
              </div>
            ))}
          </div>
        )}

        {/* Education */}
        {educations.length > 0 && (
          <div className="minimal-section">
            <h2 className="minimal-section-title">Education</h2>
            {educations.map((edu, index) => (
              <div key={index} className="minimal-item">
                <div className="minimal-item-title">
                  {edu.degree} {edu.major && `in ${edu.major}`}
                </div>
                <div className="minimal-item-subtitle">{edu.universityName}</div>
                <div className="minimal-item-date">
                  {edu.startDate && new Date(edu.startDate).getFullYear()}
                  {' – '}
                  {edu.endDate ? new Date(edu.endDate).getFullYear() : 'Present'}
                </div>
                {edu.description && <p className="minimal-item-desc">{edu.description}</p>}
              </div>
            ))}
          </div>
        )}

        {/* Skills */}
        {skills.length > 0 && (
          <div className="minimal-section">
            <h2 className="minimal-section-title">Skills</h2>
            <div className="minimal-skills">
              {skills.map((skill, index) => (
                <div key={index} className="minimal-skill">{skill.name}</div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default MinimalistCleanTemplate;
