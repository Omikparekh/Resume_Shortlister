'use client';
import { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [hrUser, setHrUser] = useState(null);
  const [candidateUser, setCandidateUser] = useState(null);
  const [jobConfig, setJobConfig] = useState(null); // White-label branding from slug
  const [globalError, setGlobalError] = useState(null);
  const [theme, setTheme] = useState('dark');

  // Theme Hydration
  useEffect(() => {
    const storedTheme = localStorage.getItem('app_theme');
    if (storedTheme) {
      setTheme(storedTheme);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      setTheme('light');
    }
  }, []);

  // Theme Application
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('app_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Rehydrate from localStorage on mount
  useEffect(() => {
    // Rehydrate HR
    const hrToken = localStorage.getItem('hr_token') || localStorage.getItem('token'); // Fallback for transition
    const hrUserData = localStorage.getItem('hr_userData') || (localStorage.getItem('role') === 'HR' ? localStorage.getItem('userData') : null);
    if (hrToken && hrUserData) {
      try { setHrUser(JSON.parse(hrUserData)); } catch (err) {}
    }

    // Rehydrate Candidate
    const candToken = localStorage.getItem('cand_token') || (localStorage.getItem('role') === 'CANDIDATE' ? localStorage.getItem('token') : null);
    const candUserData = localStorage.getItem('cand_userData') || (localStorage.getItem('role') === 'CANDIDATE' ? localStorage.getItem('userData') : null);
    if (candToken && candUserData) {
      try { setCandidateUser(JSON.parse(candUserData)); } catch (err) {}
    }
  }, []);

  const loginHr = (token, data, refresh) => {
    localStorage.setItem('hr_token', token);
    localStorage.setItem('hr_userData', JSON.stringify(data));
    if (refresh) localStorage.setItem('hr_refreshToken', refresh);
    setHrUser(data);
  };

  const loginCandidate = (token, data, refresh) => {
    localStorage.setItem('cand_token', token);
    localStorage.setItem('cand_userData', JSON.stringify(data));
    if (refresh) localStorage.setItem('cand_refreshToken', refresh);
    setCandidateUser(data);
  };

  const logoutHr = () => {
    localStorage.removeItem('hr_token');
    localStorage.removeItem('hr_userData');
    localStorage.removeItem('hr_refreshToken');
    if (localStorage.getItem('role') === 'HR') {
      localStorage.removeItem('token');
      localStorage.removeItem('role');
      localStorage.removeItem('userData');
      localStorage.removeItem('refreshToken');
    }
    setHrUser(null);
  };

  const logoutCandidate = () => {
    localStorage.removeItem('cand_token');
    localStorage.removeItem('cand_userData');
    localStorage.removeItem('cand_refreshToken');
    if (localStorage.getItem('role') === 'CANDIDATE') {
      localStorage.removeItem('token');
      localStorage.removeItem('role');
      localStorage.removeItem('userData');
      localStorage.removeItem('refreshToken');
    }
    setCandidateUser(null);
  };

  const logout = () => {
    logoutHr();
    logoutCandidate();
  };

  // State to trigger soft refreshes across the app
  const [globalRefreshKey, setGlobalRefreshKey] = useState(0);
  const triggerRefresh = () => setGlobalRefreshKey(prev => prev + 1);

  return (
    <AppContext.Provider
      value={{
        hrUser,
        candidateUser,
        jobConfig,
        setJobConfig,
        globalError,
        setGlobalError,
        loginHr,
        loginCandidate,
        logout,
        logoutHr,
        logoutCandidate,
        globalRefreshKey,
        triggerRefresh,
        theme,
        toggleTheme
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
