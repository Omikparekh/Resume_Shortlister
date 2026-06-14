const express = require('express');
const router = express.Router();
const { registerHR, loginHR, verify2FALogin, registerCandidate, loginCandidate, refreshToken } = require('../controllers/authController');
const { evaluateCampaignValidity } = require('../middleware/linkValidation');

router.post('/b2b/register', registerHR);
router.post('/b2b/login', loginHR);
router.post('/b2b/verify-2fa', verify2FALogin);
router.post('/candidate/onboard', evaluateCampaignValidity, registerCandidate);
router.post('/candidate/login', loginCandidate);
router.post('/refresh', refreshToken);

module.exports = router;
