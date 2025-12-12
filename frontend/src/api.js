// File: api.js - Complete API Configuration and Helper Functions
import axios from "axios";

/* =================================================================
   AXIOS INSTANCE CONFIGURATION
================================================================= */
const api = axios.create({
  baseURL: "http://localhost:5001/api",
  withCredentials: true,
});

/* =================================================================
   AUTHENTICATION TOKEN MANAGEMENT
================================================================= */

/* -------------------------------------------------
   Global auth-header helpers
-------------------------------------------------- */
export function setAuthToken(token) {
  if (token) {
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    console.log("[api] set Authorization header");
  } else {
    delete api.defaults.headers.common["Authorization"];
    console.log("[api] cleared Authorization header");
  }
}

/* -------------------------------------------------
   Local-storage helpers
-------------------------------------------------- */
export function saveTokens({ access_token, refresh_token }) {
  if (access_token) localStorage.setItem("access_token", access_token);
  if (refresh_token) localStorage.setItem("refresh_token", refresh_token);
  console.log(
    "[api] saveTokens — access_token?",
    !!access_token,
    "refresh_token?",
    !!refresh_token,
    "access_len:",
    access_token?.length ?? 0
  );
}

export function loadTokensFromStorage() {
  const access_token = localStorage.getItem("access_token");
  const refresh_token = localStorage.getItem("refresh_token");
  return access_token || refresh_token ? { access_token, refresh_token } : null;
}

export function clearTokens() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  setAuthToken(null);
  console.log("[api] tokens cleared");
}

/* -------------------------------------------------
   Validate / refresh JWTs
-------------------------------------------------- */
export async function validateToken() {
  const tokens = loadTokensFromStorage();
  if (!tokens) {
    console.log("[auth] validateToken: no tokens in storage");
    return false;
  }

  if (tokens.access_token) {
    setAuthToken(tokens.access_token);
    console.log("[auth] validateToken: applied access token to header");
  }

  try {
    console.log("[auth] validateToken: calling /auth/verify");
    await api.get("/auth/verify");
    console.log("[auth] validateToken: verify OK");
    return true;
  } catch (err) {
    console.warn(
      "[auth] validateToken: verify failed:",
      err.response?.status,
      err.response?.data
    );

    if (err.response?.status === 401 && tokens.refresh_token) {
      console.log("[auth] validateToken: attempting refresh");
      try {
        const refreshResp = await api.post(
          "/auth/refresh",
          {},
          { headers: { Authorization: `Bearer ${tokens.refresh_token}` } }
        );

        const { access_token } = refreshResp.data;
        if (!access_token) throw new Error("No new access token from refresh");

        saveTokens({ access_token, refresh_token: tokens.refresh_token });
        setAuthToken(access_token);

        console.log("[auth] validateToken: refresh succeeded");
        await api.get("/auth/verify");
        return true;
      } catch (refreshErr) {
        console.warn(
          "[auth] validateToken: refresh failed",
          refreshErr.response?.data || refreshErr
        );
        clearTokens();
        return false;
      }
    }

    clearTokens();
    return false;
  }
}

/* =================================================================
   AXIOS INTERCEPTORS
================================================================= */

