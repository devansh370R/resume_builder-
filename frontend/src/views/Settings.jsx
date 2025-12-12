// File: Settings.jsx - COMPLETE WITH MAINTENANCE MODE
import React, { useState, useEffect } from "react";
import {
  Card,
  Container,
  Row,
  Col,
  Form,
  Button,
  Tabs,
  Tab,
  Alert,
  Table,
  Modal,
  Badge
} from "react-bootstrap";
import api from "../api";

function Settings() {
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [settings, setSettings] = useState({
    siteName: 'Resume Builder Pro',
    siteEmail: 'admin@resumebuilder.com',
    allowRegistration: true,
    requireEmailVerification: false,
    maxResumePerUser: 50,
    maxUploadSize: 10,
    autoBackup: true,
    backupFrequency: 'daily',
    maintenanceMode: false
  });

  const [systemInfo, setSystemInfo] = useState({
    version: '1.0.0',
    build: new Date().toISOString().split('T')[0].replace(/-/g, ''),
    environment: 'Production',
    database: 'PostgreSQL',
    lastUpdate: new Date().toLocaleDateString(),
    uptime: '99.9%'
  });

  const [emailTemplates, setEmailTemplates] = useState([
    { 
      id: 1, 
      name: 'Welcome Email', 
      subject: 'Welcome to Resume Builder!', 
      status: 'active',
      description: 'Sent when users first register'
    },
    { 
      id: 2, 
      name: 'Resume Created', 
      subject: 'Your Resume Has Been Created!', 
      status: 'active',
      description: 'Sent when users create their first resume'
    },
    { 
      id: 3, 
      name: 'Password Reset', 
      subject: 'Reset Your Password', 
      status: 'active',
      description: 'Sent for password reset requests'
    },
    { 
      id: 4, 
      name: 'Account Notification', 
      subject: 'Account Activity Notification', 
      status: 'draft',
      description: 'Sent for important account changes'
    },
  ]);

  const [recentBackups, setRecentBackups] = useState([
    {
      id: 1,
      type: 'Full System Backup',
      date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
      size: '2.3 GB',
      status: 'Completed'
    },
    {
      id: 2,
      type: 'Database Backup',
      date: new Date(Date.now() - 172800000).toISOString().split('T')[0],
      size: '456 MB',
      status: 'Completed'
    },
    {
      id: 3,
      type: 'User Data Backup',
      date: new Date(Date.now() - 259200000).toISOString().split('T')[0],
      size: '1.8 GB',
      status: 'Completed'
    }
  ]);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      // Load maintenance mode status from backend
      const { data } = await api.get('/admin/settings/maintenance');
      if (data.success) {
        setSettings(prev => ({
          ...prev,
          maintenanceMode: data.maintenanceMode
        }));
      }
      setError(null);
    } catch (err) {
      console.error('Error loading settings:', err);
      // Don't show error for initial load
    }
  };

  const handleSaveSettings = async (section) => {
    try {
      setLoading(true);
      setError(null);
      
      // Save maintenance mode if it's part of General settings
      if (section === 'General') {
        try {
          const response = await api.put('/admin/settings/maintenance', {
            maintenanceMode: settings.maintenanceMode
          });
          
          if (response.data.success) {
            console.log('Maintenance mode updated:', response.data.maintenanceMode);
          }
        } catch (err) {
          console.error('Error saving maintenance mode:', err);
          throw new Error(err.response?.data?.message || 'Failed to save maintenance mode');
        }
      }
      
      setSuccess(`${section} settings saved successfully!`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error saving settings:', err);
      setError(err.message || 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const handleBackupNow = async () => {
    try {
      setLoading(true);
      
      // Simulate backup creation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const newBackup = {
        id: recentBackups.length + 1,
        type: 'Manual Full Backup',
        date: new Date().toISOString().split('T')[0],
        size: '2.5 GB',
        status: 'Completed'
      };
      
      setRecentBackups([newBackup, ...recentBackups.slice(0, 4)]);
      setShowBackupModal(false);
      setSuccess('Backup created successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error creating backup:', err);
      setError('Failed to create backup');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (section, field, value) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <Container fluid>
      <Row>
        <Col md="12">
          <Card>
            <Card.Header>
              <Card.Title as="h4">System Settings</Card.Title>
              <p className="card-category">Configure application settings and preferences</p>
            </Card.Header>
            <Card.Body>
              {error && (
                <Alert variant="danger" dismissible onClose={() => setError(null)}>
                  <i className="fas fa-exclamation-triangle me-2"></i>
                  {error}
                </Alert>
              )}
              {success && (
                <Alert variant="success" dismissible onClose={() => setSuccess(null)}>
                  <i className="fas fa-check-circle me-2"></i>
                  {success}
                </Alert>
              )}

              <Tabs activeKey={activeTab} onSelect={setActiveTab} className="mb-3">
                
                {/* General Settings */}
                <Tab eventKey="general" title="General">
                  <Form>
                    <Row>
                      <Col md="6">
                        <Form.Group className="mb-3">
                          <Form.Label>Site Name</Form.Label>
                          <Form.Control
                            type="text"
                            value={settings.siteName}
                            onChange={(e) => handleInputChange('general', 'siteName', e.target.value)}
                            placeholder="Enter site name"
                          />
                        </Form.Group>
                      </Col>
                      <Col md="6">
                        <Form.Group className="mb-3">
                          <Form.Label>Admin Email</Form.Label>
                          <Form.Control
                            type="email"
                            value={settings.siteEmail}
                            onChange={(e) => handleInputChange('general', 'siteEmail', e.target.value)}
                            placeholder="Enter admin email"
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                    <Row>
                      <Col md="6">
                        <Form.Group className="mb-3">
                          <Form.Label>Max Resumes Per User</Form.Label>
                          <Form.Control
                            type="number"
                            min="1"
                            max="100"
                            value={settings.maxResumePerUser}
                            onChange={(e) => handleInputChange('general', 'maxResumePerUser', parseInt(e.target.value))}
                          />
                          <Form.Text className="text-muted">
                            Maximum number of resumes each user can create
                          </Form.Text>
                        </Form.Group>
                      </Col>
                      <Col md="6">
                        <Form.Group className="mb-3">
                          <Form.Label>Max Upload Size (MB)</Form.Label>
                          <Form.Control
                            type="number"
                            min="1"
                            max="50"
                            value={settings.maxUploadSize}
                            onChange={(e) => handleInputChange('general', 'maxUploadSize', parseInt(e.target.value))}
                          />
                          <Form.Text className="text-muted">
                            Maximum file size for avatar uploads
                          </Form.Text>
                        </Form.Group>
                      </Col>
                    </Row>
                    <Row>
                      <Col md="12">
                        <Card className="mb-3" style={{ background: '#f8f9fa', border: '1px solid #dee2e6' }}>
                          <Card.Body>
                            <h6 className="mb-3">
                              <i className="fas fa-cog me-2"></i>
                              Application Settings
                            </h6>
                            <Form.Check
                              type="checkbox"
                              label="Allow new user registrations"
                              checked={settings.allowRegistration}
                              onChange={(e) => handleInputChange('general', 'allowRegistration', e.target.checked)}
                              className="mb-3"
                            />
                            
                            <Card 
                              className="mb-0" 
                              style={{ 
                                border: settings.maintenanceMode ? '2px solid #dc3545' : '1px solid #dee2e6',
                                background: settings.maintenanceMode ? '#fff5f5' : 'white'
                              }}
                            >
                              <Card.Body className="py-2">
                                <div className="d-flex align-items-center justify-content-between">
                                  <div>
                                    <Form.Check
                                      type="checkbox"
                                      id="maintenance-mode-check"
                                      label=""
                                      checked={settings.maintenanceMode}
                                      onChange={(e) => handleInputChange('general', 'maintenanceMode', e.target.checked)}
                                      className="mb-0"
                                      style={{ display: 'inline-block', marginRight: '10px' }}
                                    />
                                    <label 
                                      htmlFor="maintenance-mode-check" 
                                      style={{ cursor: 'pointer', fontWeight: 600 }}
                                    >
                                      <i className={`fas fa-tools me-2 ${settings.maintenanceMode ? 'text-danger' : ''}`}></i>
                                      Enable Maintenance Mode
                                    </label>
                                  </div>
                                  {settings.maintenanceMode && (
                                    <Badge bg="danger" className="px-3 py-2">
                                      <i className="fas fa-exclamation-triangle me-1"></i>
                                      ACTIVE
                                    </Badge>
                                  )}
                                </div>
                                <div className="mt-2">
                                  <Form.Text className={settings.maintenanceMode ? 'text-danger' : 'text-muted'}>
                                    {settings.maintenanceMode ? (
                                      <>
                                        <i className="fas fa-info-circle me-1"></i>
                                        <strong>Maintenance mode is currently ACTIVE.</strong> Regular users cannot access the application. 
                                        Only administrators can log in and access the system.
                                      </>
                                    ) : (
                                      <>
                                        When enabled, maintenance mode will prevent regular users from accessing the application. 
                                        Administrators will still have full access to manage the system.
                                      </>
                                    )}
                                  </Form.Text>
                                </div>
                              </Card.Body>
                            </Card>
                          </Card.Body>
                        </Card>
                      </Col>
                    </Row>
                    <Button 
                      variant={settings.maintenanceMode ? 'danger' : 'primary'}
                      onClick={() => handleSaveSettings('General')}
                      disabled={loading}
                      className="px-4"
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2"></span>
                          Saving...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-save me-2"></i>
                          Save General Settings
                        </>
                      )}
                    </Button>
                  </Form>
                </Tab>

                {/* Email Templates */}
                <Tab eventKey="email" title="Email Templates">
                  <div className="mb-3">
                    <h5>Email Templates</h5>
                    <p className="text-muted">Manage automated email templates for user interactions</p>
                  </div>
                  
                  <Table hover>
                    <thead>
                      <tr>
                        <th>Template Name</th>
                        <th>Subject</th>
                        <th>Description</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {emailTemplates.map((template) => (
                        <tr key={template.id}>
                          <td><strong>{template.name}</strong></td>
                          <td>{template.subject}</td>
                          <td>
                            <small className="text-muted">{template.description}</small>
                          </td>
                          <td>
                            <Badge bg={template.status === 'active' ? 'success' : 'secondary'}>
                              {template.status}
                            </Badge>
                          </td>
                          <td>
                            <Button variant="outline-primary" size="sm" className="me-1">
                              Edit
                            </Button>
                            <Button variant="outline-secondary" size="sm">
                              Preview
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                  
                  <div className="mt-3">
                    <Button variant="primary">
                      <i className="fas fa-plus me-1"></i>
                      Add Email Template
                    </Button>
                  </div>
                </Tab>

                {/* Backup & Security */}
                <Tab eventKey="backup" title="Backup & Security">
                  <Row>
                    <Col md="6">
                      <h5>Backup Settings</h5>
                      <Form>
                        <Form.Check
                          type="checkbox"
                          label="Enable automatic backups"
                          checked={settings.autoBackup}
                          onChange={(e) => handleInputChange('backup', 'autoBackup', e.target.checked)}
                          className="mb-3"
                        />
                        <Form.Group className="mb-3">
                          <Form.Label>Backup Frequency</Form.Label>
                          <Form.Select
                            value={settings.backupFrequency}
                            onChange={(e) => handleInputChange('backup', 'backupFrequency', e.target.value)}
                          >
                            <option value="daily">Daily</option>
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                          </Form.Select>
                        </Form.Group>
                        <Button 
                          variant="warning" 
                          onClick={() => setShowBackupModal(true)}
                          disabled={loading}
                        >
                          <i className="fas fa-download me-1"></i>
                          Create Backup Now
                        </Button>
                      </Form>
                    </Col>
                    <Col md="6">
                      <h5>Recent Backups</h5>
                      {recentBackups.map((backup) => (
                        <div key={backup.id} className="border rounded p-3 mb-2">
                          <div className="d-flex justify-content-between align-items-start">
                            <div>
                              <strong>{backup.type}</strong>
                              <br />
                              <small className="text-muted">{backup.date}</small>
                              <br />
                              <small className="text-muted">Size: {backup.size}</small>
                            </div>
                            <Badge bg="success">{backup.status}</Badge>
                          </div>
                        </div>
                      ))}
                    </Col>
                  </Row>
                  
                  <hr />
                  
                  <Button 
                    variant="primary" 
                    onClick={() => handleSaveSettings('Backup')}
                    disabled={loading}
                  >
                    {loading ? 'Saving...' : 'Save Backup Settings'}
                  </Button>
                </Tab>

                {/* System Info */}
                <Tab eventKey="system" title="System Information">
                  <div className="mb-4">
                    <h5>System Information</h5>
                    <p className="text-muted">Current system status and version information</p>
                  </div>
                  
                  <Table responsive>
                    <tbody>
                      <tr>
                        <td><strong>Application Version</strong></td>
                        <td>{systemInfo.version}</td>
                      </tr>
                      <tr>
                        <td><strong>Build Number</strong></td>
                        <td>#{systemInfo.build}</td>
                      </tr>
                      <tr>
                        <td><strong>Environment</strong></td>
                        <td>
                          <Badge bg={systemInfo.environment === 'Production' ? 'success' : 'warning'}>
                            {systemInfo.environment}
                          </Badge>
                        </td>
                      </tr>
                      <tr>
                        <td><strong>Database</strong></td>
                        <td>{systemInfo.database}</td>
                      </tr>
                      <tr>
                        <td><strong>Last Updated</strong></td>
                        <td>{systemInfo.lastUpdate}</td>
                      </tr>
                      <tr>
                        <td><strong>System Uptime</strong></td>
                        <td>{systemInfo.uptime}</td>
                      </tr>
                      <tr>
                        <td><strong>Maintenance Mode</strong></td>
                        <td>
                          <Badge bg={settings.maintenanceMode ? 'danger' : 'success'}>
                            {settings.maintenanceMode ? 'Enabled' : 'Disabled'}
                          </Badge>
                        </td>
                      </tr>
                    </tbody>
                  </Table>

                  <div className="mt-4">
                    <h6>Application Features</h6>
                    <ul className="list-unstyled">
                      <li><i className="fas fa-check text-success me-2"></i>Resume Creation & Editing</li>
                      <li><i className="fas fa-check text-success me-2"></i>Multiple Resume Templates</li>
                      <li><i className="fas fa-check text-success me-2"></i>Skills Management</li>
                      <li><i className="fas fa-check text-success me-2"></i>Experience & Education Tracking</li>
                      <li><i className="fas fa-check text-success me-2"></i>User Profile Management</li>
                      <li><i className="fas fa-check text-success me-2"></i>Admin Dashboard</li>
                    </ul>
                  </div>
                </Tab>
              </Tabs>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Backup Modal */}
      <Modal show={showBackupModal} onHide={() => setShowBackupModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Create System Backup</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Backup Type</Form.Label>
              <Form.Select>
                <option>Full System Backup (Database + Files)</option>
                <option>Database Only</option>
                <option>User Data Only</option>
                <option>Configuration Only</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Check
                type="checkbox"
                label="Include user uploaded files (avatars)"
                defaultChecked
              />
              <Form.Check
                type="checkbox"
                label="Include system logs"
                defaultChecked
              />
              <Form.Check
                type="checkbox"
                label="Compress backup file"
                defaultChecked
              />
            </Form.Group>
            <Alert variant="info">
              <small>
                <i className="fas fa-info-circle me-1"></i>
                Backup process may take several minutes depending on data size. 
                The application will remain available during backup.
              </small>
            </Alert>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowBackupModal(false)}>
            Cancel
          </Button>
          <Button 
            variant="warning" 
            onClick={handleBackupNow}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-1" />
                Creating...
              </>
            ) : (
              <>
                <i className="fas fa-download me-1"></i>
                Create Backup
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

export default Settings;
