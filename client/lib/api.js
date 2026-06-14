import axios from 'axios';

const API = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
});

// Attach JWT token to every request automatically
API.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    let token = null;
    
    // Auto-detect the right token based on strict prefixes to avoid substring collisions
    const url = config.url || '';
    const isCandidateUrl = url.startsWith('/candidate') || url.startsWith('/auth/candidate') || url.startsWith('/proctoring') || url === '/interview/submit';
    const isHrUrl = url.startsWith('/hr') || url.startsWith('/auth/b2b') || url.startsWith('/interview/dashboard') || (url.startsWith('/jobs') && !url.startsWith('/jobs/apply'));

    if (isCandidateUrl) {
      token = localStorage.getItem('cand_token') || (localStorage.getItem('role') === 'CANDIDATE' ? localStorage.getItem('token') : null);
    } else if (isHrUrl) {
      token = localStorage.getItem('hr_token') || (localStorage.getItem('role') === 'HR' ? localStorage.getItem('token') : null);
    } else {
      token = localStorage.getItem('hr_token') || localStorage.getItem('cand_token') || localStorage.getItem('token');
    }
    
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401/403 — attempt one silent refresh, then redirect if it fails
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
};

API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response &&
      error.response.status === 401 &&
      !originalRequest._retry &&
      typeof window !== 'undefined'
    ) {
      const url = originalRequest.url || '';
      const isCandidate = url.startsWith('/candidate') || url.startsWith('/auth/candidate') || url.startsWith('/proctoring') || url === '/interview/submit';
      
      // Do not redirect or refresh if we are already on an auth page
      if (!isCandidate && window.location.pathname.startsWith('/auth')) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return API(originalRequest);
        }).catch(err => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshKey = isCandidate ? 'cand_refreshToken' : 'hr_refreshToken';
        const tokenKey = isCandidate ? 'cand_token' : 'hr_token';
        const refreshToken = localStorage.getItem(refreshKey);
        
        if (refreshToken) {
          const { data } = await API.post('/auth/refresh', { refreshToken });
          const newToken = data.token;
          localStorage.setItem(tokenKey, newToken);
          processQueue(null, newToken);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return API(originalRequest);
        }
      } catch (refreshError) {
        processQueue(refreshError, null);
      } finally {
        isRefreshing = false;
      }

      // Refresh failed — clear specific session and redirect
      if (isCandidate) {
        localStorage.removeItem('cand_token');
        localStorage.removeItem('cand_refreshToken');
        localStorage.removeItem('cand_userData');
        // Let the local component handle Candidate 401s (usually DualAuthGate will render)
      } else {
        localStorage.removeItem('hr_token');
        localStorage.removeItem('hr_refreshToken');
        localStorage.removeItem('hr_userData');
        window.location.href = '/auth';
      }
    }

    // 403: access denied — redirect HR without retry
    if (error.response && error.response.status === 403 && typeof window !== 'undefined') {
      const url = originalRequest.url || '';
      const isCandidate = url.startsWith('/candidate') || url.startsWith('/auth/candidate') || url.startsWith('/proctoring') || url === '/interview/submit';
      if (!isCandidate && !window.location.pathname.startsWith('/auth')) {
        window.location.href = '/auth';
      }
    }

    return Promise.reject(error);
  }
);

// ─── AUTH ──────────────────────────────────────────────────────────────────
export const hrRegister = (data) => API.post('/auth/b2b/register', data);
export const hrLogin = (data) => API.post('/auth/b2b/login', data);
export const hrVerify2FALogin = (data) => API.post('/auth/b2b/verify-2fa', data);
export const candidateRegister = (data) => API.post('/auth/candidate/onboard', data);
export const candidateLogin = (data) => API.post('/auth/candidate/login', data);

// ─── JOBS ──────────────────────────────────────────────────────────────────
export const getPublicJobConfig = (slug) => API.get(`/jobs/apply/${slug}`);
export const getJobs = () => API.get('/jobs/list');
export const createJob = (data) => API.post('/jobs/create', data);
export const editJob = (id, data) => API.put(`/jobs/edit/${id}`, data);
export const closeJob = (id) => API.put(`/jobs/close/${id}`);
export const deleteJob = (id) => API.delete(`/jobs/${id}`);

// ─── HR DASHBOARD ──────────────────────────────────────────────────────────
export const getDashboardStats = () => API.get('/hr/dashboard/stats');
export const getCriteria = () => API.get('/hr/criteria');
export const saveCriteria = (data) => API.post('/hr/criteria', data);
export const getApplications = (phase, search) => API.get('/hr/applications', { params: { phase, search } });
export const getAnalytics = () => API.get('/hr/analytics');
export const getInterviews = () => API.get('/hr/interviews');
export const scheduleInterview = (data) => API.post('/hr/interviews/schedule', data);
export const editInterview = (id, data) => API.put(`/hr/interviews/${id}`, data);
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
export const setup2FA = () => API.get('/hr/settings/2fa/setup');
export const verify2FASetup = (data) => API.post('/hr/settings/2fa/verify', data);
export const disable2FA = () => API.post('/hr/settings/2fa/disable');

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
export const submitAnswers = (answers) => API.post('/candidate/assessment/submit', { answers });
export const getLiveDashboard = () => API.get('/interview/dashboard/live');
export const getCandidateDetails = (id) => API.get(`/interview/dashboard/candidate/${id}`);

export default API;
