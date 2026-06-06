const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../prisma/client');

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

    const token = jwt.sign(
      { userId: company.id, verifiedTenantId: company.verifiedTenantId, role: 'HR' },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    const user = { hrName: company.hrName, emailId: company.emailId, companyName: company.companyName };
    res.status(201).json({ message: "HR Account created successfully", token, user });
  } catch (error) {
    console.error('[authController:registerHR]', error);
    res.status(500).json({ error: "Internal server error during registration." });
  }
};

const loginHR = async (req, res) => {
  try {
    const { emailId, password } = req.body;
    const company = await prisma.company.findUnique({ where: { emailId } });
    
    if (!company) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, company.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      { userId: company.id, verifiedTenantId: company.verifiedTenantId, role: 'HR' },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    const user = { hrName: company.hrName, emailId: company.emailId, companyName: company.companyName };
    res.status(200).json({ token, user });
  } catch (error) {
    console.error('[authController:loginHR]', error);
    res.status(500).json({ error: "Login failed" });
  }
};

const registerCandidate = async (req, res) => {
  try {
    const { candidateName, phoneNo, gmailId, githubUsername, password, companySlug } = req.body;
    const normalizedEmail = gmailId.toLowerCase().trim();
    
    const job = await prisma.jobCampaign.findUnique({ where: { companySlug } });
    if (!job || !job.isValid) {
      return res.status(410).json({ error: "Recruitment Line Terminated - Campaign Dead" });
    }

    const existing = await prisma.candidate.findUnique({ where: { gmailId: normalizedEmail } });
    if (existing) {
      return res.status(400).json({ error: "Candidate already applied" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const sanitizedPhone = sanitizePhone(phoneNo);

    const candidate = await prisma.candidate.create({
      data: {
        candidateName,
        phoneNo: sanitizedPhone,
        gmailId: normalizedEmail,
        githubUsername,
        password: hashedPassword,
        companyId: job.companyId,
        jobId: job.id
      }
    });

    const token = jwt.sign(
      { candidateId: candidate.id, companyId: candidate.companyId, role: 'CANDIDATE' },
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
    const { gmailId, password } = req.body;
    const normalizedEmail = gmailId.toLowerCase().trim();
    const candidate = await prisma.candidate.findUnique({ where: { gmailId: normalizedEmail } });
    
    if (!candidate) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, candidate.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      { candidateId: candidate.id, companyId: candidate.companyId, role: 'CANDIDATE' },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    res.status(200).json({ token, candidateName: candidate.candidateName });
  } catch (error) {
    console.error('[authController:loginCandidate]', error);
    res.status(500).json({ error: "Login failed" });
  }
};

module.exports = { registerHR, loginHR, registerCandidate, loginCandidate };
