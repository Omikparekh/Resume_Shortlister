const prisma = require('../prisma/client');
const { secureTenantFilter } = require('../middleware/tenantIsolation');

const submitAssessment = async (req, res) => {
  try {
    const { applicationId } = req.user;
    const { responsesArray, scorePayload } = req.body;
    const { s_ai, s_apt, c_ai, c_apt } = scorePayload;

    const application = await prisma.application.findUnique({
      where: { id: applicationId }
    });

    if (!application) {
      return res.status(404).json({ error: "Application not found" });
    }

    if (application.currentPhase === 'CLOSED') {
      return res.status(403).json({ error: "Application is permanently closed. Further actions are blocked." });
    }

    // Mathematical Handshake Logic
    const applicationUnlocked = (s_ai >= c_ai) && (s_apt >= c_apt);

    if (!applicationUnlocked) {
      await prisma.application.update({
        where: { id: applicationId },
        data: { currentPhase: 'CLOSED' }
      });
      return res.status(403).json({ status: "Threshold failed. Privacy wall remains locked." });
    }

    const clearedApplication = await prisma.application.update({
      where: { id: applicationId },
      data: { 
        currentPhase: 'SCREENING_CLEARED',
        aptScore: s_apt,
        interviewQuestions: [
          "How do you approach solving complex algorithmic problems under time constraints?",
          "Can you describe a time when you had to trade off between code quality and delivery speed?",
          "How do you stay updated with the latest technologies relevant to your tech stack?"
        ]
      }
    });

    res.status(200).json({
      status: "Privacy Wall Dropped. Profile securely transferred to HR Interface.",
      applicationId: clearedApplication.id
    });
  } catch (error) {
    console.error('[interviewController:submitAssessment]', error);
    res.status(500).json({ error: "Handshake Processing Error" });
  }
};

const getLiveDashboard = async (req, res) => {
  try {
    const { verifiedTenantId, userId } = req.user;
    
    // Explicit tenant isolation filter + Unmasked Data Only
    const filter = { companyId: userId };
    
    const unlockedProfiles = await prisma.application.findMany({
      where: {
        ...filter,
        currentPhase: 'SCREENING_CLEARED'
      },
      select: {
        id: true,
        jobId: true,
        infractionCount: true,
        aiScore: true,
        aptScore: true,
        strengths: true,
        whyMatched: true,
        interviewQuestions: true,
        job: { select: { jobTitle: true } },
        candidate: {
          select: {
            candidateName: true,
            gmailId: true,
            phoneNo: true,
            githubUsername: true
          }
        },
        interviews: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });

    const profiles = unlockedProfiles.map(p => {
      const latestInterview = p.interviews?.[0];
      let status = 'Interview Pending';
      if (latestInterview) {
        status = latestInterview.status === 'Completed' ? 'Interview Completed' : 'Interview Scheduled';
      }
      return {
        ...p,
        candidateName: p.candidate.candidateName,
        gmailId: p.candidate.gmailId,
        phoneNo: p.candidate.phoneNo,
        githubUsername: p.candidate.githubUsername,
        status,
        latestInterview,
        candidate: undefined
      };
    });

    res.status(200).json({ profiles });
  } catch (error) {
    console.error('[interviewController:getLiveDashboard]', error);
    res.status(500).json({ error: "Failed to fetch live dashboard data" });
  }
};

const getUnlockedCandidateDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;

    // Works for any phase — HR can view any candidate in their company
    const application = await prisma.application.findFirst({
      where: { id, companyId: userId },
      include: {
        job: { select: { jobTitle: true, skills: true } },
        candidate: true,
        interviews: {
          orderBy: { createdAt: 'desc' },
          select: { id: true, date: true, time: true, platform: true, notes: true, status: true, createdAt: true }
        }
      }
    });

    if (!application) {
      return res.status(404).json({ error: 'Candidate not found or access denied' });
    }

    const candidate = {
      ...application,
      candidateName: application.candidate.candidateName,
      gmailId: application.candidate.gmailId,
      phoneNo: application.candidate.phoneNo,
      githubUsername: application.candidate.githubUsername,
      candidate: undefined,
      // storedQuestions is internal — never expose correct answers to HR either
      storedQuestions: undefined,
    };

    res.status(200).json({ candidate });
  } catch (error) {
    console.error('[interviewController:getUnlockedCandidateDetails]', error);
    res.status(500).json({ error: 'Failed to retrieve candidate profile' });
  }
};

module.exports = { submitAssessment, getLiveDashboard, getUnlockedCandidateDetails };
