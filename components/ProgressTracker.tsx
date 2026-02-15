'use client'

import { Button } from '@/components/ui/button'
import { ArrowLeft, BarChart3, TrendingUp } from 'lucide-react'

interface ProgressTrackerProps {
  playerData: {
    name: string
    level: number
    points: number
    streak: number
    badges: string[]
    topicProgress: Record<string, number>
    completedLessons: number
  }
  onBack: () => void
}

export default function ProgressTracker({ playerData, onBack }: ProgressTrackerProps) {
  const topics = [
    { name: 'Physics', emoji: '⚡', progress: playerData.topicProgress['physics'] || 0 },
    { name: 'Chemistry', emoji: '🧪', progress: playerData.topicProgress['chemistry'] || 0 },
    { name: 'Biology', emoji: '🧬', progress: playerData.topicProgress['biology'] || 0 },
    { name: 'Mathematics', emoji: '📐', progress: playerData.topicProgress['mathematics'] || 0 },
    { name: 'Data Science', emoji: '📊', progress: playerData.topicProgress['data science'] || 0 },
    { name: 'Programmation', emoji: '💻', progress: playerData.topicProgress['programmation'] || 0 },
    { name: 'Ethics of AI', emoji: '⚖️', progress: playerData.topicProgress['ethics of ai'] || 0 },
  ]

  const fixedKeys = new Set([
    'physics',
    'chemistry',
    'biology',
    'mathematics',
    'data science',
    'programmation',
    'ethics of ai',
  ])

  const customTopics = Object.entries(playerData.topicProgress || {})
    .filter(([k]) => !fixedKeys.has(k))
    .map(([k, v]) => ({
      name: k,
      emoji: '✨',
      progress: typeof v === 'number' ? v : 0,
    }))

  const progressValues = Object.values(playerData.topicProgress || {})
  const overallProgress = Math.round(
    progressValues.length > 0
      ? progressValues.reduce((sum, v) => sum + (typeof v === 'number' ? v : 0), 0) / progressValues.length
      : 0,
  )

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Back Button */}
      <Button 
        variant="ghost" 
        onClick={onBack}
        className="gap-2"
      >
        <ArrowLeft className="w-5 h-5" />
        Back to Dashboard
      </Button>

      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-4xl font-bold text-foreground flex items-center gap-3">
          <BarChart3 className="w-10 h-10 text-primary" />
          Your Progress
        </h2>
        <p className="text-lg text-muted-foreground">Track your learning journey in ALMA Colearn</p>
      </div>

      {/* Overall Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border-2 border-primary/20 p-6 space-y-2">
          <p className="text-sm font-medium text-muted-foreground">Current Level</p>
          <p className="text-4xl font-bold text-primary">{playerData.level}</p>
          <div className="h-2 bg-primary/10 rounded-full">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${(playerData.level % 10) * 10}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border-2 border-secondary/20 p-6 space-y-2">
          <p className="text-sm font-medium text-muted-foreground">Total Points</p>
          <p className="text-4xl font-bold text-secondary">{playerData.points}</p>
          <p className="text-xs text-muted-foreground">🎯 Keep gaining points!</p>
        </div>

        <div className="bg-white rounded-2xl border-2 border-accent/20 p-6 space-y-2">
          <p className="text-sm font-medium text-muted-foreground">Current Streak</p>
          <p className="text-4xl font-bold text-accent">{playerData.streak}</p>
          <p className="text-xs text-muted-foreground">🔥 Keep it up!</p>
        </div>

        <div className="bg-white rounded-2xl border-2 border-primary/20 p-6 space-y-2">
          <p className="text-sm font-medium text-muted-foreground">Lessons Done</p>
          <p className="text-4xl font-bold text-foreground">{playerData.completedLessons}</p>
          <p className="text-xs text-muted-foreground">📚 Great work!</p>
        </div>
      </div>

      {/* Overall Progress */}
      <div className="bg-white rounded-2xl border-2 border-primary/10 p-8 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-primary" />
            Overall Progress
          </h3>
          <p className="text-3xl font-bold text-primary">{overallProgress}%</p>
        </div>
        <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary via-secondary to-accent transition-all duration-500"
            style={{ width: `${overallProgress}%` }}
          />
        </div>
      </div>

      {/* Topic Progress */}
      <div className="space-y-4">
        <h3 className="text-2xl font-bold text-foreground">Topic Breakdown</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...topics, ...customTopics].map((topic) => (
            <div
              key={topic.name}
              className="bg-white rounded-2xl border-2 border-gray-100 p-6 space-y-4 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{topic.emoji}</span>
                  <h4 className="font-bold text-foreground">{topic.name}</h4>
                </div>
                <span className="text-2xl font-bold text-primary">{topic.progress}%</span>
              </div>
              <div className="space-y-2">
                <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-300"
                    style={{ width: `${topic.progress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {Math.ceil(topic.progress / 25)} out of 4 sections completed
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Badges Section */}
      <div className="space-y-4">
        <h3 className="text-2xl font-bold text-foreground">Achievements 🏆</h3>
        {playerData.badges.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {playerData.badges.map((badge, idx) => (
              <div
                key={idx}
                className="bg-gradient-to-br from-yellow-100 to-orange-100 rounded-2xl border-2 border-yellow-300 p-6 text-center space-y-2"
              >
                <div className="text-4xl">{badge.split(' ')[0]}</div>
                <p className="font-semibold text-sm text-foreground">{badge}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border-2 border-gray-100 p-12 text-center">
            <p className="text-muted-foreground">Keep learning to unlock badges! 🎯</p>
          </div>
        )}
      </div>
    </div>
  )
}
