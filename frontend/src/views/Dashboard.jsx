// File: Dashboard.jsx
import React, { useState, useEffect } from "react";
import {
  Card,
  Table,
  Container,
  Row,
  Col,
  ProgressBar,
  Button,
  Badge,
  Dropdown,
  Alert,
  Spinner
} from "react-bootstrap";
import { getAdminStats, getAdminUsers, getAdminResumes } from "../api";

function Dashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalResumes: 0,
    completedResumes: 0,
    todaySignups: 0,
    todayResumes: 0,
    downloadedResumes: 0,
    avgCompletionRate: 0
  });

  const [recentActivity, setRecentActivity] = useState([]);
  const [topTemplates, setTopTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Fetching dashboard data...');
      
      // Fetch dashboard statistics
      const statsResponse = await getAdminStats();
      console.log('Stats response:', statsResponse);
      
      if (statsResponse.success) {
        setStats(statsResponse.stats || {});
      } else {
        throw new Error(statsResponse.message || 'Failed to fetch stats');
      }
      
      // FIXED: Fetch recent activity with user information included
      const resumesResponse = await getAdminResumes({ 
        limit: 10, 
        sort: 'created_at',
        order: 'desc',
        include_user: true  // ADDED: This is the key fix!
      });
      
      console.log('Resumes response:', resumesResponse);
      
      if (resumesResponse.success && resumesResponse.resumes) {
        const activity = resumesResponse.resumes.map(resume => {
          console.log('Processing resume:', resume.title, 'User:', resume.user);
          
          return {
            id: resume.id,
            user: resume.user?.username || resume.user?.email || 'Unknown User',
            userEmail: resume.user?.email || '',
            userAvatar: resume.user?.avatar || null,
            action: 'Created resume',
            template: resume.theme || 'Default',
            time: formatTimeAgo(resume.created_at),
            resumeTitle: resume.title,
            completionPercentage: resume.completionPercentage || 0,
            sectionsCount: resume.sectionsCount || 0,
            created_at: resume.created_at
          };
        });
        
        console.log('Processed activity:', activity);
        setRecentActivity(activity);
        
        // Extract top templates from the data
        const themeStats = {};
        resumesResponse.resumes.forEach(resume => {
          const theme = resume.theme || 'Default';
          themeStats[theme] = (themeStats[theme] || 0) + 1;
        });
        
        const sortedThemes = Object.entries(themeStats)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 5)
          .map(([theme, count]) => ({ name: theme, count }));
        
        setTopTemplates(sortedThemes);
      } else {
        console.warn('No resumes data received or request failed');
        setRecentActivity([]);
      }

    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError(`Failed to load dashboard data: ${err.message}`);
      
      // Set fallback data
      setStats({
        totalUsers: 0,
        activeUsers: 0,
        totalResumes: 0,
        completedResumes: 0,
        todaySignups: 0,
        todayResumes: 0,
        downloadedResumes: 0,
        avgCompletionRate: 0
      });
      setRecentActivity([]);
    } finally {
      setLoading(false);
    }
  };

  const formatTimeAgo = (dateString) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins} min ago`;
      if (diffHours < 24) return `${diffHours} hours ago`;
      if (diffDays < 30) return `${diffDays} days ago`;
      return date.toLocaleDateString();
    } catch {
      return 'Unknown time';
    }
  };

  // ADDED: Enhanced avatar rendering function
  const renderActivityAvatar = (activity) => {
    if (activity.userAvatar && activity.userAvatar !== 'null' && activity.userAvatar !== '') {
      return (
        <img 
          src={activity.userAvatar} 
          alt={activity.user}
          className="rounded-circle"
          style={{ width: 32, height: 32, objectFit: 'cover' }}
          onError={(e) => {
            // Fallback to initials if image fails to load
            e.target.style.display = 'none';
            e.target.nextSibling.style.display = 'flex';
          }}
        />
      );
    }
    
    return (
      <div 
        className="rounded-circle bg-primary d-flex align-items-center justify-content-center text-white"
        style={{ width: 32, height: 32, fontSize: '12px', fontWeight: 'bold' }}
      >
        {activity.user.substring(0, 2).toUpperCase()}
      </div>
    );
  };

  if (loading) {
    return (
      <Container fluid>
        <div className="d-flex justify-content-center align-items-center" style={{ height: '400px' }}>
          <div className="text-center">
            <Spinner animation="border" variant="primary" className="mb-3" />
            <h5>Loading Dashboard</h5>
            <p className="text-muted">Fetching latest statistics...</p>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container fluid>
      {/* Error Alert */}
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError(null)} className="mb-4">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <strong>Error:</strong> {error}
            </div>
            <Button variant="outline-danger" size="sm" onClick={fetchDashboardData}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {/* Main Stats Cards */}
      <Row className="mb-4">
        <Col lg="3" md="6" className="mb-4">
          <Card className="card-stats">
            <Card.Body>
              <Row>
                <Col xs="4">
                  <div className="icon-big text-center">
                    <i className="nc-icon nc-single-02 text-primary" style={{ fontSize: '2.5rem' }}></i>
                  </div>
                </Col>
                <Col xs="8">
                  <div className="numbers">
                    <p className="card-category">Total Users</p>
                    <Card.Title as="h4">{stats.totalUsers?.toLocaleString() || 0}</Card.Title>
                  </div>
                </Col>
              </Row>
            </Card.Body>
            <Card.Footer>
              <hr />
              <div className="stats">
                <i className="fas fa-user-plus me-1"></i>
                +{stats.todaySignups || 0} new today
              </div>
            </Card.Footer>
          </Card>
        </Col>

        <Col lg="3" md="6" className="mb-4">
          <Card className="card-stats">
            <Card.Body>
              <Row>
                <Col xs="4">
                  <div className="icon-big text-center">
                    <i className="nc-icon nc-paper-2 text-success" style={{ fontSize: '2.5rem' }}></i>
                  </div>
                </Col>
                <Col xs="8">
                  <div className="numbers">
                    <p className="card-category">Total Resumes</p>
                    <Card.Title as="h4">{stats.totalResumes?.toLocaleString() || 0}</Card.Title>
                  </div>
                </Col>
              </Row>
            </Card.Body>
            <Card.Footer>
              <hr />
              <div className="stats">
                <i className="fas fa-file-alt me-1"></i>
                +{stats.todayResumes || 0} created today
              </div>
            </Card.Footer>
          </Card>
        </Col>

        <Col lg="3" md="6" className="mb-4">
          <Card className="card-stats">
            <Card.Body>
              <Row>
                <Col xs="4">
                  <div className="icon-big text-center">
                    <i className="nc-icon nc-chart-pie-35 text-warning" style={{ fontSize: '2.5rem' }}></i>
                  </div>
                </Col>
                <Col xs="8">
                  <div className="numbers">
                    <p className="card-category">Active Users</p>
                    <Card.Title as="h4">{stats.activeUsers?.toLocaleString() || 0}</Card.Title>
                  </div>
                </Col>
              </Row>
            </Card.Body>
            <Card.Footer>
              <hr />
              <div className="stats">
                <i className="fas fa-sync me-1"></i>
                Last 30 days
              </div>
            </Card.Footer>
          </Card>
        </Col>

        <Col lg="3" md="6" className="mb-4">
          <Card className="card-stats">
            <Card.Body>
              <Row>
                <Col xs="4">
                  <div className="icon-big text-center">
                    <i className="nc-icon nc-favourite-28 text-info" style={{ fontSize: '2.5rem' }}></i>
                  </div>
                </Col>
                <Col xs="8">
                  <div className="numbers">
                    <p className="card-category">Completion Rate</p>
                    <Card.Title as="h4">{Math.round(stats.avgCompletionRate || 0)}%</Card.Title>
                  </div>
                </Col>
              </Row>
            </Card.Body>
            <Card.Footer>
              <hr />
              <div className="stats">
                <i className="fas fa-check me-1"></i>
                Resume completion
              </div>
            </Card.Footer>
          </Card>
        </Col>
      </Row>

      <Row>
        {/* Platform Analytics */}
        <Col md="8" className="mb-4">
          <Card>
            <Card.Header>
              <Card.Title as="h4">Platform Analytics</Card.Title>
              <p className="card-category">User engagement and resume creation trends</p>
            </Card.Header>
            <Card.Body>
              <div className="mb-3">
                <div className="d-flex justify-content-between mb-1">
                  <span>Active Users (Monthly)</span>
                  <span>{stats.totalUsers > 0 ? ((stats.activeUsers / stats.totalUsers) * 100).toFixed(1) : 0}% ({stats.activeUsers?.toLocaleString() || 0})</span>
                </div>
                <ProgressBar now={stats.totalUsers > 0 ? ((stats.activeUsers / stats.totalUsers) * 100) : 0} variant="primary" />
              </div>
              
              <div className="mb-3">
                <div className="d-flex justify-content-between mb-1">
                  <span>Resume Completion Rate</span>
                  <span>{Math.round(stats.avgCompletionRate || 0)}%</span>
                </div>
                <ProgressBar now={stats.avgCompletionRate || 0} variant="success" />
              </div>
              
              <div className="mb-3">
                <div className="d-flex justify-content-between mb-1">
                  <span>Users with Resumes</span>
                  <span>{stats.totalUsers > 0 && stats.totalResumes > 0 ? ((stats.totalResumes / stats.totalUsers) * 100).toFixed(1) : 0}%</span>
                </div>
                <ProgressBar now={stats.totalUsers > 0 && stats.totalResumes > 0 ? ((stats.totalResumes / stats.totalUsers) * 100) : 0} variant="info" />
              </div>

              {/* ADDED: Weekly statistics */}
              <div className="mb-3">
                <div className="d-flex justify-content-between mb-1">
                  <span>Weekly Growth</span>
                  <span>+{stats.weeklyUsers || 0} users, +{stats.weeklyResumes || 0} resumes</span>
                </div>
                <div className="small text-muted">
                  New users and resumes created in the last 7 days
                </div>
              </div>
            </Card.Body>
            <Card.Footer>
              <hr />
              <div className="stats">
                <i className="fas fa-chart-line"></i>
                Updated {new Date().toLocaleTimeString()}
              </div>
            </Card.Footer>
          </Card>
        </Col>

        {/* Quick Actions */}
        <Col md="4" className="mb-4">
          <Card>
            <Card.Header>
              <Card.Title as="h4">Quick Actions</Card.Title>
              <p className="card-category">Admin shortcuts</p>
            </Card.Header>
            <Card.Body>
              <div className="d-grid gap-2">
                <Button variant="primary" size="lg">
                  <i className="nc-icon nc-single-02 me-2"></i>
                  Manage Users
                </Button>
                <Button variant="success" size="lg">
                  <i className="nc-icon nc-paper-2 me-2"></i>
                  View Resumes
                </Button>
                <Button variant="info" size="lg">
                  <i className="nc-icon nc-chart-pie-35 me-2"></i>
                  Analytics Report
                </Button>
                <Button variant="warning" size="lg" onClick={fetchDashboardData} disabled={loading}>
                  <i className="nc-icon nc-refresh-02 me-2"></i>
                  {loading ? 'Refreshing...' : 'Refresh Data'}
                </Button>
              </div>
            </Card.Body>
            
            {/* ADDED: Top Templates Section */}
            {topTemplates.length > 0 && (
              <>
                <Card.Footer>
                  <hr />
                  <h6>Popular Templates</h6>
                  <div className="mt-2">
                    {topTemplates.map((template, index) => (
                      <div key={index} className="d-flex justify-content-between align-items-center mb-1">
                        <Badge bg="outline-secondary" className="text-dark">
                          {template.name}
                        </Badge>
                        <small className="text-muted">{template.count} uses</small>
                      </div>
                    ))}
                  </div>
                </Card.Footer>
              </>
            )}
          </Card>
        </Col>
      </Row>

      {/* Recent Activity */}
      <Row>
        <Col md="12" className="mb-4">
          <Card>
            <Card.Header>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <Card.Title as="h4">Recent Activity</Card.Title>
                  <p className="card-category mb-0">Latest resume creation activity</p>
                </div>
                <Button variant="outline-primary" size="sm" onClick={fetchDashboardData} disabled={loading}>
                  <i className="fas fa-sync-alt me-1"></i>
                  {loading ? 'Refreshing...' : 'Refresh'}
                </Button>
              </div>
            </Card.Header>
            <Card.Body>
              {recentActivity.length > 0 ? (
                <Table hover responsive>
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Action</th>
                      <th>Resume Title</th>
                      <th>Theme</th>
                      <th>Progress</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentActivity.map((activity, index) => (
                      <tr key={activity.id || index}>
                        <td>
                          <div className="d-flex align-items-center">
                            <div className="avatar me-2" style={{ position: 'relative' }}>
                              {renderActivityAvatar(activity)}
                              <div 
                                className="rounded-circle bg-primary d-flex align-items-center justify-content-center text-white"
                                style={{ 
                                  width: 32, 
                                  height: 32, 
                                  fontSize: '12px', 
                                  fontWeight: 'bold',
                                  position: 'absolute',
                                  top: 0,
                                  left: 0,
                                  display: 'none' // Hidden fallback
                                }}
                              >
                                {activity.user.substring(0, 2).toUpperCase()}
                              </div>
                            </div>
                            <div>
                              <div className="fw-bold">{activity.user}</div>
                              {activity.userEmail && activity.userEmail !== activity.user && (
                                <small className="text-muted">{activity.userEmail}</small>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <Badge bg="success">{activity.action}</Badge>
                        </td>
                        <td>
                          <div className="text-truncate" style={{ maxWidth: '200px' }}>
                            {activity.resumeTitle}
                          </div>
                        </td>
                        <td>
                          <Badge bg="outline-secondary">{activity.template}</Badge>
                        </td>
                        <td>
                          {activity.completionPercentage > 0 ? (
                            <div className="d-flex align-items-center">
                              <div className="progress me-2" style={{ width: '60px', height: '16px' }}>
                                <div 
                                  className="progress-bar progress-bar-sm" 
                                  style={{ width: `${activity.completionPercentage}%` }}
                                ></div>
                              </div>
                              <small>{Math.round(activity.completionPercentage)}%</small>
                            </div>
                          ) : (
                            <Badge bg="light" text="dark">Started</Badge>
                          )}
                        </td>
                        <td className="text-muted">{activity.time}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : (
                <div className="text-center py-5">
                  <i className="fas fa-clock" style={{ fontSize: '3rem', color: '#ccc' }}></i>
                  <h5 className="mt-3 text-muted">No recent activity</h5>
                  <p className="text-muted">Resume creation activity will appear here</p>
                  <Button variant="outline-primary" onClick={fetchDashboardData} disabled={loading}>
                    <i className="fas fa-sync me-1"></i>
                    Refresh Data
                  </Button>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default Dashboard;
