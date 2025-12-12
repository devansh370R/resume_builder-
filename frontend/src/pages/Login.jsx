// File: Login.jsx - Clean Production Version
import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  Container, 
  Row, 
  Col, 
  Card, 
  Form, 
  Button, 
  Alert, 
  Spinner, 
  Modal,
  Badge
} from 'react-bootstrap';
import { useToaster } from '../components/resume/components/ui/Toaster';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Role selection modal states
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const [selectedRole, setSelectedRole] = useState(null);
  
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToaster();
  
  // Get redirect path from state or default to dashboard
  const from = location.state?.from?.pathname || '/dashboard';

  useEffect(() => {
    // Clear any existing error when component mounts
    setError('');
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.email.trim() || !formData.password.trim()) {
      setError('Please fill in all fields');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setError('');

    try {
      console.log('🔐 Attempting login with:', { email: formData.email });
      
      // Call login function from AuthContext
      const result = await login(formData.email, formData.password);
      
      console.log('✅ Login successful:', result);

      // Check if user has admin role OR is hardcoded admin
      const isAdminUser = result.user && (
        result.user.role === 'admin' ||
        result.user.is_admin === true ||
        result.user.email === 'admin@123.com' ||
        result.isAdminLogin === true
      );

      if (isAdminUser) {
        console.log('👑 Admin user detected, showing role selection modal');
        
        // Store user info for role selection
        setUserInfo(result.user);
        setShowRoleModal(true);
        setLoading(false);
        return;
      }

      // Regular user login - redirect directly
      console.log('👤 Regular user login, redirecting to:', from);
      showToast('Login successful! Welcome back.', { type: 'success' });
      navigate(from, { replace: true });

    } catch (error) {
      console.error('❌ Login failed:', error);
      
      // Handle specific error messages
      if (error.message.includes('Invalid credentials') || error.message.includes('invalid credentials')) {
        setError('Invalid email or password. Please try again.');
      } else if (error.message.includes('User not found')) {
        setError('No account found with this email address.');
      } else if (error.message.includes('blocked')) {
        setError('Your account has been blocked. Please contact support.');
      } else if (error.message.includes('inactive')) {
        setError('Your account is inactive. Please contact support.');
      } else {
        setError(error.message || 'Login failed. Please try again.');
      }
      
      showToast('Login failed. Please check your credentials.', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Use correct admin route from App.jsx
  const handleRoleSelection = (role) => {
    console.log(`🎯 Admin selected role: ${role}`);
    console.log('🔧 Current location:', window.location.href);
    
    setSelectedRole(role);
    setShowRoleModal(false);
    
    if (role === 'admin') {
      // Use /admin-panel route (from your App.jsx)
      console.log('🔧 Redirecting to admin panel at /admin-panel');
      showToast('Welcome to Admin Panel!', { type: 'success' });
      
      // Use setTimeout to ensure modal closes properly
      setTimeout(() => {
        navigate('/admin-panel', { replace: true });
        console.log('✅ Navigation to /admin-panel completed');
      }, 100);
    } else {
      // Redirect to user dashboard
      console.log('👤 Redirecting to user dashboard at:', from);
      showToast('Welcome back!', { type: 'success' });
      
      setTimeout(() => {
        navigate(from, { replace: true });
      }, 100);
    }
  };

  const handleModalClose = () => {
    // If user closes modal without selecting, log them out
    setShowRoleModal(false);
    setUserInfo(null);
    setSelectedRole(null);
    // Clear form data for security
    setFormData({ email: '', password: '' });
  };

  return (
    <>
      <Container className="d-flex align-items-center justify-content-center min-vh-100">
        <Row className="w-100">
          <Col md={6} lg={5} xl={4} className="mx-auto">
            <Card className="shadow-lg border-0">
              <Card.Body className="p-5">
                <div className="text-center mb-4">
                  <h2 className="fw-bold text-primary mb-2">Welcome Back</h2>
                  <p className="text-muted">Sign in to your account</p>
                </div>

                {error && (
                  <Alert variant="danger" className="mb-3">
                    <div className="d-flex align-items-center">
                      <i className="fas fa-exclamation-triangle me-2"></i>
                      {error}
                    </div>
                  </Alert>
                )}

                <Form onSubmit={handleSubmit}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold">
                      <i className="fas fa-envelope me-2 text-primary"></i>
                      Email Address
                    </Form.Label>
                    <Form.Control
                      type="email"
                      name="email"
                      placeholder="Enter your email"
                      value={formData.email}
                      onChange={handleInputChange}
                      disabled={loading}
                      className="py-2"
                      required
                    />
                  </Form.Group>

                  <Form.Group className="mb-4">
                    <Form.Label className="fw-semibold">
                      <i className="fas fa-lock me-2 text-primary"></i>
                      Password
                    </Form.Label>
                    <Form.Control
                      type="password"
                      name="password"
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={handleInputChange}
                      disabled={loading}
                      className="py-2"
                      required
                    />
                  </Form.Group>

                  <Button 
                    type="submit" 
                    variant="primary" 
                    size="lg" 
                    className="w-100 mb-3"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Spinner animation="border" size="sm" className="me-2" />
                        Signing In...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-sign-in-alt me-2"></i>
                        Sign In
                      </>
                    )}
                  </Button>
                </Form>

                <div className="text-center">
                  <p className="text-muted mb-0">
                    Don't have an account?{' '}
                    <Link 
                      to="/register" 
                      className="text-primary fw-semibold text-decoration-none"
                    >
                      Sign up here
                    </Link>
                  </p>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>

      {/* Role Selection Modal */}
      <Modal 
        show={showRoleModal} 
        onHide={handleModalClose}
        backdrop="static"
        keyboard={false}
        centered
        size="md"
      >
        <Modal.Header className="border-0 pb-0">
          <Modal.Title className="text-center w-100">
            <div className="d-flex align-items-center justify-content-center">
              <i className="fas fa-user-cog text-primary me-2" style={{ fontSize: '1.5rem' }}></i>
              <span>Choose Your Role</span>
            </div>
          </Modal.Title>
        </Modal.Header>
        
        <Modal.Body className="text-center py-4">
          {userInfo && (
            <>
              <div className="mb-4">
                <div className="mb-3">
                  <div 
                    className="rounded-circle bg-primary d-flex align-items-center justify-content-center text-white mx-auto"
                    style={{ width: 60, height: 60, fontSize: '24px', fontWeight: 'bold' }}
                  >
                    {userInfo.username?.substring(0, 2).toUpperCase() || 
                     userInfo.email?.substring(0, 2).toUpperCase() || 'A'}
                  </div>
                </div>
                <h5 className="mb-1">{userInfo.username || 'Admin User'}</h5>
                <p className="text-muted mb-0">{userInfo.email}</p>
                <Badge bg="warning" className="mt-2">
                  <i className="fas fa-crown me-1"></i>
                  Administrator
                </Badge>
              </div>

              <div className="mb-4">
                <p className="text-muted">
                  You have administrator privileges. How would you like to continue?
                </p>
              </div>

              <div className="d-grid gap-3">
                <Button 
                  variant="primary" 
                  size="lg"
                  onClick={() => handleRoleSelection('admin')}
                  className="d-flex align-items-center justify-content-center"
                >
                  <i className="fas fa-tools me-3" style={{ fontSize: '1.2rem' }}></i>
                  <div className="text-start">
                    <div className="fw-bold">Admin Panel</div>
                    <small className="opacity-75">Manage users, resumes, and system settings</small>
                  </div>
                </Button>

                <Button 
                  variant="outline-primary" 
                  size="lg"
                  onClick={() => handleRoleSelection('user')}
                  className="d-flex align-items-center justify-content-center"
                >
                  <i className="fas fa-user me-3" style={{ fontSize: '1.2rem' }}></i>
                  <div className="text-start">
                    <div className="fw-bold">User Dashboard</div>
                    <small className="opacity-75">Create and manage your resumes</small>
                  </div>
                </Button>
              </div>

              <div className="mt-4">
                <small className="text-muted">
                  You can switch between roles anytime from your profile menu.
                </small>
              </div>
            </>
          )}
        </Modal.Body>

        <Modal.Footer className="border-0 pt-0">
          <Button 
            variant="outline-secondary" 
            onClick={handleModalClose}
            className="mx-auto"
          >
            <i className="fas fa-times me-1"></i>
            Cancel Login
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export default Login;
