const express = require('express');
const router = express.Router();
const { getDashboardStats, getCriteria, saveCriteria, getInterviews, scheduleInterview, deleteInterview } = require('../controllers/hrController');
const { getNotifications, markAsRead, deleteNotification } = require('../controllers/notificationController');
const { getSettings, updateSettings, updateProfile, exportData, deleteAccount } = require('../controllers/settingsController');
const { hrAuthMiddleware } = require('../middleware/authMiddleware');

router.use(hrAuthMiddleware);

router.get('/dashboard/stats', getDashboardStats);
router.get('/criteria', getCriteria);
router.post('/criteria', saveCriteria);
router.get('/interviews', getInterviews);
router.post('/interviews/schedule', scheduleInterview);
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

module.exports = router;
