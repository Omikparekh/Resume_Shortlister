

/**
 * AI Context Engine - Prompting Gemini for role-specific questions
 */
const synthesizeQuestions = async (jobTitle, skills) => {
  try {
    const apiKey = process.env.AI_PROVIDER_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_or_openai_key') {
      console.warn('[AI Engine] API Key missing. Returning fallback static questions.');
      return getFallbackQuestions();
    }

    const prompt = `Generate 4 advanced multiple-choice questions for a ${jobTitle} role focusing on these skills: ${skills.join(', ')}. 
    You MUST return ONLY valid JSON adhering to this exact schema:
    {
      "questions": [
        {
          "questionId": "unique_string",
          "questionText": "scenario description",
          "options": ["string1", "string2", "string3", "string4"],
          "correctOptionIndex": 0
        }
      ]
    }`;

    const response = await fetch(`https://api.openai.com/v1/chat/completions`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are an expert technical recruiter." },
          { role: "user", content: prompt }
        ],
        temperature: 0.3,
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      throw new Error(`AI Provider API responded with status ${response.status}`);
    }

    const data = await response.json();
    const parsedData = JSON.parse(data.choices[0].message.content);
    return parsedData.questions;

  } catch (error) {
    console.error('[aiContextEngine:synthesizeQuestions]', error);
    return getFallbackQuestions(); // Graceful degradation
  }
};

const getFallbackQuestions = () => {
  return [
    {
      questionId: "fallback_1",
      questionText: "What is the primary purpose of a database index?",
      options: [
        "To enforce foreign key constraints",
        "To speed up data retrieval operations",
        "To encrypt sensitive data",
        "To automatically backup the database"
      ],
      correctOptionIndex: 1
    }
  ];
};

module.exports = { synthesizeQuestions };
