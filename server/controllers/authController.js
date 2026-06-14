const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../prisma/client');
const { isJobActive } = require('../middleware/linkValidation');

// Sanitize E.164 phone logic
const sanitizePhone = (phone) => {
  return phone.replace(/[^\d+]/g, '');
};

const registerHR = async (req, res) => {
  try {
    const { hrName, companyName, companyWebsite, emailId, password } = req.body;
    
    const existing = await prisma.company.findUnique({ where: { emailId } });
    if (existing) {
      return res.status(400).json({ error: "Email already registered to a tenant." });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const company = await prisma.company.create({
      data: {
        hrName,
        companyName,
        companyWebsite,
        emailId,
        password: hashedPassword
      }
    });

    await prisma.notification.create({
      data: {
        companyId: company.id,
        title: "Welcome to ResumeShortlister",
        message: "Your HR dashboard is ready. Setup your criteria to begin.",
        type: "SYSTEM",
        priority: "HIGH"
      }
    });

    const token = jwt.sign(
      { userId: company.id, verifiedTenantId: company.verifiedTenantId, role: 'HR' },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    const user = { hrName: company.hrName, emailId: company.emailId, companyName: company.companyName };
    res.status(201).json({ message: "HR Account created successfully", token, user });
  } catch (error) {
    console.error('[authController:registerHR]', error);
    res.status(500).json({ error: "Internal server error during registration.", details: error.message });
  }
};

const loginHR = async (req, res) => {
  try {
    const { emailId, password } = req.body;
    const company = await prisma.company.findUnique({ 
      where: { emailId },
      include: { settings: true }
    });
    
    if (!company) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, company.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (company.settings && company.settings.twoFactorEnabled) {
      // Prompt for 2FA instead of logging in
      return res.status(200).json({ requires2FA: true, companyId: company.id });
    }

    const token = jwt.sign(
      { userId: company.id, verifiedTenantId: company.verifiedTenantId, role: 'HR' },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    const refreshTok = jwt.sign(
      { userId: company.id, verifiedTenantId: company.verifiedTenantId, role: 'HR' },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh',
      { expiresIn: '7d' }
    );

    const user = { hrName: company.hrName, emailId: company.emailId, companyName: company.companyName };
    res.status(200).json({ token, refreshToken: refreshTok, user });
  } catch (error) {
    console.error('[authController:loginHR]', error);
    res.status(500).json({ error: "Login failed", details: error.message });
  }
};

const registerCandidate = async (req, res) => {
  try {
    const { candidateName, phoneNo, gmailId, githubUsername, password, companySlug } = req.body;
    const normalizedEmail = gmailId.toLowerCase().trim();
    
    const job = await prisma.jobCampaign.findUnique({ where: { companySlug } });
    if (!isJobActive(job)) {
      return res.status(410).json({ error: "Recruitment Line Terminated - Campaign Dead" });
    }

    const sanitizedPhone = sanitizePhone(phoneNo);

    // Check if candidate already exists
    let candidate = await prisma.candidate.findFirst({
      where: {
        OR: [
          { gmailId: normalizedEmail },
          { phoneNo: sanitizedPhone }
        ]
      }
    });

    if (candidate) {
      // Existing candidate trying to apply. Verify password.
      const isMatch = await bcrypt.compare(password, candidate.password);
      if (!isMatch) {
        return res.status(401).json({ error: "Email or phone is already registered. Please enter your existing correct password to continue applying." });
      }

      // Password matches! Update details if needed (optional)
      // Check if they already have an application for this job
      let application = await prisma.application.findUnique({
        where: { candidateId_jobId: { candidateId: candidate.id, jobId: job.id } }
      });

      if (!application) {
        // Create new application for this existing candidate
        application = await prisma.application.create({
          data: { candidateId: candidate.id, jobId: job.id, companyId: job.companyId }
        });
      }

      const token = jwt.sign(
        { candidateId: candidate.id, applicationId: application.id, companyId: job.companyId, role: 'CANDIDATE' },
        process.env.JWT_SECRET,
        { expiresIn: '12h' }
      );

      return res.status(200).json({ token, candidateId: candidate.id, message: "Welcome back! Application submitted." });
    }

    // Completely new candidate
    const hashedPassword = await bcrypt.hash(password, 12);

    candidate = await prisma.candidate.create({
      data: {
        candidateName,
        phoneNo: sanitizedPhone,
        gmailId: normalizedEmail,
        githubUsername,
        password: hashedPassword
      }
    });

    const application = await prisma.application.create({
      data: { candidateId: candidate.id, jobId: job.id, companyId: job.companyId }
    });

    const token = jwt.sign(
      { candidateId: candidate.id, applicationId: application.id, companyId: job.companyId, role: 'CANDIDATE' },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    res.status(201).json({ token, candidateId: candidate.id });
  } catch (error) {
    console.error('[authController:registerCandidate]', error);
    res.status(500).json({ error: "Internal server error during candidate registration." });
  }
};

const loginCandidate = async (req, res) => {
  try {
    const { gmailId, password, companySlug } = req.body;
    const normalizedEmail = gmailId.toLowerCase().trim();
    
    if (!companySlug) {
      return res.status(400).json({ error: "Job identifier (companySlug) is required to login." });
    }

    const job = await prisma.jobCampaign.findUnique({ where: { companySlug } });
    if (!isJobActive(job)) {
      return res.status(410).json({ error: "Recruitment Line Terminated - Campaign Dead" });
    }

    const candidate = await prisma.candidate.findUnique({ where: { gmailId: normalizedEmail } });
    if (!candidate) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, candidate.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    let application = await prisma.application.findUnique({
      where: { candidateId_jobId: { candidateId: candidate.id, jobId: job.id } }
    });

    if (!application) {
      application = await prisma.application.create({
        data: {
          candidateId: candidate.id,
          jobId: job.id,
          companyId: job.companyId
        }
      });
    }

    const token = jwt.sign(
      { candidateId: candidate.id, applicationId: application.id, companyId: job.companyId, role: 'CANDIDATE' },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    const refreshTok = jwt.sign(
      { candidateId: candidate.id, applicationId: application.id, companyId: job.companyId, role: 'CANDIDATE' },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh',
      { expiresIn: '7d' }
    );

    res.status(200).json({ token, refreshToken: refreshTok, candidateName: candidate.candidateName });
  } catch (error) {
    console.error('[authController:loginCandidate]', error);
    res.status(500).json({ error: "Login failed" });
  }
};

const refreshToken = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return res.status(400).json({ error: 'Refresh token required' });

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh');
    } catch (err) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    // Issue a new short-lived access token
    const newToken = jwt.sign(
      { userId: decoded.userId, verifiedTenantId: decoded.verifiedTenantId, role: decoded.role },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    res.status(200).json({ token: newToken });
  } catch (error) {
    console.error('[authController:refreshToken]', error);
    res.status(500).json({ error: 'Token refresh failed' });
  }
};

const verify2FALogin = async (req, res) => {
  try {
    const { authenticator } = require('otplib');
    const { companyId, token } = req.body;

    if (!companyId || !token) {
      return res.status(400).json({ error: 'Company ID and token are required' });
    }

    const company = await prisma.company.findUnique({ 
      where: { id: companyId },
      include: { settings: true } 
    });

    if (!company || !company.settings || !company.settings.twoFactorEnabled) {
      return res.status(400).json({ error: '2FA is not enabled for this account' });
    }

    const isValid = authenticator.check(token, company.settings.twoFactorSecret);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid authentication code' });
    }

    const jwtToken = jwt.sign(
      { userId: company.id, verifiedTenantId: company.verifiedTenantId, role: 'HR' },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    const refreshTok = jwt.sign(
      { userId: company.id, verifiedTenantId: company.verifiedTenantId, role: 'HR' },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh',
      { expiresIn: '7d' }
    );

    const user = { hrName: company.hrName, emailId: company.emailId, companyName: company.companyName };
    res.status(200).json({ token: jwtToken, refreshToken: refreshTok, user });

  } catch (error) {
    console.error('[authController:verify2FALogin]', error);
    res.status(500).json({ error: 'Failed to verify 2FA' });
  }
};

module.exports = { registerHR, loginHR, verify2FALogin, registerCandidate, loginCandidate, refreshToken };
