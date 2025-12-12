import React from 'react';

const ModernElegantTemplate = ({ resumeData }) => {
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
          background: #f9fafb;
          margin: 0 auto;
          padding: 40px 60px;
          font-family: 'Helvetica Neue', Arial, sans-serif;
          color: #2d2d2d;
        }

        .modern-header {
          text-align: left;
          margin-bottom: 40px;
          padding-bottom: 25px;
          border-bottom: 3px solid #0077b6;
        }

        .modern-name {
          font-size: 40px;
          font-weight: 700;
          color: #023e8a;
          margin: 0;
        }

        .modern-title {
          font-size: 18px;
          color: #0096c7;
          font-weight: 500;
          margin: 5px 0 15px 0;
        }

        .modern-contact {
          font-size: 13px;
          color: #555;
          display: flex;
          flex-wrap: wrap;
          gap: 15px;
        }

        .modern-section {
          margin-bottom: 35px;
        }

        .modern-section-title {
          font-size: 16px;
          font-weight: 700;
          color: #023e8a;
          border-left: 5px solid #0077b6;
          padding-left: 10px;
          margin-bottom: 20px;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .modern-item {
          margin-bottom: 25px;
          padding-left: 10px;
        }

        .modern-item-title {
          font-size: 18px;
          font-weight: 600;
          color: #03045e;
          margin-bottom: 3px;
        }

        .modern-item-subtitle {
          font-size: 15px;
          color: #555;
          margin-bottom: 3px;
        }

        .modern-item-date {
          font-size: 13px;
          color: #777;
          font-style: italic;
          margin-bottom: 8px;
        }

        .modern-item-desc {
          font-size: 14px;
          color: #333;
          line-height: 1.6;
        }

        .modern-skills {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .modern-skill {
          padding: 6px 14px;
          background: #0077b6;
          color: white;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 500;
        }

        .modern-summary {
          font-size: 15px;
          color: #333;
          line-height: 1.7;
          text-align: justify;
        }
      `}</style>

      <div className="modern-resume">
        {/* Header */}
        <div className="modern-header">
          <h1 className="modern-name">
            {personalDetails.firstName} {personalDetails.lastName}
          </h1>
          <p className="modern-title">{personalDetails.jobTitle}</p>
          <div className="modern-contact">
            {personalDetails.email && <span>{personalDetails.email}</span>}
            {personalDetails.phone && <span>{personalDetails.phone}</span>}
            {personalDetails.address && <span>{personalDetails.address}</span>}
          </div>
        </div>

        {/* Summary */}
        {summary && (
          <div className="modern-section">
            <h2 className="modern-section-title">Profile</h2>
            <p className="modern-summary">{summary}</p>
          </div>
        )}

        {/* Experience */}
        {experiences.length > 0 && (
          <div className="modern-section">
            <h2 className="modern-section-title">Experience</h2>
            {experiences.map((exp, index) => (
              <div key={index} className="modern-item">
                <div className="modern-item-title">{exp.title}</div>
                <div className="modern-item-subtitle">{exp.companyName}</div>
                <div className="modern-item-date">
                  {exp.startDate && new Date(exp.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                  {' – '}
                  {exp.endDate
                    ? new Date(exp.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
                    : 'Present'}
                </div>
                {exp.workSummery && (
                  <p className="modern-item-desc">{exp.workSummery}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Education */}
        {educations.length > 0 && (
          <div className="modern-section">
            <h2 className="modern-section-title">Education</h2>
            {educations.map((edu, index) => (
              <div key={index} className="modern-item">
                <div className="modern-item-title">
                  {edu.degree} {edu.major && `in ${edu.major}`}
                </div>
                <div className="modern-item-subtitle">{edu.universityName}</div>
                <div className="modern-item-date">
                  {edu.startDate && new Date(edu.startDate).getFullYear()} {'–'}{' '}
                  {edu.endDate
                    ? new Date(edu.endDate).getFullYear()
                    : 'Present'}
                </div>
                {edu.description && (
                  <p className="modern-item-desc">{edu.description}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Skills */}
        {skills.length > 0 && (
          <div className="modern-section">
            <h2 className="modern-section-title">Skills</h2>
            <div className="modern-skills">
              {skills.map((skill, index) => (
                <div key={index} className="modern-skill">{skill.name}</div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default ModernElegantTemplate;
