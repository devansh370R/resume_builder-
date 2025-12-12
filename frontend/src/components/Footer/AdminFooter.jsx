// File: AdminFooter.jsx
import React from "react";
import { Container, Nav } from "react-bootstrap";

function AdminFooter() {
  return (
    <footer className="footer px-3 py-2 bg-light border-top mt-auto">
      <Container fluid>
        <Nav className="justify-content-center mb-2">
          <Nav.Item>
            <Nav.Link href="#home" onClick={e => e.preventDefault()}>
              Home
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link href="#company" onClick={e => e.preventDefault()}>
              Company
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link href="#portfolio" onClick={e => e.preventDefault()}>
              Portfolio
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link href="#blog" onClick={e => e.preventDefault()}>
              Blog
            </Nav.Link>
          </Nav.Item>
        </Nav>
        <p className="text-center text-muted mb-0">
          © {new Date().getFullYear()}{" "}
          <a href="http://www.creative-tim.com" target="_blank" rel="noreferrer">
            Creative Tim
          </a>, made with love for a better web
        </p>
      </Container>
    </footer>
  );
}

export default AdminFooter;
