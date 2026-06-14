
/**
 * AI Context Engine
 * Connects to OpenAI GPT-4o-mini for:
 *   1. Resume scoring against job requirements
 *   2. Aptitude question synthesis
 */

const AI_API_URL = 'https://api.openai.com/v1/chat/completions';
const AI_MODEL = 'gpt-4o-mini';

// ── Helper: call OpenAI ─────────────────────────────────────────────────────
const callOpenAI = async (messages, temperature = 0.2) => {
  const apiKey = process.env.AI_PROVIDER_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_or_openai_key') return null;

  const response = await fetch(AI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: AI_MODEL,
      messages,
      temperature,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) throw new Error(`OpenAI API error: ${response.status}`);
  const data = await response.json();
  return JSON.parse(data.choices[0].message.content);
};

// ── 1. Resume Scoring ───────────────────────────────────────────────────────
/**
 * Score a resume against job requirements using AI.
 * Returns: { aiScore, strengths, whyMatched, redFlags }
 */
const scoreResume = async (resumeText, jobTitle, skills = [], keywords = []) => {
  try {
    const systemPrompt = `You are an expert technical recruiter AI. You analyze resumes against job requirements and return ONLY valid JSON.`;

    const userPrompt = `Analyze this resume for the role of "${jobTitle}".

Required Skills: ${skills.join(', ')}
Important Keywords: ${keywords.join(', ')}

Resume Text:
"""
${resumeText.slice(0, 4000)}
"""

Return ONLY valid JSON with this exact structure:
{
  "aiScore": <integer 0-100, honest match score>,
  "strengths": [<up to 4 concise strength strings>],
  "whyMatched": "<1-2 sentence summary of why this candidate fits or doesn't fit>",
  "redFlags": [<up to 3 concerns or gaps, empty array if none>]
}`;

    const result = await callOpenAI([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);

    if (result && typeof result.aiScore === 'number') {
      return {
        aiScore: Math.min(100, Math.max(0, Math.round(result.aiScore))),
        strengths: Array.isArray(result.strengths) ? result.strengths.slice(0, 4) : [],
        whyMatched: result.whyMatched || 'Resume processed by AI.',
        redFlags: Array.isArray(result.redFlags) ? result.redFlags.slice(0, 3) : [],
      };
    }
  } catch (error) {
    console.error('[aiContextEngine:scoreResume] AI call failed, using heuristic fallback:', error.message);
  }

  // Heuristic fallback: keyword overlap scoring (better than random)
  return heuristicResumeScore(resumeText, jobTitle, skills, keywords);
};

/**
 * Heuristic scoring when AI is unavailable.
 * Counts how many required skills/keywords appear in resume text.
 */
const heuristicResumeScore = (resumeText, jobTitle, skills, keywords) => {
  const text = resumeText.toLowerCase();
  const allTerms = [...skills, ...keywords].map(t => t.toLowerCase());
  const matched = allTerms.filter(term => text.includes(term));
  const matchRatio = allTerms.length > 0 ? matched.length / allTerms.length : 0.6;
  // Score between 50-90 based on keyword match
  const aiScore = Math.round(50 + matchRatio * 40);
  const strengths = matched.slice(0, 3).map(t => `Demonstrated ${t} experience`);
  if (strengths.length === 0) strengths.push('Resume received and processed');

  console.warn('[aiContextEngine] Using heuristic fallback score. Set AI_PROVIDER_API_KEY for real scoring.');
  return {
    aiScore,
    strengths,
    whyMatched: `Keyword analysis matched ${matched.length}/${allTerms.length} required skills.`,
    redFlags: [],
  };
};

// ── 2. Aptitude Question Synthesis ─────────────────────────────────────────
/**
 * Generate role-specific MCQ questions using AI.
 * Returns array of question objects.
 */
const synthesizeQuestions = async (jobTitle, skills) => {
  try {
    const userPrompt = `Generate 10 advanced multiple-choice questions for a ${jobTitle} role focusing on: ${skills.join(', ')}.
Return ONLY valid JSON:
{
  "questions": [
    {
      "questionId": "<unique_string>",
      "questionText": "<scenario-based question>",
      "options": ["<option1>", "<option2>", "<option3>", "<option4>"],
      "correctOptionIndex": <0-3>
    }
  ]
}`;

    const result = await callOpenAI([
      { role: 'system', content: 'You are an expert technical recruiter creating challenging aptitude questions.' },
      { role: 'user', content: userPrompt },
    ]);

    if (result?.questions && Array.isArray(result.questions)) {
      return result.questions;
    }
  } catch (error) {
    console.error('[aiContextEngine:synthesizeQuestions] AI call failed, using fallback:', error.message);
  }

  return getFallbackQuestions();
};

const getFallbackQuestions = () => [
  {
    questionId: 'fallback_1',
    questionText: 'What is the primary purpose of a database index?',
    options: ['To enforce foreign key constraints', 'To speed up data retrieval operations', 'To encrypt sensitive data', 'To automatically backup the database'],
    correctOptionIndex: 1,
  },
  {
    questionId: 'fallback_2',
    questionText: 'Which HTTP status code indicates a resource was successfully created?',
    options: ['200 OK', '201 Created', '204 No Content', '301 Moved Permanently'],
    correctOptionIndex: 1,
  },
  {
    questionId: 'fallback_3',
    questionText: 'In React, what hook would you use to run code after a component renders?',
    options: ['useState', 'useCallback', 'useEffect', 'useReducer'],
    correctOptionIndex: 2,
  },
  {
    questionId: 'fallback_4',
    questionText: 'What does the "S" in SOLID principles stand for?',
    options: ['Scalability', 'Single Responsibility', 'Singleton Pattern', 'State Management'],
    correctOptionIndex: 1,
  },
  {
    questionId: 'fallback_5',
    questionText: 'Which of the following has O(1) average time complexity for lookups?',
    options: ['Array (unsorted)', 'Linked List', 'Hash Map', 'Binary Search Tree'],
    correctOptionIndex: 2,
  },
  {
    questionId: 'fallback_6',
    questionText: 'What is the main advantage of using async/await over raw Promises?',
    options: ['It makes code run faster', 'It enables parallel execution by default', 'It makes asynchronous code read like synchronous code', 'It eliminates the need for error handling'],
    correctOptionIndex: 2,
  },
  {
    questionId: 'fallback_7',
    questionText: 'In REST API design, which HTTP method is idempotent but NOT safe?',
    options: ['GET', 'POST', 'PUT', 'DELETE'],
    correctOptionIndex: 2,
  },
  {
    questionId: 'fallback_8',
    questionText: 'What is the purpose of a JWT (JSON Web Token) signature?',
    options: ['To encrypt the payload data', 'To verify the token has not been tampered with', 'To store user passwords securely', 'To compress the payload for faster transmission'],
    correctOptionIndex: 1,
  },
  {
    questionId: 'fallback_9',
    questionText: 'Which CSS property creates a new stacking context?',
    options: ['display: flex', 'position: relative with z-index', 'margin: auto', 'text-align: center'],
    correctOptionIndex: 1,
  },
  {
    questionId: 'fallback_10',
    questionText: 'In a microservices architecture, what pattern helps manage data consistency across services?',
    options: ['Singleton Pattern', 'SAGA Pattern', 'Factory Pattern', 'Observer Pattern'],
    correctOptionIndex: 1,
  },
];

module.exports = { scoreResume, synthesizeQuestions };

