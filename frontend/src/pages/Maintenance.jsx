import React from 'react';
import { Container } from 'react-bootstrap';
import '../components/CSS/Maintenance.css';

const Maintenance = () => {
  return (
    <div className="maintenance-page">
      <Container className="text-center maintenance-container">
        <div className="maintenance-content">
          {/* Icon */}
          <div className="maintenance-icon mb-4">
            <i className="fas fa-tools fa-5x text-warning"></i>
          </div>

          {/* Title */}
          <h1 className="maintenance-title mb-3">
            🔧 We'll Be Right Back!
          </h1>

          {/* Description */}
          <p className="maintenance-description lead text-muted mb-4">
            Our resume builder is currently undergoing scheduled maintenance to bring you better features.
          </p>

          <div className="maintenance-details">
            <div className="detail-box">
              <i className="fas fa-clock fa-2x text-primary mb-2"></i>
              <h5>Estimated Time</h5>
              <p className="text-muted">We'll be back shortly</p>
            </div>

            <div className="detail-box">
              <i className="fas fa-wrench fa-2x text-success mb-2"></i>
              <h5>What's Happening?</h5>
              <p className="text-muted">System upgrades & improvements</p>
            </div>

            <div className="detail-box">
              <i className="fas fa-shield-alt fa-2x text-info mb-2"></i>
              <h5>Your Data</h5>
              <p className="text-muted">All your resumes are safe</p>
            </div>
          </div>

          {/* Contact Info */}
          <div className="mt-5">
            <p className="text-muted">
              Need urgent assistance? Contact us at{' '}
              <a href="mailto:support@resumebuilder.com" className="text-primary">
                support@resumebuilder.com
              </a>
            </p>
          </div>

          {/* Animated Progress */}
          <div className="progress-container mt-4">
            <div className="progress" style={{ height: '6px' }}>
              <div 
                className="progress-bar progress-bar-striped progress-bar-animated bg-warning" 
                role="progressbar" 
                style={{ width: '100%' }}
              ></div>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
};

export default Maintenance;
