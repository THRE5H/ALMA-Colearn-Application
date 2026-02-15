'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Send, Lightbulb, Loader2, HelpCircle, MessageCircle } from 'lucide-react'

type LearningMode = 'tutor' | 'ask' | 'discussion'

interface SocraticChatProps {
  lesson: {
    question: string
    hints: string[]
    correctAnswer: string
    points: number
    title: string
  }
  onAnswerSubmitted: (isCorrect: boolean) => void
  isAnswered: boolean
  mode?: LearningMode
}

interface Message {
  type: 'user' | 'tutor' | 'system'
  content: string
}

type AskStage = 'idle' | 'await_direction_choice'

interface AskDirection {
  title: string
  description: string
  steps: string[]
}

export default function SocraticChat({ lesson, onAnswerSubmitted, isAnswered, mode = 'tutor' }: SocraticChatProps) {
  const getInitialMessage = () => {
    if (mode === 'ask') {
      return {
        type: 'tutor' as const,
        content: `Welcome to Ask Mode! I'm here to provide clear, detailed explanations about "${lesson.title}". Ask me anything you'd like to understand about this topic.`,
      }
    } else if (mode === 'discussion') {
      return {
        type: 'tutor' as const,
        content: `Let's have a meaningful discussion about "${lesson.title}". Share your thoughts, and I'll build on your ideas, explore different perspectives, and connect concepts to real-world applications.`,
      }
    } else {
      // Tutor mode
      return {
        type: 'tutor' as const,
        content: lesson.question,
      }
    }
  }

  const [messages, setMessages] = useState<Message[]>([getInitialMessage()])
  const [userInput, setUserInput] = useState('')
  const [currentHintIndex, setCurrentHintIndex] = useState(0)
  const [hintUsed, setHintUsed] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const [askStage, setAskStage] = useState<AskStage>('idle')
  const [askDirections, setAskDirections] = useState<AskDirection[]>([])
  const [askOriginalQuestion, setAskOriginalQuestion] = useState('')

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Reset chat state when the lesson (or mode) changes so we don't show previous messages
  useEffect(() => {
    setMessages([getInitialMessage()])
    setCurrentHintIndex(0)
    setHintUsed(false)
    setIsLoading(false)
    setAskStage('idle')
    setAskDirections([])
    setAskOriginalQuestion('')
  }, [lesson.title, lesson.question, mode])

  const parseJsonFromText = (text: string) => {
    try {
      return JSON.parse(text)
    } catch (e) {
      const start = text.indexOf('{')
      const end = text.lastIndexOf('}')
      if (start !== -1 && end !== -1 && end > start) {
        try {
          return JSON.parse(text.slice(start, end + 1))
        } catch (e2) {
          return null
        }
      }
      return null
    }
  }

  const readStreamToText = async (response: Response) => {
    const reader = response.body?.getReader()
    if (!reader) throw new Error('No response body')

    let responseText = ''
    const decoder = new TextDecoder()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      responseText += decoder.decode(value, { stream: true })
    }
    return responseText
  }

  const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()

  const gradeTutorAnswer = async (userAnswer: string) => {
    const correct = String(lesson.correctAnswer || '').trim()
    const question = String(lesson.question || '').trim()

    // Conservative local fallback: only accept if the user clearly includes the expected answer.
    // This avoids false positives when grading fails.
    const fallbackIsCorrect = correct
      ? normalize(userAnswer).includes(normalize(correct))
      : false

    try {
      const systemPrompt = `You are a strict answer grader.

You will be given a question, a reference correct answer, and the learner's answer.

Return ONLY valid JSON (no markdown, no extra text):
{"isCorrect": boolean}

Rules:
- isCorrect must be true ONLY if the learner's answer is semantically correct.
- If the learner expresses uncertainty (e.g., "I don't know"), isCorrect must be false.
- Be strict: do NOT mark answers correct based on keyword overlap.
- Ignore spelling/grammar issues if meaning is clearly correct.`

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            {
              role: 'user',
              content: `Question: "${question}"
Reference correct answer: "${correct}"
Learner answer: "${userAnswer}"`,
            },
          ],
          lesson,
          systemPrompt,
          temperature: 0,
          maxTokens: 60,
        }),
      })

      if (!response.ok) return { isCorrect: fallbackIsCorrect }
      const raw = (await readStreamToText(response)).trim()
      const parsed = parseJsonFromText(raw)
      const isCorrect = typeof parsed?.isCorrect === 'boolean' ? parsed.isCorrect : fallbackIsCorrect
      return { isCorrect }
    } catch {
      return { isCorrect: fallbackIsCorrect }
    }
  }

  const formatAskDirections = (dirs: AskDirection[]) => {
    const lines = dirs.map((d, idx) => `${idx + 1}) ${d.title}\n- ${d.description}`)
    return `I can help in a few directions. Choose one:\n\n${lines.join('\n\n')}`
  }

  const requestAskDirections = async (userMessage: string) => {
    const systemPrompt = `You are an interactive tutor in ALMA Colearn.

The learner asked: "${userMessage}"
Topic: "${lesson.title}"

Task:
Propose exactly 3 different helpful directions ("plans") the learner could take to understand/solve their question.

Return ONLY valid JSON. No markdown. No extra text.

Schema:
{
  "directions": [
    { "title": string, "description": string, "steps": string[] },
    { "title": string, "description": string, "steps": string[] },
    { "title": string, "description": string, "steps": string[] }
  ]
}

Rules:
- directions must be exactly 3 items.
- title: 3-6 words.
- description: 1 short sentence.
- steps: 3-6 short steps that form a plan.
- Make the 3 directions meaningfully different (e.g., definition-first vs example-first vs compare/contrast vs solve-a-problem).
Return only the JSON object.`

    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: userMessage }],
        lesson,
        systemPrompt,
        temperature: 0.6,
        maxTokens: 420,
      }),
    })

    if (!response.ok) throw new Error('Failed to get directions')
    const raw = (await readStreamToText(response)).trim()
    const parsed = parseJsonFromText(raw)
    const directionsRaw = Array.isArray(parsed?.directions) ? parsed.directions : []

    const directions: AskDirection[] = directionsRaw.slice(0, 3).map((d: any) => ({
      title: String(d?.title || '').trim(),
      description: String(d?.description || '').trim(),
      steps: Array.isArray(d?.steps) ? d.steps.map((s: any) => String(s)).filter(Boolean).slice(0, 6) : [],
    })).filter((d: AskDirection) => d.title && d.description)

    if (directions.length !== 3) throw new Error('Invalid directions payload')
    setAskDirections(directions)
    setAskStage('await_direction_choice')

    setMessages((prev) => [
      ...prev,
      { type: 'tutor', content: formatAskDirections(directions) },
    ])
  }

  const askChooseDirection = async (direction: AskDirection) => {
    if (!askOriginalQuestion.trim()) return

    setAskStage('idle')
    setIsLoading(true)

    setMessages((prev) => [
      ...prev,
      { type: 'user', content: `I choose: ${direction.title}` },
    ])

    try {
      const planText = direction.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')
      const systemPrompt = `You are a helpful university-level tutor.

The learner's original question:
"${askOriginalQuestion}"

Chosen direction (plan): ${direction.title}
Description: ${direction.description}
Steps:\n${planText}

Now respond with exactly this formatting (use blank lines between blocks):
Block 1: a short assumption/paraphrase sentence about what the learner means (1-2 sentences).

Block 2: one helpful example-focused step (1-2 sentences).

Block 3: ` + "summary:" + ` followed by a concise final answer (1 sentence).

Block 4: the standalone question: "What else would you like to ask?"

Rules:
- Keep it concise.
- Use simple language.
- If the question is ambiguous, make one reasonable assumption and state it in Step 1.
- Do not include labels like "Step 1", "Step 2", "Final answer", or "Final question".
- Do not include any other sections.`

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: askOriginalQuestion }],
          lesson,
          systemPrompt,
          temperature: 0.7,
          maxTokens: 320,
        }),
      })

      if (!response.ok) throw new Error('Failed to execute plan')
      const text = (await readStreamToText(response)).trim()

      setMessages((prev) => [
        ...prev,
        { type: 'tutor', content: text || 'I had trouble generating an answer. Can you rephrase your question in one sentence?' },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        { type: 'tutor', content: 'I had trouble generating an answer. Can you rephrase your question in one sentence?' },
      ])
    } finally {
      setIsLoading(false)
      setAskDirections([])
      setAskOriginalQuestion('')
    }
  }

  const handleSendMessage = async () => {
    if (!userInput.trim() || isLoading) return

    const userMessage = userInput
    setUserInput('')
    setIsLoading(true)

    // Add user message
    const newMessages = [
      ...messages,
      { type: 'user' as const, content: userMessage },
    ]
    setMessages(newMessages)

    try {
      // ===== TUTOR MODE: Answer Checking + Socratic Guidance =====
      if (mode === 'tutor') {
        const verdict = await gradeTutorAnswer(userMessage)
        if (verdict.isCorrect) {
          setMessages(prev => [
            ...prev,
            {
              type: 'tutor',
              content: `🎉 Excellent! That's correct! The answer is: "${lesson.correctAnswer}". You earned ${lesson.points} points!`,
            },
          ])
          onAnswerSubmitted(true)
          setIsLoading(false)
          return
        }

        // Wrong answer - provide Socratic guidance (NOT direct answer)
        const systemPrompt = `You are a collaborative Socratic tutor. A student gave this answer: "${userMessage}"

The correct answer they should find is: "${lesson.correctAnswer}"

DO NOT give away the answer. Instead:
1. Briefly paraphrase what you think they meant (1 short sentence) and ask if you understood correctly.
2. Acknowledge what's good about their attempt (if anything).
3. Ask 1 guiding question that redirects their thinking.
4. Encourage them to justify or revise one step of their reasoning.
5. Be encouraging. Don't be too easy, but don't be too hard either.

Format rules:
- Use line breaks.
- No long paragraphs.
- Prefer short sentences.

Your response should be 2-3 short lines maximum. Use simple language.`

        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: newMessages.map(m => ({
              role: m.type === 'user' ? 'user' : 'assistant',
              content: m.content,
            })),
            lesson,
            systemPrompt,
            temperature: 0.7,
            maxTokens: 120,
          }),
        })

        if (!response.ok) throw new Error('Failed to get response')

        const reader = response.body?.getReader()
        if (!reader) throw new Error('No response body')

        let response_text = ''
        const decoder = new TextDecoder()

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          response_text += decoder.decode(value, { stream: true })
        }

        setMessages(prev => [
          ...prev,
          {
            type: 'tutor',
            content: response_text || 'Think about what we discussed. What key concept might you be missing?',
          },
        ])
      }
      
      // ===== ASK MODE: Direct Explanations with Examples =====
      else if (mode === 'ask') {
        setAskOriginalQuestion(userMessage)
        await requestAskDirections(userMessage)
      }
      
      // ===== DISCUSSION MODE: Creative Back-and-Forth =====
      else if (mode === 'discussion') {
        const systemPrompt = `You are an intellectually engaging, collaborative mentor discussing "${lesson.title}".

The student just said: "${userMessage}"

Respond in this structured, non-compact format (use line breaks; no long paragraphs):

1) Your take (1-2 lines)
- Paraphrase their point and check if you understood.

2) Reflect (1 line)
- Ask ONE reflective question that surfaces an assumption/definition.

3) Build (2-4 lines)
- Add ONE helpful idea or connection.

4) Push gently (1-2 lines)
- Offer ONE alternative angle or devil's-advocate prompt.

Rules:
- Keep it conversational, but structured.
- Prefer questions and shared exploration over lecturing.
- Avoid quizzing; do not force a predetermined answer.
- Keep it short.`

        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: newMessages.map(m => ({
              role: m.type === 'user' ? 'user' : 'assistant',
              content: m.content,
            })),
            lesson,
            systemPrompt,
            temperature: 0.8,
            maxTokens: 200,
          }),
        })

        if (!response.ok) throw new Error('Failed to get response')

        const reader = response.body?.getReader()
        if (!reader) throw new Error('No response body')

        let response_text = ''
        const decoder = new TextDecoder()

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          response_text += decoder.decode(value, { stream: true })
        }

        setMessages(prev => [
          ...prev,
          {
            type: 'tutor',
            content: response_text || 'That\'s a fascinating perspective! Tell me more about that.',
          },
        ])
      }
    } catch (error) {
      console.error('Chat error:', error)
      if (mode === 'tutor') {
        setMessages(prev => [
          ...prev,
          {
            type: 'system',
            content: '💡 Hint: ' + (currentHintIndex < lesson.hints.length 
              ? lesson.hints[currentHintIndex]
              : 'Try reviewing the key concepts we\'ve covered.'),
          },
        ])
        if (currentHintIndex < lesson.hints.length) {
          setCurrentHintIndex(currentHintIndex + 1)
        }
      } else {
        setMessages(prev => [
          ...prev,
          {
            type: 'tutor',
            content: 'I apologize, I\'m having trouble responding. Please try again.',
          },
        ])
      }
    } finally {
      setIsLoading(false)
      setHintUsed(false)
    }
  }

  const handleRequestHint = async () => {
    if (hintUsed || isAnswered || isLoading) return

    setIsLoading(true)
    try {
      // Generate a dynamic hint using AI
      const response = await fetch('/api/generate-hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: lesson.question,
          correctAnswer: lesson.correctAnswer,
          userAttempts: messages.filter(m => m.type === 'user').map(m => m.content),
          hintLevel: currentHintIndex + 1,
          title: lesson.title,
        }),
      })

      if (!response.ok) throw new Error('Failed to generate hint')

      const { hint } = await response.json()

      setMessages([
        ...messages,
        {
          type: 'system',
          content: `💡 Hint: ${hint}`,
        },
      ])
      setCurrentHintIndex(currentHintIndex + 1)
      setHintUsed(true)
    } catch (error) {
      console.error('Hint generation error:', error)
      // Fallback to default hint message
      setMessages([
        ...messages,
        {
          type: 'system',
          content: '💡 Hint: Think about the key concepts related to this question. What patterns or relationships do you notice?',
        },
      ])
      setCurrentHintIndex(currentHintIndex + 1)
      setHintUsed(true)
    } finally {
      setIsLoading(false)
    }
  }

  // Get mode-specific styling and info
  const getModeInfo = () => {
    switch (mode) {
      case 'ask':
        return {
          icon: '❓',
          title: 'Ask Mode',
          subtitle: 'You ask, I explain thoroughly',
          borderColor: 'border-blue-300',
          bgColor: 'bg-blue-50 dark:bg-blue-950/20',
          headerColor: 'bg-blue-100 dark:bg-blue-900/40',
          aiMessageColor: 'bg-blue-200 dark:bg-blue-900',
          badge: '🤔 Expert Mode',
        }
      case 'discussion':
        return {
          icon: '💬',
          title: 'Discussion Mode',
          subtitle: 'Explore ideas together',
          borderColor: 'border-purple-300',
          bgColor: 'bg-purple-50 dark:bg-purple-950/20',
          headerColor: 'bg-purple-100 dark:bg-purple-900/40',
          aiMessageColor: 'bg-purple-200 dark:bg-purple-900',
          badge: '🗣️ Conversation',
        }
      default: // tutor
        return {
          icon: '🎓',
          title: 'Tutor Mode',
          subtitle: 'I ask, you discover the answer',
          borderColor: 'border-primary/30',
          bgColor: 'bg-white dark:bg-card',
          headerColor: 'bg-primary/10 dark:bg-primary/20',
          aiMessageColor: 'bg-gray-100 dark:bg-muted',
          badge: '📚 Guided Learning',
        }
    }
  }

  const modeInfo = getModeInfo()

  return (
    <div className="space-y-4">
      {/* Mode Header Card */}
      <div className={`${modeInfo.headerColor} border-l-4 ${modeInfo.borderColor} rounded-lg p-4 animate-slideUp`}>
        <div className="flex items-center gap-3 justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{modeInfo.icon}</span>
            <div>
              <h3 className="font-bold text-foreground text-sm sm:text-base">{modeInfo.title}</h3>
              <p className="text-xs text-muted-foreground">{modeInfo.subtitle}</p>
            </div>
          </div>
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
            mode === 'ask' ? 'bg-blue-200 text-blue-800 dark:bg-blue-800 dark:text-blue-200' :
            mode === 'discussion' ? 'bg-purple-200 text-purple-800 dark:bg-purple-800 dark:text-purple-200' :
            'bg-primary/20 text-primary'
          }`}>
            {modeInfo.badge}
          </span>
        </div>
      </div>

      {/* Chat Container */}
      <div className={`${modeInfo.bgColor} rounded-xl sm:rounded-2xl border-2 ${modeInfo.borderColor} h-80 sm:h-96 flex flex-col overflow-hidden animate-scaleIn`}>
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-3 sm:space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'} animate-slideUp`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-3 sm:px-4 py-2 sm:py-3 rounded-lg sm:rounded-2xl text-sm sm:text-base ${
                  msg.type === 'user'
                    ? 'bg-primary text-white rounded-br-none'
                    : msg.type === 'system'
                      ? 'bg-yellow-100 text-yellow-900 border-2 border-yellow-300 dark:bg-yellow-900/40 dark:text-yellow-100'
                      : `${modeInfo.aiMessageColor} text-foreground rounded-bl-none dark:text-foreground`
                }`}
              >
                <div className="text-xs sm:text-sm leading-relaxed whitespace-pre-line">{msg.content}</div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start animate-slideUp">
              <div className={`${modeInfo.aiMessageColor} px-3 sm:px-4 py-2 sm:py-3 rounded-lg sm:rounded-2xl rounded-bl-none flex items-center gap-2`}>
                <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" />
                <p className="text-xs sm:text-sm text-muted-foreground">Thinking...</p>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        {(!isAnswered || mode !== 'tutor') && (
          <div className={`border-t-2 ${modeInfo.borderColor} p-3 sm:p-4 space-y-2 sm:space-y-3 bg-opacity-50`}>
            {mode === 'ask' && askStage === 'await_direction_choice' ? (
              <div className="flex flex-wrap gap-2">
                {askDirections.map((d) => (
                  <Button
                    key={d.title}
                    onClick={() => void askChooseDirection(d)}
                    disabled={isLoading}
                    className="bg-primary hover:bg-primary/90 text-white"
                  >
                    {d.title}
                  </Button>
                ))}
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') handleSendMessage()
                  }}
                  placeholder={
                    mode === 'ask' ? 'Ask anything about this topic...' :
                    mode === 'discussion' ? 'Share your thoughts or ideas...' :
                    'Your answer...'
                  }
                  disabled={isLoading || (mode === 'tutor' && isAnswered)}
                  className="flex-1 px-3 sm:px-4 py-2 border-2 border-primary/20 rounded-full focus:outline-none focus:border-primary transition-colors text-sm disabled:opacity-50"
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={!userInput.trim() || isLoading || (mode === 'tutor' && isAnswered)}
                  className="bg-primary hover:bg-primary/90 text-white rounded-full px-3 sm:px-6 transition-all duration-200"
                >
                  <Send className="w-4 h-4 sm:w-5 sm:h-5" />
                </Button>
              </div>
            )}

            {mode === 'tutor' && (
              <Button
                onClick={handleRequestHint}
                disabled={hintUsed || isLoading}
                variant="outline"
                className="w-full gap-2 text-xs sm:text-sm transition-all duration-200 bg-transparent"
              >
                <Lightbulb className="w-3 h-3 sm:w-4 sm:h-4" />
                Get a Hint
              </Button>
            )}
          </div>
        )}

        {isAnswered && mode === 'tutor' && (
          <div className="border-t-2 border-green-300 p-3 sm:p-4 bg-green-50 dark:bg-green-950/30 text-center animate-slideUp">
            <p className="font-semibold text-green-700 dark:text-green-400 text-sm sm:text-base">✅ Correct! Ready for the next lesson?</p>
          </div>
        )}
      </div>

      {/* Stats - Mode-Specific */}
      <div className={`grid gap-2 sm:gap-4 text-center text-xs sm:text-sm animate-slideUp ${
        mode === 'tutor' ? 'grid-cols-3' : 'grid-cols-2'
      }`}>
        {mode === 'tutor' && (
          <div className="bg-white dark:bg-card rounded-lg border-2 border-primary/20 p-2 sm:p-3 hover:border-primary/30 transition-colors">
            <p className="text-muted-foreground">Hints Available</p>
            <p className="text-lg sm:text-xl font-bold text-primary mt-1">
              {Math.max(0, lesson.hints.length - currentHintIndex)}
            </p>
          </div>
        )}
        {mode === 'ask' && (
          <div className="bg-blue-100 dark:bg-blue-900/30 rounded-lg border-2 border-blue-300 p-2 sm:p-3">
            <p className="text-blue-700 dark:text-blue-300">Learning Style</p>
            <p className="text-lg sm:text-xl font-bold text-blue-600 dark:text-blue-400 mt-1">Questions ❓</p>
          </div>
        )}
        {mode === 'discussion' && (
          <div className="bg-purple-100 dark:bg-purple-900/30 rounded-lg border-2 border-purple-300 p-2 sm:p-3">
            <p className="text-purple-700 dark:text-purple-300">Learning Style</p>
            <p className="text-lg sm:text-xl font-bold text-purple-600 dark:text-purple-400 mt-1">Dialogue 💬</p>
          </div>
        )}
        <div className="bg-white dark:bg-card rounded-lg border-2 border-secondary/20 p-2 sm:p-3 hover:border-secondary/30 transition-colors">
          <p className="text-muted-foreground">Your Messages</p>
          <p className="text-lg sm:text-xl font-bold text-secondary mt-1">
            {messages.filter(m => m.type === 'user').length}
          </p>
        </div>
        <div className="bg-white dark:bg-card rounded-lg border-2 border-accent/20 p-2 sm:p-3 hover:border-accent/30 transition-colors">
          <p className="text-muted-foreground">{mode === 'tutor' ? 'Points' : 'Depth'}</p>
          <p className="text-lg sm:text-xl font-bold text-accent mt-1">
            {mode === 'tutor' ? lesson.points : mode === 'ask' ? '📚' : '🔍'}
          </p>
        </div>
      </div>
    </div>
  )
}