/* -------------------------------------------------
   Response interceptor with auto-refresh
-------------------------------------------------- */
api.interceptors.response.use(
  // SUCCESS RESPONSE HANDLER
  (response) => {
    // Skip validation for blob/file responses (exports, downloads)
    if (response.config.responseType === 'blob') {
      console.log('[api] Blob response received (file download):', {
        url: response.config.url,
        contentType: response.headers['content-type']
      });
      return response;
    }

    // Validate that we received JSON content
    const contentType = response.headers['content-type'];
    if (contentType && !contentType.includes('application/json')) {
      console.error('[api] Non-JSON response received:', {
        status: response.status,
        contentType,
        url: response.config.url,
        data: typeof response.data === 'string' ? response.data.substring(0, 200) : response.data
      });
      throw new Error(`Expected JSON response, got ${contentType}`);
    }

    // Check if response data is HTML (common error case)
    if (typeof response.data === 'string' && response.data.includes('<!DOCTYPE html>')) {
      console.error('[api] HTML response received instead of JSON:', {
        url: response.config.url,
        status: response.status,
        dataPreview: response.data.substring(0, 200)
      });
      throw new Error('Server returned HTML error page instead of JSON');
    }

    // Validate response structure for API endpoints
    if (response.config.url.startsWith('/resumes') || response.config.url.startsWith('/auth')) {
      if (response.data && typeof response.data === 'object' && !('success' in response.data)) {
        console.warn('[api] Response missing success property:', {
          url: response.config.url,
          data: response.data
        });
      }
    }

    console.log('[api] Valid response received:', {
      url: response.config.url,
      status: response.status,
      hasSuccess: 'success' in (response.data || {})
    });

    return response;
  },
  
  // ERROR RESPONSE HANDLER
  async (error) => {
    const originalRequest = error.config || {};

    // Enhanced error logging
    console.error('[api] Response error:', {
      url: originalRequest.url,
      method: originalRequest.method,
      status: error.response?.status,
      statusText: error.response?.statusText,
      contentType: error.response?.headers['content-type'],
      hasData: !!error.response?.data,
      dataType: typeof error.response?.data,
      dataPreview: typeof error.response?.data === 'string' 
        ? error.response.data.substring(0, 200)
        : error.response?.data
    });

    const isAuthRoute =
      originalRequest.url?.includes("/auth/login") ||
      originalRequest.url?.includes("/auth/refresh");

    // Handle 401 with auto-refresh
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !isAuthRoute
    ) {
      originalRequest._retry = true;
      const tokens = loadTokensFromStorage();
      console.warn(
        "[api] interceptor: 401 on",
        originalRequest.url,
        "refresh_token?",
        !!tokens?.refresh_token
      );

      if (!tokens?.refresh_token) {
        clearTokens();
        window.location.href = "/login";
        return Promise.reject(error);
      }

      try {
        const refreshResp = await api.post(
          "/auth/refresh",
          {},
          { headers: { Authorization: `Bearer ${tokens.refresh_token}` } }
        );

        const { access_token } = refreshResp.data;
        if (!access_token) throw new Error("No access token from refresh");

        saveTokens({ access_token, refresh_token: tokens.refresh_token });
        setAuthToken(access_token);

        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers["Authorization"] = `Bearer ${access_token}`;
        return api(originalRequest);
      } catch (refreshError) {
        console.warn(
          "[api] interceptor: refresh failed",
          refreshError.response?.data || refreshError
        );
        clearTokens();
        window.location.href = "/login";
        return Promise.reject(refreshError);
      }
    }

    // Handle 403 Forbidden errors (admin access issues)
    if (error.response?.status === 403) {
      console.error('[api] 403 Forbidden - Admin access required:', {
        url: originalRequest.url,
        user: await getCurrentUserForDebug()
      });
      if (originalRequest.url?.includes('/admin/')) {
        window.location.href = "/unauthorized";
      }
    }

    return Promise.reject(error);
  }
);

/* -------------------------------------------------
   Helper function for debug user info
-------------------------------------------------- */
async function getCurrentUserForDebug() {
  try {
    const tokens = loadTokensFromStorage();
    if (!tokens?.access_token) return 'No token';
    
    const tokenData = JSON.parse(atob(tokens.access_token.split('.')[1]));
    return {
      id: tokenData.sub || tokenData.userId,
      role: tokenData.role,
      username: tokenData.username
    };
  } catch (err) {
    return 'Cannot decode token';
  }
}

/* =================================================================
   USER & AUTHENTICATION API
================================================================= */

/* -------------------------------------------------
   User profile management
-------------------------------------------------- */

/** GET /api/auth/me → returns the plain user object */
export async function fetchCurrentUser() {
  const { data } = await api.get("/auth/me");
  return data.user;
}

/** Update username and/or password */
export async function updateUserProfile({ username, password }) {
  if (username) await api.put("/auth/update-username", { username });
  if (password) await api.put("/auth/update-password", { password });
  return fetchCurrentUser();
}

