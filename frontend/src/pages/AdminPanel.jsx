// File: AdminPanel.jsx

import React from "react";
import AdminSidebar from "../components/Sidebar/AdminSidebar";
import AdminHeader from "../components/Header/AdminHeader";
import AdminFooter from "../components/Footer/AdminFooter";

import routes from "../routes";
import sidebarImage from "../assets/img/sidebar-3.jpg";
import "../components/CSS/AdminPanel.css";

function AdminPanel() {
  const [image, setImage] = React.useState(sidebarImage);
  const [color, setColor] = React.useState("black");
  const [hasImage, setHasImage] = React.useState(true);
  const [activeView, setActiveView] = React.useState("dashboard"); // Track active view
  const mainPanel = React.useRef(null);

  // Function to render the active component
  const renderActiveComponent = () => {
    const activeRoute = routes.find((route) =>
      route.path.replace("/", "") === activeView
    );

    if (activeRoute && activeRoute.component) {
      const Component = activeRoute.component;
      return <Component />;
    }

    // Default to Dashboard if no match found
    const dashboardRoute = routes.find((route) => route.path === "/dashboard");
    if (dashboardRoute && dashboardRoute.component) {
      const Component = dashboardRoute.component;
      return <Component />;
    }

    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: "400px" }}
      >
        <div className="text-center">
          <h3>Component not found</h3>
          <p>The requested view could not be loaded.</p>
        </div>
      </div>
    );
  };

  // Handle sidebar item clicks
  const handleSidebarClick = (viewName) => {
    setActiveView(viewName);

    // Scroll to top when changing views
    document.documentElement.scrollTop = 0;
    document.scrollingElement.scrollTop = 0;
    if (mainPanel.current) mainPanel.current.scrollTop = 0;

    // Close mobile sidebar if open
    if (window.innerWidth < 993) {
      document.documentElement.classList.remove("nav-open");
      const element = document.getElementById("bodyClick");
      if (element && element.parentNode) {
        element.parentNode.removeChild(element);
      }
    }
  };

  // Get current active route for header display
  const getActiveRouteName = () => {
    const activeRoute = routes.find((route) =>
      route.path.replace("/", "") === activeView
    );
    return activeRoute ? activeRoute.name : "Dashboard";
  };

  return (
    <div className="wrapper">
      {/* Sidebar */}
      <AdminSidebar
        color={color}
        image={hasImage ? image : ""}
        routes={routes}
        activeView={activeView}
        onItemClick={handleSidebarClick}
      />

      {/* Main panel with header, dynamic content, footer */}
      <div className="main-panel" ref={mainPanel}>
        <AdminHeader
          activeRouteName={getActiveRouteName()}
          hasImage={hasImage}
          setHasImage={setHasImage}
          color={color}
          setColor={setColor}
          image={image}
          setImage={setImage}
        />
        <div className="content">
          <div className="content-wrapper">{renderActiveComponent()}</div>
        </div>
        <AdminFooter />
      </div>
    </div>
  );
}

export default AdminPanel;
