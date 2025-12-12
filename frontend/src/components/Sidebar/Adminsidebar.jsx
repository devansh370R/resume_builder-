// File: AdminSidebar.jsx
import React from "react";
import { Nav } from "react-bootstrap";
import logo from "../../assets/img/reactlogo.png";
import "./AdminSidebar.css";

function AdminSidebar({ color = "black", image = "", routes = [], activeView, onItemClick }) {
  
  const handleItemClick = (routePath, e) => {
    e.preventDefault();
    const viewName = routePath.replace("/", "");
    if (onItemClick) {
      onItemClick(viewName);
    }
  };

  return (
    <div className="pro-sidebar">
      {/* Logo Header */}
      <div className="sidebar-header">
        <div className="logo-container">
          <img src={logo} alt="Logo" className="sidebar-logo" />
          <div className="logo-text">
            <h5 className="mb-0">Resume Builder</h5>
            <small>Admin Dashboard</small>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <div className="sidebar-navigation">
        <Nav className="flex-column">
          {routes.map((prop, key) => {
            if (!prop.redirect) {
              const viewName = prop.path.replace("/", "");
              const isActive = activeView === viewName;
              
              return (
                <Nav.Item key={key}>
                  <Nav.Link
                    href="#"
                    className={`sidebar-link ${isActive ? 'active' : ''}`}
                    onClick={(e) => handleItemClick(prop.path, e)}
                  >
                    <i className={`${prop.icon} link-icon`}></i>
                    <span className="link-text">{prop.name}</span>
                    {isActive && <span className="active-bar"></span>}
                  </Nav.Link>
                </Nav.Item>
              );
            }
            return null;
          })}
        </Nav>
      </div>

      {/* Sidebar Footer */}
      <div className="sidebar-footer">
        <div className="footer-divider"></div>
        <div className="footer-content">
          <i className="fas fa-circle text-success pulse-dot"></i>
          <span>System Online</span>
        </div>
        <small className="version-text">v1.0.0</small>
      </div>
    </div>
  );
}

export default AdminSidebar;
