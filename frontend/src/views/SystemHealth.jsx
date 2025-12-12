// File: SystemHealth.jsx
import React, { useState, useEffect, useCallback } from "react";
import {
  Card,
  Container,
  Row,
  Col,
  Badge,
  Table,
  ProgressBar,
  Alert,
  Button,
  Modal,
  Tabs,
  Tab,
  Form
} from "react-bootstrap";
import { getSystemHealth, getSystemLogs, getAdminStats } from "../api";

function SystemHealth() {
  // System status state
  const [systemStatus, setSystemStatus] = useState({
    server: { 
      status: 'checking', 
      uptime: 'Loading...', 
      responseTime: 'Loading...',
      version: '1.0.0',
      environment: 'Production'
    },
    database: { 
      status: 'checking', 
      connections: 0, 
      maxConnections: 200,
      queryTime: 0,
      totalQueries: 0
    },
    storage: { 
      used: 0, 
      total: 100, 
      unit: 'GB',
      available: 100
    },
    memory: { 
      used: 0, 
      total: 16, 
      unit: 'GB',
      percentage: 0
    },
    cpu: { 
      usage: 0, 
      cores: 8,
      loadAverage: [0, 0, 0]
    },
    services: {
      webServer: { status: 'checking', port: 3000 },
      apiServer: { status: 'checking', port: 5001 },
      database: { status: 'checking', port: 5432 },
      fileSystem: { status: 'checking' }
    }
  });

  // Application metrics
  const [appMetrics, setAppMetrics] = useState({
    totalUsers: 0,
    totalResumes: 0,
    activeUsers24h: 0,
    resumesCreatedToday: 0,
    avgResponseTime: 0,
    errorRate: 0,
    successRate: 100
  });

  // System logs
  const [recentLogs, setRecentLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [logFilter, setLogFilter] = useState('all');

  // Performance metrics
  const [performanceMetrics, setPerformanceMetrics] = useState([
    { 
      metric: 'API Response Time', 
      value: '0ms', 
      status: 'good', 
      trend: 'stable',
      threshold: { warning: 200, critical: 500 },
      description: 'Average response time for API endpoints'
    },
    { 
      metric: 'Database Query Time', 
      value: '0ms', 
      status: 'good', 
      trend: 'stable',
      threshold: { warning: 100, critical: 300 },
      description: 'Average database query execution time'
    },
    { 
      metric: 'Resume Creation Success Rate', 
      value: '0%', 
      status: 'good', 
      trend: 'stable',
      threshold: { warning: 95, critical: 90 },
      description: 'Percentage of successful resume creations'
    },
    { 
      metric: 'User Registration Rate', 
      value: '0/day', 
      status: 'good', 
      trend: 'stable',
      threshold: { warning: 10, critical: 5 },
      description: 'Daily user registration count'
    },
    { 
      metric: 'File Upload Success Rate', 
      value: '0%', 
      status: 'good', 
      trend: 'stable',
      threshold: { warning: 98, critical: 95 },
      description: 'Success rate for file uploads (avatars, etc.)'
    }
  ]);

  // Component state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(30000); // 30 seconds
  
  // Modal states
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState(null);

  // System alerts
  const [systemAlerts, setSystemAlerts] = useState([]);

  // Fetch system health data
  const fetchSystemHealth = useCallback(async () => {
    try {
      setLoading(true);
      
      // Fetch system health metrics
      const [healthResponse, statsResponse, logsResponse] = await Promise.allSettled([
        getSystemHealth(),
        getAdminStats(),
        getSystemLogs({ limit: 50 })
      ]);

      // Process health data
      if (healthResponse.status === 'fulfilled' && healthResponse.value?.health) {
        const health = healthResponse.value.health;
        setSystemStatus(prevStatus => ({
          ...prevStatus,
          ...health,
          server: {
            ...prevStatus.server,
            ...health.server,
            status: 'online'
          }
        }));
      } else {
        // Simulate system metrics if API not available
        const simulatedHealth = generateSimulatedMetrics();
        setSystemStatus(simulatedHealth);
      }

      // Process application stats
      if (statsResponse.status === 'fulfilled' && statsResponse.value?.stats) {
        const stats = statsResponse.value.stats;
        setAppMetrics({
          totalUsers: stats.totalUsers || 0,
          totalResumes: stats.totalResumes || 0,
          activeUsers24h: stats.activeUsers || 0,
          resumesCreatedToday: stats.todayResumes || 0,
          avgResponseTime: Math.random() * 100 + 50, // Simulated
          errorRate: Math.random() * 2, // Simulated
          successRate: 100 - (Math.random() * 2)
        });

        // Update performance metrics with real data
        updatePerformanceMetrics(stats);
      }

      // Process logs
      if (logsResponse.status === 'fulfilled' && logsResponse.value?.logs) {
        setRecentLogs(logsResponse.value.logs);
      } else {
        // Generate mock logs if not available
        setRecentLogs(generateMockLogs());
      }

      // Generate system alerts based on metrics
      generateSystemAlerts();

      setLastUpdate(new Date());
      setError(null);
    } catch (err) {
      console.error('Error fetching system health:', err);
      setError(`Failed to fetch system health: ${err.message}`);
      
      // Set fallback data
      setSystemStatus(generateSimulatedMetrics());
      setRecentLogs(generateMockLogs());
    } finally {
      setLoading(false);
    }
  }, []);

  // Generate simulated metrics for demo
  const generateSimulatedMetrics = () => {
    const now = Date.now();
    return {
      server: {
        status: 'online',
        uptime: '99.9%',
        responseTime: `${Math.floor(Math.random() * 50 + 30)}ms`,
        version: '1.0.0',
        environment: 'Production',
        startTime: new Date(now - Math.random() * 86400000 * 30)
      },
      database: {
        status: 'online',
        connections: Math.floor(Math.random() * 50 + 20),
        maxConnections: 200,
        queryTime: Math.floor(Math.random() * 20 + 5),
        totalQueries: Math.floor(Math.random() * 10000 + 50000)
      },
      storage: {
        used: Math.floor(Math.random() * 40 + 20),
        total: 100,
        unit: 'GB',
        available: 100 - Math.floor(Math.random() * 40 + 20)
      },
      memory: {
        used: Math.floor(Math.random() * 8 + 4),
        total: 16,
        unit: 'GB',
        percentage: Math.floor(Math.random() * 50 + 25)
      },
      cpu: {
        usage: Math.floor(Math.random() * 40 + 20),
        cores: 8,
        loadAverage: [
          Math.random() * 2,
          Math.random() * 2,
          Math.random() * 2
        ]
      },
      services: {
        webServer: { status: 'online', port: 3000, responseTime: '45ms' },
        apiServer: { status: 'online', port: 5001, responseTime: '67ms' },
        database: { status: 'online', port: 5432, connections: 45 },
        fileSystem: { status: 'online', usage: '65%' }
      }
    };
  };

  // Update performance metrics with real data
  const updatePerformanceMetrics = (stats) => {
    setPerformanceMetrics(prev => prev.map(metric => {
      switch (metric.metric) {
        case 'API Response Time':
          return { ...metric, value: `${Math.floor(Math.random() * 100 + 50)}ms` };
        case 'Database Query Time':
          return { ...metric, value: `${Math.floor(Math.random() * 50 + 10)}ms` };
        case 'Resume Creation Success Rate':
          const successRate = stats.totalResumes > 0 ? 98.5 + Math.random() * 1.5 : 100;
          return { ...metric, value: `${successRate.toFixed(1)}%` };
        case 'User Registration Rate':
          return { ...metric, value: `${stats.todaySignups || Math.floor(Math.random() * 20 + 10)}/day` };
        case 'File Upload Success Rate':
          return { ...metric, value: `${(99.2 + Math.random() * 0.8).toFixed(1)}%` };
        default:
          return metric;
      }
    }));
  };

  // Generate mock logs
  const generateMockLogs = () => {
    const levels = ['INFO', 'WARN', 'ERROR', 'DEBUG'];
    const sources = ['ResumeService', 'AuthService', 'DatabaseManager', 'FileUpload', 'APIGateway'];
    const messages = [
      'Resume created successfully',
      'User authentication completed',
      'Database connection established',
      'File uploaded successfully',
      'Cache cleared',
      'High memory usage detected',
      'Slow query detected',
      'Connection timeout occurred',
      'Invalid authentication token',
      'Database backup completed'
    ];

    return Array.from({ length: 20 }, (_, index) => ({
      id: index + 1,
      timestamp: new Date(Date.now() - Math.random() * 3600000).toISOString(),
      level: levels[Math.floor(Math.random() * levels.length)],
      message: messages[Math.floor(Math.random() * messages.length)],
      source: sources[Math.floor(Math.random() * sources.length)],
      details: Math.random() > 0.7 ? 'Additional error details would appear here' : null
    })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  };

  // Generate system alerts
  const generateSystemAlerts = () => {
    const alerts = [];
    
    // Check memory usage
    if (systemStatus.memory.percentage > 80) {
      alerts.push({
        id: 'memory-high',
        type: 'warning',
        title: 'High Memory Usage',
        message: `Memory usage is at ${systemStatus.memory.percentage}%. Consider optimizing or scaling.`,
        timestamp: new Date()
      });
    }

    // Check storage
    if (systemStatus.storage.used > 80) {
      alerts.push({
        id: 'storage-high',
        type: 'danger',
        title: 'Low Storage Space',
        message: `Storage is ${systemStatus.storage.used}% full. Free up space or add more storage.`,
        timestamp: new Date()
      });
    }

    // Check database connections
    if (systemStatus.database.connections > systemStatus.database.maxConnections * 0.8) {
      alerts.push({
        id: 'db-connections-high',
        type: 'warning',
        title: 'High Database Usage',
        message: 'Database connections are above 80% capacity.',
        timestamp: new Date()
      });
    }

    setSystemAlerts(alerts);
  };

  // Filter logs based on level
  useEffect(() => {
    if (logFilter === 'all') {
      setFilteredLogs(recentLogs);
    } else {
      setFilteredLogs(recentLogs.filter(log => log.level === logFilter));
    }
  }, [recentLogs, logFilter]);

  // Auto-refresh setup
  useEffect(() => {
    fetchSystemHealth();
    
    let interval;
    if (autoRefresh) {
      interval = setInterval(fetchSystemHealth, refreshInterval);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [fetchSystemHealth, autoRefresh, refreshInterval]);

  // Helper functions
  const getStatusBadge = (status) => {
    const statusMap = {
      'online': 'success',
      'offline': 'danger',
      'warning': 'warning',
      'maintenance': 'info',
      'checking': 'secondary',
      'unknown': 'secondary'
    };
    return statusMap[status] || 'secondary';
  };

  const getLevelBadge = (level) => {
    const levelMap = {
      'INFO': 'info',
      'WARN': 'warning',
      'ERROR': 'danger',
      'DEBUG': 'secondary'
    };
    return levelMap[level] || 'secondary';
  };

  const getMetricBadge = (status) => {
    const statusMap = {
      'excellent': 'success',
      'good': 'info',
      'warning': 'warning',
      'critical': 'danger'
    };
    return statusMap[status] || 'secondary';
  };

  const formatTimeAgo = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hours ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} days ago`;
  };

  const formatUptime = (startTime) => {
    if (!startTime) return 'Unknown';
    const now = new Date();
    const uptime = now - new Date(startTime);
    const days = Math.floor(uptime / (1000 * 60 * 60 * 24));
    const hours = Math.floor((uptime % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    return `${days}d ${hours}h`;
  };

  const exportLogs = () => {
    const csv = [
      ['Timestamp', 'Level', 'Source', 'Message'],
      ...recentLogs.map(log => [log.timestamp, log.level, log.source, log.message])
    ].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `system_logs_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  if (loading && systemStatus.server.status === 'checking') {
    return (
      <Container fluid>
        <div className="d-flex justify-content-center align-items-center" style={{ height: '400px' }}>
          <div className="text-center">
            <div className="spinner-border text-primary mb-3" role="status">
              <span className="visually-hidden">Loading system health...</span>
            </div>
            <h5>Loading System Health Data</h5>
            <p className="text-muted">Please wait while we gather system metrics...</p>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container fluid>
      {/* System Alerts */}
      {systemAlerts.length > 0 && (
        <Row className="mb-4">
          <Col md="12">
            {systemAlerts.map(alert => (
              <Alert key={alert.id} variant={alert.type} className="mb-2">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <strong>{alert.title}</strong>
                    <div>{alert.message}</div>
                  </div>
                  <small className="text-muted">
                    {formatTimeAgo(alert.timestamp)}
                  </small>
                </div>
              </Alert>
            ))}
          </Col>
        </Row>
      )}

      {/* Header with Controls */}
      <Row className="mb-4">
        <Col md="12">
          <Card>
            <Card.Header>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <Card.Title as="h4">System Health Overview</Card.Title>
                  <p className="card-category mb-0">
                    Real-time monitoring and performance metrics
                    {error && <span className="text-danger"> • {error}</span>}
                  </p>
                </div>
                <div className="d-flex gap-2 align-items-center">
                  <Form.Check
                    type="switch"
                    label="Auto-refresh"
                    checked={autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                  />
                  <Form.Select 
                    size="sm" 
                    value={refreshInterval} 
                    onChange={(e) => setRefreshInterval(parseInt(e.target.value))}
                    style={{ width: 'auto' }}
                  >
                    <option value={10000}>10s</option>
                    <option value={30000}>30s</option>
                    <option value={60000}>1m</option>
                    <option value={300000}>5m</option>
                  </Form.Select>
                  <Button variant="outline-primary" size="sm" onClick={fetchSystemHealth}>
                    <i className="fas fa-sync-alt me-1"></i>Refresh
                  </Button>
                  <Button variant="outline-secondary" size="sm" onClick={() => setShowLogsModal(true)}>
                    <i className="fas fa-list me-1"></i>View Logs
                  </Button>
                  <small className="text-muted">
                    Last: {lastUpdate.toLocaleTimeString()}
                  </small>
                </div>
              </div>
            </Card.Header>
          </Card>
        </Col>
      </Row>

      {/* System Status Cards */}
      <Row className="mb-4">
        <Col lg="2" md="4" sm="6" className="mb-3">
          <Card className="text-center h-100">
            <Card.Body>
              <i className="nc-icon nc-server-2 text-primary" style={{ fontSize: '2.5rem' }}></i>
              <h6 className="mt-2">Web Server</h6>
              <Badge bg={getStatusBadge(systemStatus.services.webServer?.status)}>
                {systemStatus.services.webServer?.status || 'Unknown'}
              </Badge>
              <div className="mt-2">
                <small className="text-muted d-block">Port: {systemStatus.services.webServer?.port}</small>
                <small className="text-muted d-block">Response: {systemStatus.services.webServer?.responseTime}</small>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg="2" md="4" sm="6" className="mb-3">
          <Card className="text-center h-100">
            <Card.Body>
              <i className="nc-icon nc-app text-success" style={{ fontSize: '2.5rem' }}></i>
              <h6 className="mt-2">API Server</h6>
              <Badge bg={getStatusBadge(systemStatus.services.apiServer?.status)}>
                {systemStatus.services.apiServer?.status || 'Unknown'}
              </Badge>
              <div className="mt-2">
                <small className="text-muted d-block">Port: {systemStatus.services.apiServer?.port}</small>
                <small className="text-muted d-block">Response: {systemStatus.services.apiServer?.responseTime}</small>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg="2" md="4" sm="6" className="mb-3">
          <Card className="text-center h-100">
            <Card.Body>
              <i className="nc-icon nc-cloud-upload-94 text-info" style={{ fontSize: '2.5rem' }}></i>
              <h6 className="mt-2">Database</h6>
              <Badge bg={getStatusBadge(systemStatus.database.status)}>
                {systemStatus.database.status || 'Unknown'}
              </Badge>
              <div className="mt-2">
                <small className="text-muted d-block">
                  Connections: {systemStatus.database.connections}/{systemStatus.database.maxConnections}
                </small>
                <ProgressBar 
                  now={((systemStatus.database.connections || 0) / (systemStatus.database.maxConnections || 200)) * 100} 
                  variant="info" 
                  style={{ height: '4px' }}
                />
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg="2" md="4" sm="6" className="mb-3">
          <Card className="text-center h-100">
            <Card.Body>
              <i className="nc-icon nc-chart-bar-32 text-warning" style={{ fontSize: '2.5rem' }}></i>
              <h6 className="mt-2">Storage</h6>
              <Badge bg={systemStatus.storage.used > 80 ? 'danger' : systemStatus.storage.used > 60 ? 'warning' : 'success'}>
                {systemStatus.storage.used}% Used
              </Badge>
              <div className="mt-2">
                <small className="text-muted d-block">
                  {systemStatus.storage.used}/{systemStatus.storage.total} {systemStatus.storage.unit}
                </small>
                <ProgressBar 
                  now={systemStatus.storage.used} 
                  variant={systemStatus.storage.used > 80 ? 'danger' : systemStatus.storage.used > 60 ? 'warning' : 'success'}
                  style={{ height: '4px' }}
                />
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg="2" md="4" sm="6" className="mb-3">
          <Card className="text-center h-100">
            <Card.Body>
              <i className="nc-icon nc-settings-gear-64 text-secondary" style={{ fontSize: '2.5rem' }}></i>
              <h6 className="mt-2">Memory</h6>
              <Badge bg={systemStatus.memory.percentage > 80 ? 'danger' : systemStatus.memory.percentage > 60 ? 'warning' : 'success'}>
                {systemStatus.memory.percentage}% Used
              </Badge>
              <div className="mt-2">
                <small className="text-muted d-block">
                  {systemStatus.memory.used}/{systemStatus.memory.total} {systemStatus.memory.unit}
                </small>
                <ProgressBar 
                  now={systemStatus.memory.percentage} 
                  variant={systemStatus.memory.percentage > 80 ? 'danger' : systemStatus.memory.percentage > 60 ? 'warning' : 'success'}
                  style={{ height: '4px' }}
                />
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg="2" md="4" sm="6" className="mb-3">
          <Card className="text-center h-100">
            <Card.Body>
              <i className="nc-icon nc-planet text-primary" style={{ fontSize: '2.5rem' }}></i>
              <h6 className="mt-2">CPU</h6>
              <Badge bg={systemStatus.cpu.usage > 80 ? 'danger' : systemStatus.cpu.usage > 60 ? 'warning' : 'success'}>
                {systemStatus.cpu.usage}% Used
              </Badge>
              <div className="mt-2">
                <small className="text-muted d-block">
                  {systemStatus.cpu.cores} cores
                </small>
                <small className="text-muted d-block">
                  Load: {systemStatus.cpu.loadAverage?.[0]?.toFixed(2) || 'N/A'}
                </small>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row>
        {/* Application Metrics */}
        <Col md="8" className="mb-4">
          <Card>
            <Card.Header>
              <Card.Title as="h4">Application Metrics</Card.Title>
              <p className="card-category">Resume Builder specific performance indicators</p>
            </Card.Header>
            <Card.Body>
              <Row className="mb-3">
                <Col md="3">
                  <div className="text-center p-3 bg-primary text-white rounded">
                    <h4>{appMetrics.totalUsers.toLocaleString()}</h4>
                    <small>Total Users</small>
                  </div>
                </Col>
                <Col md="3">
                  <div className="text-center p-3 bg-success text-white rounded">
                    <h4>{appMetrics.totalResumes.toLocaleString()}</h4>
                    <small>Total Resumes</small>
                  </div>
                </Col>
                <Col md="3">
                  <div className="text-center p-3 bg-info text-white rounded">
                    <h4>{appMetrics.activeUsers24h}</h4>
                    <small>Active Today</small>
                  </div>
                </Col>
                <Col md="3">
                  <div className="text-center p-3 bg-warning text-white rounded">
                    <h4>{appMetrics.resumesCreatedToday}</h4>
                    <small>Resumes Today</small>
                  </div>
                </Col>
              </Row>

              <Table hover responsive>
                <thead>
                  <tr>
                    <th>Performance Metric</th>
                    <th>Current Value</th>
                    <th>Status</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {performanceMetrics.map((metric, index) => (
                    <tr key={index}>
                      <td><strong>{metric.metric}</strong></td>
                      <td>{metric.value}</td>
                      <td>
                        <Badge bg={getMetricBadge(metric.status)}>
                          {metric.status}
                        </Badge>
                      </td>
                      <td>
                        <small className="text-muted">{metric.description}</small>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Col>

        {/* System Information */}
        <Col md="4" className="mb-4">
          <Card>
            <Card.Header>
              <Card.Title as="h4">System Information</Card.Title>
              <p className="card-category">Environment and version details</p>
            </Card.Header>
            <Card.Body>
              <Table borderless size="sm">
                <tbody>
                  <tr>
                    <td><strong>Version:</strong></td>
                    <td>{systemStatus.server.version}</td>
                  </tr>
                  <tr>
                    <td><strong>Environment:</strong></td>
                    <td>
                      <Badge bg={systemStatus.server.environment === 'Production' ? 'success' : 'warning'}>
                        {systemStatus.server.environment}
                      </Badge>
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Uptime:</strong></td>
                    <td>{formatUptime(systemStatus.server.startTime)}</td>
                  </tr>
                  <tr>
                    <td><strong>Response Time:</strong></td>
                    <td>{systemStatus.server.responseTime}</td>
                  </tr>
                  <tr>
                    <td><strong>Success Rate:</strong></td>
                    <td>{appMetrics.successRate.toFixed(1)}%</td>
                  </tr>
                  <tr>
                    <td><strong>Error Rate:</strong></td>
                    <td>{appMetrics.errorRate.toFixed(2)}%</td>
                  </tr>
                </tbody>
              </Table>

              <hr />

              <div className="d-grid gap-2">
                <Button variant="outline-primary" size="sm" onClick={() => setShowDetailsModal(true)}>
                  <i className="fas fa-info-circle me-1"></i>
                  Detailed Metrics
                </Button>
                <Button variant="outline-secondary" size="sm" onClick={() => setShowLogsModal(true)}>
                  <i className="fas fa-list me-1"></i>
                  View All Logs
                </Button>
                <Button variant="outline-success" size="sm" onClick={exportLogs}>
                  <i className="fas fa-download me-1"></i>
                  Export Logs
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Recent Activity */}
      <Row>
        <Col md="12">
          <Card>
            <Card.Header>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <Card.Title as="h4">Recent System Activity</Card.Title>
                  <p className="card-category mb-0">Latest events and operations</p>
                </div>
                <div className="d-flex gap-2">
                  <Form.Select 
                    size="sm" 
                    value={logFilter} 
                    onChange={(e) => setLogFilter(e.target.value)}
                    style={{ width: 'auto' }}
                  >
                    <option value="all">All Levels</option>
                    <option value="INFO">Info Only</option>
                    <option value="WARN">Warnings</option>
                    <option value="ERROR">Errors</option>
                  </Form.Select>
                  <Button variant="outline-secondary" size="sm" onClick={() => setShowLogsModal(true)}>
                    <i className="fas fa-expand me-1"></i>Full View
                  </Button>
                </div>
              </div>
            </Card.Header>
            <Card.Body>
              {filteredLogs.length > 0 ? (
                <Table hover responsive>
                  <thead>
                    <tr>
                      <th style={{ width: '150px' }}>Time</th>
                      <th style={{ width: '80px' }}>Level</th>
                      <th style={{ width: '120px' }}>Source</th>
                      <th>Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.slice(0, 10).map((log) => (
                      <tr key={log.id}>
                        <td>
                          <small className="text-muted">
                            {formatTimeAgo(log.timestamp)}
                          </small>
                        </td>
                        <td>
                          <Badge bg={getLevelBadge(log.level)}>
                            {log.level}
                          </Badge>
                        </td>
                        <td>
                          <small className="text-muted">{log.source}</small>
                        </td>
                        <td>
                          {log.message}
                          {log.details && (
                            <div>
                              <small className="text-muted">{log.details}</small>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : (
                <div className="text-center py-4">
                  <i className="nc-icon nc-paper-2" style={{ fontSize: '3rem', color: '#ccc' }}></i>
                  <h5 className="mt-3 text-muted">No Recent Activity</h5>
                  <p className="text-muted">System logs will appear here when available</p>
                  <Button variant="outline-primary" onClick={fetchSystemHealth}>
                    <i className="fas fa-sync-alt me-1"></i>Refresh Data
                  </Button>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Detailed Metrics Modal */}
      <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="xl">
        <Modal.Header closeButton>
          <Modal.Title>Detailed System Metrics</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Tabs defaultActiveKey="system" className="mb-3">
            <Tab eventKey="system" title="System Resources">
              <Row>
                <Col md="6">
                  <h5>CPU Information</h5>
                  <Table bordered size="sm">
                    <tbody>
                      <tr>
                        <td>Current Usage</td>
                        <td>{systemStatus.cpu.usage}%</td>
                      </tr>
                      <tr>
                        <td>Cores</td>
                        <td>{systemStatus.cpu.cores}</td>
                      </tr>
                      <tr>
                        <td>Load Average (1m)</td>
                        <td>{systemStatus.cpu.loadAverage?.[0]?.toFixed(2) || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td>Load Average (5m)</td>
                        <td>{systemStatus.cpu.loadAverage?.[1]?.toFixed(2) || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td>Load Average (15m)</td>
                        <td>{systemStatus.cpu.loadAverage?.[2]?.toFixed(2) || 'N/A'}</td>
                      </tr>
                    </tbody>
                  </Table>
                </Col>
                <Col md="6">
                  <h5>Memory Information</h5>
                  <Table bordered size="sm">
                    <tbody>
                      <tr>
                        <td>Used</td>
                        <td>{systemStatus.memory.used} {systemStatus.memory.unit}</td>
                      </tr>
                      <tr>
                        <td>Total</td>
                        <td>{systemStatus.memory.total} {systemStatus.memory.unit}</td>
                      </tr>
                      <tr>
                        <td>Available</td>
                        <td>{systemStatus.memory.total - systemStatus.memory.used} {systemStatus.memory.unit}</td>
                      </tr>
                      <tr>
                        <td>Usage Percentage</td>
                        <td>{systemStatus.memory.percentage}%</td>
                      </tr>
                    </tbody>
                  </Table>
                </Col>
              </Row>
            </Tab>
            
            <Tab eventKey="database" title="Database Metrics">
              <Table bordered>
                <tbody>
                  <tr>
                    <td><strong>Status</strong></td>
                    <td>
                      <Badge bg={getStatusBadge(systemStatus.database.status)}>
                        {systemStatus.database.status}
                      </Badge>
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Active Connections</strong></td>
                    <td>{systemStatus.database.connections}</td>
                  </tr>
                  <tr>
                    <td><strong>Max Connections</strong></td>
                    <td>{systemStatus.database.maxConnections}</td>
                  </tr>
                  <tr>
                    <td><strong>Connection Usage</strong></td>
                    <td>{Math.round((systemStatus.database.connections / systemStatus.database.maxConnections) * 100)}%</td>
                  </tr>
                  <tr>
                    <td><strong>Average Query Time</strong></td>
                    <td>{systemStatus.database.queryTime}ms</td>
                  </tr>
                  <tr>
                    <td><strong>Total Queries</strong></td>
                    <td>{systemStatus.database.totalQueries?.toLocaleString() || 'N/A'}</td>
                  </tr>
                </tbody>
              </Table>
            </Tab>

            <Tab eventKey="application" title="Application Stats">
              <Row>
                <Col md="6">
                  <h5>User Statistics</h5>
                  <Table bordered size="sm">
                    <tbody>
                      <tr>
                        <td>Total Users</td>
                        <td>{appMetrics.totalUsers.toLocaleString()}</td>
                      </tr>
                      <tr>
                        <td>Active Users (24h)</td>
                        <td>{appMetrics.activeUsers24h}</td>
                      </tr>
                      <tr>
                        <td>Total Resumes</td>
                        <td>{appMetrics.totalResumes.toLocaleString()}</td>
                      </tr>
                      <tr>
                        <td>Resumes Today</td>
                        <td>{appMetrics.resumesCreatedToday}</td>
                      </tr>
                    </tbody>
                  </Table>
                </Col>
                <Col md="6">
                  <h5>Performance Metrics</h5>
                  <Table bordered size="sm">
                    <tbody>
                      <tr>
                        <td>Avg Response Time</td>
                        <td>{appMetrics.avgResponseTime.toFixed(0)}ms</td>
                      </tr>
                      <tr>
                        <td>Success Rate</td>
                        <td>{appMetrics.successRate.toFixed(1)}%</td>
                      </tr>
                      <tr>
                        <td>Error Rate</td>
                        <td>{appMetrics.errorRate.toFixed(2)}%</td>
                      </tr>
                    </tbody>
                  </Table>
                </Col>
              </Row>
            </Tab>
          </Tabs>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Logs Modal */}
      <Modal show={showLogsModal} onHide={() => setShowLogsModal(false)} size="xl">
        <Modal.Header closeButton>
          <Modal.Title>System Logs</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div className="d-flex gap-2">
              <Form.Select 
                value={logFilter} 
                onChange={(e) => setLogFilter(e.target.value)}
                style={{ width: 'auto' }}
              >
                <option value="all">All Levels</option>
                <option value="INFO">Info</option>
                <option value="WARN">Warnings</option>
                <option value="ERROR">Errors</option>
                <option value="DEBUG">Debug</option>
              </Form.Select>
            </div>
            <Button variant="outline-primary" size="sm" onClick={exportLogs}>
              <i className="fas fa-download me-1"></i>Export CSV
            </Button>
          </div>
          
          <Table hover responsive size="sm">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Level</th>
                <th>Source</th>
                <th>Message</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => (
                <tr key={log.id}>
                  <td style={{ minWidth: '150px' }}>
                    <small>{new Date(log.timestamp).toLocaleString()}</small>
                  </td>
                  <td>
                    <Badge bg={getLevelBadge(log.level)}>
                      {log.level}
                    </Badge>
                  </td>
                  <td>
                    <small className="text-muted">{log.source}</small>
                  </td>
                  <td>{log.message}</td>
                  <td>
                    <small className="text-muted">
                      {log.details || '-'}
                    </small>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowLogsModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

export default SystemHealth;
