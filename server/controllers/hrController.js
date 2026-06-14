const prisma = require('../prisma/client');
const { secureTenantFilter } = require('../middleware/tenantIsolation');
const { sendInterviewInvite } = require('../services/emailService');

// ─── DASHBOARD STATS ────────────────────────────────────────────────────────
const getDashboardStats = async (req, res) => {
  try {
    const { userId } = req.user;
    const filter = { companyId: userId };

    const [totalApplied, aiScreened, aiShortlisted, aptitudeTaken, finalists] = await Promise.all([
      prisma.application.count({ where: filter }),
      prisma.application.count({ where: { ...filter, aiScore: { not: null } } }),
      prisma.application.count({ where: { ...filter, aiScore: { gte: 75 } } }),
      prisma.application.count({ where: { ...filter, aptScore: { not: null } } }),
      prisma.application.count({ where: { ...filter, currentPhase: 'SCREENING_CLEARED' } })
    ]);

    const tenDaysAgo = new Date();
    tenDaysAgo.setDate(tenDaysAgo.getDate() - 9);
    tenDaysAgo.setHours(0, 0, 0, 0);

    const recentApps = await prisma.application.findMany({
      where: { ...filter, createdAt: { gte: tenDaysAgo } },
      select: { createdAt: true, aiScore: true, currentPhase: true }
    });

    const chartMap = {};
    for (let i = 0; i < 10; i++) {
      const d = new Date();
      d.setDate(d.getDate() - 9 + i);
      
      // Use local year, month, day to build a consistent ISO string for matching
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const isoDate = `${yyyy}-${mm}-${dd}`;
      const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      
      chartMap[isoDate] = {
        date: dateStr,
        Submitted: 0,
        'AI Shortlisted': 0,
        'Aptitude Passed': 0,
      };
    }

    recentApps.forEach(app => {
      // Convert application creation time to the same local YYYY-MM-DD format
      const appLocal = new Date(app.createdAt);
      const yyyy = appLocal.getFullYear();
      const mm = String(appLocal.getMonth() + 1).padStart(2, '0');
      const dd = String(appLocal.getDate()).padStart(2, '0');
      const isoDate = `${yyyy}-${mm}-${dd}`;
      
      if (chartMap[isoDate]) {
        chartMap[isoDate].Submitted += 1;
        if (app.aiScore >= 75) chartMap[isoDate]['AI Shortlisted'] += 1;
        if (app.currentPhase === 'SCREENING_CLEARED') chartMap[isoDate]['Aptitude Passed'] += 1;
      }
    });

    const timeline = Object.values(chartMap);

    res.status(200).json({
      funnel: { totalApplied, aiScreened, aiShortlisted, aptitudeTaken, finalists },
      timeline,
      activity: []
    });
  } catch (error) {
    console.error('[hrController:getDashboardStats]', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
};

// ─── CRITERIA ──────────────────────────────────────────────────────────────
const getCriteria = async (req, res) => {
  try {
    const { userId } = req.user;
    const criteria = await prisma.criteria.upsert({
      where: { companyId: userId },
      update: {},
      create: { companyId: userId }
    });
    res.status(200).json({ criteria });
  } catch (error) {
    console.error('[hrController:getCriteria]', error);
    res.status(500).json({ error: 'Failed to fetch criteria' });
  }
};

const saveCriteria = async (req, res) => {
  try {
    const { userId } = req.user;
    const data = req.body;
    const criteria = await prisma.criteria.upsert({
      where: { companyId: userId },
      update: data,
      create: { companyId: userId, ...data }
    });
    res.status(200).json({ message: 'Criteria saved', criteria });
  } catch (error) {
    console.error('[hrController:saveCriteria]', error);
    res.status(500).json({ error: 'Failed to save criteria' });
  }
};

// ─── APPLICATIONS DASHBOARD ────────────────────────────────────────────────
const getApplications = async (req, res) => {
  try {
    const { userId } = req.user;
    const { phase, search } = req.query;

    const where = { companyId: userId };
    if (phase && ['APPLIED', 'SCREENING_CLEARED', 'CLOSED'].includes(phase)) {
      where.currentPhase = phase;
    }
    if (search) {
      where.candidate = { candidateName: { contains: search, mode: 'insensitive' } };
    }

    const applications = await prisma.application.findMany({
      where,
      include: {
        candidate: { select: { candidateName: true, gmailId: true, phoneNo: true, githubUsername: true } },
        job: { select: { jobTitle: true, skills: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const grouped = {
      APPLIED: applications.filter(a => a.currentPhase === 'APPLIED'),
      SCREENING_CLEARED: applications.filter(a => a.currentPhase === 'SCREENING_CLEARED'),
      CLOSED: applications.filter(a => a.currentPhase === 'CLOSED'),
    };

    res.status(200).json({ applications, grouped, total: applications.length });
  } catch (error) {
    console.error('[hrController:getApplications]', error);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
};

// ─── ANALYTICS ────────────────────────────────────────────────────────────
const getAnalytics = async (req, res) => {
  try {
    const { userId } = req.user;
    const filter = { companyId: userId };

    const [total, aiScored, aiPassed, aptTaken, cleared, closed, penalized] = await Promise.all([
      prisma.application.count({ where: filter }),
      prisma.application.count({ where: { ...filter, aiScore: { not: null } } }),
      prisma.application.count({ where: { ...filter, aiScore: { gte: 75 } } }),
      prisma.application.count({ where: { ...filter, aptScore: { not: null } } }),
      prisma.application.count({ where: { ...filter, currentPhase: 'SCREENING_CLEARED' } }),
      prisma.application.count({ where: { ...filter, currentPhase: 'CLOSED' } }),
      prisma.application.count({ where: { ...filter, penaltyTriggered: true } }),
    ]);

    const scoreAgg = await prisma.application.aggregate({
      where: { ...filter, aiScore: { not: null } },
      _avg: { aiScore: true, aptScore: true },
    });

    const perJob = await prisma.application.groupBy({
      by: ['jobId'],
      where: filter,
      _count: { id: true },
      _avg: { aiScore: true, aptScore: true },
    });

    const jobIds = perJob.map(j => j.jobId);
    const jobs = await prisma.jobCampaign.findMany({
      where: { id: { in: jobIds } },
      select: { id: true, jobTitle: true },
    });
    const jobMap = Object.fromEntries(jobs.map(j => [j.id, j.jobTitle]));

    const perJobEnriched = perJob.map(j => ({
      jobId: j.jobId,
      jobTitle: jobMap[j.jobId] || 'Unknown Role',
      applications: j._count.id,
      avgAiScore: Math.round(j._avg.aiScore || 0),
      avgAptScore: Math.round(j._avg.aptScore || 0),
    }));

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentApps = await prisma.application.findMany({
      where: { ...filter, createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    const dayMap = {};
    recentApps.forEach(app => {
      const day = app.createdAt.toISOString().slice(0, 10);
      dayMap[day] = (dayMap[day] || 0) + 1;
    });
    const timeline = Object.entries(dayMap).map(([date, count]) => ({ date, count }));

    const conversionRates = {
      applyToAiScore: total > 0 ? Math.round((aiScored / total) * 100) : 0,
      aiScoreToPass: aiScored > 0 ? Math.round((aiPassed / aiScored) * 100) : 0,
      aiPassToApt: aiPassed > 0 ? Math.round((aptTaken / aiPassed) * 100) : 0,
      aptToCleared: aptTaken > 0 ? Math.round((cleared / aptTaken) * 100) : 0,
      infractions: total > 0 ? Math.round((penalized / total) * 100) : 0,
    };

    res.status(200).json({
      funnel: { total, aiScored, aiPassed, aptTaken, cleared, closed, penalized },
      averages: {
        aiScore: Math.round(scoreAgg._avg.aiScore || 0),
        aptScore: Math.round(scoreAgg._avg.aptScore || 0),
      },
      conversionRates,
      perJob: perJobEnriched,
      timeline,
    });
  } catch (error) {
    console.error('[hrController:getAnalytics]', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
};

// ─── INTERVIEWS ────────────────────────────────────────────────────────────
const getInterviews = async (req, res) => {
  try {
    const { userId } = req.user;
    const interviews = await prisma.interview.findMany({
      where: { application: { companyId: userId } },
      include: {
        application: {
          select: {
            candidate: { select: { candidateName: true, gmailId: true } },
            job: { select: { jobTitle: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json({ interviews });
  } catch (error) {
    console.error('[hrController:getInterviews]', error);
    res.status(500).json({ error: 'Failed to fetch interviews' });
  }
};

const scheduleInterview = async (req, res) => {
  try {
    const { userId } = req.user;
    const { applicationId, date, time, platform, notes } = req.body;

    const application = await prisma.application.findFirst({
      where: { id: applicationId, companyId: userId },
      include: {
        candidate: { select: { candidateName: true, gmailId: true } },
        job: { select: { jobTitle: true } },
        company: { select: { companyName: true } },
      }
    });

    if (!application) return res.status(403).json({ error: 'Access denied or candidate not found' });

    const interview = await prisma.interview.create({
      data: { applicationId, date, time, platform, notes }
    });

    // If candidate was previously rejected (CLOSED), reactivate them to SCREENING_CLEARED
    if (application.currentPhase === 'CLOSED') {
      await prisma.application.update({
        where: { id: applicationId },
        data: { currentPhase: 'SCREENING_CLEARED' }
      });
    }

    // Create in-app notification
    await prisma.notification.create({
      data: {
        companyId: userId,
        title: 'Interview Scheduled',
        message: `Interview for ${application.candidate.candidateName} — ${application.job.jobTitle} on ${date} at ${time}`,
        type: 'INTERVIEW',
        priority: 'MEDIUM',
      }
    });

    // Send email (non-blocking — API succeeds even if email fails)
    sendInterviewInvite({
      candidateEmail: application.candidate.gmailId,
      candidateName: application.candidate.candidateName,
      jobTitle: application.job.jobTitle,
      companyName: application.company.companyName,
      date, time, platform, notes,
    }).then(({ success, error: emailErr }) => {
      if (!success) console.warn('[hrController] Email send failed:', emailErr);
      else console.log('[hrController] Interview email sent to', application.candidate.gmailId);
    });

    res.status(201).json({ message: 'Interview scheduled', interview });
  } catch (error) {
    console.error('[hrController:scheduleInterview]', error);
    res.status(500).json({ error: 'Failed to schedule interview' });
  }
};

const deleteInterview = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;

    const interview = await prisma.interview.findFirst({
      where: { id, application: { companyId: userId } }
    });
    if (!interview) return res.status(404).json({ error: 'Interview not found' });

    await prisma.interview.delete({ where: { id } });
    res.status(200).json({ message: 'Interview removed successfully' });
  } catch (error) {
    console.error('[hrController:deleteInterview]', error);
    res.status(500).json({ error: 'Failed to remove interview' });
  }
};

const updateInterview = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;
    const { date, time, platform, notes } = req.body;

    const interview = await prisma.interview.findFirst({
      where: { id, application: { companyId: userId } }
    });
    if (!interview) return res.status(404).json({ error: 'Interview not found or access denied' });

    const updated = await prisma.interview.update({
      where: { id },
      data: { date, time, platform, notes }
    });

    res.status(200).json({ message: 'Interview updated successfully', interview: updated });
  } catch (error) {
    console.error('[hrController:updateInterview]', error);
    res.status(500).json({ error: 'Failed to update interview' });
  }
};

// ─── 2FA CONFIGURATION ───────────────────────────────────────────────────
const setup2FA = async (req, res) => {
  try {
    const { authenticator } = require('otplib');
    const qrcode = require('qrcode');
    const { userId } = req.user;

    const company = await prisma.company.findUnique({ where: { id: userId } });
    if (!company) return res.status(404).json({ error: 'Company not found' });

    // Generate a secure secret
    const secret = authenticator.generateSecret();

    // Create the otpauth URL
    const otpauthUrl = authenticator.keyuri(company.emailId, 'Resume Shortlister', secret);

    // Generate QR Code as data URL
    const qrCodeUrl = await qrcode.toDataURL(otpauthUrl);

    // Temporarily save secret in DB but don't enable yet
    await prisma.companySettings.upsert({
      where: { companyId: userId },
      update: { twoFactorSecret: secret },
      create: { companyId: userId, twoFactorSecret: secret }
    });

    res.status(200).json({ qrCodeUrl, secret });
  } catch (error) {
    console.error('[hrController:setup2FA]', error);
    res.status(500).json({ error: 'Failed to generate 2FA secret. Ensure otplib and qrcode are installed.' });
  }
};

const verify2FASetup = async (req, res) => {
  try {
    const { authenticator } = require('otplib');
    const { userId } = req.user;
    const { token } = req.body;

    const settings = await prisma.companySettings.findUnique({ where: { companyId: userId } });
    if (!settings || !settings.twoFactorSecret) {
      return res.status(400).json({ error: '2FA setup not initialized' });
    }

    const isValid = authenticator.check(token, settings.twoFactorSecret);

    if (isValid) {
      await prisma.companySettings.update({
        where: { companyId: userId },
        data: { twoFactorEnabled: true }
      });
      res.status(200).json({ message: '2FA enabled successfully' });
    } else {
      res.status(400).json({ error: 'Invalid authentication code' });
    }
  } catch (error) {
    console.error('[hrController:verify2FASetup]', error);
    res.status(500).json({ error: 'Failed to verify 2FA' });
  }
};

const disable2FA = async (req, res) => {
  try {
    const { userId } = req.user;
    
    await prisma.companySettings.upsert({
      where: { companyId: userId },
      update: { twoFactorEnabled: false, twoFactorSecret: null },
      create: { companyId: userId, twoFactorEnabled: false, twoFactorSecret: null }
    });

    res.status(200).json({ message: '2FA disabled successfully' });
  } catch (error) {
    console.error('[hrController:disable2FA]', error);
    res.status(500).json({ error: 'Failed to disable 2FA' });
  }
};

module.exports = {
  getDashboardStats, getCriteria, saveCriteria,
  getApplications, getAnalytics,
  getInterviews, scheduleInterview, deleteInterview, updateInterview,
  setup2FA, verify2FASetup, disable2FA
};
