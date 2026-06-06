const express = require('express');
const router = express.Router();
const { logTelemetry } = require('../controllers/proctoringController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.post('/infraction', logTelemetry);

module.exports = router;
