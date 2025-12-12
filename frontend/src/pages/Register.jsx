// File: Register.jsx - Simplified Version (Email + Passwords Only)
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
  Spinner
} from 'react-bootstrap';
import { useToaster } from '../components/resume/components/ui/Toaster';

const Register = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState({});
  
  const { loginWithTokens } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToaster();
  
  // Get redirect path from state or default to dashboard
  const from = location.state?.from?.pathname || '/dashboard';

  useEffect(() => {
    // Clear any existing error when component mounts
    setError('');
    setValidationErrors({});
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear specific field error when user starts typing
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
    
    // Clear general error
    if (error) setError('');
  };

  const validateForm = () => {
    const errors = {};

    // Email validation
    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        errors.email = 'Please enter a valid email address';
      }
    }

    // Password validation
    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters long';
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form
    if (!validateForm()) {
      setError('Please fix the errors below');
      return;
    }

    setLoading(true);
    setError('');

    try {
      console.log('🔐 Attempting registration with:', { 
        email: formData.email
      });
      
      // Make registration API call (username will be auto-generated from email)
      const response = await fetch('http://localhost:5001/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          password: formData.password
          // No username - will be auto-generated from email on backend
        })
      });

      console.log("[Register] Response status:", response.status);

      // Handle response
      if (!response.ok) {
        let errorMessage = 'Registration failed';
        
        try {
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const errorData = await response.json();
            console.error("[Register] Registration error response:", errorData);
            
            // Handle specific error cases
            if (errorData.error === 'email already registered') {
              errorMessage = 'An account with this email already exists. Please try logging in.';
            } else {
              errorMessage = errorData.message || errorData.error || `Registration failed (${response.status})`;
            }
          } else {
            const textResponse = await response.text();
            console.error("[Register] Non-JSON error response:", textResponse);
            errorMessage = `Server error (${response.status}) - Please check if server is running`;
          }
        } catch (parseError) {
          console.error("[Register] Could not parse error response:", parseError);
          errorMessage = `Server error (${response.status}) - Invalid response format`;
        }
        
        throw new Error(errorMessage);
      }

      // Parse success response
      let data;
      try {
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          throw new Error('Server returned non-JSON response');
        }
        
        data = await response.json();
        console.log("[Register] Registration response data:", data);
      } catch (jsonError) {
        console.error('[Register] Failed to parse JSON response:', jsonError);
        throw new Error('Invalid server response format');
      }

      // Handle successful registration
      if (data.access_token) {
        console.log('✅ Registration successful, logging in user');
        
        // Use the loginWithTokens method to set auth state
        await loginWithTokens({
          access_token: data.access_token,
          refresh_token: data.refresh_token
        });
        
        showToast(`Welcome to Resume Builder! Your username is: ${data.user?.username}`, { type: 'success' });
        navigate(from, { replace: true });
      } else {
        console.error("[Register] Registration response missing tokens:", data);
        throw new Error('Registration completed but login failed - please try logging in manually');
      }

    } catch (error) {
      console.error('❌ Registration failed:', error);
      setError(error.message || 'Registration failed. Please try again.');
      showToast('Registration failed. Please check your information.', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="d-flex align-items-center justify-content-center min-vh-100">
      <Row className="w-100">
        <Col md={6} lg={5} xl={4} className="mx-auto">
          <Card className="shadow-lg border-0">
            <Card.Body className="p-5">
              <div className="text-center mb-4">
                <h2 className="fw-bold text-primary mb-2">Create Account</h2>
                <p className="text-muted">Join us and start building amazing resumes</p>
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
                    isInvalid={!!validationErrors.email}
                    required
                    autoComplete="email"
                  />
                  <Form.Control.Feedback type="invalid">
                    {validationErrors.email}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="mb-3">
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
                    isInvalid={!!validationErrors.password}
                    required
                    autoComplete="new-password"
                  />
                  <Form.Control.Feedback type="invalid">
                    {validationErrors.password}
                  </Form.Control.Feedback>
                  <Form.Text className="text-muted">
                    Must be at least 6 characters long
                  </Form.Text>
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label className="fw-semibold">
                    <i className="fas fa-lock me-2 text-primary"></i>
                    Confirm Password
                  </Form.Label>
                  <Form.Control
                    type="password"
                    name="confirmPassword"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    disabled={loading}
                    className="py-2"
                    isInvalid={!!validationErrors.confirmPassword}
                    required
                    autoComplete="new-password"
                  />
                  <Form.Control.Feedback type="invalid">
                    {validationErrors.confirmPassword}
                  </Form.Control.Feedback>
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
                      Creating Account...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-user-plus me-2"></i>
                      Create Account
                    </>
                  )}
                </Button>
              </Form>

              <div className="text-center">
                <p className="text-muted mb-0">
                  Already have an account?{' '}
                  <Link 
                    to="/login" 
                    className="text-primary fw-semibold text-decoration-none"
                  >
                    Sign in here
                  </Link>
                </p>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Register;
