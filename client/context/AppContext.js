'use client';
import { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [hrUser, setHrUser] = useState(null);
  const [candidateUser, setCandidateUser] = useState(null);
  const [jobConfig, setJobConfig] = useState(null); // White-label branding from slug
  const [globalError, setGlobalError] = useState(null);

  // Rehydrate from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    const userData = localStorage.getItem('userData');
    if (token && role && userData) {
      try {
        const parsed = JSON.parse(userData);
        if (role === 'HR') setHrUser(parsed);
        if (role === 'CANDIDATE') setCandidateUser(parsed);
      } catch (err) {
        console.error('Failed to parse userData from localStorage:', err);
        // Clean up corrupted storage
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('userData');
      }
    }
  }, []);

  const loginHr = (token, data) => {
    localStorage.setItem('token', token);
    localStorage.setItem('role', 'HR');
    localStorage.setItem('userData', JSON.stringify(data));
    setHrUser(data);
  };

  const loginCandidate = (token, data) => {
    localStorage.setItem('token', token);
    localStorage.setItem('role', 'CANDIDATE');
    localStorage.setItem('userData', JSON.stringify(data));
    setCandidateUser(data);
  };

  const logout = () => {
    localStorage.clear();
    setHrUser(null);
    setCandidateUser(null);
  };

  return (
    <AppContext.Provider
      value={{
        hrUser, setHrUser, loginHr,
        candidateUser, setCandidateUser, loginCandidate,
        jobConfig, setJobConfig,
        globalError, setGlobalError,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};
