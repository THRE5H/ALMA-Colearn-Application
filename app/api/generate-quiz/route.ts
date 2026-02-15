import { generateText } from 'ai'
import { createGroq } from '@ai-sdk/groq'

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
})

type QuizDifficulty = 'easy' | 'normal' | 'hard'

export async function POST(req: Request) {
  try {
    const { topic, difficulty = 'normal', questionCount = 5, seed } = await req.json()

    if (!topic) {
      return new Response(JSON.stringify({ error: 'Missing topic' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const count = Math.max(1, Math.min(10, Number(questionCount) || 5))
    const diff = (['easy', 'normal', 'hard'].includes(difficulty) ? difficulty : 'normal') as QuizDifficulty

    const difficultyInstructions =
      diff === 'easy'
        ? 'Questions should be beginner-friendly with simple wording and obvious distractors.'
        : diff === 'hard'
          ? 'Questions should be challenging, require multi-step reasoning, and include plausible distractors.'
          : 'Questions should be appropriate for high school level with moderate reasoning.'

    const prompt = `You are a quiz generator for learning through collaboration.

Topic: ${topic}
Difficulty: ${diff}
Number of questions: ${count}
Seed: ${seed ?? 'none'}

${difficultyInstructions}

Return ONLY valid JSON (no markdown, no extra text).
The JSON MUST match this schema exactly:
{
  "topic": string,
  "difficulty": "easy"|"normal"|"hard",
  "questions": [
    {
      "id": string,
      "question": string,
      "options": [string, string, string, string],
      "correctOptionIndex": 0|1|2|3,
      "explanation": string
    }
  ]
}

Rules:
- Provide exactly ${count} questions.
- Each question MUST have exactly 4 options.
- correctOptionIndex MUST be the index of the correct option.
- Explanations must be concise (1-2 sentences) and should encourage collaborative behaviours: briefly state why the correct option is correct, and end with a reflective check-for-understanding question (e.g., "What assumption makes this true?").
- IDs must be unique strings (e.g., "q1", "q2", ...).
- Do not include any other keys.

Return only the JSON object.`

    const { text } = await generateText({
      model: groq('llama-3.3-70b-versatile'),
      prompt,
      temperature: diff === 'easy' ? 0.5 : diff === 'hard' ? 0.85 : 0.7,
      maxOutputTokens: 1200,
    })

    let quizData: any = null
    try {
      quizData = JSON.parse(text)
    } catch (e) {
      const start = text.indexOf('{')
      const end = text.lastIndexOf('}')
      if (start !== -1 && end !== -1 && end > start) {
        try {
          quizData = JSON.parse(text.slice(start, end + 1))
        } catch (e2) {
          console.error('Failed to parse JSON from model output:', e2)
        }
      }
    }

    const questionsRaw = Array.isArray(quizData?.questions) ? quizData.questions : []

    const questions = questionsRaw
      .slice(0, count)
      .map((q: any, idx: number) => {
        const opts = Array.isArray(q?.options) ? q.options.map((o: any) => String(o)) : []
        const options = opts.slice(0, 4)
        while (options.length < 4) options.push('')

        let correctOptionIndex = Number(q?.correctOptionIndex)
        if (![0, 1, 2, 3].includes(correctOptionIndex)) correctOptionIndex = 0

        return {
          id: typeof q?.id === 'string' && q.id.trim() ? q.id : `q${idx + 1}`,
          question: typeof q?.question === 'string' ? q.question : '',
          options,
          correctOptionIndex,
          explanation: typeof q?.explanation === 'string' ? q.explanation : '',
        }
      })
      .filter((q: any) => q.question && q.options.every((o: string) => o))

    if (questions.length === 0) {
      return new Response(
        JSON.stringify({
          error: 'Failed to generate quiz questions',
          details: 'Model returned invalid or empty quiz JSON',
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } },
      )
    }

    const quiz = {
      topic: typeof quizData?.topic === 'string' ? quizData.topic : topic,
      difficulty: (quizData?.difficulty === 'easy' || quizData?.difficulty === 'normal' || quizData?.difficulty === 'hard'
        ? quizData.difficulty
        : diff) as QuizDifficulty,
      questions,
    }

    return new Response(JSON.stringify(quiz), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Quiz generation error:', error)
    return new Response(
      JSON.stringify({
        error: 'Failed to generate quiz',
        details: error instanceof Error ? error.message : 'Unknown error',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    )
  }
}
