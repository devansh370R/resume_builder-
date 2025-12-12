import React, { useState, useEffect } from 'react';
import { Modal, Row, Col, Card, Spinner, Alert, Button } from 'react-bootstrap';
import api from '../api';

const TemplateChooser = ({ show, onHide, onSelectTemplate }) => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  useEffect(() => {
    if (show) {
      fetchTemplates();
    }
  }, [show]);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('📡 Fetching templates from /admin/templates/public');
      
      // Call the public endpoint (NO AUTH REQUIRED)
      const { data } = await api.get('/admin/templates/public');
      
      console.log('✅ Templates response:', data);
      
      if (data.success && Array.isArray(data.templates)) {
        setTemplates(data.templates);
        
        // Auto-select default template
        const defaultTemplate = data.templates.find(t => t.isDefault);
        if (defaultTemplate) {
          setSelectedTemplate(defaultTemplate.id);
        } else if (data.templates.length > 0) {
          setSelectedTemplate(data.templates[0].id);
        }
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('❌ Error fetching templates:', err);
      console.error('Error details:', err.response?.data);
      
      setError(
        err.response?.data?.message || 
        err.message || 
        'Failed to load templates. Please contact the administrator.'
      );
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTemplate = () => {
    if (selectedTemplate && onSelectTemplate) {
      onSelectTemplate(selectedTemplate);
    }
  };

  return (
    <Modal show={show} onHide={onHide} size="xl" centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <i className="fas fa-file-alt me-2"></i>
          Choose a Resume Template
        </Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ minHeight: '400px' }}>
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" style={{ width: '3rem', height: '3rem' }} />
            <p className="mt-3">Loading templates...</p>
          </div>
        ) : error ? (
          <Alert variant="danger">
            <Alert.Heading>
              <i className="fas fa-exclamation-triangle me-2"></i>
              Failed to Load Templates
            </Alert.Heading>
            <p>{error}</p>
            <hr />
            <div className="d-flex justify-content-between align-items-center">
              <span className="small">Please try again or contact support if the problem persists.</span>
              <Button variant="outline-danger" size="sm" onClick={fetchTemplates}>
                <i className="fas fa-redo me-1"></i>
                Retry
              </Button>
            </div>
          </Alert>
        ) : templates.length === 0 ? (
          <Alert variant="warning">
            <Alert.Heading>
              <i className="fas fa-info-circle me-2"></i>
              No Templates Available
            </Alert.Heading>
            <p>No templates are currently available. Please contact the administrator.</p>
          </Alert>
        ) : (
          <>
            <p className="text-muted mb-3">
              Select a template to start creating your resume. You can change it later.
            </p>
            <Row>
              {templates.map((template) => (
                <Col md="4" key={template.id} className="mb-3">
                  <Card 
                    className={`h-100 cursor-pointer ${selectedTemplate === template.id ? 'border-primary shadow' : ''}`}
                    onClick={() => setSelectedTemplate(template.id)}
                    style={{ 
                      cursor: 'pointer',
                      transition: 'all 0.3s',
                      borderWidth: selectedTemplate === template.id ? '2px' : '1px'
                    }}
                  >
                    {/* Preview Image */}
                    <div 
                      style={{ 
                        height: '200px', 
                        overflow: 'hidden', 
                        background: '#f8f9fa',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {template.previewUrl || template.preview ? (
                        <img 
                          src={template.previewUrl || template.preview} 
                          alt={template.name}
                          style={{ 
                            width: '100%', 
                            height: '100%', 
                            objectFit: 'cover' 
                          }}
                        />
                      ) : (
                        <div className="text-center p-3">
                          <i className="fas fa-file-alt fa-3x text-muted mb-2"></i>
                          <p className="text-muted small mb-0">No preview available</p>
                        </div>
                      )}
                    </div>

                    {/* Template Info */}
                    <Card.Body>
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <Card.Title className="mb-0 h6">{template.name}</Card.Title>
                        {template.isDefault && (
                          <span className="badge bg-primary">Default</span>
                        )}
                      </div>
                      <Card.Text className="small text-muted">
                        {template.description || 'Professional resume template'}
                      </Card.Text>
                      {template.category && (
                        <span className="badge bg-info text-dark">
                          {template.category}
                        </span>
                      )}
                      
                      {selectedTemplate === template.id && (
                        <div className="mt-2">
                          <i className="fas fa-check-circle text-primary me-1"></i>
                          <span className="small text-primary fw-bold">Selected</span>
                        </div>
                      )}
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          </>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide} disabled={loading}>
          Cancel
        </Button>
        <Button 
          variant="primary" 
          onClick={handleSelectTemplate}
          disabled={!selectedTemplate || loading}
        >
          <i className="fas fa-check me-2"></i>
          Continue with Selected Template
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default TemplateChooser;
