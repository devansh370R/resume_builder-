// File: Reports.jsx
import React, { useState, useEffect } from "react";
import {
  Card,
  Container,
  Row,
  Col,
  Button,
  Form,
  Table,
  Badge,
  Modal,
  Alert
} from "react-bootstrap";
import { generateAdminReport, exportAdminData, getAdminStats } from "../api";

function Reports() {
  const [showExportModal, setShowExportModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [stats, setStats] = useState({});
  const [isGenerating, setIsGenerating] = useState({});

  const reportTypes = [
    {
      id: 'users',
      title: 'User Analytics Report',
      description: 'Comprehensive user registration, activity, and engagement metrics',
      status: 'ready',
      size: '0 MB',
      endpoint: 'users'
    },
    {
      id: 'resumes',
      title: 'Resume Creation Report',
      description: 'Resume creation trends, completion rates, and usage statistics',
      status: 'ready',
      size: '0 MB',
      endpoint: 'resumes'
    },
    {
      id: 'skills',
      title: 'Skills Database Report',
      description: 'Most popular skills, ratings, and usage patterns',
      status: 'ready',
      size: '0 MB',
      endpoint: 'skills'
    },
    {
      id: 'education',
      title: 'Education Data Report',
      description: 'Educational institutions, degrees, and academic information',
      status: 'ready',
      size: '0 MB',
      endpoint: 'education'
    },
    {
      id: 'experience',
      title: 'Work Experience Report',
      description: 'Job titles, companies, and professional experience data',
      status: 'ready',
      size: '0 MB',
      endpoint: 'experience'
    }
  ];

  const [recentReports, setRecentReports] = useState([
    { 
      id: 1, 
      name: 'User Analytics Export', 
      type: 'User Analytics', 
      generated: new Date().toISOString().split('T')[0], 
      size: 'Pending', 
      format: 'CSV',
      status: 'Generated'
    }
  ]);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await getAdminStats();
      setStats(response.stats || {});
    } catch (err) {
      console.error('Error fetching stats:', err);
      setStats({
        totalUsers: 0,
        totalResumes: 0,
        totalSkills: 0,
        totalEducation: 0
      });
    }
  };

  const handleExport = (reportId) => {
    setSelectedReport(reportId);
    setShowExportModal(true);
  };

  const handleGenerateReport = async (reportId, format = 'csv') => {
    try {
      setIsGenerating(prev => ({ ...prev, [reportId]: true }));
      setError(null);
      setSuccess(null);

      const reportType = reportTypes.find(r => r.id === reportId);
      if (!reportType) {
        throw new Error('Invalid report type');
      }

      // Generate and download the report
      const response = await exportAdminData(reportType.endpoint, format);
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${reportId}_report_${new Date().toISOString().split('T')[0]}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      // Add to recent reports
      const newReport = {
        id: recentReports.length + 1,
        name: `${reportType.title} - ${new Date().toLocaleDateString()}`,
        type: reportType.title,
        generated: new Date().toISOString().split('T')[0],
        size: 'Downloaded',
        format: format.toUpperCase(),
        status: 'Generated'
      };
      setRecentReports([newReport, ...recentReports.slice(0, 9)]);
      
      setSuccess(`${reportType.title} generated and downloaded successfully!`);
    } catch (err) {
      console.error('Error generating report:', err);
      setError(`Failed to generate report: ${err.message}`);
    } finally {
      setIsGenerating(prev => ({ ...prev, [reportId]: false }));
    }
  };

  const handleCustomReportGenerate = async () => {
    const reportType = document.getElementById('reportType').value;
    const format = document.getElementById('exportFormat').value;
    
    await handleGenerateReport(reportType, format);
  };

  return (
    <Container fluid>
      <Row>
        {/* Quick Stats */}
        <Col md="12" className="mb-4">
          <Card>
            <Card.Header>
              <Card.Title as="h4">Reports & Export Dashboard</Card.Title>
              <p className="card-category">Generate and download comprehensive reports from your database</p>
            </Card.Header>
            <Card.Body>
              {error && (
                <Alert variant="danger" dismissible onClose={() => setError(null)}>
                  {error}
                </Alert>
              )}
              {success && (
                <Alert variant="success" dismissible onClose={() => setSuccess(null)}>
                  {success}
                </Alert>
              )}

              <Row>
                <Col md="3">
                  <div className="text-center p-3 bg-primary text-white rounded">
                    <h4>{stats.totalUsers || 0}</h4>
                    <small>Total Users</small>
                  </div>
                </Col>
                <Col md="3">
                  <div className="text-center p-3 bg-success text-white rounded">
                    <h4>{stats.totalResumes || 0}</h4>
                    <small>Total Resumes</small>
                  </div>
                </Col>
                <Col md="3">
                  <div className="text-center p-3 bg-info text-white rounded">
                    <h4>{stats.totalSkills || 0}</h4>
                    <small>Skill Entries</small>
                  </div>
                </Col>
                <Col md="3">
                  <div className="text-center p-3 bg-warning text-white rounded">
                    <h4>{recentReports.length}</h4>
                    <small>Generated Reports</small>
                  </div>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>

        {/* Available Reports */}
        <Col md="8" className="mb-4">
          <Card>
            <Card.Header>
              <Card.Title as="h4">Available Reports</Card.Title>
              <p className="card-category">Generate and download reports from your database</p>
            </Card.Header>
            <Card.Body>
              {reportTypes.map((report) => (
                <div key={report.id} className="border rounded p-3 mb-3">
                  <Row className="align-items-center">
                    <Col md="6">
                      <h5 className="mb-1">{report.title}</h5>
                      <p className="text-muted mb-2 small">{report.description}</p>
                      <small className="text-muted">
                        Real-time data • Format: CSV/Excel
                      </small>
                    </Col>
                    <Col md="3">
                      <Badge bg="success">Ready</Badge>
                    </Col>
                    <Col md="3">
                      <div className="d-grid gap-1">
                        <Button 
                          variant="primary" 
                          size="sm"
                          disabled={isGenerating[report.id]}
                          onClick={() => handleGenerateReport(report.id, 'csv')}
                        >
                          {isGenerating[report.id] ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-1" />
                              Generating...
                            </>
                          ) : (
                            <>
                              <i className="fas fa-download me-1"></i>
                              Export CSV
                            </>
                          )}
                        </Button>
                        <Button 
                          variant="outline-secondary" 
                          size="sm"
                          disabled={isGenerating[report.id]}
                          onClick={() => handleGenerateReport(report.id, 'xlsx')}
                        >
                          <i className="fas fa-file-excel me-1"></i>
                          Export Excel
                        </Button>
                      </div>
                    </Col>
                  </Row>
                </div>
              ))}
            </Card.Body>
          </Card>
        </Col>

        {/* Recent Reports */}
        <Col md="4" className="mb-4">
          <Card>
            <Card.Header>
              <Card.Title as="h4">Recent Exports</Card.Title>
              <p className="card-category mb-0">Recently generated reports</p>
            </Card.Header>
            <Card.Body>
              {recentReports.map((report) => (
                <div key={report.id} className="border rounded p-3 mb-3">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h6 className="mb-0">{report.name}</h6>
                    <Badge bg="success">
                      {report.status}
                    </Badge>
                  </div>
                  <small className="text-muted d-block">
                    <i className="fas fa-calendar me-1"></i>
                    {report.generated}
                  </small>
                  <small className="text-muted d-block">
                    <i className="fas fa-file me-1"></i>
                    {report.format} • {report.size}
                  </small>
                </div>
              ))}
            </Card.Body>
          </Card>
        </Col>

        {/* Custom Report Builder */}
        <Col md="12">
          <Card>
            <Card.Header>
              <Card.Title as="h4">Custom Report Builder</Card.Title>
              <p className="card-category">Create custom reports with specific data and formats</p>
            </Card.Header>
            <Card.Body>
              <Form>
                <Row>
                  <Col md="4">
                    <Form.Group className="mb-3">
                      <Form.Label>Report Type</Form.Label>
                      <Form.Select id="reportType">
                        {reportTypes.map(type => (
                          <option key={type.id} value={type.id}>
                            {type.title}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md="4">
                    <Form.Group className="mb-3">
                      <Form.Label>Date Range</Form.Label>
                      <Form.Select>
                        <option value="all">All Time</option>
                        <option value="7days">Last 7 days</option>
                        <option value="30days">Last 30 days</option>
                        <option value="90days">Last 90 days</option>
                        <option value="year">This Year</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md="4">
                    <Form.Group className="mb-3">
                      <Form.Label>Export Format</Form.Label>
                      <Form.Select id="exportFormat">
                        <option value="csv">CSV (.csv)</option>
                        <option value="xlsx">Excel (.xlsx)</option>
                        <option value="json">JSON (.json)</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                </Row>
                
                <div className="d-flex justify-content-between align-items-center">
                  <div className="text-muted">
                    <small>
                      <i className="fas fa-info-circle me-1"></i>
                      Reports are generated in real-time from your current database
                    </small>
                  </div>
                  <Button 
                    variant="primary" 
                    onClick={handleCustomReportGenerate}
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-1" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-chart-bar me-1"></i>
                        Generate Custom Report
                      </>
                    )}
                  </Button>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Export Modal */}
      <Modal show={showExportModal} onHide={() => setShowExportModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Export Options</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Export Format</Form.Label>
              <Form.Select>
                <option value="csv">CSV (.csv)</option>
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="json">JSON (.json)</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Include Fields</Form.Label>
              <div>
                <Form.Check
                  type="checkbox"
                  label="Include timestamps"
                  defaultChecked
                />
                <Form.Check
                  type="checkbox"
                  label="Include user relationships"
                  defaultChecked
                />
                <Form.Check
                  type="checkbox"
                  label="Include metadata"
                />
              </div>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowExportModal(false)}>
            Cancel
          </Button>
          <Button 
            variant="primary"
            onClick={() => {
              handleGenerateReport(selectedReport);
              setShowExportModal(false);
            }}
          >
            <i className="fas fa-download me-1"></i>
            Export Report
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

export default Reports;