/** Upload a new avatar (POST /api/auth/avatar) */
export async function uploadProfilePicture(file) {
  const formData = new FormData();
  formData.append("avatar", file);
  const { data } = await api.post("/auth/avatar", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

/** Permanently delete the user account */
export async function deleteUserAccount() {
  const { data } = await api.delete("/auth/delete-account");
  return data;
}

/* =================================================================
   RESUME API
================================================================= */

/* -------------------------------------------------
   Resume CRUD operations
-------------------------------------------------- */

/** Get all resumes for current user with basic info */
export async function getUserResumes() {
  try {
    console.log('[api] getUserResumes: Starting request...');
    const response = await api.get('/resumes');
    
    console.log('[api] getUserResumes: Response received:', {
      status: response.status,
      hasData: !!response.data,
      dataType: typeof response.data,
      success: response.data?.success
    });

    if (!response.data) {
      throw new Error('No data received from server');
    }

    if (typeof response.data !== 'object') {
      throw new Error(`Expected object response, got ${typeof response.data}`);
    }

    if (!('success' in response.data)) {
      console.warn('[api] getUserResumes: Response missing success property');
    }

    return response.data;
  } catch (error) {
    console.error('[api] getUserResumes: Error occurred:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status
    });
    throw error;
  }
}

/** Create a new resume */
export async function createResume(title) {
  const { data } = await api.post('/resumes', { title });
  return data;
}

/** Delete a resume and all its data */
export async function deleteResume(resumeId) {
  const { data } = await api.delete(`/resumes/${resumeId}`);
  return data;
}

/** Get complete resume with all structured data */
export async function getResumeWithDetails(resumeId) {
  const { data } = await api.get(`/resumes/${resumeId}/complete`);
  return data;
}

/** Bulk update resume data (for compatibility with existing forms) */
export async function updateResumeData(resumeId, formData) {
  const { data } = await api.put(`/resumes/${resumeId}`, { data: formData });
  return data;
}

/* -------------------------------------------------
   Resume section updates
-------------------------------------------------- */

/** Update personal details for a resume */
export async function updatePersonalDetails(resumeId, personalData) {
  const { data } = await api.put(`/resumes/${resumeId}/personal-details`, {
    firstName: personalData.firstName,
    lastName: personalData.lastName,
    jobTitle: personalData.jobTitle,
    address: personalData.address,
    phone: personalData.phone,
    email: personalData.email
  });
  return data;
}

/** Update resume summary/summery */
export async function updateResumeSummary(resumeId, summery) {
  const { data } = await api.put(`/resumes/${resumeId}/summary`, { summery });
  return data;
}

/** Update experiences for a resume */
export async function updateExperiences(resumeId, experiences) {
  const { data } = await api.put(`/resumes/${resumeId}/experiences`, { 
    experiences: experiences.map(exp => ({
      title: exp.title,
      companyName: exp.companyName,
      city: exp.city,
      state: exp.state,
      startDate: exp.startDate,
      endDate: exp.endDate,
      workSummery: exp.workSummery
    }))
  });
  return data;
}

/** Update education for a resume */
export async function updateEducation(resumeId, educations) {
  const { data } = await api.put(`/resumes/${resumeId}/education`, {
    education: educations.map(edu => ({
      universityName: edu.universityName,
      degree: edu.degree,
      major: edu.major,
      startDate: edu.startDate,
      endDate: edu.endDate,
      description: edu.description
    }))
  });
  return data;
}

/** Update skills for a resume */
export async function updateSkills(resumeId, skills) {
  const { data } = await api.put(`/resumes/${resumeId}/skills`, {
    skills: skills.map(skill => ({
      name: skill.name,
      rating: skill.rating
    }))
  });
  return data;
}

/** Update theme color for a resume */
export async function updateThemeColor(resumeId, themeColor) {
  const { data } = await api.put(`/resumes/${resumeId}/theme`, { theme_color: themeColor });
  return data;
}

/* -------------------------------------------------
   AI features
-------------------------------------------------- */

/** Generate AI suggestions for resume summary */
export async function generateAISummary(jobTitle) {
  const { data } = await api.post('/resumes/ai/summary', { jobTitle });
  return data;
}

/* =================================================================
   ADMIN API
================================================================= */

/* -------------------------------------------------
   Admin dashboard & statistics
-------------------------------------------------- */

/** Get admin dashboard statistics */
export async function getAdminStats() {
  try {
    console.log('[api] getAdminStats: Starting request...');
    const { data } = await api.get('/admin/dashboard/stats');
    console.log('[api] getAdminStats: Success:', data);
    return data;
  } catch (error) {
    console.error('[api] getAdminStats: Failed:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    
    if (error.response?.status === 401) {
      throw new Error('Unauthorized: Admin access required');
    } else if (error.response?.status === 403) {
      throw new Error('Forbidden: Insufficient permissions');
    }
    throw error;
  }
}

/* -------------------------------------------------
   Admin user management
-------------------------------------------------- */

/** Get all users with pagination and filters */
export async function getAdminUsers(params = {}) {
  try {
    const { data } = await api.get('/admin/users', { params });
    return data;
  } catch (error) {
    console.error('[api] getAdminUsers: Failed:', error.response?.data);
    throw error;
  }
}

/** Get user details by ID */
export async function getAdminUserDetails(userId) {
  try {
    const { data } = await api.get(`/admin/users/${userId}`);
    return data;
  } catch (error) {
    console.error('[api] getAdminUserDetails: Failed:', error.response?.data);
    throw error;
  }
}

/* -------------------------------------------------
   Admin resume management
-------------------------------------------------- */

/** Get resume analytics data */
export async function getResumeAnalytics(params = {}) {
  try {
    const { data } = await api.get('/admin/resumes/analytics', { params });
    return data;
  } catch (error) {
    console.error('[api] getResumeAnalytics: Failed:', error.response?.data);
    throw error;
  }
}

/** Get all resumes with user info */
export async function getAdminResumes(params = {}) {
  try {
    const { data } = await api.get('/admin/resumes', { params });
    return data;
  } catch (error) {
    console.error('[api] getAdminResumes: Failed:', error.response?.data);
    throw error;
  }
}

/** Get resume details by ID */
export async function getAdminResumeDetails(resumeId) {
  try {
    const { data } = await api.get(`/admin/resumes/${resumeId}/details`);
    return data;
  } catch (error) {
    console.error('[api] getAdminResumeDetails: Failed:', error.response?.data);
    throw error;
  }
}

/** Delete resume by admin */
export async function adminDeleteResume(resumeId) {
  try {
    const { data } = await api.delete(`/admin/resumes/${resumeId}`);
    return data;
  } catch (error) {
    console.error('[api] adminDeleteResume: Failed:', error.response?.data);
    throw error;
  }
}

/* -------------------------------------------------
   Admin content management
-------------------------------------------------- */

/** Get content database stats */
export async function getContentStats() {
  try {
    const { data } = await api.get('/admin/content/stats');
    return data;
  } catch (error) {
    console.error('[api] getContentStats: Failed:', error.response?.data);
    throw error;
  }
}

/** Get skills database */
export async function getAdminSkills(params = {}) {
  try {
    const { data } = await api.get('/admin/content/skills', { params });
    return data;
  } catch (error) {
    console.error('[api] getAdminSkills: Failed:', error.response?.data);
    throw error;
  }
}

/** Get education institutions */
export async function getAdminInstitutions(params = {}) {
  try {
    const { data } = await api.get('/admin/content/institutions', { params });
    return data;
  } catch (error) {
    console.error('[api] getAdminInstitutions: Failed:', error.response?.data);
    throw error;
  }
}

/* -------------------------------------------------
   Admin system monitoring
-------------------------------------------------- */

/** Get system logs */
export async function getSystemLogs(params = {}) {
  try {
    const { data } = await api.get('/admin/system/logs', { params });
    return data;
  } catch (error) {
    console.error('[api] getSystemLogs: Failed:', error.response?.data);
    throw error;
  }
}

/** Get system health metrics */
export async function getSystemHealth() {
  try {
    const { data } = await api.get('/admin/system/health');
    return data;
  } catch (error) {
    console.error('[api] getSystemHealth: Failed:', error.response?.data);
    throw error;
  }
}

/* -------------------------------------------------
   Admin reports & exports
-------------------------------------------------- */

/** Generate admin report */
export async function generateAdminReport(reportType, params = {}) {
  try {
    const { data } = await api.post('/admin/reports/generate', { 
      reportType, 
      ...params 
    });
    return data;
  } catch (error) {
    console.error('[api] generateAdminReport: Failed:', error.response?.data);
    throw error;
  }
}

/** Export data (CSV, XLSX, etc.) */
export async function exportAdminData(dataType, format = 'csv') {
  try {
    const response = await api.get(`/admin/export/${dataType}/${format}`, {
      responseType: 'blob'
    });
    return response;
  } catch (error) {
    console.error('[api] exportAdminData: Failed:', error.response?.data);
    throw error;
  }
}

/* -------------------------------------------------
   Admin utilities
-------------------------------------------------- */

/** Check if current user has admin privileges */
export async function checkAdminStatus() {
  try {
    const user = await fetchCurrentUser();
    console.log('[api] checkAdminStatus: User role:', user?.role);
    return user?.role === 'admin';
  } catch (error) {
    console.error('[api] checkAdminStatus: Failed to verify admin status:', error);
    return false;
  }
}

/** Enhanced admin stats with pre-check */
export async function getAdminStatsWithCheck() {
  const isAdmin = await checkAdminStatus();
  if (!isAdmin) {
    throw new Error('User does not have admin privileges');
  }
  return getAdminStats();
}

/* =================================================================
   DEBUG UTILITIES
================================================================= */

/* -------------------------------------------------
   Debug and troubleshooting helpers
-------------------------------------------------- */
export const debugUtils = {
  /** Test basic API connectivity */
  async testConnection() {
    try {
      const response = await api.get('/resumes/debug/test');
      console.log('[debug] Connection test successful:', response.data);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('[debug] Connection test failed:', error);
      return { success: false, error: error.message };
    }
  },

  /** Get current auth status and user info */
  async checkAuthStatus() {
    try {
      const response = await api.get('/resumes/debug/auth');
      console.log('[debug] Auth status:', response.data);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('[debug] Auth check failed:', error);
      return { success: false, error: error.message };
    }
  },

  /** Get detailed user and resume info */
  async getUserInfo() {
    try {
      const response = await api.get('/resumes/debug/user-info');
      console.log('[debug] User info:', response.data);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('[debug] User info failed:', error);
      return { success: false, error: error.message };
    }
  },

  /** Check if current user has admin privileges */
  async checkAdminStatus() {
    try {
      const user = await fetchCurrentUser();
      console.log('[debug] Admin status check - User role:', user?.role);
      return { 
        isAdmin: user?.role === 'admin',
        user: user 
      };
    } catch (error) {
      console.error('[debug] Admin status check failed:', error);
      return { 
        isAdmin: false, 
        error: error.message 
      };
    }
  },

  /** Test admin API access specifically */
  async testAdminAccess() {
    try {
      console.log('[debug] Testing admin API access...');
      const response = await api.get('/admin/dashboard/stats');
      console.log('[debug] Admin access test successful:', response.data);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('[debug] Admin access test failed:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      return { 
        success: false, 
        error: error.message,
        status: error.response?.status 
      };
    }
  },

  /** Run all debug checks */
  async runAllChecks() {
    console.log('[debug] Running all diagnostic checks...');
    const results = {
      connection: await this.testConnection(),
      auth: await this.checkAuthStatus(),
      userInfo: await this.getUserInfo(),
      adminStatus: await this.checkAdminStatus(),
      adminAccess: await this.testAdminAccess()
    };
    console.log('[debug] All checks completed:', results);
    return results;
  }
};

/** Debug admin access issues */
export async function debugAdminAccess() {
  try {
    console.log('[debug] Starting admin access debug...');
    
    const tokens = loadTokensFromStorage();
    console.log('[debug] Tokens in storage:', {
      hasAccessToken: !!tokens?.access_token,
      hasRefreshToken: !!tokens?.refresh_token
    });

    const isValid = await validateToken();
    console.log('[debug] Token validation result:', isValid);

    const user = await fetchCurrentUser();
    console.log('[debug] Current user:', {
      id: user?.id,
      username: user?.username,
      role: user?.role,
      email: user?.email
    });

    console.log('[debug] Testing admin endpoint...');
    const stats = await getAdminStats();
    console.log('[debug] Admin stats success:', stats);

    return { success: true, user, stats };
  } catch (error) {
    console.error('[debug] Admin access debug failed:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    return { success: false, error };
  }
}

export default api;
