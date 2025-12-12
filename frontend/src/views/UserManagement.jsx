import React, { useState, useEffect, useRef } from "react";
import {
  Card,
  Table,
  Container,
  Row,
  Col,
  Form,
  Button,
  Badge,
  InputGroup,
  Pagination,
  Modal,
  Alert,
  Spinner,
  OverlayTrigger,
  Tooltip,
} from "react-bootstrap";
import { getAdminUsers, getAdminUserDetails} from "../api";
import api from "../api";
import { useToaster } from "../components/resume/components/ui/Toaster";

function UserManagement() {
  const { showToast } = useToaster();
  
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [showUserModal, setShowUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetails, setUserDetails] = useState(null);
  const [userDetailsLoading, setUserDetailsLoading] = useState(false);

  // Enhanced Edit User States
  const [showEditModal, setShowEditModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState(null);
  const [editFormData, setEditFormData] = useState({
    username: '',
    email: '',
    is_active: true,
    is_admin: false,
    is_blocked: false
  });

  // Confirmation Modal States
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [showUnblockModal, setShowUnblockModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionUser, setActionUser] = useState(null);

  // Action panel states - IMPROVED
  const [activeActionUserId, setActiveActionUserId] = useState(null);
  const buttonRefs = useRef({});
  const panelRef = useRef(null);

  useEffect(() => {
    fetchUsers();
  }, [currentPage, searchTerm]);

  // Close panel when clicking outside - IMPROVED
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (activeActionUserId !== null) {
        const button = buttonRefs.current[activeActionUserId];
        const panel = document.getElementById(`actions-panel-${activeActionUserId}`);
        
        if (button && !button.contains(event.target) && 
            panel && !panel.contains(event.target)) {
          setActiveActionUserId(null);
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [activeActionUserId]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await getAdminUsers({
        page: currentPage,
        limit: 10,
        search: searchTerm
      });

      if (response.success) {
        setUsers(response.users || []);
        setTotalPages(response.totalPages || 1);
        setTotalUsers(response.total || 0);
      } else {
        throw new Error(response.message || 'Failed to fetch users');
      }

    } catch (err) {
      console.error('Error fetching users:', err);
      setError(`Failed to load users: ${err.message}`);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewUser = async (user) => {
    try {
      setSelectedUser(user);
      setShowUserModal(true);
      setUserDetails(null);
      setUserDetailsLoading(true);

      const details = await getAdminUserDetails(user.id);
      if (details.success) {
        setUserDetails(details);
      } else {
        setUserDetails({ error: details.message || 'Failed to load user details' });
      }
    } catch (err) {
      console.error('Error fetching user details:', err);
      setUserDetails({ error: `Failed to load user details: ${err.message}` });
    } finally {
      setUserDetailsLoading(false);
    }
  };

  const toggleActionsPanel = (userId) => {
    if (activeActionUserId === userId) {
      setActiveActionUserId(null);
    } else {
      setActiveActionUserId(userId);
    }
  };

  const handleEditUser = (user) => {
    console.log('🔧 Opening edit modal for user:', user.id);
    setEditUser(user);
    setEditFormData({
      username: user.username || '',
      email: user.email || '',
      is_active: user.isActive !== false,
      is_admin: user.isAdmin === true,
      is_blocked: user.isBlocked === true
    });
    setEditError(null);
    setShowUserModal(false);
    setShowEditModal(true);
    setActiveActionUserId(null);
  };

  const handleEditFormChange = (field, value) => {
    setEditFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveUserEdit = async () => {
    if (!editUser) return;

    try {
      setEditLoading(true);
      setEditError(null);

      if (!editFormData.username.trim()) {
        setEditError('Username is required');
        return;
      }

      if (!editFormData.email.trim()) {
        setEditError('Email is required');
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(editFormData.email)) {
        setEditError('Please enter a valid email address');
        return;
      }

      const response = await api.put(`/admin/users/${editUser.id}`, {
        username: editFormData.username.trim(),
        email: editFormData.email.trim(),
        is_active: editFormData.is_active,
        is_admin: editFormData.is_admin,
        is_blocked: editFormData.is_blocked
      });

      if (response.data && response.data.success) {
        setUsers(prevUsers =>
          prevUsers.map(user =>
            user.id === editUser.id
              ? {
                ...user,
                username: editFormData.username.trim(),
                email: editFormData.email.trim(),
                isActive: editFormData.is_active,
                isAdmin: editFormData.is_admin,
                isBlocked: editFormData.is_blocked
              }
              : user
          )
        );

        setShowEditModal(false);
        setEditUser(null);
        showToast('✅ User updated successfully!', 'success');
      } else {
        throw new Error(response.data?.message || 'Failed to update user');
      }

    } catch (err) {
      console.error('❌ Error updating user:', err);

      if (err.response?.status === 409) {
        setEditError('Username or email already exists');
      } else if (err.response?.status === 404) {
        setEditError('User not found');
      } else {
        setEditError(err.response?.data?.message || err.message || 'Failed to update user');
      }
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteUser = (user) => {
    setActionUser(user);
    setShowDeleteModal(true);
    setActiveActionUserId(null);
  };

  const confirmDeleteUser = async () => {
    if (!actionUser) return;

    try {
      setActionLoading(true);

      const response = await api.delete(`/admin/users/${actionUser.id}`);

      if (response.data.success) {
        setUsers(prevUsers => prevUsers.filter(user => user.id !== actionUser.id));
        setTotalUsers(prev => prev - 1);

        setShowDeleteModal(false);
        setActionUser(null);
        showToast('✅ User deleted successfully!', 'success');
      } else {
        throw new Error(response.data.message || 'Failed to delete user');
      }

    } catch (err) {
      console.error('❌ Error deleting user:', err);
      showToast(`❌ Failed to delete user: ${err.response?.data?.message || err.message}`, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleBlockUser = (user) => {
    setActionUser(user);
    setShowBlockModal(true);
    setActiveActionUserId(null);
  };

  const handleUnblockUser = (user) => {
    setActionUser(user);
    setShowUnblockModal(true);
    setActiveActionUserId(null);
  };

  const confirmBlockUser = async () => {
    if (!actionUser) return;

    try {
      setActionLoading(true);

      const response = await api.patch(`/admin/users/${actionUser.id}/block`);

      if (response.data.success) {
        setUsers(prevUsers =>
          prevUsers.map(user =>
            user.id === actionUser.id
              ? { ...user, isBlocked: true, isActive: false }
              : user
          )
        );

        setShowBlockModal(false);
        setActionUser(null);
        showToast('✅ User blocked successfully!', 'success');
      } else {
        throw new Error(response.data.message || 'Failed to block user');
      }

    } catch (err) {
      console.error('❌ Error blocking user:', err);
      showToast(`❌ Failed to block user: ${err.response?.data?.message || err.message}`, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const confirmUnblockUser = async () => {
    if (!actionUser) return;

    try {
      setActionLoading(true);

      const response = await api.patch(`/admin/users/${actionUser.id}/unblock`);

      if (response.data.success) {
        setUsers(prevUsers =>
          prevUsers.map(user =>
            user.id === actionUser.id
              ? { ...user, isBlocked: false, isActive: true }
              : user
          )
        );

        setShowUnblockModal(false);
        setActionUser(null);
        showToast('✅ User unblocked successfully!', 'success');
      } else {
        throw new Error(response.data.message || 'Failed to unblock user');
      }

    } catch (err) {
      console.error('❌ Error unblocking user:', err);
      showToast(`❌ Failed to unblock user: ${err.response?.data?.message || err.message}`, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePageChange = (page) => {
    if (page !== currentPage && page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const handleSearchChange = (e) => {
    const newSearchTerm = e.target.value;
    setSearchTerm(newSearchTerm);
    setCurrentPage(1);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchUsers();
  };

  const handleRefresh = () => {
    setCurrentPage(1);
    setSearchTerm('');
    fetchUsers();
  };

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const formatDateTime = (dateString) => {
    try {
      return new Date(dateString).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const getActiveUsers = () => {
    return users.filter(user => user.isActive && !user.isBlocked).length;
  };

  const buildAvatarUrl = (avatarPath) => {
    if (!avatarPath || avatarPath === 'null' || avatarPath === '' || avatarPath === 'None') {
      return null;
    }

    if (avatarPath.startsWith('http://') || avatarPath.startsWith('https://')) {
      return avatarPath;
    }

    const filename = avatarPath.split('/').pop();
    return `http://localhost:5001/uploads/avatars/${filename}`;
  };

  const getUserInitials = (user) => {
    if (user.username) {
      return user.username.substring(0, 2).toUpperCase();
    }
    if (user.email) {
      return user.email.substring(0, 2).toUpperCase();
    }
    return 'U';
  };

  const UserAvatar = ({ user, size = 32, className = "" }) => {
    const [imageError, setImageError] = useState(false);
    const [imageLoading, setImageLoading] = useState(true);

    const avatarUrl = buildAvatarUrl(user.avatar);
    const initials = getUserInitials(user);
    const fontSize = Math.round(size * 0.4);

    if (!avatarUrl || imageError) {
      return (
        <div
          className={`rounded-circle bg-primary d-flex align-items-center justify-content-center text-white ${className}`}
          style={{
            width: size,
            height: size,
            fontSize: `${fontSize}px`,
            fontWeight: 'bold',
            minWidth: size,
            minHeight: size
          }}
        >
          {initials}
        </div>
      );
    }

    return (
      <div style={{ position: 'relative', width: size, height: size }}>
        {imageLoading && (
          <div
            className={`rounded-circle bg-light d-flex align-items-center justify-content-center ${className}`}
            style={{
              width: size,
              height: size,
              position: 'absolute',
              top: 0,
              left: 0
            }}
          >
            <Spinner animation="border" size="sm" style={{ width: size * 0.3, height: size * 0.3 }} />
          </div>
        )}

        <img
          src={avatarUrl}
          alt={`${user.username || user.email} avatar`}
          className={`rounded-circle ${className}`}
          style={{
            width: size,
            height: size,
            objectFit: 'cover',
            border: '1px solid #ddd',
            display: imageLoading ? 'none' : 'block'
          }}
          onLoad={() => {
            setImageLoading(false);
            setImageError(false);
          }}
          onError={(e) => {
            setImageLoading(false);
            setImageError(true);
          }}
        />

        {imageError && (
          <div
            className={`rounded-circle bg-primary d-flex align-items-center justify-content-center text-white ${className}`}
            style={{
              width: size,
              height: size,
              fontSize: `${fontSize}px`,
              fontWeight: 'bold',
              position: 'absolute',
              top: 0,
              left: 0
            }}
          >
            {initials}
          </div>
        )}
      </div>
    );
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pages = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    return (
      <div className="d-flex justify-content-center align-items-center mt-3">
        <Pagination>
          <Pagination.First disabled={currentPage === 1} onClick={() => handlePageChange(1)} />
          <Pagination.Prev disabled={currentPage === 1} onClick={() => handlePageChange(currentPage - 1)} />

          {startPage > 1 && (
            <>
              <Pagination.Item onClick={() => handlePageChange(1)}>1</Pagination.Item>
              {startPage > 2 && <Pagination.Ellipsis />}
            </>
          )}

          {Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i).map(page => (
            <Pagination.Item key={page} active={currentPage === page} onClick={() => handlePageChange(page)}>
              {page}
            </Pagination.Item>
          ))}

          {endPage < totalPages && (
            <>
              {endPage < totalPages - 1 && <Pagination.Ellipsis />}
              <Pagination.Item onClick={() => handlePageChange(totalPages)}>{totalPages}</Pagination.Item>
            </>
          )}

          <Pagination.Next disabled={currentPage === totalPages} onClick={() => handlePageChange(currentPage + 1)} />
          <Pagination.Last disabled={currentPage === totalPages} onClick={() => handlePageChange(totalPages)} />
        </Pagination>

        <div className="ms-3 text-muted small">
          Page {currentPage} of {totalPages} ({totalUsers} total users)
        </div>
      </div>
    );
  };

  if (loading && users.length === 0) {
    return (
      <Container fluid>
        <div className="d-flex justify-content-center align-items-center" style={{ height: '400px' }}>
          <div className="text-center">
            <Spinner animation="border" variant="primary" className="mb-3" />
            <h5>Loading User Management</h5>
            <p className="text-muted">Fetching user data from database...</p>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container fluid>
      <Row>
        <Col md="12">
          <Card>
            <Card.Header>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <Card.Title as="h4">🔧 Enhanced User Management</Card.Title>
                  <p className="card-category mb-0">Complete user administration with advanced controls</p>
                </div>
                <div className="d-flex gap-2">
                  <Button variant="outline-secondary" onClick={handleRefresh} disabled={loading}>
                    <i className="fas fa-sync-alt me-1"></i>
                    Refresh
                  </Button>
                </div>
              </div>
            </Card.Header>
            <Card.Body>
              {error && (
                <Alert variant="danger" dismissible onClose={() => setError(null)}>
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <strong>Error:</strong> {error}
                    </div>
                    <Button variant="outline-danger" size="sm" onClick={fetchUsers}>
                      Retry
                    </Button>
                  </div>
                </Alert>
              )}

              {/* Enhanced Stats Row */}
              <Row className="mb-4">
                <Col md="3" className="mb-3">
                  <div className="text-center p-3 bg-primary text-white rounded">
                    <i className="fas fa-users" style={{ fontSize: '1.5rem' }}></i>
                    <h3 className="mt-2 mb-1">{totalUsers.toLocaleString()}</h3>
                    <span>Total Users</span>
                  </div>
                </Col>
                <Col md="3" className="mb-3">
                  <div className="text-center p-3 bg-success text-white rounded">
                    <i className="fas fa-user-check" style={{ fontSize: '1.5rem' }}></i>
                    <h3 className="mt-2 mb-1">{getActiveUsers()}</h3>
                    <span>Active Users</span>
                  </div>
                </Col>
                <Col md="3" className="mb-3">
                  <div className="text-center p-3 bg-warning text-white rounded">
                    <i className="fas fa-user-shield" style={{ fontSize: '1.5rem' }}></i>
                    <h3 className="mt-2 mb-1">{users.filter(u => u.isAdmin).length}</h3>
                    <span>Admin Users</span>
                  </div>
                </Col>
                <Col md="3" className="mb-3">
                  <div className="text-center p-3 bg-danger text-white rounded">
                    <i className="fas fa-user-slash" style={{ fontSize: '1.5rem' }}></i>
                    <h3 className="mt-2 mb-1">{users.filter(u => u.isBlocked).length}</h3>
                    <span>Blocked Users</span>
                  </div>
                </Col>
              </Row>

              {/* Search */}
              <Row className="mb-3">
                <Col md="8">
                  <Form onSubmit={handleSearchSubmit}>
                    <InputGroup>
                      <Form.Control
                        placeholder="Search users by name or email..."
                        value={searchTerm}
                        onChange={handleSearchChange}
                      />
                    </InputGroup>
                  </Form>
                </Col>
                <Col md="4" className="text-end">
                  {searchTerm && (
                    <small className="text-muted">
                      Showing results for "{searchTerm}" ({users.length} found)
                    </small>
                  )}
                </Col>
              </Row>

              {/* Enhanced Users Table */}
              {users.length > 0 ? (
                <>
                  <Table hover responsive>
                    <thead>
                      <tr>
                        <th style={{ width: '200px' }}>User</th>
                        <th>Email</th>
                        <th>Role & Status</th>
                        <th>Join Date</th>
                        <th>Activity</th>
                        <th>Resumes</th>
                        <th style={{ width: '150px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.id} className={user.isBlocked ? 'table-danger' : ''}>
                          <td>
                            <div className="d-flex align-items-center">
                              <div className="me-3">
                                <UserAvatar user={user} size={32} />
                              </div>
                              <div>
                                <div className="fw-bold d-flex align-items-center">
                                  {user.username || 'No username'}
                                  {user.isAdmin && (
                                    <Badge bg="warning" className="ms-2" style={{ fontSize: '10px' }}>
                                      👑 ADMIN
                                    </Badge>
                                  )}
                                </div>
                                <div className="d-flex gap-1 mt-1">
                                  {user.isBlocked ? (
                                    <Badge bg="danger" pill style={{ fontSize: '10px' }}>
                                      🚫 Blocked
                                    </Badge>
                                  ) : user.isActive ? (
                                    <Badge bg="success" pill style={{ fontSize: '10px' }}>
                                      ✅ Active
                                    </Badge>
                                  ) : (
                                    <Badge bg="secondary" pill style={{ fontSize: '10px' }}>
                                      💤 Inactive
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="text-truncate" style={{ maxWidth: '200px' }}>
                              {user.email}
                            </div>
                          </td>
                          <td>
                            <div className="d-flex flex-column gap-1">
                              {user.isAdmin ? (
                                <Badge bg="warning" style={{ fontSize: '11px' }}>
                                  👑 Administrator
                                </Badge>
                              ) : (
                                <Badge bg="secondary" style={{ fontSize: '11px' }}>
                                  👤 User
                                </Badge>
                              )}
                              {user.isBlocked ? (
                                <Badge bg="danger" style={{ fontSize: '11px' }}>
                                  🚫 Blocked
                                </Badge>
                              ) : user.isActive ? (
                                <Badge bg="success" style={{ fontSize: '11px' }}>
                                  ✅ Active
                                </Badge>
                              ) : (
                                <Badge bg="secondary" style={{ fontSize: '11px' }}>
                                  💤 Inactive
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td>
                            <div>{formatDate(user.created_at)}</div>
                          </td>
                          <td>
                            <div className="small">
                              <div>Last: {formatDate(user.lastActivity)}</div>
                              <div className="text-muted">
                                {Math.floor((new Date() - new Date(user.lastActivity)) / (1000 * 60 * 60 * 24))} days ago
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="d-flex flex-column gap-1">
                              <Badge bg="primary" style={{ fontSize: '11px' }}>
                                {user.resumeCount || 0} total
                              </Badge>
                              {user.completedResumes > 0 && (
                                <Badge bg="success" style={{ fontSize: '11px' }}>
                                  {user.completedResumes} completed
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td>
                            <div style={{ position: 'relative', display: 'inline-block' }}>
                              <Button
                                ref={el => buttonRefs.current[user.id] = el}
                                variant="outline-primary"
                                size="sm"
                                onClick={() => toggleActionsPanel(user.id)}
                                aria-expanded={activeActionUserId === user.id}
                                aria-controls={`actions-panel-${user.id}`}
                              >
                                Actions
                              </Button>

                              {activeActionUserId === user.id && (
                                <div
                                  id={`actions-panel-${user.id}`}
                                  className="bg-white border rounded shadow"
                                  style={{
                                    position: 'absolute',
                                    top: 'calc(100% + 2px)',
                                    left: '0',
                                    zIndex: 1050,
                                    minWidth: '160px',
                                    padding: '4px 0',
                                  }}
                                >
                                  <Button
                                    variant="light"
                                    size="sm"
                                    className="w-100 text-start border-bottom rounded-0"
                                    onClick={() => { handleEditUser(user); setActiveActionUserId(null); }}
                                  >
                                    <i className="fas fa-edit me-2 text-warning"></i> Edit User
                                  </Button>

                                  {user.isBlocked ? (
                                    <Button
                                      variant="light"
                                      size="sm"
                                      className="w-100 text-start border-bottom rounded-0 text-success"
                                      onClick={() => { handleUnblockUser(user); setActiveActionUserId(null); }}
                                    >
                                      <i className="fas fa-unlock me-2"></i> Unblock User
                                    </Button>
                                  ) : (
                                    <Button
                                      variant="light"
                                      size="sm"
                                      className="w-100 text-start border-bottom rounded-0 text-warning"
                                      onClick={() => { handleBlockUser(user); setActiveActionUserId(null); }}
                                    >
                                      <i className="fas fa-ban me-2"></i> Block User
                                    </Button>
                                  )}

                                  <Button
                                    variant="light"
                                    size="sm"
                                    className="w-100 text-start rounded-0 text-danger"
                                    onClick={() => { handleDeleteUser(user); setActiveActionUserId(null); }}
                                  >
                                    <i className="fas fa-trash me-2"></i> Delete User
                                  </Button>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>

                  {renderPagination()}
                </>
              ) : loading ? (
                <div className="text-center py-4">
                  <Spinner animation="border" variant="primary" />
                  <p className="mt-2 text-muted">Loading users...</p>
                </div>
              ) : (
                <div className="text-center py-5">
                  <i className="fas fa-users" style={{ fontSize: '4rem', color: '#ccc' }}></i>
                  <h4 className="mt-3 text-muted">
                    {searchTerm ? 'No users found' : 'No users registered yet'}
                  </h4>
                  <p className="text-muted">
                    {searchTerm ?
                      `No users match your search for "${searchTerm}"` :
                      'Users will appear here once they register for accounts'
                    }
                  </p>
                  <div className="mt-3">
                    {searchTerm && (
                      <Button variant="outline-primary" onClick={() => setSearchTerm('')}>
                        Clear Search
                      </Button>
                    )}
                    <Button variant="outline-secondary" onClick={handleRefresh} className="ms-2">
                      <i className="fas fa-sync me-1"></i>
                      Refresh
                    </Button>
                  </div>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* 🔧 ENHANCED EDIT USER MODAL */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            <div className="d-flex align-items-center">
              <i className="fas fa-user-cog me-2"></i>
              Enhanced User Edit
              {editUser && (
                <Badge bg="primary" className="ms-2">
                  ID: {editUser.id}
                </Badge>
              )}
            </div>
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {editUser && (
            <div>
              {editError && (
                <Alert variant="danger" className="mb-3">
                  <strong>Error:</strong> {editError}
                </Alert>
              )}

              {/* User Info Header */}
              <div className="d-flex align-items-center p-3 bg-light rounded mb-4">
                <div className="me-3">
                  <UserAvatar user={editUser} size={48} />
                </div>
                <div>
                  <h5 className="mb-1">Editing: {editUser.username || editUser.email}</h5>
                  <small className="text-muted">User ID: {editUser.id} | Joined: {formatDate(editUser.created_at)}</small>
                </div>
              </div>

              {/* 🚀 ENHANCED EDIT FORM */}
              <Form>
                <Row>
                  <Col md="6">
                    <Form.Group className="mb-3">
                      <Form.Label>
                        <strong>Username</strong> <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="text"
                        value={editFormData.username}
                        onChange={(e) => handleEditFormChange('username', e.target.value)}
                        placeholder="Enter username"
                        required
                      />
                    </Form.Group>
                  </Col>

                  <Col md="6">
                    <Form.Group className="mb-3">
                      <Form.Label>
                        <strong>Email</strong> <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="email"
                        value={editFormData.email}
                        onChange={(e) => handleEditFormChange('email', e.target.value)}
                        placeholder="Enter email address"
                        required
                      />
                    </Form.Group>
                  </Col>
                </Row>

                <Row>
                  <Col md="12">
                    <h6 className="mb-3">🔐 Permissions & Status</h6>
                  </Col>

                  <Col md="4">
                    <Form.Group className="mb-3">
                      <Form.Check
                        type="checkbox"
                        id="is_active"
                        label="✅ Active User"
                        checked={editFormData.is_active}
                        onChange={(e) => handleEditFormChange('is_active', e.target.checked)}
                      />
                      <Form.Text className="text-muted">
                        Can log in and use the application
                      </Form.Text>
                    </Form.Group>
                  </Col>

                  <Col md="4">
                    <Form.Group className="mb-3">
                      <Form.Check
                        type="checkbox"
                        id="is_admin"
                        label="👑 Administrator"
                        checked={editFormData.is_admin}
                        onChange={(e) => handleEditFormChange('is_admin', e.target.checked)}
                      />
                      <Form.Text className="text-muted">
                        Has admin panel access
                      </Form.Text>
                    </Form.Group>
                  </Col>

                  <Col md="4">
                    <Form.Group className="mb-3">
                      <Form.Check
                        type="checkbox"
                        id="is_blocked"
                        label="🚫 Blocked User"
                        checked={editFormData.is_blocked}
                        onChange={(e) => handleEditFormChange('is_blocked', e.target.checked)}
                      />
                      <Form.Text className="text-muted">
                        Prevented from logging in
                      </Form.Text>
                    </Form.Group>
                  </Col>
                </Row>

                <div className="bg-light p-3 rounded">
                  <h6 className="mb-2">📊 Current Statistics</h6>
                  <Row>
                    <Col md="6">
                      <small className="text-muted">
                        <strong>Join Date:</strong> {formatDate(editUser.created_at)}<br />
                        <strong>Last Activity:</strong> {formatDate(editUser.lastActivity)}
                      </small>
                    </Col>
                    <Col md="6">
                      <small className="text-muted">
                        <strong>Resumes:</strong> {editUser.resumeCount || 0} total<br />
                        <strong>Completed:</strong> {editUser.completedResumes || 0} resumes
                      </small>
                    </Col>
                  </Row>
                </div>
              </Form>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowEditModal(false)}
            disabled={editLoading}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSaveUserEdit}
            disabled={editLoading}
          >
            {editLoading ? (
              <>
                <Spinner animation="border" size="sm" className="me-1" />
                Saving...
              </>
            ) : (
              <>
                <i className="fas fa-save me-1"></i>
                Save Changes
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* 🗑️ DELETE CONFIRMATION MODAL */}
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="text-danger">
            <i className="fas fa-exclamation-triangle me-2"></i>
            Confirm User Deletion
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {actionUser && (
            <div>
              <Alert variant="danger">
                <strong>⚠️ Warning:</strong> This action cannot be undone!
              </Alert>

              <div className="d-flex align-items-center mb-3">
                <UserAvatar user={actionUser} size={48} />
                <div className="ms-3">
                  <h6 className="mb-1">{actionUser.username || 'No username'}</h6>
                  <small className="text-muted">{actionUser.email}</small>
                </div>
              </div>

              <p>Are you sure you want to <strong>permanently delete</strong> this user?</p>

              <div className="bg-light p-3 rounded">
                <h6 className="text-danger mb-2">🗑️ What will be deleted:</h6>
                <ul className="mb-0">
                  <li>User account and profile</li>
                  <li>{actionUser.resumeCount || 0} resumes</li>
                  <li>All user data and activity</li>
                  <li>This action is <strong>irreversible</strong></li>
                </ul>
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowDeleteModal(false)}
            disabled={actionLoading}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={confirmDeleteUser}
            disabled={actionLoading}
          >
            {actionLoading ? (
              <>
                <Spinner animation="border" size="sm" className="me-1" />
                Deleting...
              </>
            ) : (
              <>
                <i className="fas fa-trash me-1"></i>
                Delete User
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* 🚫 BLOCK CONFIRMATION MODAL */}
      <Modal show={showBlockModal} onHide={() => setShowBlockModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="text-warning">
            <i className="fas fa-ban me-2"></i>
            Confirm User Block
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {actionUser && (
            <div>
              <div className="d-flex align-items-center mb-3">
                <UserAvatar user={actionUser} size={48} />
                <div className="ms-3">
                  <h6 className="mb-1">{actionUser.username || 'No username'}</h6>
                  <small className="text-muted">{actionUser.email}</small>
                </div>
              </div>

              <p>Are you sure you want to <strong>block</strong> this user?</p>

              <div className="bg-light p-3 rounded">
                <h6 className="text-warning mb-2">🚫 What will happen:</h6>
                <ul className="mb-0">
                  <li>User will be unable to log in</li>
                  <li>Active sessions will be terminated</li>
                  <li>Account will be marked as blocked</li>
                  <li>Can be unblocked later</li>
                </ul>
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowBlockModal(false)}
            disabled={actionLoading}
          >
            Cancel
          </Button>
          <Button
            variant="warning"
            onClick={confirmBlockUser}
            disabled={actionLoading}
          >
            {actionLoading ? (
              <>
                <Spinner animation="border" size="sm" className="me-1" />
                Blocking...
              </>
            ) : (
              <>
                <i className="fas fa-ban me-1"></i>
                Block User
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* 🔓 UNBLOCK CONFIRMATION MODAL */}
      <Modal show={showUnblockModal} onHide={() => setShowUnblockModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="text-success">
            <i className="fas fa-unlock me-2"></i>
            Confirm User Unblock
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {actionUser && (
            <div>
              <div className="d-flex align-items-center mb-3">
                <UserAvatar user={actionUser} size={48} />
                <div className="ms-3">
                  <h6 className="mb-1">{actionUser.username || 'No username'}</h6>
                  <small className="text-muted">{actionUser.email}</small>
                </div>
              </div>

              <p>Are you sure you want to <strong>unblock</strong> this user?</p>

              <div className="bg-light p-3 rounded">
                <h6 className="text-success mb-2">🔓 What will happen:</h6>
                <ul className="mb-0">
                  <li>User will be able to log in again</li>
                  <li>Account will be reactivated</li>
                  <li>Full access will be restored</li>
                  <li>Block status will be removed</li>
                </ul>
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowUnblockModal(false)}
            disabled={actionLoading}
          >
            Cancel
          </Button>
          <Button
            variant="success"
            onClick={confirmUnblockUser}
            disabled={actionLoading}
          >
            {actionLoading ? (
              <>
                <Spinner animation="border" size="sm" className="me-1" />
                Unblocking...
              </>
            ) : (
              <>
                <i className="fas fa-unlock me-1"></i>
                Unblock User
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

export default UserManagement;
