const prisma = require('../prisma/client');
const { secureTenantFilter } = require('../middleware/tenantIsolation');

const submitAssessment = async (req, res) => {
  try {
    const { candidateId } = req.user;
    const { responsesArray, scorePayload } = req.body;
    const { s_ai, s_apt, c_ai, c_apt } = scorePayload;

    // Mathematical Handshake Logic
    const applicationUnlocked = (s_ai >= c_ai) && (s_apt >= c_apt);

    if (!applicationUnlocked) {
      await prisma.candidate.update({
        where: { id: candidateId },
        data: { currentPhase: 'CLOSED' }
      });
      return res.status(403).json({ status: "Threshold failed. Privacy wall remains locked." });
    }

    const clearedCandidate = await prisma.candidate.update({
      where: { id: candidateId },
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
      candidateId: clearedCandidate.id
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
    
    const unlockedProfiles = await prisma.candidate.findMany({
      where: {
        ...filter,
        currentPhase: 'SCREENING_CLEARED'
      },
      select: {
        id: true,
        candidateName: true,
        gmailId: true,
        phoneNo: true,
        githubUsername: true,
        jobId: true,
        infractionCount: true,
        aiScore: true,
        aptScore: true,
        strengths: true,
        whyMatched: true,
        interviewQuestions: true,
        job: { select: { jobTitle: true } }
      }
    });

    res.status(200).json({ profiles: unlockedProfiles });
  } catch (error) {
    console.error('[interviewController:getLiveDashboard]', error);
    res.status(500).json({ error: "Failed to fetch live dashboard data" });
  }
};

const getUnlockedCandidateDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;

    const filter = { companyId: userId };

    // Ensure candidate is strictly within the HR's tenant and Phase is cleared
    const candidate = await prisma.candidate.findFirst({
      where: {
        id,
        ...filter,
        currentPhase: 'SCREENING_CLEARED'
      },
      include: {
        job: { select: { jobTitle: true } }
      }
    });

    if (!candidate) {
      return res.status(404).json({ error: "Candidate not found or still protected behind Privacy Wall" });
    }

    res.status(200).json({ candidate });
  } catch (error) {
    console.error('[interviewController:getUnlockedCandidateDetails]', error);
    res.status(500).json({ error: "Failed to retrieve full candidate profile" });
  }
};

module.exports = { submitAssessment, getLiveDashboard, getUnlockedCandidateDetails };
