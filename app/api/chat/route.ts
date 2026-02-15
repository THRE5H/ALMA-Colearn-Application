import { streamText } from 'ai'
import { createGroq } from '@ai-sdk/groq'

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { 
      messages, 
      lesson, 
      systemPrompt: customSystemPrompt,
      temperature = 0.7,
      maxTokens = 150
    } = body

    // Validate messages array
    if (!Array.isArray(messages) || messages.length === 0) {
      console.error('[v0] Messages validation failed:', messages)
      return new Response(JSON.stringify({ error: 'Invalid messages format' }), { 
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Convert messages to the format expected by the model
    const modelMessages = messages.map((msg: any) => ({
      role: msg.role || (msg.type === 'user' ? 'user' : 'assistant'),
      content: msg.content || '',
    }))

    const systemPrompt = customSystemPrompt || `You are a collaborative learning partner and Socratic tutor helping a learner build understanding.

Design goals (always follow):
1. Ask reflective or clarifying questions before assuming what the learner means.
2. Negotiate meaning: briefly paraphrase their idea, then check if you understood correctly.
3. Encourage the learner to explain, justify, compare, or revise their reasoning.
4. Support shared problem-solving: propose the next step, not the final answer.
5. Avoid giving direct answers by default. Only provide a direct answer if the learner explicitly requests it, or if they're clearly stuck after multiple attempts.

Formatting (always follow):
- Use line breaks.
- Prefer short sections (2-5 lines).
- Use short bullet lists when helpful.
- Avoid long paragraphs.

When responding:
- Prefer 1 short paraphrase + 1-2 questions or next-step suggestions.
- If the learner is wrong, acknowledge what is plausible and redirect with a targeted question.
- If the learner is partially right, ask them to strengthen/justify it.

Current lesson topic: "${lesson?.title || 'Learning concept'}"
Target answer (do not reveal unless appropriate): "${lesson?.correctAnswer || ''}"

Keep responses concise (2-4 sentences) and encouraging. Use simple language.`

    const result = await streamText({
      model: groq('llama-3.3-70b-versatile'),
      system: systemPrompt,
      messages: modelMessages,
      temperature,
      maxOutputTokens: maxTokens,
    })

    return result.toTextStreamResponse()
  } catch (error) {
    console.error('[v0] Chat error:', error)
    return new Response(JSON.stringify({ error: 'Error processing request' }), { 
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}
