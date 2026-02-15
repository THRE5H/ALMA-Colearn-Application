import { generateText } from 'ai'
import { createGroq } from '@ai-sdk/groq'

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
})

export async function POST(req: Request) {
  try {
    const { subject, difficulty = 'normal', seed, requestCount } = await req.json()

    if (!subject) {
      return new Response(JSON.stringify({ error: 'Missing subject' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const difficultyInstructions =
      difficulty === 'easy'
        ? 'Make the question accessible for beginners: simpler language, fewer reasoning steps, and clear hints. Keep the correct answer concise and easy to verify.'
        : 'Make the question appropriate for high school level.'

    const prompt = `You are an educational content generator. Produce a single lesson object for the subject: ${subject}.
\nSeed: ${seed ?? 'none'}  RequestCount: ${requestCount ?? '0'}
\n${difficultyInstructions}
\nDeliver ONLY a valid JSON object (no markdown, no extra text) with these fields: topic, title, question, hints (array), correctAnswer, points, seed.
- Fill ` + "title" + ` with a concise, specific concept in ${subject} (5-8 words).
- Write ` + "question" + ` as a Socratic-style prompt that guides students to discover the answer; for 'easy' difficulty keep it short and directly reachable.
- Provide 2-4 progressive ` + "hints" + ` that move from general to specific.
- ` + "correctAnswer" + ` must be a short, verifiable answer.
- ` + "points" + ` should be an integer (e.g., 50-200).
- Include ` + "seed" + ` field echoing the provided seed value so callers can verify uniqueness.
\nImportant: vary wording and content between calls. Avoid repeating prior outputs; make each lesson distinct. Return only the JSON object.`

    const { text } = await generateText({
      model: groq('llama-3.3-70b-versatile'),
      prompt,
      temperature: difficulty === 'easy' ? 0.6 : 0.85,
      maxOutputTokens: 400,
    })

    // Attempt to parse the model response as JSON
    let lessonData: any = null
    try {
      lessonData = JSON.parse(text)
    } catch (e) {
      // If parsing fails, try to extract JSON substring
      const start = text.indexOf('{')
      const end = text.lastIndexOf('}')
      if (start !== -1 && end !== -1 && end > start) {
        try {
          lessonData = JSON.parse(text.slice(start, end + 1))
        } catch (e2) {
          console.error('Failed to parse JSON from model output:', e2)
        }
      }
    }

    // Build lesson object with sensible fallbacks
    const lesson = {
      id: Math.floor(Math.random() * 10000),
      topic: (lessonData?.topic as string) || subject,
      title: (lessonData?.title as string) || `${subject} Basics`,
      question: (lessonData?.question as string) || `What is a core idea in ${subject}?`,
      hints: Array.isArray(lessonData?.hints)
        ? lessonData.hints
        : ['Think about the basic definitions', 'Consider simple examples', 'Relate it to everyday life'],
      correctAnswer: (lessonData?.correctAnswer as string) || 'A concise correct answer about the concept',
      points: typeof lessonData?.points === 'number' ? lessonData.points : 100,
    }

    return new Response(JSON.stringify(lesson), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Lesson generation error:', error)
    return new Response(
      JSON.stringify({
        error: 'Failed to generate lesson',
        details: error instanceof Error ? error.message : 'Unknown error',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    )
  }
}
