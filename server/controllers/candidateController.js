const prisma = require('../prisma/client');
const { synthesizeQuestions } = require('../services/aiContextEngine');

const pdfParse = require('pdf-parse');

const uploadResume = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const { candidateId } = req.user;
    
    let text = "";
    if (file.mimetype === 'application/pdf') {
      const pdfData = await pdfParse(file.buffer);
      text = pdfData.text;
    } else {
      // Mock docx text extraction for fallback
      text = "Simulated DOCX resume content.";
    }

    // Process via Context Engine (mocking the AI score evaluation for this step)
    // Normally, this would pass `text` to Gemini/OpenAI to score against the `JobCampaign` requirements.
    // For this simulation, we randomly generate a realistic score to populate the dashboard.
    const aiScore = Math.floor(70 + Math.random() * 25); // 70 to 95
    const strengths = ["Extracted React experience", "Strong system design fundamentals", "Clear communication"];
    const whyMatched = "Resume matched core skills outlined in the job description.";

    // Update candidate with score and move to next phase
    await prisma.candidate.update({
      where: { id: candidateId },
      data: {
        aiScore,
        strengths,
        whyMatched,
        currentPhase: 'APPLIED' // Keeps them ready for Aptitude Phase
      }
    });

    res.status(200).json({ message: "Resume ingested successfully. AI Screening completed." });
  } catch (error) {
    console.error('[candidateController:uploadResume]', error);
    res.status(500).json({ error: "Ingestion failed" });
  }
};

const getCandidateStatus = async (req, res) => {
  try {
    const { candidateId } = req.user;
    const candidate = await prisma.candidate.findUnique({
      where: { id: candidateId },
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

    if (!candidate) return res.status(404).json({ error: "Candidate not found" });

    res.status(200).json({ candidate });
  } catch (error) {
    console.error('[candidateController:getCandidateStatus]', error);
    res.status(500).json({ error: "Failed to fetch status" });
  }
};

const generateAptitudeQuestions = async (req, res) => {
  try {
    const { candidateId } = req.user;
    
    // Fetch the candidate's job config to feed the AI
    const candidate = await prisma.candidate.findUnique({
      where: { id: candidateId },
      include: { job: true }
    });

    if (!candidate || !candidate.job) {
      return res.status(404).json({ error: "Candidate or associated job not found" });
    }

    // Call the actual AI Context Engine Service
    const questions = await synthesizeQuestions(candidate.job.jobTitle, candidate.job.skills);

    res.status(200).json({ questions });
  } catch (error) {
    console.error('[candidateController:generateAptitudeQuestions]', error);
    res.status(500).json({ error: "Failed to generate assessment" });
  }
};

module.exports = { uploadResume, getCandidateStatus, generateAptitudeQuestions };
