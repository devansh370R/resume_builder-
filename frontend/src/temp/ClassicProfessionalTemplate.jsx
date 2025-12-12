// File: ClassicProfessionalTemplate.jsx
import React from 'react';

const ClassicProfessionalTemplate = ({ resumeData }) => {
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
        .resume-template {
          width: 210mm;
          min-height: 297mm;
          background: white;
          margin: 0 auto;
          padding: 20mm;
          box-shadow: 0 0 10px rgba(0,0,0,0.1);
          font-family: 'Arial', sans-serif;
          color: #333;
          line-height: 1.6;
        }

        .resume-header {
          text-align: center;
          border-bottom: 3px solid #2c3e50;
          padding-bottom: 20px;
          margin-bottom: 30px;
        }

        .resume-name {
          font-size: 32px;
          font-weight: bold;
          color: #2c3e50;
          margin: 0 0 5px 0;
          text-transform: uppercase;
          letter-spacing: 2px;
        }

        .resume-title {
          font-size: 18px;
          color: #7f8c8d;
          margin: 0 0 15px 0;
          font-weight: 300;
        }

        .resume-contact {
          display: flex;
          justify-content: center;
          gap: 20px;
          flex-wrap: wrap;
          font-size: 14px;
          color: #555;
        }

        .contact-item {
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .section {
          margin-bottom: 30px;
        }

        .section-title {
          font-size: 20px;
          font-weight: bold;
          color: #2c3e50;
          border-bottom: 2px solid #3498db;
          padding-bottom: 8px;
          margin-bottom: 15px;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .summary-text {
          text-align: justify;
          font-size: 14px;
          line-height: 1.8;
          color: #555;
        }

        .experience-item {
          margin-bottom: 20px;
        }

        .experience-header {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          margin-bottom: 5px;
        }

        .experience-position {
          font-size: 16px;
          font-weight: bold;
          color: #2c3e50;
        }

        .experience-company {
          font-size: 14px;
          color: #3498db;
          font-weight: 600;
          margin-bottom: 3px;
        }

        .experience-location {
          font-size: 13px;
          color: #7f8c8d;
          margin-bottom: 8px;
        }

        .experience-date {
          font-size: 13px;
          color: #7f8c8d;
          font-style: italic;
        }

        .experience-description {
          font-size: 14px;
          color: #555;
          line-height: 1.7;
          margin-top: 8px;
        }

        .education-item {
          margin-bottom: 20px;
        }

        .education-degree {
          font-size: 16px;
          font-weight: bold;
          color: #2c3e50;
        }

        .education-school {
          font-size: 14px;
          color: #3498db;
          font-weight: 600;
        }

        .education-details {
          font-size: 13px;
          color: #7f8c8d;
          margin-top: 3px;
        }

        .education-description {
          font-size: 14px;
          color: #555;
          margin-top: 8px;
        }

        .skills-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 12px;
        }

        .skill-item {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .skill-name {
          font-size: 14px;
          color: #2c3e50;
          font-weight: 500;
          flex: 1;
        }

        .skill-rating {
          display: flex;
          gap: 3px;
        }

        .skill-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #e0e0e0;
        }

        .skill-dot.filled {
          background: #3498db;
        }

        @media print {
          .resume-template {
            box-shadow: none;
            margin: 0;
          }
        }
      `}</style>

      <div className="resume-template">
        {/* Header Section */}
        <div className="resume-header">
          <h1 className="resume-name">
            {personalDetails.firstName || ''} {personalDetails.lastName || ''}
          </h1>
          {personalDetails.jobTitle && (
            <p className="resume-title">{personalDetails.jobTitle}</p>
          )}
          <div className="resume-contact">
            {personalDetails.email && (
              <span className="contact-item">
                ✉ {personalDetails.email}
              </span>
            )}
            {personalDetails.phone && (
              <span className="contact-item">
                ☎ {personalDetails.phone}
              </span>
            )}
            {personalDetails.address && (
              <span className="contact-item">
                📍 {personalDetails.address}
              </span>
            )}
          </div>
        </div>

        {/* Summary Section */}
        {summary && (
          <div className="section">
            <h2 className="section-title">Professional Summary</h2>
            <p className="summary-text">{summary}</p>
          </div>
        )}

        {/* Experience Section */}
        {experiences.length > 0 && (
          <div className="section">
            <h2 className="section-title">Work Experience</h2>
            {experiences.map((exp, index) => (
              <div key={index} className="experience-item">
                <div className="experience-header">
                  <div>
                    <div className="experience-position">{exp.title}</div>
                    <div className="experience-company">{exp.companyName}</div>
                    {(exp.city || exp.state) && (
                      <div className="experience-location">
                        {exp.city}{exp.city && exp.state ? ', ' : ''}{exp.state}
                      </div>
                    )}
                  </div>
                  <div className="experience-date">
                    {exp.startDate && new Date(exp.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    {' - '}
                    {exp.endDate ? new Date(exp.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Present'}
                  </div>
                </div>
                {exp.workSummery && (
                  <div className="experience-description">{exp.workSummery}</div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Education Section */}
        {educations.length > 0 && (
          <div className="section">
            <h2 className="section-title">Education</h2>
            {educations.map((edu, index) => (
              <div key={index} className="education-item">
                <div className="education-degree">
                  {edu.degree} {edu.major && `in ${edu.major}`}
                </div>
                <div className="education-school">{edu.universityName}</div>
                <div className="education-details">
                  {edu.startDate && new Date(edu.startDate).getFullYear()}
                  {' - '}
                  {edu.endDate ? new Date(edu.endDate).getFullYear() : 'Present'}
                </div>
                {edu.description && (
                  <div className="education-description">{edu.description}</div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Skills Section */}
        {skills.length > 0 && (
          <div className="section">
            <h2 className="section-title">Skills</h2>
            <div className="skills-grid">
              {skills.map((skill, index) => (
                <div key={index} className="skill-item">
                  <span className="skill-name">{skill.name}</span>
                  <div className="skill-rating">
                    {[1, 2, 3, 4, 5].map((level) => (
                      <div
                        key={level}
                        className={`skill-dot ${level <= skill.rating ? 'filled' : ''}`}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default ClassicProfessionalTemplate;
