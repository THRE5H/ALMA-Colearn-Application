'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import SocraticChat from './SocraticChat'
import QuizInterface from './QuizInterface'
import BadgeNotification from './BadgeNotification'
import { ArrowLeft, Loader2 } from 'lucide-react'

interface GameInterfaceProps {
  playerData: {
    name?: string
    level: number
    points: number
    streak: number
    badges?: string[]
    topicProgress?: Record<string, number>
    completedLessons?: number
  }
  updatePlayerData: (updates: any) => void
  selectedTopic: string
  onBack: () => void
}

interface Lesson {
  id: number
  topic: string
  title: string
  question: string
  hints: string[]
  correctAnswer: string
  points: number
}

const subjects = ['Physics', 'Chemistry', 'Biology', 'Mathematics', 'Astronomy', 'Computer Science', 'Geology', 'Psychology', 'Data Science', 'Programmation', 'Ethics of AI']

type LearningMode = 'tutor' | 'ask' | 'discussion' | 'quiz'

export default function GameInterface({ playerData, updatePlayerData, selectedTopic, onBack }: GameInterfaceProps) {
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null)
  const [showBadge, setShowBadge] = useState(false)
  const [earnedBadge, setEarnedBadge] = useState('')
  const [answeredCorrectly, setAnsweredCorrectly] = useState(false)
  const [isLoadingLesson, setIsLoadingLesson] = useState(true)
  const [lessonCount, setLessonCount] = useState(1)
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0)
  const [selectedMode, setSelectedMode] = useState<LearningMode>('tutor')

  // Generate a new lesson using Groq AI
  useEffect(() => {
    if (selectedMode !== 'quiz') {
      generateNewLesson()
    }
  }, [selectedTopic])

  useEffect(() => {
    if (selectedMode !== 'quiz') {
      generateNewLesson(lessonCount)
    }
  }, [selectedMode])

  const generateNewLesson = async (overrideCount?: number) => {
    setIsLoadingLesson(true)
    try {
      const response = await fetch('/api/generate-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        // Request an easier, beginner-friendly lesson for testing
        body: JSON.stringify({ subject: selectedTopic, difficulty: 'easy', seed: Date.now(), requestCount: overrideCount ?? lessonCount }),
      })

      if (!response.ok) throw new Error('Failed to generate lesson')

      const lesson = await response.json()
      setCurrentLesson(lesson)
    } catch (error) {
      console.error('Failed to generate lesson:', error)
      // Fallback lesson if generation fails
      setCurrentLesson({
        id: lessonCount,
        topic: 'Science',
        title: 'Unknown Concept',
        question: 'What can you tell me about this topic?',
        hints: ['Think about what you know', 'Can you break it down?', 'What are the key concepts?'],
        correctAnswer: 'An insightful answer about the topic',
        points: 100,
      })
    } finally {
      setIsLoadingLesson(false)
    }
  }

  const handleAnswerSubmitted = (isCorrect: boolean) => {
    if (isCorrect) {
      if (!currentLesson) return
      const newPoints = playerData.points + currentLesson.points
      const newStreak = playerData.streak + 1
      const newCompletedLessons = (playerData.completedLessons || 0) + 1
      
      // Calculate new level (1 level per 500 points)
      const newLevel = Math.floor(newPoints / 500) + 1
      
      // Update topic progress (each lesson = 25% for 4 lessons per topic)
      const topicKey = selectedTopic.toLowerCase()
      const currentTopicProgress = (playerData.topicProgress?.[topicKey] || 0)
      const newTopicProgress = Math.min(100, currentTopicProgress + 25)
      
      // Determine new badges earned
      const newBadges = [...(playerData.badges || [])]
      const badgesEarned = []
      
      // Streak badges
      if (newStreak === 5 && !newBadges.includes('🔥 Streak Master')) {
        newBadges.push('🔥 Streak Master')
        badgesEarned.push('🔥 Streak Master! 5 in a row!')
      } else if (newStreak === 10 && !newBadges.includes('🔥 On Fire!')) {
        newBadges.push('🔥 On Fire!')
        badgesEarned.push('🔥 On Fire! 10-streak achievement!')
      }
      
      // Points milestones
      if (newPoints >= 500 && !newBadges.includes('⭐ Score 500')) {
        newBadges.push('⭐ Score 500')
        badgesEarned.push('⭐ Milestone! 500 Points!')
      } else if (newPoints >= 1000 && !newBadges.includes('⭐ Score 1000')) {
        newBadges.push('⭐ Score 1000')
        badgesEarned.push('⭐ Legendary! 1000 Points!')
      } else if (newPoints >= 2000 && !newBadges.includes('⭐ Score 2000')) {
        newBadges.push('⭐ Score 2000')
        badgesEarned.push('⭐ Master! 2000 Points!')
      }
      
      // Level achievements
      if (newLevel >= 2 && !newBadges.includes('📈 Level 2')) {
        newBadges.push('📈 Level 2')
        badgesEarned.push('📈 Level Up! Reached Level 2!')
      } else if (newLevel >= 3 && !newBadges.includes('📈 Level 3')) {
        newBadges.push('📈 Level 3')
        badgesEarned.push('📈 Level Up! Reached Level 3!')
      } else if (newLevel >= 4 && !newBadges.includes('📈 Level 4')) {
        newBadges.push('📈 Level 4')
        badgesEarned.push('📈 Level Up! Reached Level 4!')
      }
      
      // Topic mastery
      if (newTopicProgress === 100 && !newBadges.includes(`🎓 ${selectedTopic} Master`)) {
        newBadges.push(`🎓 ${selectedTopic} Master`)
        badgesEarned.push(`🎓 ${selectedTopic} Master! 100% Complete!`)
      }
      
      // First lesson
      if (newCompletedLessons === 1 && !newBadges.includes('🚀 First Steps')) {
        newBadges.push('🚀 First Steps')
        badgesEarned.push('🚀 First Steps! Lesson completed!')
      }
      
      // Show badge notification if earned
      if (badgesEarned.length > 0) {
        setEarnedBadge(badgesEarned[0])
        setShowBadge(true)
      }
      
      // Update player data with all progress
      updatePlayerData({
        points: newPoints,
        streak: newStreak,
        level: newLevel,
        completedLessons: newCompletedLessons,
        badges: newBadges,
        topicProgress: {
          ...(playerData.topicProgress || {}),
          [topicKey]: newTopicProgress,
        },
      })

      setAnsweredCorrectly(true)
    } else {
      // Reset streak on wrong answer
      updatePlayerData({ streak: 0 })
      setAnsweredCorrectly(false)
    }
  }

  const handleNextLesson = () => {
    setAnsweredCorrectly(false)
    const next = lessonCount + 1
    setLessonCount(next)
    generateNewLesson(next)
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-6 sm:py-8 space-y-4 sm:space-y-6 animate-slideUp">
      {/* Header with back button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
        <Button 
          variant="ghost" 
          onClick={onBack}
          className="gap-2 text-sm sm:text-base"
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          Back
        </Button>
        <div className="text-xs sm:text-sm font-medium text-muted-foreground">
          Lesson {lessonCount}
        </div>
      </div>

      {/* Learning Mode Selector */}
      <div className="bg-white dark:bg-card rounded-xl sm:rounded-2xl border-2 border-primary/20 p-4 sm:p-6 space-y-3 animate-scaleIn">
        <p className="text-sm font-semibold text-foreground">Select Learning Mode:</p>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 sm:gap-3">
          <button
            onClick={() => {
              setSelectedMode('tutor')
              setAnsweredCorrectly(false)
            }}
            className={`px-3 sm:px-4 py-2 sm:py-3 rounded-lg sm:rounded-xl text-xs sm:text-sm font-medium transition-all duration-200 border-2 ${
              selectedMode === 'tutor'
                ? 'bg-primary text-white border-primary'
                : 'bg-gray-100 dark:bg-muted text-foreground border-gray-200 dark:border-muted hover:border-primary'
            }`}
          >
            🎓 Tutor Mode
            <p className="text-xs opacity-75">I ask, you answer</p>
          </button>
          <button
            onClick={() => {
              setSelectedMode('ask')
              setAnsweredCorrectly(false)
            }}
            className={`px-3 sm:px-4 py-2 sm:py-3 rounded-lg sm:rounded-xl text-xs sm:text-sm font-medium transition-all duration-200 border-2 ${
              selectedMode === 'ask'
                ? 'bg-primary text-white border-primary'
                : 'bg-gray-100 dark:bg-muted text-foreground border-gray-200 dark:border-muted hover:border-primary'
            }`}
          >
            ❓ Ask Mode
            <p className="text-xs opacity-75">You ask, I answer</p>
          </button>
          <button
            onClick={() => {
              setSelectedMode('discussion')
              setAnsweredCorrectly(false)
            }}
            className={`px-3 sm:px-4 py-2 sm:py-3 rounded-lg sm:rounded-xl text-xs sm:text-sm font-medium transition-all duration-200 border-2 ${
              selectedMode === 'discussion'
                ? 'bg-primary text-white border-primary'
                : 'bg-gray-100 dark:bg-muted text-foreground border-gray-200 dark:border-muted hover:border-primary'
            }`}
          >
            💬 Discussion Mode
            <p className="text-xs opacity-75">Back and forth chat</p>
          </button>
          <button
            onClick={() => {
              setSelectedMode('quiz')
              setAnsweredCorrectly(false)
            }}
            className={`px-3 sm:px-4 py-2 sm:py-3 rounded-lg sm:rounded-xl text-xs sm:text-sm font-medium transition-all duration-200 border-2 ${
              selectedMode === 'quiz'
                ? 'bg-primary text-white border-primary'
                : 'bg-gray-100 dark:bg-muted text-foreground border-gray-200 dark:border-muted hover:border-primary'
            }`}
          >
            🧠 Quiz Mode
            <p className="text-xs opacity-75">Test yourself</p>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {selectedMode !== 'quiz' && isLoadingLesson ? (
        <div className="bg-white dark:bg-card rounded-xl sm:rounded-2xl border-2 border-primary/20 p-8 sm:p-12 flex flex-col items-center justify-center gap-4 min-h-96 animate-scaleIn">
          <Loader2 className="w-8 h-8 sm:w-10 sm:h-10 animate-spin text-primary" />
          <p className="text-center text-sm sm:text-base text-muted-foreground">Generating your personalized lesson...</p>
        </div>
      ) : selectedMode === 'quiz' ? (
        <QuizInterface topic={selectedTopic} playerData={playerData} updatePlayerData={updatePlayerData} />
      ) : currentLesson ? (
        <>
          {/* Lesson Info */}
          <div className="bg-white dark:bg-card rounded-xl sm:rounded-2xl border-2 border-primary/20 p-4 sm:p-6 space-y-3 sm:space-y-4 animate-scaleIn">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="text-3xl sm:text-4xl flex-shrink-0">🎓</div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-semibold text-primary">{currentLesson.topic}</p>
                <h2 className="text-lg sm:text-2xl font-bold text-foreground text-balance">{currentLesson.title}</h2>
              </div>
            </div>
          </div>

          {/* Socratic Chat Interface */}
          <SocraticChat 
            lesson={currentLesson}
            onAnswerSubmitted={handleAnswerSubmitted}
            isAnswered={answeredCorrectly}
            mode={selectedMode}
          />

          {/* Next Button */}
          {answeredCorrectly && (
            <div className="flex gap-2 sm:gap-4 animate-slideUp">
              <Button 
                size="lg"
                className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground text-sm sm:text-base transition-all duration-200"
                onClick={handleNextLesson}
              >
                Next Lesson
              </Button>
            </div>
          )}
        </>
      ) : null}

      {/* Badge Notification */}
      {showBadge && (
        <BadgeNotification 
          badge={earnedBadge}
          onClose={() => setShowBadge(false)}
        />
      )}
    </div>
  )
}
