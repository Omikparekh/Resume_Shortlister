const express = require('express');
const router = express.Router();
const { submitAssessment, getLiveDashboard, getUnlockedCandidateDetails } = require('../controllers/interviewController');
const { candidateAuthMiddleware, hrAuthMiddleware } = require('../middleware/authMiddleware');

router.post('/submit', candidateAuthMiddleware, submitAssessment);
router.get('/dashboard/live', hrAuthMiddleware, getLiveDashboard);
router.get('/dashboard/candidate/:id', hrAuthMiddleware, getUnlockedCandidateDetails);

module.exports = router;
