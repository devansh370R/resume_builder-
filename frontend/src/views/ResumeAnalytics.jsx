// File: ResumeAnalytics.jsx
import React, { useState, useEffect } from "react";
import {
  Card,
  Container,
  Row,
  Col,
  Table,
  Form,
  Button,
  Badge,
  ProgressBar,
  InputGroup
} from "react-bootstrap";
import { getResumeAnalytics, getAdminResumes, exportAdminData } from "../api";

function ResumeAnalytics() {
  const [timeFilter, setTimeFilter] = useState('month');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [analytics, setAnalytics] = useState({
    totalResumes: 0,
    completedResumes: 0,
    avgCompletionTime: 0,
    popularThemes: [],
    monthlyStats: [],
    recentResumes: []
  });

  useEffect(() => {
    fetchAnalytics();
  }, [timeFilter]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      
      // Fetch resume analytics
      const analyticsResponse = await getResumeAnalytics({ 
        timeRange: timeFilter 
      });
      
      // Fetch recent resumes
      const resumesResponse = await getAdminResumes({ 
        limit: 10, 
        sort: 'updated_at',
        order: 'desc',
        include_user: true 
      });

      setAnalytics({
        ...analyticsResponse.analytics,
        recentResumes: resumesResponse.resumes || []
      });
      
      setError(null);
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError('Failed to load analytics data');
      
      // Set fallback data
      setAnalytics({
        totalResumes: 0,
        completedResumes: 0,
        avgCompletionTime: 0,
        popularThemes: [],
        monthlyStats: [],
        recentResumes: []
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExportData = async () => {
    try {
      const response = await exportAdminData('resumes', 'csv');
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `resume_analytics_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error exporting data:', err);
      alert('Failed to export analytics data');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getCompletionPercentage = (resume) => {
    let completionScore = 0;
    let maxScore = 5; // title, personal details, experience, education, skills

    if (resume.title) completionScore++;
    if (resume.personal_details) completionScore++;
    if (resume.experiences?.length > 0) completionScore++;
    if (resume.educations?.length > 0) completionScore++;
    if (resume.skills?.length > 0) completionScore++;

    return Math.round((completionScore / maxScore) * 100);
  };

  if (loading) {
    return (
      <Container fluid>
        <div className="d-flex justify-content-center align-items-center" style={{ height: '400px' }}>
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container fluid>
      <Row>
        {/* Summary Stats */}
        <Col md="12" className="mb-4">
          <Card>
            <Card.Header>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <Card.Title as="h4">Resume Analytics Overview</Card.Title>
                  <p className="card-category">Comprehensive resume creation and usage statistics</p>
                </div>
                <div className="d-flex gap-2">
                  <Form.Select 
                    value={timeFilter} 
                    onChange={(e) => setTimeFilter(e.target.value)}
                    style={{ width: 'auto' }}
                  >
                    <option value="week">This Week</option>
                    <option value="month">This Month</option>
                    <option value="quarter">This Quarter</option>
                    <option value="year">This Year</option>
                  </Form.Select>
                  <Button variant="outline-primary" onClick={handleExportData}>
                    <i className="fas fa-download me-1"></i>Export
                  </Button>
                </div>
              </div>
            </Card.Header>
            <Card.Body>
              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                  <Button variant="link" onClick={fetchAnalytics} className="ms-2">
                    Retry
                  </Button>
                </div>
              )}

              <Row>
                <Col md="2">
                  <div className="text-center p-3 bg-primary text-white rounded">
                    <h4>{analytics.totalResumes?.toLocaleString() || 0}</h4>
                    <small>Total Resumes</small>
                  </div>
                </Col>
                <Col md="2">
                  <div className="text-center p-3 bg-success text-white rounded">
                    <h4>{analytics.completedResumes?.toLocaleString() || 0}</h4>
                    <small>Completed</small>
                  </div>
                </Col>
                <Col md="2">
                  <div className="text-center p-3 bg-info text-white rounded">
                    <h4>{analytics.recentResumes.filter(r => r.experiences?.length > 0).length || 0}</h4>
                    <small>With Experience</small>
                  </div>
                </Col>
                <Col md="2">
                  <div className="text-center p-3 bg-warning text-white rounded">
                    <h4>{analytics.recentResumes.filter(r => r.skills?.length > 0).length || 0}</h4>
                    <small>With Skills</small>
                  </div>
                </Col>
                <Col md="2">
                  <div className="text-center p-3 bg-secondary text-white rounded">
                    <h4>{analytics.avgCompletionTime || '12'} min</h4>
                    <small>Avg. Time</small>
                  </div>
                </Col>
                <Col md="2">
                  <div className="text-center p-3 bg-dark text-white rounded">
                    <h4>{analytics.totalResumes > 0 ? Math.round((analytics.completedResumes / analytics.totalResumes) * 100) : 0}%</h4>
                    <small>Success Rate</small>
                  </div>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>

        {/* Theme Usage */}
        <Col md="6" className="mb-4">
          <Card>
            <Card.Header>
              <Card.Title as="h4">Theme Usage</Card.Title>
              <p className="card-category">Popular resume themes</p>
            </Card.Header>
            <Card.Body>
              {analytics.recentResumes.length > 0 ? (
                (() => {
                  const themeCount = {};
                  analytics.recentResumes.forEach(resume => {
                    const theme = resume.theme || 'Default';
                    themeCount[theme] = (themeCount[theme] || 0) + 1;
                  });
                  
                  const sortedThemes = Object.entries(themeCount)
                    .sort(([,a], [,b]) => b - a)
                    .slice(0, 5);

                  return sortedThemes.map(([theme, count], index) => (
                    <div key={theme} className="mb-3 p-3 border rounded">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <h6 className="mb-0">{theme}</h6>
                        <Badge bg={index === 0 ? 'success' : index === 1 ? 'info' : 'secondary'}>
                          {count} uses
                        </Badge>
                      </div>
                      <ProgressBar 
                        now={(count / analytics.recentResumes.length) * 100} 
                        variant={index === 0 ? 'success' : index === 1 ? 'info' : 'secondary'}
                        style={{ height: '8px' }}
                      />
                      <small className="text-muted">
                        {Math.round((count / analytics.recentResumes.length) * 100)}% of resumes
                      </small>
                    </div>
                  ));
                })()
              ) : (
                <div className="text-center py-4">
                  <p className="text-muted">No theme data available</p>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Completion Analysis */}
        <Col md="6" className="mb-4">
          <Card>
            <Card.Header>
              <Card.Title as="h4">Resume Completion Analysis</Card.Title>
              <p className="card-category">Completion rate breakdown</p>
            </Card.Header>
            <Card.Body>
              {analytics.recentResumes.length > 0 ? (
                (() => {
                  const completionRanges = {
                    'Fully Completed (90-100%)': 0,
                    'Nearly Complete (70-89%)': 0,
                    'In Progress (50-69%)': 0,
                    'Just Started (<50%)': 0
                  };

                  analytics.recentResumes.forEach(resume => {
                    const completion = getCompletionPercentage(resume);
                    if (completion >= 90) completionRanges['Fully Completed (90-100%)']++;
                    else if (completion >= 70) completionRanges['Nearly Complete (70-89%)']++;
                    else if (completion >= 50) completionRanges['In Progress (50-69%)']++;
                    else completionRanges['Just Started (<50%)']++;
                  });

                  const variants = ['success', 'primary', 'warning', 'danger'];
                  
                  return Object.entries(completionRanges).map(([range, count], index) => (
                    <div key={range} className="mb-3">
                      <div className="d-flex justify-content-between mb-1">
                        <span>{range}</span>
                        <span>{count} ({Math.round((count / analytics.recentResumes.length) * 100)}%)</span>
                      </div>
                      <ProgressBar 
                        now={(count / analytics.recentResumes.length) * 100} 
                        variant={variants[index]}
                        style={{ height: '8px' }}
                      />
                    </div>
                  ));
                })()
              ) : (
                <div className="text-center py-4">
                  <p className="text-muted">No completion data available</p>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Recent Resumes */}
        <Col md="12">
          <Card>
            <Card.Header>
              <Card.Title as="h4">Recent Resume Activity</Card.Title>
              <p className="card-category">Latest resume creations and updates</p>
            </Card.Header>
            <Card.Body>
              {analytics.recentResumes.length > 0 ? (
                <Table hover responsive>
                  <thead>
                    <tr>
                      <th>Resume Title</th>
                      <th>User</th>
                      <th>Theme</th>
                      <th>Created</th>
                      <th>Last Updated</th>
                      <th>Completion</th>
                      <th>Sections</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.recentResumes.map((resume) => {
                      const completion = getCompletionPercentage(resume);
                      const sectionsCount = [
                        resume.personal_details ? 1 : 0,
                        resume.experiences?.length || 0,
                        resume.educations?.length || 0,
                        resume.skills?.length || 0
                      ].reduce((a, b) => a + (b > 0 ? 1 : 0), 0);

                      return (
                        <tr key={resume.id}>
                          <td><strong>{resume.title}</strong></td>
                          <td>{resume.user?.username || 'Unknown'}</td>
                          <td>
                            <Badge bg="outline-primary">{resume.theme || 'Default'}</Badge>
                          </td>
                          <td>{formatDate(resume.created_at)}</td>
                          <td>{formatDate(resume.updated_at)}</td>
                          <td>
                            <div className="d-flex align-items-center">
                              <div className="flex-grow-1 me-2">
                                <ProgressBar 
                                  now={completion} 
                                  style={{ height: '6px' }}
                                  variant={
                                    completion >= 90 ? "success" :
                                    completion >= 70 ? "primary" :
                                    completion >= 50 ? "warning" : "danger"
                                  }
                                />
                              </div>
                              <small>{completion}%</small>
                            </div>
                          </td>
                          <td>
                            <Badge bg="info">{sectionsCount}/4 sections</Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              ) : (
                <div className="text-center py-4">
                  <p className="text-muted">No resumes found</p>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default ResumeAnalytics;
