'use client'

import { useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type QuizDifficulty = 'easy' | 'normal' | 'hard'

interface QuizQuestion {
  id: string
  question: string
  options: string[]
  correctOptionIndex: number
  explanation: string
}

interface QuizPayload {
  topic: string
  difficulty: QuizDifficulty
  questions: QuizQuestion[]
}

interface QuizAnswerRecord {
  questionId: string
  chosenOptionIndex: number
  correctOptionIndex: number
  isCorrect: boolean
}

type JustificationVerdict = 'good' | 'partial' | 'bad'

interface JustificationRecord {
  questionId: string
  text: string
  verdict: JustificationVerdict
  feedback: string
}

interface ReflectionMessage {
  role: 'user' | 'assistant'
  content: string
}

interface QuizInterfaceProps {
  topic: string
  playerData: {
    points: number
  }
  updatePlayerData: (updates: any) => void
}

export default function QuizInterface({ topic, playerData, updatePlayerData }: QuizInterfaceProps) {
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('normal')
  const [questionCount, setQuestionCount] = useState<number>(5)

  const [quiz, setQuiz] = useState<QuizPayload | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState<string>('')
  const [submitted, setSubmitted] = useState(false)
  const [correctCount, setCorrectCount] = useState(0)
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([])
  const [pointsAwarded, setPointsAwarded] = useState(false)

  const [hintsByQuestionId, setHintsByQuestionId] = useState<Record<string, string>>({})
  const [hintLevelByQuestionId, setHintLevelByQuestionId] = useState<Record<string, number>>({})
  const [isHintLoading, setIsHintLoading] = useState(false)

  const [incorrectFeedbackByQuestionId, setIncorrectFeedbackByQuestionId] = useState<Record<string, string>>({})
  const [isIncorrectFeedbackLoading, setIsIncorrectFeedbackLoading] = useState(false)

  const [justificationInput, setJustificationInput] = useState('')
  const [justifications, setJustifications] = useState<JustificationRecord[]>([])
  const [pointsByQuestionId, setPointsByQuestionId] = useState<Record<string, number>>({})
  const [isJustificationLoading, setIsJustificationLoading] = useState(false)

  const [reflectionMessages, setReflectionMessages] = useState<ReflectionMessage[]>([])
  const [reflectionInput, setReflectionInput] = useState('')
  const [isReflectionLoading, setIsReflectionLoading] = useState(false)
  const reflectionEndRef = useRef<HTMLDivElement>(null)

  const currentQuestion = quiz?.questions?.[currentIndex]

  const canSubmit = !!currentQuestion && selectedOption !== '' && !submitted

  const pointsPerCorrect = useMemo(() => {
    if (difficulty === 'easy') return 40
    if (difficulty === 'hard') return 80
    return 60
  }, [difficulty])

  const resetRunState = () => {
    setCurrentIndex(0)
    setSelectedOption('')
    setSubmitted(false)
    setCorrectCount(0)
    setAnswers([])
    setPointsAwarded(false)
    setHintsByQuestionId({})
    setHintLevelByQuestionId({})
    setIsHintLoading(false)
    setIncorrectFeedbackByQuestionId({})
    setIsIncorrectFeedbackLoading(false)
    setJustificationInput('')
    setJustifications([])
    setPointsByQuestionId({})
    setIsJustificationLoading(false)
    setReflectionMessages([])
    setReflectionInput('')
    setIsReflectionLoading(false)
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

  const tryParseJsonObject = (text: string) => {
    try {
      return JSON.parse(text)
    } catch {
      const start = text.indexOf('{')
      const end = text.lastIndexOf('}')
      if (start !== -1 && end !== -1 && end > start) {
        try {
          return JSON.parse(text.slice(start, end + 1))
        } catch {
          return null
        }
      }
      return null
    }
  }

  const requestHint = async () => {
    if (!quiz || !currentQuestion || isHintLoading) return
    setIsHintLoading(true)

    try {
      const currentHintLevel = (hintLevelByQuestionId[currentQuestion.id] ?? 0) + 1
      const hintLevel = Math.max(1, Math.min(3, currentHintLevel))
      const attempts = answers
        .filter((a) => a.questionId === currentQuestion.id)
        .map((a) => currentQuestion.options[a.chosenOptionIndex])

      const res = await fetch('/api/generate-hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          question: currentQuestion.question,
          correctAnswer: currentQuestion.options[currentQuestion.correctOptionIndex],
          userAttempts: attempts,
          hintLevel,
          title: quiz.topic,
        }),
      })

      if (!res.ok) {
        const maybe = await res.json().catch(() => null)
        throw new Error(maybe?.error || 'Failed to generate hint')
      }

      const data = (await res.json()) as { hint?: string }
      const hint = (data?.hint || '').trim()
      if (hint) {
        setHintsByQuestionId((prev) => ({ ...prev, [currentQuestion.id]: hint }))
        setHintLevelByQuestionId((prev) => ({ ...prev, [currentQuestion.id]: hintLevel }))
      }
    } catch {
      setHintsByQuestionId((prev) => ({
        ...prev,
        [currentQuestion.id]: 'I had trouble generating a hint. Try re-reading the question and eliminating one option first.',
      }))
    } finally {
      setIsHintLoading(false)
    }
  }

  const requestIncorrectFeedback = async (chosenIndex: number) => {
    if (!quiz || !currentQuestion) return
    setIsIncorrectFeedbackLoading(true)

    try {
      const chosen = currentQuestion.options[chosenIndex]
      const correct = currentQuestion.options[currentQuestion.correctOptionIndex]
      const systemPrompt = `You are a collaborative tutor.

Task: The learner answered a multiple-choice question incorrectly. Explain (briefly) why their chosen option is incorrect and why the correct option is correct.

Question: "${currentQuestion.question}"
Options: ${currentQuestion.options.map((o, i) => `${i + 1}) ${o}`).join(' ')}
Learner chose: "${chosen}"
Correct: "${correct}"
Official explanation: "${currentQuestion.explanation}"

Rules:
- Keep it under 90 words.
- Structure:
  1) Why chosen is incorrect (1-2 sentences)
  2) Why correct is correct (1-2 sentences)
  3) One quick check question (1 sentence)
- Be supportive and avoid lecturing.`

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Give feedback on this incorrect answer.' }],
          lesson: { title: quiz.topic, correctAnswer: correct },
          systemPrompt,
          temperature: 0.6,
          maxTokens: 180,
        }),
      })

      if (!response.ok) throw new Error('Failed to get feedback')
      const text = (await readStreamToText(response)).trim()

      setIncorrectFeedbackByQuestionId((prev) => ({
        ...prev,
        [currentQuestion.id]: text || currentQuestion.explanation,
      }))
    } catch {
      setIncorrectFeedbackByQuestionId((prev) => ({
        ...prev,
        [currentQuestion.id]: currentQuestion.explanation,
      }))
    } finally {
      setIsIncorrectFeedbackLoading(false)
    }
  }

  const submitJustification = async () => {
    if (!quiz || !currentQuestion || isJustificationLoading) return
    const text = justificationInput.trim()
    if (!text) return

    setIsJustificationLoading(true)
    try {
      const chosenIndex = Number(selectedOption)
      const chosen = currentQuestion.options[chosenIndex]
      const correct = currentQuestion.options[currentQuestion.correctOptionIndex]

      const systemPrompt = `You are grading a learner's justification for a multiple-choice answer.

Question: "${currentQuestion.question}"
Options: ${currentQuestion.options.map((o, i) => `${i + 1}) ${o}`).join(' ')}
Learner selected: "${chosen}"
Correct option: "${correct}"

Learner justification: "${text}"

Return ONLY valid JSON:
{"verdict":"good"|"partial"|"bad","feedback":string}

Guidance:
- good: justification clearly references the core idea.
- partial: somewhat right but missing key piece.
- bad: does not justify or is unrelated.
- feedback must be 1-2 short sentences, supportive, and suggest what to add.`

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Grade this justification.' }],
          lesson: { title: quiz.topic, correctAnswer: correct },
          systemPrompt,
          temperature: 0.3,
          maxTokens: 140,
        }),
      })

      if (!response.ok) throw new Error('Failed to grade justification')
      const raw = (await readStreamToText(response)).trim()
      const parsed = tryParseJsonObject(raw)

      const verdict = (parsed?.verdict === 'good' || parsed?.verdict === 'partial' || parsed?.verdict === 'bad'
        ? parsed.verdict
        : 'partial') as JustificationVerdict
      const feedback = typeof parsed?.feedback === 'string' ? parsed.feedback : 'Thanks—can you add one key reason why your choice matches the concept?'

      setJustifications((prev) => {
        const next = prev.filter((j) => j.questionId !== currentQuestion.id)
        next.push({ questionId: currentQuestion.id, text, verdict, feedback })
        return next
      })

      const full = verdict === 'good'
      setPointsByQuestionId((prev) => ({
        ...prev,
        [currentQuestion.id]: full ? pointsPerCorrect : Math.floor(pointsPerCorrect / 2),
      }))

      setJustificationInput('')
    } catch {
      setJustifications((prev) => {
        const next = prev.filter((j) => j.questionId !== currentQuestion.id)
        next.push({
          questionId: currentQuestion.id,
          text,
          verdict: 'partial',
          feedback: 'I could not grade that automatically, but I saved it. Add one more concrete reason for full points.',
        })
        return next
      })
      setPointsByQuestionId((prev) => ({
        ...prev,
        [currentQuestion.id]: Math.floor(pointsPerCorrect / 2),
      }))
      setJustificationInput('')
    } finally {
      setIsJustificationLoading(false)
    }
  }

  const generateQuiz = async () => {
    setIsLoading(true)
    setError(null)
    setQuiz(null)
    resetRunState()

    try {
      const res = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          topic,
          difficulty,
          questionCount,
          seed: Date.now(),
        }),
      })

      if (!res.ok) {
        const maybe = await res.json().catch(() => null)
        throw new Error(maybe?.error || 'Failed to generate quiz')
      }

      const payload = (await res.json()) as QuizPayload

      if (!payload?.questions?.length) {
        throw new Error('Quiz generation returned no questions')
      }

      setQuiz(payload)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate quiz')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = () => {
    if (!currentQuestion) return

    const chosenIndex = Number(selectedOption)
    const isCorrect = chosenIndex === currentQuestion.correctOptionIndex

    setAnswers((prev) => [
      ...prev,
      {
        questionId: currentQuestion.id,
        chosenOptionIndex: chosenIndex,
        correctOptionIndex: currentQuestion.correctOptionIndex,
        isCorrect,
      },
    ])

    if (isCorrect) setCorrectCount((c) => c + 1)
    setSubmitted(true)

    if (!isCorrect) {
      void requestIncorrectFeedback(chosenIndex)
      setPointsByQuestionId((prev) => ({ ...prev, [currentQuestion.id]: 0 }))
      return
    }

    // Correct: default to half points until they justify (for full points)
    setPointsByQuestionId((prev) => ({
      ...prev,
      [currentQuestion.id]: Math.floor(pointsPerCorrect / 2),
    }))
  }

  const buildReflectionSystemPrompt = (payload: QuizPayload) => {
    const lines = payload.questions
      .map((q, idx) => {
        const rec = answers.find((a) => a.questionId === q.id)
        const chosen = rec ? q.options[rec.chosenOptionIndex] : '(no answer)'
        const correct = q.options[q.correctOptionIndex]
        return `Q${idx + 1}: ${q.question}\n- Learner chose: ${chosen}\n- Correct: ${correct}\n- Explanation: ${q.explanation}`
      })
      .join('\n\n')

    return `You are a collaborative learning partner conducting a short post-quiz debrief with a learner.

Context:
- Topic: "${payload.topic}"
- Difficulty: ${payload.difficulty}
- Score: ${correctCount}/${payload.questions.length}

Quiz results:
${lines}

Goal: negotiate meaning and improve the learner's collaborative learning behaviour.

Response style (keep it airy and structured, no long paragraphs):
1) Snapshot (1-2 lines): reflect their performance neutrally.
2) One focus (1-2 lines): pick ONE question (prefer a wrong one) and ask them to explain their reasoning.
3) Guide (2-4 lines): ask 1-2 clarifying questions + suggest a next step.
4) Check (1 line): ask one quick check-for-understanding.

Rules:
- Do NOT lecture.
- Prefer questions, reflection, and next steps.
- If they were correct, still ask for reasoning and possible edge cases.
- Keep each assistant turn under ~120 words.`
  }

  const scrollReflectionToBottom = () => {
    reflectionEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const startReflection = async (payload: QuizPayload) => {
    setIsReflectionLoading(true)
    try {
      const systemPrompt = buildReflectionSystemPrompt(payload)

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            {
              role: 'user',
              content: 'I finished the quiz. Can we review my answers together?',
            },
          ],
          lesson: {
            title: payload.topic,
            correctAnswer: '',
          },
          systemPrompt,
          temperature: 0.7,
          maxTokens: 220,
        }),
      })

      if (!response.ok) throw new Error('Failed to start reflection')

      const reader = response.body?.getReader()
      if (!reader) throw new Error('No response body')

      let responseText = ''
      const decoder = new TextDecoder()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        responseText += decoder.decode(value, { stream: true })
      }

      setReflectionMessages([
        { role: 'assistant', content: responseText || 'Let\'s review together. Which question felt most confusing?' },
      ])
      setTimeout(scrollReflectionToBottom, 0)
    } catch (e) {
      setReflectionMessages([
        { role: 'assistant', content: 'I had trouble starting the review. Tell me which question you want to discuss first.' },
      ])
    } finally {
      setIsReflectionLoading(false)
    }
  }

  const sendReflectionMessage = async () => {
    if (!reflectionInput.trim() || !quiz || isReflectionLoading) return

    const userText = reflectionInput
    setReflectionInput('')
    const newMessages: ReflectionMessage[] = [
      ...reflectionMessages,
      { role: 'user', content: userText },
    ]
    setReflectionMessages(newMessages)
    setIsReflectionLoading(true)
    setTimeout(scrollReflectionToBottom, 0)

    try {
      const systemPrompt = buildReflectionSystemPrompt(quiz)

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages,
          lesson: {
            title: quiz.topic,
            correctAnswer: '',
          },
          systemPrompt,
          temperature: 0.7,
          maxTokens: 220,
        }),
      })

      if (!response.ok) throw new Error('Failed to get reflection response')

      const reader = response.body?.getReader()
      if (!reader) throw new Error('No response body')

      let responseText = ''
      const decoder = new TextDecoder()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        responseText += decoder.decode(value, { stream: true })
      }

      setReflectionMessages((prev) => [
        ...prev,
        { role: 'assistant', content: responseText || 'Can you say more about your reasoning?' },
      ])
      setTimeout(scrollReflectionToBottom, 0)
    } catch (e) {
      setReflectionMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'I had trouble responding. Can you restate your reasoning in one sentence?' },
      ])
      setTimeout(scrollReflectionToBottom, 0)
    } finally {
      setIsReflectionLoading(false)
    }
  }

  const handleNext = () => {
    if (!quiz) return

    const isLast = currentIndex >= quiz.questions.length - 1
    if (isLast) {
      const earnedPoints = Object.values(pointsByQuestionId).reduce((sum, p) => sum + p, 0)
      if (!pointsAwarded) {
        updatePlayerData({
          points: (playerData?.points || 0) + earnedPoints,
        })
        setPointsAwarded(true)
      }

      if (reflectionMessages.length === 0) {
        void startReflection(quiz)
      }
      return
    }

    setCurrentIndex((i) => i + 1)
    setSelectedOption('')
    setSubmitted(false)
    setJustificationInput('')
  }

  const isFinished = !!quiz && currentIndex >= quiz.questions.length - 1 && submitted

  return (
    <div className="bg-white dark:bg-card rounded-xl sm:rounded-2xl border-2 border-primary/20 p-4 sm:p-6 space-y-4 animate-scaleIn">
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="text-3xl sm:text-4xl flex-shrink-0">🧠</div>
        <div className="min-w-0 flex-1">
          <p className="text-xs sm:text-sm font-semibold text-primary">{topic}</p>
          <h2 className="text-lg sm:text-2xl font-bold text-foreground text-balance">Quiz Mode</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">Choose difficulty and number of questions, then take an interactive quiz.</p>
        </div>
      </div>

      {!quiz && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground">Difficulty</p>
            <Select value={difficulty} onValueChange={(v) => setDifficulty(v as QuizDifficulty)}>
              <SelectTrigger>
                <SelectValue placeholder="Select difficulty" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="easy">Easy</SelectItem>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="hard">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground">Questions</p>
            <Select value={String(questionCount)} onValueChange={(v) => setQuestionCount(Number(v))}>
              <SelectTrigger>
                <SelectValue placeholder="# questions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3">3</SelectItem>
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="7">7</SelectItem>
                <SelectItem value="10">10</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-end">
            <Button className="w-full" onClick={generateQuiz} disabled={isLoading}>
              {isLoading ? 'Generating...' : 'Start Quiz'}
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div className="border-2 border-red-300 bg-red-50 dark:bg-red-950/30 rounded-lg p-3">
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      {quiz && currentQuestion && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">
              Question {currentIndex + 1} / {quiz.questions.length}
            </p>
            <p className="text-xs text-muted-foreground">Difficulty: {quiz.difficulty}</p>
          </div>

          <div className="bg-gray-50 dark:bg-muted rounded-xl border-2 border-primary/10 p-4">
            <p className="text-sm sm:text-base font-semibold text-foreground">{currentQuestion.question}</p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <Button
              variant="outline"
              onClick={() => void requestHint()}
              disabled={isHintLoading || submitted}
              className="bg-transparent"
            >
              {isHintLoading ? 'Hint...' : 'Get Hint'}
            </Button>
            {!!hintsByQuestionId[currentQuestion.id] && (
              <p className="text-xs text-muted-foreground flex-1 text-right">Hint level: {hintLevelByQuestionId[currentQuestion.id] ?? 1}/3</p>
            )}
          </div>

          {!!hintsByQuestionId[currentQuestion.id] && (
            <div className="rounded-lg border-2 border-primary/10 bg-white dark:bg-card p-3">
              <p className="text-xs font-semibold text-foreground">Hint</p>
              <div className="text-sm text-muted-foreground mt-1 whitespace-pre-line">
                {hintsByQuestionId[currentQuestion.id]}
              </div>
            </div>
          )}

          <RadioGroup value={selectedOption} onValueChange={setSelectedOption} className="gap-3">
            {currentQuestion.options.map((opt, idx) => {
              const isCorrect = idx === currentQuestion.correctOptionIndex
              const isChosen = selectedOption === String(idx)
              const showCorrect = submitted && isCorrect
              const showWrong = submitted && isChosen && !isCorrect

              return (
                <label
                  key={idx}
                  className={`flex items-start gap-3 rounded-lg border-2 p-3 cursor-pointer transition-colors ${
                    showCorrect
                      ? 'border-green-400 bg-green-50 dark:bg-green-950/30'
                      : showWrong
                        ? 'border-red-400 bg-red-50 dark:bg-red-950/30'
                        : 'border-primary/10 hover:border-primary/30'
                  }`}
                >
                  <RadioGroupItem value={String(idx)} disabled={submitted} />
                  <span className="text-sm text-foreground leading-relaxed">{opt}</span>
                </label>
              )
            })}
          </RadioGroup>

          {!submitted ? (
            <Button onClick={handleSubmit} disabled={!canSubmit} className="w-full">
              Submit Answer
            </Button>
          ) : (
            <div className="space-y-3">
              <div className="rounded-lg border-2 border-primary/10 bg-white dark:bg-card p-3">
                <p className="text-sm font-semibold text-foreground">
                  {Number(selectedOption) === currentQuestion.correctOptionIndex ? '✅ Correct' : '❌ Incorrect'}
                </p>
                {Number(selectedOption) === currentQuestion.correctOptionIndex ? (
                  <div className="text-sm text-muted-foreground mt-1 whitespace-pre-line">{currentQuestion.explanation}</div>
                ) : (
                  <div className="text-sm text-muted-foreground mt-1 whitespace-pre-line">
                    {isIncorrectFeedbackLoading
                      ? 'Thinking...'
                      : (incorrectFeedbackByQuestionId[currentQuestion.id] || currentQuestion.explanation)}
                  </div>
                )}
              </div>

              {Number(selectedOption) === currentQuestion.correctOptionIndex && (
                <div className="rounded-lg border-2 border-primary/10 bg-white dark:bg-card p-3 space-y-2">
                  <p className="text-sm font-semibold text-foreground">Justify to earn full points</p>
                  <p className="text-xs text-muted-foreground">
                    Full points require a short justification. If you skip, you keep half points for this question.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={justificationInput}
                      onChange={(e) => setJustificationInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void submitJustification()
                      }}
                      placeholder="Why is your answer correct? (1 sentence)"
                      disabled={isJustificationLoading}
                      className="flex-1 px-3 py-2 border-2 border-primary/20 rounded-full focus:outline-none focus:border-primary transition-colors text-sm disabled:opacity-50"
                    />
                    <Button
                      onClick={() => void submitJustification()}
                      disabled={!justificationInput.trim() || isJustificationLoading}
                      className="rounded-full px-4"
                    >
                      {isJustificationLoading ? 'Checking...' : 'Submit'}
                    </Button>
                  </div>

                  {(() => {
                    const j = justifications.find((x) => x.questionId === currentQuestion.id)
                    if (!j) return null
                    return (
                      <div className="pt-1">
                        <p className="text-xs font-semibold text-foreground">Feedback</p>
                        <div className="text-sm text-muted-foreground mt-1 whitespace-pre-line">{j.feedback}</div>
                      </div>
                    )
                  })()}
                </div>
              )}

              <Button onClick={handleNext} className="w-full">
                {currentIndex >= quiz.questions.length - 1 ? 'Finish Quiz' : 'Next Question'}
              </Button>
            </div>
          )}

          {isFinished && (
            <div className="rounded-xl border-2 border-primary/20 bg-primary/5 p-4 space-y-2">
              <p className="text-base font-bold text-foreground">Final Score</p>
              <p className="text-sm text-muted-foreground">
                You got {correctCount} / {quiz.questions.length} correct.
              </p>
              <p className="text-sm text-muted-foreground">
                Points earned: {Object.values(pointsByQuestionId).reduce((sum, p) => sum + p, 0)}
              </p>
              <div className="pt-2">
                <p className="text-sm font-semibold text-foreground">Let\'s review together</p>
                <p className="text-xs text-muted-foreground mt-1">Explain your thinking and we\'ll improve it collaboratively.</p>
              </div>

              <div className="rounded-xl border-2 border-primary/10 bg-white dark:bg-card overflow-hidden">
                <div className="max-h-56 overflow-y-auto p-3 space-y-2">
                  {reflectionMessages.map((m, idx) => (
                    <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[85%] px-3 py-2 rounded-lg text-xs sm:text-sm leading-relaxed ${
                          m.role === 'user'
                            ? 'bg-primary text-white'
                            : 'bg-gray-100 dark:bg-muted text-foreground'
                        }`}
                      >
                        <div className="whitespace-pre-line">{m.content}</div>
                      </div>
                    </div>
                  ))}
                  {isReflectionLoading && (
                    <div className="flex justify-start">
                      <div className="max-w-[85%] px-3 py-2 rounded-lg text-xs sm:text-sm bg-gray-100 dark:bg-muted text-muted-foreground">
                        Thinking...
                      </div>
                    </div>
                  )}
                  <div ref={reflectionEndRef} />
                </div>

                <div className="border-t-2 border-primary/10 p-3 flex gap-2">
                  <input
                    type="text"
                    value={reflectionInput}
                    onChange={(e) => setReflectionInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void sendReflectionMessage()
                    }}
                    placeholder="Explain your reasoning (short)..."
                    disabled={isReflectionLoading}
                    className="flex-1 px-3 py-2 border-2 border-primary/20 rounded-full focus:outline-none focus:border-primary transition-colors text-sm disabled:opacity-50"
                  />
                  <Button
                    onClick={() => void sendReflectionMessage()}
                    disabled={!reflectionInput.trim() || isReflectionLoading}
                    className="rounded-full px-4"
                  >
                    Send
                  </Button>
                </div>
              </div>

              <Button variant="outline" className="w-full" onClick={() => setQuiz(null)}>
                New Quiz
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
