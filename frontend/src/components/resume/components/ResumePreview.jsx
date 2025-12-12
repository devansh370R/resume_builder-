import React, { useContext, useEffect } from "react";
import { ResumeInfoContext } from "@/contexts/ResumeInfoContext";

export default function ResumePreview() {
  const { resumeInfo } = useContext(ResumeInfoContext);

  useEffect(() => {
    console.log('[ResumePreview] Data updated:', resumeInfo);
  }, [resumeInfo]);

  // Format date helper returns year string
  const formatDate = (date) => {
    if (!date) return "";
    return new Date(date).getFullYear();
  };

  // Parse bullet points from summary text
  const parseWorkSummary = (summary) => {
    if (!summary) return [];
    if (Array.isArray(summary)) return summary;
    return summary.split('\n').filter(item => item.trim().length > 0);
  };

  return (
    <div style={{
      background: '#f5f5f5',
      padding: '20px',
      display: 'flex',
      justifyContent: 'center',
      minHeight: '100vh',
    }}>
      {/* A4 Container: 210mm × 297mm converted approximately to pixels at 96dpi */}
      <div style={{
        width: '794px',    // 8.27 inch * 96 dpi
        height: '1123px',  // 11.69 inch * 96 dpi
        background: '#fff',
        padding: '40px',
        fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
        margin: 0,
        boxSizing: 'border-box',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        borderRadius: '8px',
        overflowY: 'auto',
      }}>

        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          marginBottom: '30px'
        }}>
          <div style={{ fontSize: '28px', fontWeight: '700' }}>
            {resumeInfo?.firstName || "First Name"} {resumeInfo?.lastName || "Last Name"}
          </div>
          <div style={{ fontSize: '18px', fontWeight: '400' }}>
            {resumeInfo?.jobTitle || "Job Title"}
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
              <strong>Phone:</strong> {resumeInfo?.phone || "Not provided"}<br />
              <strong>Email:</strong> {resumeInfo?.email || "Not provided"}
            </div>
            <div>
              <strong>Address:</strong> {resumeInfo?.address || "Not provided"}<br />
              <strong>Portfolio:</strong> {resumeInfo?.portfolio || "Not provided"}
            </div>
          </div>
        </div>

        {/* Summary */}
        {(resumeInfo?.summery || resumeInfo?.summary) && (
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
              {resumeInfo?.summery || resumeInfo?.summary}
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

          {resumeInfo?.Experience && resumeInfo.Experience.length > 0 ? (
            resumeInfo.Experience.map((exp, idx) => (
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

          {resumeInfo?.Experience && resumeInfo.Experience.length > 0 && (
            <hr style={{
              border: 'none',
              borderTop: '1px solid #ccc',
              margin: '15px 0'
            }} />
          )}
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

          {resumeInfo?.education && resumeInfo.education.length > 0 ? (
            resumeInfo.education.map((edu, idx) => (
              <div key={idx} style={{ marginBottom: '20px' }}>
                <div style={{ fontWeight: '700', marginBottom: '3px' }}>
                  {edu.degree || "Degree"}
                  {edu.major && ` in ${edu.major}`}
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
        {resumeInfo?.skills && resumeInfo.skills.length > 0 && (
          <div style={{ marginBottom: '30px' }}>
            <div style={{
              fontSize: '14px',
              textTransform: 'uppercase',
              fontWeight: '700',
              marginBottom: '10px'
            }}>
              Skills
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '15px'
            }}>
              {resumeInfo.skills.map((skill, idx) => (
                <div key={idx}>
                  <strong>{skill.name}</strong>
                  {skill.rating && ` - ${skill.rating}/5`}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Certificates */}
        {resumeInfo?.certificates && resumeInfo.certificates.length > 0 && (
          <div style={{ marginBottom: '30px' }}>
            <div style={{
              fontSize: '14px',
              textTransform: 'uppercase',
              fontWeight: '700',
              marginBottom: '10px'
            }}>
              Certificates
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '15px'
            }}>
              {resumeInfo.certificates.map((cert, idx) => (
                <div key={idx}>
                  <strong>{cert.title} | {cert.year}</strong><br />
                  {cert.issuer}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live preview indicator */}
        <div style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          background: '#28a745',
          color: 'white',
          padding: '5px 10px',
          borderRadius: '15px',
          fontSize: '12px',
          fontWeight: 'bold',
          zIndex: 1000
        }}>
          ● Live Preview
        </div>

      </div>
    </div>
  );
}
