const prisma = require('../prisma/client');
const { secureTenantFilter } = require('../middleware/tenantIsolation');

// ─── DASHBOARD STATS ────────────────────────────────────────────────────────
const getDashboardStats = async (req, res) => {
  try {
    const { userId } = req.user;
    const filter = { companyId: userId };

    // Funnel stats
    const totalApplied = await prisma.candidate.count({ where: filter });
    const aiScreened = await prisma.candidate.count({ where: { ...filter, aiScore: { not: null } } });
    const aiShortlisted = await prisma.candidate.count({ where: { ...filter, aiScore: { gte: 75 } } });
    const aptitudeTaken = await prisma.candidate.count({ where: { ...filter, aptScore: { not: null } } });
    const finalists = await prisma.candidate.count({ where: { ...filter, currentPhase: 'SCREENING_CLEARED' } });

    res.status(200).json({
      funnel: { totalApplied, aiScreened, aiShortlisted, aptitudeTaken, finalists },
      activity: [] // Optional: implement an activity log in future
    });
  } catch (error) {
    console.error('[hrController:getDashboardStats]', error);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
};

// ─── CRITERIA ──────────────────────────────────────────────────────────────
const getCriteria = async (req, res) => {
  try {
    const { userId } = req.user;
    let criteria = await prisma.criteria.findUnique({ where: { companyId: userId } });
    
    if (!criteria) {
      criteria = await prisma.criteria.create({ data: { companyId: userId } });
    }
    
    res.status(200).json({ criteria });
  } catch (error) {
    console.error('[hrController:getCriteria]', error);
    res.status(500).json({ error: "Failed to fetch criteria" });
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
    
    res.status(200).json({ message: "Criteria saved", criteria });
  } catch (error) {
    console.error('[hrController:saveCriteria]', error);
    res.status(500).json({ error: "Failed to save criteria" });
  }
};

// ─── INTERVIEWS ────────────────────────────────────────────────────────────
const getInterviews = async (req, res) => {
  try {
    const { userId } = req.user;
    const filter = { companyId: userId };
    
    const interviews = await prisma.interview.findMany({
      where: {
        candidate: filter // Ensure candidate belongs to this HR tenant
      },
      include: {
        candidate: {
          select: { candidateName: true, job: { select: { jobTitle: true } } }
        }
      }
    });

    res.status(200).json({ interviews });
  } catch (error) {
    console.error('[hrController:getInterviews]', error);
    res.status(500).json({ error: "Failed to fetch interviews" });
  }
};

const scheduleInterview = async (req, res) => {
  try {
    const { userId } = req.user;
    const { candidateId, date, time, platform, notes } = req.body;
    const filter = { companyId: userId };

    // Verify candidate belongs to HR
    const candidate = await prisma.candidate.findFirst({
      where: { id: candidateId, ...filter }
    });

    if (!candidate) return res.status(403).json({ error: "Access denied or candidate not found" });

    const interview = await prisma.interview.create({
      data: {
        candidateId,
        date,
        time,
        platform,
        notes
      }
    });

    res.status(201).json({ message: "Interview scheduled", interview });
  } catch (error) {
    console.error('[hrController:scheduleInterview]', error);
    res.status(500).json({ error: "Failed to schedule interview" });
  }
};
const deleteInterview = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;
    
    // Ensure interview belongs to a candidate that belongs to this HR
    const interview = await prisma.interview.findFirst({
      where: {
        id,
        candidate: { companyId: userId }
      }
    });

    if (!interview) return res.status(404).json({ error: "Interview not found" });

    await prisma.interview.delete({ where: { id } });

    res.status(200).json({ message: "Interview removed successfully" });
  } catch (error) {
    console.error('[hrController:deleteInterview]', error);
    res.status(500).json({ error: "Failed to remove interview" });
  }
};

module.exports = { getDashboardStats, getCriteria, saveCriteria, getInterviews, scheduleInterview, deleteInterview };
