import React, { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Navbar, Container, Nav, Button, Image, Form } from "react-bootstrap";
import { createPortal } from "react-dom";
import { useAuth } from "../../contexts/AuthContext";
import defaultAvatar from "../../assets/avtar.jpg";

import sideBarImage1 from "../../assets/img/sidebar-1.jpg";
import sideBarImage2 from "../../assets/img/sidebar-2.jpg";
import sideBarImage3 from "../../assets/img/sidebar-3.jpg";
import sideBarImage4 from "../../assets/img/sidebar-4.jpg";

function AdminHeader({ activeRouteName, hasImage, setHasImage, color, setColor, image, setImage }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const [showFixedPlugin, setShowFixedPlugin] = useState(false);
  const [position, setPosition] = useState({ top: 0, right: 0 });

  const avatarRef = useRef(null);
  const panelRef = useRef(null);

  const colorOptions = [
    { key: "black", swatch: "#1f1f1f" },
    { key: "azure", swatch: "#007fff" },
    { key: "green", swatch: "#28a745" },
    { key: "orange", swatch: "#fd7e14" },
    { key: "red", swatch: "#dc3545" },
    { key: "purple", swatch: "#6f42c1" },
  ];

  const images = [sideBarImage1, sideBarImage2, sideBarImage3, sideBarImage4];

  const togglePlugin = () => {
    if (!showFixedPlugin && avatarRef.current) {
      // Calculate position when opening
      const rect = avatarRef.current.getBoundingClientRect();
      setPosition({
        top: rect.bottom + 8, // 8px gap below avatar
        right: window.innerWidth - rect.right, // align right edge
      });
    }
    setShowFixedPlugin((prev) => !prev);
  };

  // Close on outside click
  useEffect(() => {
    if (!showFixedPlugin) return;

    const handleClickOutside = (event) => {
      const panel = panelRef.current;
      const avatar = avatarRef.current;
      if (!panel || !avatar) return;

      const clickedPanel = panel.contains(event.target);
      const clickedAvatar = avatar.contains(event.target);

      if (!clickedPanel && !clickedAvatar) {
        setShowFixedPlugin(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside, true);
    return () => document.removeEventListener("mousedown", handleClickOutside, true);
  }, [showFixedPlugin]);

  // Close on Escape
  useEffect(() => {
    if (!showFixedPlugin) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") setShowFixedPlugin(false);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [showFixedPlugin]);

  // Hide on route change
  useEffect(() => {
    setShowFixedPlugin(false);
  }, [location.pathname]);

  const avatarSrc = user?.avatar ?? defaultAvatar;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const panel = (
    <div
      ref={panelRef}
      className="fixed-plugin p-3 bg-light border rounded shadow"
      role="dialog"
      aria-modal="false"
      aria-label="Admin settings"
      style={{
        position: "fixed",
        top: `${position.top}px`,
        right: `${position.right}px`,
        width: 300,
        maxHeight: "80vh",
        overflowY: "auto",
        zIndex: 1060,
        userSelect: "none",
        cursor: "default",
      }}
    >
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div className="d-flex align-items-center gap-2">
          <i className="fas fa-cogs text-dark"></i>
          <span className="fw-semibold">Appearance</span>
        </div>
        <Button
          size="sm"
          variant="outline-secondary"
          onClick={() => setShowFixedPlugin(false)}
          aria-label="Close"
          title="Close"
        >
          ✕
        </Button>
      </div>

      <Form.Group className="d-flex align-items-center justify-content-between mb-3">
        <Form.Label className="mb-0">Background Image</Form.Label>
        <Form.Check
          type="switch"
          id="custom-switch-bg-image"
          checked={hasImage}
          onChange={() => setHasImage(!hasImage)}
        />
      </Form.Group>

      <div className="mb-3">
        <Form.Label>Filters</Form.Label>
        <div className="d-flex gap-2 flex-wrap">
          {colorOptions.map(({ key, swatch }) => (
            <span
              key={key}
              aria-label={key}
              title={key}
              onClick={() => setColor(key)}
              style={{
                width: 24,
                height: 24,
                borderRadius: 999,
                backgroundColor: swatch,
                cursor: "pointer",
                display: "inline-block",
                border: color === key ? "2px solid #212529" : "2px solid transparent",
                boxSizing: "border-box",
              }}
            />
          ))}
        </div>
      </div>

      <Form.Label className="mt-2 mb-2">Sidebar Images</Form.Label>
      <div className="d-flex gap-2 flex-wrap mb-3">
        {images.map((img, idx) => {
          const selected = image === img;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setImage(img)}
              className={`p-0 ${selected ? "border border-primary" : "border border-transparent"}`}
              style={{
                width: 60,
                height: 60,
                overflow: "hidden",
                borderRadius: 6,
                cursor: "pointer",
                background: "transparent",
              }}
              aria-label={`Select sidebar image ${idx + 1}`}
              title={`Sidebar ${idx + 1}`}
            >
              <img
                src={img}
                alt={`Sidebar ${idx + 1}`}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            </button>
          );
        })}
      </div>

      <div className="d-grid">
        <Button
          variant="danger"
          onClick={handleLogout}
          aria-label="Logout"
          title="Logout"
        >
          <i className="fas fa-sign-out-alt me-2"></i> Logout
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <Navbar className="navbar-transparent" expand="lg" style={{ position: "relative", zIndex: 1 }}>
        <Container fluid>
          <div className="d-flex align-items-center">
            <Button
              variant="dark"
              className="d-lg-none rounded-circle p-2 me-2"
              onClick={(e) => {
                e.preventDefault();
                document.documentElement.classList.toggle("nav-open");
                const node = document.createElement("div");
                node.id = "bodyClick";
                node.onclick = () => {
                  node.parentElement.removeChild(node);
                  document.documentElement.classList.toggle("nav-open");
                };
                document.body.appendChild(node);
              }}
            >
              <i className="fas fa-ellipsis-v"></i>
            </Button>
            <Navbar.Brand className="mb-0">{activeRouteName}</Navbar.Brand>
          </div>

          <Navbar.Toggle aria-controls="basic-navbar-nav" />
          <Navbar.Collapse id="basic-navbar-nav">
            <Nav className="ms-auto align-items-center">
              <div className="d-flex align-items-center" style={{ position: "relative" }}>
                <Image
                  src={avatarSrc}
                  ref={avatarRef}
                  className="user-avatar rounded-circle"
                  alt="Profile"
                  style={{
                    width: 40,
                    height: 40,
                    cursor: "pointer",
                    objectFit: "cover",
                    border: showFixedPlugin
                      ? "2px solid #0d6efd"
                      : location.pathname === "/admin-panel"
                      ? "2px solid #0d6efd"
                      : "2px solid #dee2e6",
                    userSelect: "none",
                  }}
                  onClick={togglePlugin}
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = defaultAvatar;
                  }}
                  title="Toggle Settings"
                />
              </div>
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      {showFixedPlugin && createPortal(panel, document.body)}
    </>
  );
}

export default AdminHeader;
