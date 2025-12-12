// File: routes.js

import Dashboard from "./views/Dashboard";
import UserManagement from "./views/UserManagement";
import ResumeAnalytics from "./views/ResumeAnalytics";
import TemplateManager from "./views/TemplateManager";
import ContentManager from "./views/ContentManager";
import Reports from "./views/Reports";
import Settings from "./views/Settings";
import SystemHealth from "./views/SystemHealth";

const dashboardRoutes = [
  {
    path: "/dashboard",
    name: "Dashboard",
    icon: "nc-icon nc-chart-pie-35",
    component: Dashboard,
    layout: "/admin",
  },
  {
    path: "/users",
    name: "User Management",
    icon: "nc-icon nc-single-02",
    component: UserManagement,
    layout: "/admin",
  },
  {
    path: "/resumes",
    name: "Resume Analytics",
    icon: "nc-icon nc-paper-2",
    component: ResumeAnalytics,
    layout: "/admin",
  },
  {
    path: "/templates",
    name: "Template Manager",
    icon: "nc-icon nc-palette",
    component: TemplateManager,
    layout: "/admin",
  },
  {
    path: "/content",
    name: "Content Manager",
    icon: "nc-icon nc-notes",
    component: ContentManager,
    layout: "/admin",
  },
  {
    path: "/reports",
    name: "Reports & Export",
    icon: "nc-icon nc-chart-bar-32",
    component: Reports,
    layout: "/admin",
  },
  {
    path: "/system",
    name: "System Health",
    icon: "nc-icon nc-settings-gear-64",
    component: SystemHealth,
    layout: "/admin",
  },
  {
    path: "/settings",
    name: "Settings",
    icon: "nc-icon nc-settings-90",
    component: Settings,
    layout: "/admin",
  },
];

export default dashboardRoutes;
