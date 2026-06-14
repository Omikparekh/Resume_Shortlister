const express = require('express');
const router = express.Router();
const { getDashboardStats, getCriteria, saveCriteria, getApplications, getAnalytics, getInterviews, scheduleInterview, deleteInterview, updateInterview, setup2FA, verify2FASetup, disable2FA } = require('../controllers/hrController');
const { getNotifications, markAsRead, deleteNotification } = require('../controllers/notificationController');
const { getSettings, updateSettings, updateProfile, exportData, deleteAccount } = require('../controllers/settingsController');
const { hrAuthMiddleware } = require('../middleware/authMiddleware');

router.use(hrAuthMiddleware);

router.get('/dashboard/stats', getDashboardStats);
router.get('/criteria', getCriteria);
router.post('/criteria', saveCriteria);
router.get('/applications', getApplications);
router.get('/analytics', getAnalytics);
router.get('/interviews', getInterviews);
router.post('/interviews/schedule', scheduleInterview);
router.put('/interviews/:id', updateInterview);
router.delete('/interviews/:id', deleteInterview);

// Notifications
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markAsRead);
router.delete('/notifications/:id', deleteNotification);

// Settings
router.get('/settings', getSettings);
router.put('/settings', updateSettings);
router.put('/settings/profile', updateProfile);
router.get('/settings/export', exportData);
router.delete('/settings/account', deleteAccount);

// 2FA
router.get('/settings/2fa/setup', setup2FA);
router.post('/settings/2fa/verify', verify2FASetup);
router.post('/settings/2fa/disable', disable2FA);

module.exports = router;
