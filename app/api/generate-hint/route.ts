import { generateText } from 'ai'
import { createGroq } from '@ai-sdk/groq'

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { question, correctAnswer, userAttempts, hintLevel, title } = body

    if (!question || !correctAnswer) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const hintPrompt = `You are a Socratic tutor. Generate a progressive hint for a student learning question.

Question: "${question}"
Topic: "${title}"
Correct Answer: "${correctAnswer}"
Hint Level: ${hintLevel} (1 = general, 2 = more specific, 3 = very specific)
Student's Previous Attempts: ${userAttempts.length > 0 ? userAttempts.join(', ') : 'None yet'}

Generate a single, concise hint (1-2 sentences) that:
- Gets progressively more specific with each level
- Guides the student toward the answer without giving it away
- Helps them think about the problem differently
- Encourages the student to justify or revise their last step (if they have attempts)
- Includes a reflective or clarifying question when possible
- Is encouraging and supportive

IMPORTANT: Return ONLY the hint text, nothing else. No "Hint:" prefix, no extra explanation.`

    const { text: hint } = await generateText({
      model: groq('llama-3.3-70b-versatile'),
      prompt: hintPrompt,
      temperature: 0.8,
      maxOutputTokens: 100,
    })

    return new Response(JSON.stringify({ hint: hint.trim() }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('[v0] Hint generation error:', error)
    return new Response(JSON.stringify({ error: 'Failed to generate hint' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
