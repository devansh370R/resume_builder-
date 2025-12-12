import React, { useState, useEffect } from "react";
import {
  Card,
  Container,
  Row,
  Col,
  Button,
  Badge,
  Modal,
  Form,
  Alert,
  Tab,
  Tabs
} from "react-bootstrap";
import api from "../api";

function TemplateManager() {
  const [templates, setTemplates] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [templateCode, setTemplateCode] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'professional',
    templateFile: null,
    templateFileName: '',
    previewFile: null,
    previewPreview: null
  });

  useEffect(() => {
    fetchTemplates();
    fetchStats();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/admin/templates');
      setTemplates(data.templates || []);
      setError(null);
    } catch (err) {
      setError('Failed to load templates');
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const { data } = await api.get('/admin/templates/stats');
      setStats(data.stats || {});
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const handlePreview = async (template) => {
    setSelectedTemplate(template);
    setShowPreviewModal(true);
    setLoadingPreview(true);
    setTemplateCode('');

    try {
      const { data } = await api.get(`/admin/templates/${template.id}/preview`);
      if (data.success && data.code) setTemplateCode(data.code);
    } catch (err) {
      console.error('Error loading code:', err);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleDelete = async (templateId, templateName) => {
    if (!window.confirm(`Delete "${templateName}"?`)) return;
    try {
      const { data } = await api.delete(`/admin/templates/${templateId}`);
      if (data.success) {
        setSuccess(`Template deleted successfully`);
        fetchTemplates();
        fetchStats();
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete template');
      setTimeout(() => setError(null), 5000);
    }
  };

  const handleToggleActive = async (templateId) => {
    try {
      const { data } = await api.put(`/admin/templates/${templateId}/toggle`);
      if (data.success) {
        setSuccess(`Template ${data.template.isActive ? 'activated' : 'deactivated'}`);
        fetchTemplates();
        fetchStats();
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError('Failed to toggle template status');
      setTimeout(() => setError(null), 5000);
    }
  };

  const handleSetDefault = async (templateId) => {
    if (!window.confirm('Set this template as default?')) return;
    try {
      const { data } = await api.put(`/admin/templates/${templateId}/set-default`);
      if (data.success) {
        setSuccess('Default template updated');
        fetchTemplates();
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError('Failed to set default template');
      setTimeout(() => setError(null), 5000);
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleTemplateFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validExtensions = ['.jsx', '.js'];
    const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    
    if (!validExtensions.includes(fileExtension)) {
      setError('Please upload a .jsx or .js file');
      setTimeout(() => setError(null), 5000);
      e.target.value = '';
      return;
    }

    if (file.size > 1 * 1024 * 1024) {
      setError('File must be less than 1MB');
      setTimeout(() => setError(null), 5000);
      e.target.value = '';
      return;
    }

    setFormData(prev => ({
      ...prev,
      templateFile: file,
      templateFileName: file.name
    }));
    setError(null);
  };

  const handlePreviewFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file');
      setTimeout(() => setError(null), 5000);
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be less than 5MB');
      setTimeout(() => setError(null), 5000);
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData(prev => ({
        ...prev,
        previewFile: file,
        previewPreview: reader.result
      }));
    };
    reader.onerror = () => {
      setError('Failed to read image file');
      setTimeout(() => setError(null), 5000);
    };
    reader.readAsDataURL(file);
    setError(null);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      setError('Template name is required');
      return;
    }

    if (!formData.description.trim()) {
      setError('Template description is required');
      return;
    }

    if (!formData.templateFile) {
      setError('Please upload a template file');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const uploadData = new FormData();
      uploadData.append('name', formData.name.trim());
      uploadData.append('description', formData.description.trim());
      uploadData.append('category', formData.category);
      uploadData.append('template', formData.templateFile);
      
      if (formData.previewFile) {
        uploadData.append('preview', formData.previewFile);
      }

      const { data } = await api.post('/admin/templates/upload', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (data.success) {
        setSuccess('Template uploaded successfully!');
        setShowUploadModal(false);
        setFormData({
          name: '',
          description: '',
          category: 'professional',
          templateFile: null,
          templateFileName: '',
          previewFile: null,
          previewPreview: null
        });
        fetchTemplates();
        fetchStats();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        throw new Error(data.message || 'Upload failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload template');
    } finally {
      setUploading(false);
    }
  };

  const closeUploadModal = () => {
    setShowUploadModal(false);
    setFormData({
      name: '',
      description: '',
      category: 'professional',
      templateFile: null,
      templateFileName: '',
      previewFile: null,
      previewPreview: null
    });
    setError(null);
  };

  const removeTemplateFile = () => {
    setFormData(prev => ({ ...prev, templateFile: null, templateFileName: '' }));
  };

  const removePreviewImage = () => {
    setFormData(prev => ({ ...prev, previewFile: null, previewPreview: null }));
  };

  return (
    <Container fluid>
      {success && (
        <Alert variant="success" dismissible onClose={() => setSuccess('')} className="mb-3">
          <i className="fas fa-check-circle me-2"></i>{success}
        </Alert>
      )}

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError(null)} className="mb-3">
          <i className="fas fa-exclamation-triangle me-2"></i>{error}
        </Alert>
      )}

      <Row className="mb-4">
        <Col md="4">
          <Card>
            <Card.Body className="text-center">
              <h3 className="text-primary">{stats.totalTemplates || 0}</h3>
              <p className="text-muted mb-0">Total Templates</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md="4">
          <Card>
            <Card.Body className="text-center">
              <h3 className="text-success">{stats.activeTemplates || 0}</h3>
              <p className="text-muted mb-0">Active Templates</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md="4">
          <Card>
            <Card.Body className="text-center">
              <Button variant="primary" onClick={() => setShowUploadModal(true)} className="w-100">
                <i className="fas fa-plus me-2"></i>Upload New Template
              </Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row>
        <Col md="12">
          <Card>
            <Card.Header>
              <Card.Title as="h4">Resume Templates</Card.Title>
              <p className="card-category mb-0">Manage available resume templates</p>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" />
                  <p className="mt-2">Loading templates...</p>
                </div>
              ) : templates.length === 0 ? (
                <div className="text-center py-5">
                  <i className="fas fa-inbox fa-3x text-muted mb-3"></i>
                  <p className="text-muted">No templates found. Upload your first template!</p>
                </div>
              ) : (
                <Row>
                  {templates.map((template) => (
                    <Col md="4" key={template.id} className="mb-4">
                      <Card className="h-100 shadow-sm">
                        <div 
                          className="template-preview bg-light d-flex align-items-center justify-content-center"
                          style={{ height: '200px', cursor: 'pointer', borderBottom: '1px solid #dee2e6' }}
                          onClick={() => handlePreview(template)}
                        >
                          {template.previewUrl || template.preview ? (
                            <img 
                              src={template.previewUrl || template.preview} 
                              alt={template.name}
                              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                            />
                          ) : (
                            <div className="text-center">
                              <i className="fas fa-file-code fa-3x text-muted mb-2"></i>
                              <p className="text-muted mb-0">No Preview</p>
                            </div>
                          )}
                        </div>
                        <Card.Body>
                          <div className="d-flex justify-content-between align-items-start mb-2">
                            <h5 className="mb-0">{template.name}</h5>
                            <div>
                              {template.isDefault && <Badge bg="primary" className="me-1">Default</Badge>}
                              <Badge bg={template.isActive ? 'success' : 'secondary'}>
                                {template.isActive ? 'Active' : 'Inactive'}
                              </Badge>
                            </div>
                          </div>
                          <p className="text-muted small mb-2">{template.description || 'No description'}</p>
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <small className="text-muted">
                              <i className="fas fa-users me-1"></i>{template.usageCount || 0} uses
                            </small>
                            <Badge bg="info">{template.category}</Badge>
                          </div>
                          <div className="d-grid gap-2">
                            <Button variant="outline-primary" size="sm" onClick={() => handlePreview(template)}>
                              <i className="fas fa-eye me-1"></i>Preview
                            </Button>
                            <div className="btn-group">
                              <Button 
                                variant={template.isActive ? 'outline-warning' : 'outline-success'}
                                size="sm"
                                onClick={() => handleToggleActive(template.id)}
                              >
                                {template.isActive ? 'Deactivate' : 'Activate'}
                              </Button>
                              {!template.isDefault && (
                                <Button 
                                  variant="outline-primary" 
                                  size="sm"
                                  onClick={() => handleSetDefault(template.id)}
                                >
                                  Set Default
                                </Button>
                              )}
                            </div>
                            <Button 
                              variant="outline-danger" 
                              size="sm"
                              onClick={() => handleDelete(template.id, template.name)}
                              disabled={template.isDefault}
                            >
                              <i className="fas fa-trash me-1"></i>
                              {template.isDefault ? 'Cannot Delete' : 'Delete'}
                            </Button>
                          </div>
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Upload Modal */}
      <Modal show={showUploadModal} onHide={closeUploadModal} size="lg" centered>
        <Modal.Header closeButton style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
          <Modal.Title>
            <i className="fas fa-cloud-upload-alt me-2"></i>Upload New Template
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleUploadSubmit}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Template Name <span className="text-danger">*</span></Form.Label>
              <Form.Control 
                type="text" 
                name="name" 
                value={formData.name} 
                onChange={handleFormChange} 
                placeholder="e.g., Modern Professional Template" 
                required 
                disabled={uploading} 
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Description <span className="text-danger">*</span></Form.Label>
              <Form.Control 
                as="textarea" 
                rows={3} 
                name="description" 
                value={formData.description} 
                onChange={handleFormChange} 
                placeholder="Describe your template..." 
                required 
                disabled={uploading} 
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Category</Form.Label>
              <Form.Select 
                name="category" 
                value={formData.category} 
                onChange={handleFormChange} 
                disabled={uploading}
              >
                <option value="professional">Professional</option>
                <option value="creative">Creative</option>
                <option value="traditional">Traditional</option>
                <option value="modern">Modern</option>
                <option value="minimalist">Minimalist</option>
                <option value="executive">Executive</option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Template File (.jsx/.js) <span className="text-danger">*</span></Form.Label>
              {formData.templateFileName ? (
                <div className="border rounded p-3 bg-success bg-opacity-10 d-flex justify-content-between align-items-center">
                  <div>
                    <i className="fas fa-check-circle text-success me-2"></i>
                    <strong>{formData.templateFileName}</strong>
                    <small className="text-muted ms-2">({(formData.templateFile.size / 1024).toFixed(2)} KB)</small>
                  </div>
                  <Button variant="danger" size="sm" onClick={removeTemplateFile} disabled={uploading}>
                    <i className="fas fa-times"></i>
                  </Button>
                </div>
              ) : (
                <>
                  <div 
                    className="border border-2 border-dashed rounded p-4 text-center" 
                    style={{ cursor: 'pointer', background: '#f8f9fa' }}
                    onClick={() => document.getElementById('template-file-input').click()}
                  >
                    <i className="fas fa-file-code fa-3x text-muted mb-2"></i>
                    <p className="mb-1 fw-bold">Click to upload template file</p>
                    <small className="text-muted">JSX or JS file (Max 1MB)</small>
                  </div>
                  <input 
                    id="template-file-input" 
                    type="file" 
                    accept=".jsx,.js" 
                    onChange={handleTemplateFileChange} 
                    disabled={uploading} 
                    style={{ display: 'none' }} 
                  />
                </>
              )}
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Preview Image <span className="text-muted">(Optional)</span></Form.Label>
              {formData.previewPreview ? (
                <div className="position-relative border rounded p-2 bg-success bg-opacity-10">
                  <img 
                    src={formData.previewPreview} 
                    alt="Preview" 
                    style={{ width: '100%', maxHeight: '200px', objectFit: 'contain' }} 
                  />
                  <Button 
                    variant="danger" 
                    size="sm" 
                    className="position-absolute top-0 end-0 m-2" 
                    onClick={removePreviewImage} 
                    disabled={uploading}
                  >
                    <i className="fas fa-times"></i>
                  </Button>
                </div>
              ) : (
                <>
                  <div 
                    className="border border-2 border-dashed rounded p-4 text-center" 
                    style={{ cursor: 'pointer', background: '#f8f9fa' }}
                    onClick={() => document.getElementById('preview-file-input').click()}
                  >
                    <i className="fas fa-image fa-3x text-muted mb-2"></i>
                    <p className="mb-1 fw-bold">Click to upload preview image</p>
                    <small className="text-muted">PNG, JPG (Max 5MB) - Optional</small>
                  </div>
                  <input 
                    id="preview-file-input" 
                    type="file" 
                    accept="image/*" 
                    onChange={handlePreviewFileChange} 
                    disabled={uploading} 
                    style={{ display: 'none' }} 
                  />
                </>
              )}
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={closeUploadModal} disabled={uploading}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={uploading}>
              {uploading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Uploading...
                </>
              ) : (
                <>
                  <i className="fas fa-upload me-1"></i>
                  Upload Template
                </>
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Preview Modal - WITHOUT LIVE PREVIEW */}
      <Modal show={showPreviewModal} onHide={() => setShowPreviewModal(false)} size="xl" fullscreen centered>
        <Modal.Header closeButton>
          <Modal.Title><i className="fas fa-eye me-2"></i>{selectedTemplate?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ background: '#f0f0f0', padding: '20px' }}>
          {loadingPreview ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary mb-3" style={{width: '3rem', height: '3rem'}} />
              <p>Loading preview...</p>
            </div>
          ) : (
            <Tabs defaultActiveKey="preview" className="mb-3">
              {/* Preview Image Tab */}
              <Tab eventKey="preview" title={<><i className="fas fa-image me-2"></i>Preview</>}>
                <div style={{ 
                  background: 'white', 
                  padding: '40px', 
                  minHeight: '600px', 
                  borderRadius: '8px', 
                  textAlign: 'center', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center' 
                }}>
                  {selectedTemplate?.previewUrl || selectedTemplate?.preview ? (
                    <img 
                      src={selectedTemplate.previewUrl || selectedTemplate.preview}
                      alt={selectedTemplate.name}
                      style={{ 
                        maxWidth: '100%', 
                        maxHeight: '100%', 
                        objectFit: 'contain', 
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)', 
                        borderRadius: '8px' 
                      }}
                    />
                  ) : (
                    <div className="text-center py-5">
                      <i className="fas fa-image fa-4x text-muted mb-3"></i>
                      <h5>No Preview Image Available</h5>
                      <p className="text-muted">Upload a preview image when creating the template</p>
                    </div>
                  )}
                </div>
              </Tab>

              {/* Source Code Tab */}
              <Tab eventKey="code" title={<><i className="fas fa-code me-2"></i>Source Code</>}>
                <div style={{ background: '#1e1e1e', borderRadius: '8px', overflow: 'hidden' }}>
                  {templateCode ? (
                    <pre style={{ 
                      background: '#1e1e1e', 
                      color: '#d4d4d4', 
                      padding: '20px', 
                      margin: 0, 
                      maxHeight: '600px', 
                      overflow: 'auto', 
                      fontSize: '14px', 
                      lineHeight: '1.5' 
                    }}>
                      <code>{templateCode}</code>
                    </pre>
                  ) : (
                    <div className="text-center py-5" style={{background: 'white', borderRadius: '8px'}}>
                      <i className="fas fa-file-code fa-4x text-muted mb-3"></i>
                      <h5>Source code not available</h5>
                    </div>
                  )}
                </div>
              </Tab>
              
              {/* Template Info Tab */}
              <Tab eventKey="info" title={<><i className="fas fa-info-circle me-2"></i>Information</>}>
                <Card>
                  <Card.Body>
                    <h4 className="mb-3">{selectedTemplate?.name}</h4>
                    <p className="text-muted lead">{selectedTemplate?.description}</p>
                    <hr/>
                    <Row className="mb-3">
                      <Col md="6">
                        <strong><i className="fas fa-tag me-2"></i>Category:</strong>
                        <Badge bg="info" className="ms-2">{selectedTemplate?.category}</Badge>
                      </Col>
                      <Col md="6">
                        <strong><i className="fas fa-users me-2"></i>Usage Count:</strong>
                        <span className="ms-2">{selectedTemplate?.usageCount || 0}</span>
                      </Col>
                    </Row>
                    <Row className="mb-3">
                      <Col md="6">
                        <strong><i className="fas fa-toggle-on me-2"></i>Status:</strong>
                        <Badge bg={selectedTemplate?.isActive ? 'success' : 'secondary'} className="ms-2">
                          {selectedTemplate?.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </Col>
                      <Col md="6">
                        <strong><i className="fas fa-star me-2"></i>Default Template:</strong>
                        <span className="ms-2">{selectedTemplate?.isDefault ? '✅ Yes' : '❌ No'}</span>
                      </Col>
                    </Row>
                  </Card.Body>
                </Card>
              </Tab>
            </Tabs>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowPreviewModal(false)}>
            <i className="fas fa-times me-2"></i>Close
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

export default TemplateManager;
