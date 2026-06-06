const express = require('express');
const router = express.Router();
const { registerHR, loginHR, registerCandidate, loginCandidate } = require('../controllers/authController');
const { evaluateCampaignValidity } = require('../middleware/linkValidation');

router.post('/b2b/register', registerHR);
router.post('/b2b/login', loginHR);
router.post('/candidate/onboard', evaluateCampaignValidity, registerCandidate);
router.post('/candidate/login', loginCandidate);

module.exports = router;
