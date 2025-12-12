// File: AuthContext.jsx - Enhanced with Admin Login Endpoint
import React, { createContext, useState, useEffect, useContext } from "react";
import {
  validateToken,
  clearTokens,
  loadTokensFromStorage,
  setAuthToken,
  saveTokens,
  fetchCurrentUser
} from "../api";
import { useNavigate } from "react-router-dom";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(null); // null = unknown
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null); // store user profile
  const nav = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      console.log("[Auth] Starting authentication check...");
      setIsLoading(true);

      try {
        const stored = loadTokensFromStorage();
        console.log("[Auth] Stored tokens:", {
          hasAccess: !!stored?.access_token,
          hasRefresh: !!stored?.refresh_token
        });

        if (stored?.access_token) {
          setAuthToken(stored.access_token);
          console.log("[Auth] Set access token in API headers");
        }

        const isValid = await validateToken();
        console.log("[Auth] Token validation result:", isValid);

        if (isValid) {
          setIsAuthenticated(true);
          try {
            const profile = await fetchCurrentUser();
            setUser(profile);
            console.log("[Auth] User profile loaded:", {
              username: profile?.username || 'Unknown',
              role: profile?.role || 'user',
              isAdmin: profile?.is_admin || false
            });
          } catch (err) {
            console.error("[Auth] Failed to fetch user profile:", err);
            // Don't fail auth if user profile fetch fails
            setUser(null);
          }
        } else {
          console.log("[Auth] Token validation failed, clearing auth state");
          setIsAuthenticated(false);
          setUser(null);
          clearTokens();
        }
      } catch (error) {
        console.error("[Auth] Error during auth check:", error);
        setIsAuthenticated(false);
        setUser(null);
        clearTokens();
      } finally {
        setIsLoading(false);
        console.log("[Auth] Authentication check completed");
      }
    };

    checkAuth();
  }, []);

  // 🚀 ENHANCED LOGIN METHOD with Admin Endpoint Support
  const login = async (email, password) => {
    console.log("[Auth] Login called with:", { email });

    try {
      const baseUrl = 'http://localhost:5001/api/auth'; // Update if your Flask server is on a different port
      let loginUrl = `${baseUrl}/login`;
      let isAdminLogin = false;

      // 🔧 CHECK IF IT'S AN ADMIN LOGIN
      if (email.toLowerCase() === 'admin@123.com' && password === 'admin') {
        loginUrl = `${baseUrl}/admin-login`;
        isAdminLogin = true;
        console.log("[Auth] 👑 Admin login detected, using admin endpoint");
      } else {
        console.log("[Auth] 👤 Regular user login");
      }
      
      console.log("[Auth] Making login request to:", loginUrl);
      
      const response = await fetch(loginUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ 
          email: email.trim().toLowerCase(), 
          password 
        })
      });

      console.log("[Auth] Response status:", response.status);
      console.log("[Auth] Response headers:", Object.fromEntries(response.headers.entries()));

      // 🔧 Handle different response types
      if (!response.ok) {
        let errorMessage = 'Login failed';
        
        try {
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const errorData = await response.json();
            console.error("[Auth] Login error response:", errorData);
            
            // Handle specific error cases
            if (errorData.error === 'user_blocked') {
              errorMessage = 'Your account has been blocked. Please contact support.';
            } else if (errorData.error === 'user_inactive') {
              errorMessage = 'Your account is inactive. Please contact support.';
            } else if (errorData.error === 'invalid credentials') {
              errorMessage = 'Invalid email or password. Please try again.';
            } else {
              errorMessage = errorData.message || errorData.error || `Server error (${response.status})`;
            }
          } else {
            const textResponse = await response.text();
            console.error("[Auth] Non-JSON error response:", textResponse);
            errorMessage = `Server error (${response.status}) - Please check if Flask server is running`;
          }
        } catch (parseError) {
          console.error("[Auth] Could not parse error response:", parseError);
          errorMessage = `Server error (${response.status}) - Invalid response format`;
        }
        
        throw new Error(errorMessage);
      }

      // 🔧 Parse JSON response safely
      let data;
      try {
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          throw new Error('Server returned non-JSON response');
        }
        
        data = await response.json();
        console.log("[Auth] Login response data:", data);
      } catch (jsonError) {
        console.error('[Auth] Failed to parse JSON response:', jsonError);
        throw new Error('Invalid server response format');
      }

      // 🔧 Handle successful login (both admin and regular)
      const accessToken = data.access_token || data.token;
      const refreshToken = data.refresh_token;
      const userData = data.user;

      if (!accessToken) {
        console.error("[Auth] Login response missing access token:", data);
        throw new Error('Invalid login response - missing access token');
      }

      // 🚀 SAVE TOKENS AND SET USER DATA
      const tokenData = { access_token: accessToken };
      if (refreshToken) {
        tokenData.refresh_token = refreshToken;
      }

      saveTokens(tokenData);
      setAuthToken(accessToken);
      console.log("[Auth] ✅ Tokens saved and headers set");

      setIsAuthenticated(true);
      setUser(userData);
      
      console.log("[Auth] ✅ User logged in successfully:", {
        username: userData?.username,
        email: userData?.email,
        role: userData?.role,
        isAdmin: userData?.is_admin,
        loginType: isAdminLogin ? 'admin' : 'regular'
      });

      // Return user data for role-based redirection in Login component
      return { 
        success: true, 
        user: userData,
        access_token: accessToken,
        refresh_token: refreshToken,
        isAdminLogin
      };
    } catch (error) {
      console.error("[Auth] ❌ Login error:", error);
      setIsAuthenticated(false);
      setUser(null);
      clearTokens();
      throw error; // Re-throw for Login component to handle
    }
  };

  // 🚀 ADMIN LOGIN HELPER (for direct admin login)
  const loginAsAdmin = async () => {
    console.log("[Auth] 👑 Direct admin login");
    try {
      return await login('admin@123.com', 'admin');
    } catch (error) {
      console.error("[Auth] Admin login failed:", error);
      throw error;
    }
  };

  // 🚀 LEGACY LOGIN METHOD (for backward compatibility)
  const loginWithTokens = async ({ access_token, refresh_token } = {}) => {
    console.log("[Auth] LoginWithTokens called with tokens:", {
      hasAccess: !!access_token,
      hasRefresh: !!refresh_token
    });

    try {
      // Save tokens to localStorage and set in API headers
      if (access_token && refresh_token) {
        saveTokens({ access_token, refresh_token });
        setAuthToken(access_token);
        console.log("[Auth] Tokens saved and headers set");
      } else if (access_token) {
        // In case only access token is provided
        localStorage.setItem('access_token', access_token);
        setAuthToken(access_token);
        console.log("[Auth] Access token saved and headers set");
      }

      setIsAuthenticated(true);
      
      try {
        const profile = await fetchCurrentUser();
        setUser(profile);
        console.log("[Auth] User profile fetched after login:", profile?.username || 'Unknown');
      } catch (err) {
        console.error("[Auth] Failed to fetch user after login:", err);
        // Don't fail login if user profile fetch fails
        setUser(null);
      }
      
      return true;
    } catch (error) {
      console.error("[Auth] LoginWithTokens error:", error);
      setIsAuthenticated(false);
      setUser(null);
      return false;
    }
  };

  const logout = () => {
    console.log("[Auth] Logout called");
    clearTokens();
    setIsAuthenticated(false);
    setUser(null);
    nav("/login");
  };

  // 🚀 ROLE-BASED HELPER METHODS
  const isAdmin = () => {
    return user?.role === 'admin' || user?.is_admin === true;
  };

  const hasRole = (role) => {
    return user?.role === role;
  };

  const isUserBlocked = () => {
    return user?.status === 'blocked';
  };

  const isUserActive = () => {
    return user?.status === 'active' || !user?.status; // default to active if no status
  };

  const isHardcodedAdmin = () => {
    return user?.email === 'admin@123.com' && user?.username === 'Admin';
  };

  // Refresh user profile (useful for profile updates)
  const refreshUser = async () => {
    try {
      const profile = await fetchCurrentUser();
      setUser(profile);
      console.log("[Auth] User profile refreshed:", {
        username: profile?.username,
        role: profile?.role,
        status: profile?.status
      });
      return profile;
    } catch (err) {
      console.error("[Auth] Failed to refresh user profile:", err);
      return null;
    }
  };

  // Check if user is authenticated (not null and true)
  const isUserAuthenticated = isAuthenticated === true;

  const value = {
    isAuthenticated: isUserAuthenticated,
    isLoading,
    user,
    setUser,
    login, // 🚀 Enhanced login with admin endpoint support
    loginAsAdmin, // 🚀 NEW: Direct admin login method
    loginWithTokens, // 🚀 LEGACY: Login with pre-obtained tokens
    logout,
    refreshUser,
    // 🚀 ROLE-BASED HELPERS
    isAdmin: isAdmin(),
    hasRole,
    isUserBlocked: isUserBlocked(),
    isUserActive: isUserActive(),
    isHardcodedAdmin: isHardcodedAdmin(),
    // For debugging
    authState: isAuthenticated, // null, true, or false
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
