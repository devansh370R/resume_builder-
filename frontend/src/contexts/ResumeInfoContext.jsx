// src/contexts/ResumeInfoContext.jsx - SIMPLIFIED VERSION
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import api from "../api";

const DEFAULT_RESUME = {
  id: null,
  title: "Untitled Resume",
  firstName: "",
  lastName: "",
  jobTitle: "",
  phone: "",
  email: "",
  address: "",
  summery: "",
  Experience: [],
  education: [],
  skills: [],
  layout: {
    header: { x: 30, y: 16, w: 760, h: 120 },
    contact: { x: 30, y: 140, w: 320, h: 120 },
    summary: { x: 380, y: 140, w: 400, h: 120 },
    experience: { x: 30, y: 300, w: 740, h: 240 },
    education: { x: 30, y: 560, w: 360, h: 140 },
    skills: { x: 380, y: 560, w: 360, h: 140 },
  },
  themeColor: "#7c3aed",
};

export const ResumeInfoContext = createContext({
  resumeInfo: DEFAULT_RESUME,
  setResumeInfo: () => {},
  updateResumeInfo: () => {},
  loadResume: async () => {},
  saveResume: async () => {},
  clearResume: () => {},
  isLoading: false,
  error: null,
});

export function ResumeInfoProvider({ children, autosave = false, debounceMs = 900 }) {
  const [resumeInfo, setResumeInfo] = useState(DEFAULT_RESUME);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const saveTimer = useRef(null);

  // Simplified update function
  const updateResumeInfo = useCallback((patch) => {
    setResumeInfo((prev) => {
      if (typeof patch === "function") {
        return patch(prev);
      }
      return { ...prev, ...patch };
    });
  }, []);

  // Simplified save function
  const saveResume = useCallback(async () => {
    setError(null);
    
    try {
      let res;
      
      if (!resumeInfo.id) {
        // Create new resume
        res = await api.post('/resumes', { 
          title: resumeInfo.title || "Untitled Resume" 
        });
      } else {
        // Update existing resume
        res = await api.put(`/resumes/${resumeInfo.id}`, { data: resumeInfo });
      }

      if (res?.data?.success) {
        const saved = res.data.resume || res.data.data;
        setResumeInfo(prev => ({ ...prev, id: saved.id }));
        return saved;
      } else {
        throw new Error(res?.data?.error || "Save failed");
      }
    } catch (err) {
      console.error("Save error:", err);
      const errorMsg = err.response?.data?.error || err.message || "Save error";
      setError(errorMsg);
      throw err;
    }
  }, [resumeInfo]);

  // Simplified load function
  const loadResume = useCallback(async (resumeId) => {
    if (!resumeId) return null;

    setIsLoading(true);
    setError(null);
    
    try {
      const res = await api.get(`/resumes/${resumeId}`);
      
      if (res?.data?.success) {
        const server = res.data.data;
        
        const normalized = {
          ...DEFAULT_RESUME,
          ...server,
          id: server?.id ?? null,
          Experience: Array.isArray(server?.Experience) ? server.Experience : [],
          education: Array.isArray(server?.education) ? server.education : [],
          skills: Array.isArray(server?.skills) ? server.skills : [],
        };
        
        setResumeInfo(normalized);
        return normalized;
      } else {
        throw new Error(res?.data?.error || "Failed to load resume");
      }
    } catch (err) {
      console.error("Load resume error:", err);
      const errorMsg = err.response?.data?.error ?? err.message ?? "Network error";
      setError(errorMsg);
      setResumeInfo(DEFAULT_RESUME);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Clear function
  const clearResume = useCallback(() => {
    setResumeInfo(DEFAULT_RESUME);
    setError(null);
  }, []);

  // Simplified autosave
  useEffect(() => {
    if (!autosave || !resumeInfo.id) return;
    
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
    }
    
    saveTimer.current = setTimeout(() => {
      saveResume().catch(console.error);
    }, debounceMs);
    
    return () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
    };
  }, [resumeInfo, autosave, debounceMs, saveResume]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
    };
  }, []);

  const ctxValue = {
    resumeInfo,
    setResumeInfo,
    updateResumeInfo,
    loadResume,
    saveResume,
    clearResume,
    isLoading,
    error,
  };

  return <ResumeInfoContext.Provider value={ctxValue}>{children}</ResumeInfoContext.Provider>;
}

export function useResumeInfo() {
  const ctx = useContext(ResumeInfoContext);
  if (!ctx) {
    throw new Error("useResumeInfo must be used within a ResumeInfoProvider");
  }
  return ctx;
}
