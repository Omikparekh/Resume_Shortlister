const express = require('express');
const router = express.Router();
const { createJob, closeJob, getJobs, getPublicJobConfig, deleteJob } = require('../controllers/jobController');
const { hrAuthMiddleware } = require('../middleware/authMiddleware');

// Public White-label onboarding config route
router.get('/apply/:companySlug', getPublicJobConfig);

// Protected HR Routes
router.use(hrAuthMiddleware);

router.post('/create', createJob);
router.put('/close/:id', closeJob);
router.delete('/:id', deleteJob);
router.get('/list', getJobs);

module.exports = router;
