import axios from 'axios';

const API = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
});

// Attach JWT token to every request automatically
API.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle unauthorized or cross-role access (401/403) by clearing invalid sessions
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/auth')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/auth';
      }
    }
    return Promise.reject(error);
  }
);

// ─── AUTH ──────────────────────────────────────────────────────────────────
export const hrRegister = (data) => API.post('/auth/b2b/register', data);
export const hrLogin = (data) => API.post('/auth/b2b/login', data);
export const candidateRegister = (data) => API.post('/auth/candidate/onboard', data);
export const candidateLogin = (data) => API.post('/auth/candidate/login', data);

// ─── JOBS ──────────────────────────────────────────────────────────────────
export const getPublicJobConfig = (slug) => API.get(`/jobs/apply/${slug}`);
export const getJobs = () => API.get('/jobs/list');
export const createJob = (data) => API.post('/jobs/create', data);
export const closeJob = (id) => API.put(`/jobs/close/${id}`);
export const deleteJob = (id) => API.delete(`/jobs/${id}`);

// ─── HR DASHBOARD ──────────────────────────────────────────────────────────
export const getDashboardStats = () => API.get('/hr/dashboard/stats');
export const getCriteria = () => API.get('/hr/criteria');
export const saveCriteria = (data) => API.post('/hr/criteria', data);
export const getInterviews = () => API.get('/hr/interviews');
export const scheduleInterview = (data) => API.post('/hr/interviews/schedule', data);
export const deleteInterview = (id) => API.delete(`/hr/interviews/${id}`);

// ─── SETTINGS & NOTIFICATIONS ──────────────────────────────────────────────
export const getNotifications = () => API.get('/hr/notifications');
export const markNotificationRead = (id) => API.put(`/hr/notifications/${id}/read`);
export const deleteNotification = (id) => API.delete(`/hr/notifications/${id}`);
export const getSettings = () => API.get('/hr/settings');
export const updateSettings = (data) => API.put('/hr/settings', data);
export const updateProfile = (data) => API.put('/hr/settings/profile', data);
export const exportData = () => API.get('/hr/settings/export');
export const deleteAccount = () => API.delete('/hr/settings/account');

// ─── CANDIDATE ─────────────────────────────────────────────────────────────
export const uploadResume = (formData) =>
  API.post('/candidate/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
export const getCandidateStatus = () => API.get('/candidate/status');
export const generateQuestions = () => API.get('/candidate/assessment/generate');

// ─── PROCTORING ────────────────────────────────────────────────────────────
export const logInfraction = (data) => API.post('/proctoring/infraction', data);

// ─── INTERVIEW / ASSESSMENT ────────────────────────────────────────────────
export const submitAssessment = (data) => API.post('/interview/submit', data);
export const getLiveDashboard = () => API.get('/interview/dashboard/live');
export const getCandidateDetails = (id) => API.get(`/interview/dashboard/candidate/${id}`);

export default API;
