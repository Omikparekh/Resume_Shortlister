const express = require('express');
const router = express.Router();
const multer = require('multer');
const { uploadResume, getCandidateStatus, generateAptitudeQuestions, submitAnswers } = require('../controllers/candidateController');
const { authMiddleware } = require('../middleware/authMiddleware');

const upload = multer({ storage: multer.memoryStorage() });

router.use(authMiddleware);

router.post('/upload', upload.single('file'), uploadResume);
router.get('/status', getCandidateStatus);
router.get('/assessment/generate', generateAptitudeQuestions);
router.post('/assessment/submit', submitAnswers);

module.exports = router;
