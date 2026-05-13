const { OpenAI } = require('openai');

const openai = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.GEMINI_API_KEY,
  defaultHeaders: {
    'HTTP-Referer': 'http://localhost:3000', // Required by OpenRouter
    'X-Title': 'Project Antigravity', // Required by OpenRouter
  }
});

const MODEL_NAME = 'google/gemini-2.5-flash';

function cleanJsonResponse(text) {
  let cleaned = text.trim();
  if (cleaned.startsWith('```json')) cleaned = cleaned.substring(7);
  else if (cleaned.startsWith('```')) cleaned = cleaned.substring(3);
  if (cleaned.endsWith('```')) cleaned = cleaned.substring(0, cleaned.length - 3);
  return cleaned.trim();
}

/**
 * Extract concepts from document text
 * Returns structured topics and concepts
 */
async function extractConcepts(text, difficulty = 'medium') {
  const difficultyGuide = {
    easy: 'Use simple language, include analogies, explain like teaching a beginner.',
    medium: 'Use clear academic language, balanced detail.',
    hard: 'Use precise technical language, include edge cases and nuances.'
  };

  const prompt = `You are an expert educational content designer. Analyze the following text and extract structured learning content.

DIFFICULTY LEVEL: ${difficulty}
STYLE GUIDE: ${difficultyGuide[difficulty] || difficultyGuide.medium}

TEXT TO ANALYZE:
"""
${text}
"""

Extract the content into a structured format. Return a JSON object with this EXACT schema:
{
  "topics": [
    {
      "title": "Topic Title",
      "description": "Brief topic description",
      "order": 1,
      "concepts": [
        {
          "title": "Concept Title",
          "content": "Clear, concise explanation of this ONE atomic concept (2-4 sentences max)",
          "difficulty": 5,
          "simplifications": {
            "easy": "Beginner-friendly explanation with analogy",
            "medium": "Standard clear explanation",
            "hard": "Advanced explanation with technical depth"
          },
          "order": 1
        }
      ]
    }
  ]
}

RULES:
- Each concept must be ONE atomic idea (one thing to learn)
- Concepts should be ordered pedagogically (build on each other)
- Difficulty is 1-10 scale (1=trivial, 10=expert)
- Generate 1-3 concepts per topic
- Generate 1-2 topics depending on content breadth
- All simplifications must be accurate to the source material
- Do NOT hallucinate or add information not in the source text`;

  try {
    const response = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.7,
      top_p: 0.9,
      max_tokens: 8000,
    });

    let responseText = response.choices[0].message.content;
    responseText = cleanJsonResponse(responseText);
    
    let parsed;
    try {
      parsed = JSON.parse(responseText);
    } catch (parseErr) {
      // If truncated, try to manually close the JSON array/object as a fallback for the MVP
      if (parseErr.message.includes('Unterminated')) {
        console.warn('[AI] JSON Truncated. Attempting emergency repair...');
        try {
          // Extremely basic repair: append closing brackets
          parsed = JSON.parse(responseText + '}]}]}');
        } catch(e) {
          try {
            parsed = JSON.parse(responseText + '"}]}]}');
          } catch(e2) {
             throw new Error('Unrecoverable JSON truncation from AI model.');
          }
        }
      } else {
        throw parseErr;
      }
    }

    if (!parsed.topics || !Array.isArray(parsed.topics)) {
      throw new Error('Invalid response structure: missing topics array');
    }

    return parsed;
  } catch (err) {
    console.error('[AI] Concept extraction failed:', err.message);
    throw new Error(`AI concept extraction failed: ${err.message}`);
  }
}

/**
 * Generate quiz questions for a concept
 */
async function generateQuizQuestions(conceptTitle, conceptContent, count = 2) {
  const prompt = `You are an expert quiz designer. Create ${count} multiple-choice questions to test understanding of this concept.

CONCEPT: ${conceptTitle}
CONTENT: ${conceptContent}

Return a JSON object with this EXACT schema:
{
  "questions": [
    {
      "question": "Clear, specific question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Why the correct answer is right and others are wrong",
      "difficulty": 5
    }
  ]
}

RULES:
- Each question tests understanding, not just recall
- Options should be plausible (no obviously wrong answers)
- correctAnswer is the 0-based index of the correct option
- Difficulty 1-10 scale
- Explanation should be educational`;

  try {
    const response = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.7,
      top_p: 0.9,
      max_tokens: 8000,
    });

    let responseText = response.choices[0].message.content;
    responseText = cleanJsonResponse(responseText);
    let parsed;
    try {
      parsed = JSON.parse(responseText);
    } catch (parseErr) {
      if (parseErr.message.includes('Unterminated')) {
        try { parsed = JSON.parse(responseText + '}]}'); }
        catch(e) { throw new Error('Unrecoverable JSON truncation in quiz generation.'); }
      } else { throw parseErr; }
    }

    if (!parsed.questions || !Array.isArray(parsed.questions)) {
      throw new Error('Invalid response: missing questions array');
    }

    return parsed.questions;
  } catch (err) {
    console.error('[AI] Quiz generation failed:', err.message);
    throw new Error(`AI quiz generation failed: ${err.message}`);
  }
}

/**
 * Generate a split-reveal card (Question → Hint → Answer)
 */
async function generateSplitReveal(conceptTitle, conceptContent) {
  const prompt = `Create a split-reveal learning card for this concept. The card has 3 stages:
1. A thought-provoking QUESTION that makes the learner think
2. A HINT that nudges toward the answer without giving it away
3. The full ANSWER

CONCEPT: ${conceptTitle}
CONTENT: ${conceptContent}

Return a JSON object with this EXACT schema:
{
  "question": "Engaging question about the concept",
  "hint": "A nudge toward the answer",
  "answer": "Clear, complete answer"
}`;

  try {
    const response = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.7,
      top_p: 0.9,
      max_tokens: 8000,
    });

    let responseText = response.choices[0].message.content;
    responseText = cleanJsonResponse(responseText);
    try {
      return JSON.parse(responseText);
    } catch (parseErr) {
      if (parseErr.message.includes('Unterminated')) {
        try { return JSON.parse(responseText + '"}'); }
        catch(e) { throw new Error('Unrecoverable JSON truncation in split-reveal generation.'); }
      } else { throw parseErr; }
    }
  } catch (err) {
    console.error('[AI] Split-reveal generation failed:', err.message);
    throw new Error(`AI split-reveal generation failed: ${err.message}`);
  }
}

module.exports = { extractConcepts, generateQuizQuestions, generateSplitReveal };
