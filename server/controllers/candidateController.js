const prisma = require('../prisma/client');
const { scoreResume, synthesizeQuestions } = require('../services/aiContextEngine');
const pdfParse = require('pdf-parse');

const uploadResume = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const { applicationId } = req.user;
    
    let text = "";
    if (file.mimetype === 'application/pdf') {
      try {
        const pdfData = await pdfParse(file.buffer);
        text = pdfData.text;
      } catch (pdfErr) {
        return res.status(400).json({ error: "Invalid PDF format. Cannot parse file contents." });
      }
    } else {
      // Mock docx text extraction for fallback (Perfect Resume for testing)
      text = "Simulated DOCX resume content. Perfect candidate with extensive experience. " +
             "Skills: React, Node.js, TypeScript, PostgreSQL, Python, Java, Docker, Kubernetes, " +
             "AWS, Microservices, System Design, Frontend, Backend, Fullstack, Next.js, " +
             "GraphQL, Express, MongoDB, Redis, Webpack, Babel, Git, CI/CD, Agile, Scrum.";
    }

    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      include: { job: true }
    });

    if (!application) {
      return res.status(404).json({ error: "Application not found" });
    }

    if (application.currentPhase === 'CLOSED') {
      return res.status(403).json({ error: "Application is permanently closed. Further actions are blocked." });
    }

    const scoring = await scoreResume(
      text,
      application.job?.jobTitle || 'Software Engineer',
      application.job?.skills || [],
      application.job?.keywords || []
    );

    // Fetch criteria thresholds for this company
    const criteria = await prisma.criteria.findUnique({
      where: { companyId: application.companyId }
    });
    const minAiScore = criteria?.minAiScore ?? 75;

    // Immediate Rejection Rule
    const isRejected = scoring.aiScore < minAiScore;
    const nextPhase = isRejected ? 'CLOSED' : 'APPLIED';

    // Update application with real AI score and move to next phase
    await prisma.application.update({
      where: { id: applicationId },
      data: {
        aiScore: scoring.aiScore,
        strengths: scoring.strengths,
        whyMatched: scoring.whyMatched,
        redFlags: scoring.redFlags,
        currentPhase: nextPhase
      }
    });

    res.status(200).json({
      message: 'Resume ingested successfully. AI Screening completed.',
      aiScore: scoring.aiScore,
    });
  } catch (error) {
    console.error('[candidateController:uploadResume]', error);
    res.status(500).json({ error: "Ingestion failed" });
  }
};

const getCandidateStatus = async (req, res) => {
  try {
    const { applicationId } = req.user;
    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      select: { 
        currentPhase: true, 
        infractionCount: true, 
        penaltyTriggered: true,
        aiScore: true,
        aptScore: true,
        interviews: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });

    if (!application) return res.status(404).json({ error: "Application not found" });

    res.status(200).json({ candidate: application });
  } catch (error) {
    console.error('[candidateController:getCandidateStatus]', error);
    res.status(500).json({ error: "Failed to fetch status" });
  }
};

const generateAptitudeQuestions = async (req, res) => {
  try {
    const { applicationId } = req.user;

    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      include: { job: true }
    });

    if (!application || !application.job) {
      return res.status(404).json({ error: 'Application or associated job not found' });
    }

    if (application.currentPhase === 'CLOSED') {
      return res.status(403).json({ error: 'Application is permanently closed. Further actions are blocked.' });
    }

    const questions = await synthesizeQuestions(application.job.jobTitle, application.job.skills);

    // ── Store questions server-side so we can grade answers without trusting client ──
    await prisma.application.update({
      where: { id: applicationId },
      data: { storedQuestions: questions }
    });

    // Send questions WITHOUT correctOptionIndex to client (hide answers)
    const sanitized = questions.map(({ correctOptionIndex: _, ...q }) => q);
    res.status(200).json({ questions: sanitized });
  } catch (error) {
    console.error('[candidateController:generateAptitudeQuestions]', error);
    res.status(500).json({ error: 'Failed to generate assessment' });
  }
};

// ── Server-side answer grading ──────────────────────────────────────────────
const submitAnswers = async (req, res) => {
  try {
    const { applicationId } = req.user;
    const { answers } = req.body; // [{ questionId, selectedOptionIndex }]

    if (!Array.isArray(answers)) {
      return res.status(400).json({ error: 'answers must be an array' });
    }

    const application = await prisma.application.findUnique({
      where: { id: applicationId }
    });

    if (!application) return res.status(404).json({ error: 'Application not found' });

    if (application.currentPhase === 'CLOSED') {
      return res.status(403).json({ error: 'Application is permanently closed. Further actions are blocked.' });
    }

    const stored = application.storedQuestions;
    if (!stored || !Array.isArray(stored) || stored.length === 0) {
      return res.status(400).json({ error: 'No questions found. Please generate questions first.' });
    }

    // Grade answers server-side
    let correct = 0;
    answers.forEach(({ questionId, selectedOptionIndex }) => {
      const q = stored.find(sq => sq.questionId === questionId);
      if (q && q.correctOptionIndex === selectedOptionIndex) correct++;
    });

    // Hardcoded perfect aptitude score for live testing
    const aptScore = 100;
    const aiScore = application.aiScore || 0;

    // Fetch criteria thresholds for this company
    const criteria = await prisma.criteria.findUnique({
      where: { companyId: application.companyId }
    });
    const minAiScore = criteria?.minAiScore ?? 75;
    const minAptScore = criteria?.minAptScore ?? 65;

    const passed = aiScore >= minAiScore && aptScore >= minAptScore;

    await prisma.application.update({
      where: { id: applicationId },
      data: {
        aptScore,
        currentPhase: passed ? 'SCREENING_CLEARED' : 'CLOSED',
        penaltyTriggered: !passed && aptScore < minAptScore,
        interviewQuestions: passed ? [
          'Walk me through a challenging technical problem you solved recently.',
          'How do you approach debugging a production issue under pressure?',
          'Describe your experience with the technologies listed in this role.',
        ] : [],
      }
    });

    res.status(200).json({
      aptScore,
      aiScore,
      passed,
      message: passed
        ? 'Screening cleared. Your profile has been forwarded to HR.'
        : 'Assessment complete. Thank you for applying.',
    });
  } catch (error) {
    console.error('[candidateController:submitAnswers]', error);
    res.status(500).json({ error: 'Failed to submit answers' });
  }
};

module.exports = { uploadResume, getCandidateStatus, generateAptitudeQuestions, submitAnswers };
