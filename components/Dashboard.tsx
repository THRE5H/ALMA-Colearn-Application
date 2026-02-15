'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import TopicCard from './TopicCard'
import StatsCard from './StatsCard'

interface DashboardProps {
  playerData: {
    name: string
    level: number
    points: number
    streak: number
    topicProgress: Record<string, number>
    completedLessons: number
  }
  onStartLearning: (topic: string) => void
  onViewProgress: () => void
}

const topics = [
  {
    name: 'Physics',
    emoji: '⚡',
    color: 'bg-blue-100',
    accent: 'text-blue-600',
    description: 'Forces, Motion & Energy',
  },
  {
    name: 'Chemistry',
    emoji: '🧪',
    color: 'bg-purple-100',
    accent: 'text-purple-600',
    description: 'Atoms, Molecules & Reactions',
  },
  {
    name: 'Biology',
    emoji: '🧬',
    color: 'bg-green-100',
    accent: 'text-green-600',
    description: 'Life & Organisms',
  },
  {
    name: 'Mathematics',
    emoji: '📐',
    color: 'bg-orange-100',
    accent: 'text-orange-600',
    description: 'Numbers & Patterns',
  },
  {
    name: 'Data Science',
    emoji: '📊',
    color: 'bg-cyan-100',
    accent: 'text-cyan-700',
    description: 'Data, Models & Insights',
  },
  {
    name: 'Programmation',
    emoji: '💻',
    color: 'bg-slate-100',
    accent: 'text-slate-700',
    description: 'Code, Logic & Problem-Solving',
  },
  {
    name: 'Ethics of AI',
    emoji: '⚖️',
    color: 'bg-rose-100',
    accent: 'text-rose-700',
    description: 'Fairness, Safety & Responsibility',
  },
]

export default function Dashboard({ playerData, onStartLearning, onViewProgress }: DashboardProps) {
  const [customSubject, setCustomSubject] = useState('')

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-8 space-y-6 sm:space-y-8">
      {/* Welcome Section */}
      <div className="space-y-3 sm:space-y-4 animate-slideUp">
        <div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground text-balance">
            Ready to explore ALMA Colearn?
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground mt-2">
            Pick a topic and learn through engaging Socratic dialogue
          </p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 animate-slideUp">
        <StatsCard label="Level" value={playerData.level} color="primary" />
        <StatsCard label="Total Points" value={playerData.points} color="secondary" />
        <StatsCard label="Streak" value={playerData.streak} color="accent" />
        <StatsCard label="Lessons" value={playerData.completedLessons} color="primary" />
      </div>

      {/* Topics Grid */}
      <div className="space-y-3 sm:space-y-4 animate-slideUp">
        <h3 className="text-xl sm:text-2xl font-bold text-foreground">Choose Your Topic</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {topics.map((topic, index) => (
            <div key={topic.name} style={{ animationDelay: `${index * 50}ms` }} className="animate-slideUp">
              <TopicCard
                topic={topic}
                progress={playerData.topicProgress[topic.name.toLowerCase()]}
                onSelect={onStartLearning}
              />
            </div>
          ))}

          <div style={{ animationDelay: `${topics.length * 50}ms` }} className="animate-slideUp">
            <div className="bg-indigo-100 rounded-xl sm:rounded-2xl p-4 sm:p-6 border-2 border-current border-opacity-20 hover:border-opacity-40 transition-all duration-300 cursor-pointer hover:shadow-lg hover:-translate-y-1 animate-scaleIn">
              <div className="space-y-3 sm:space-y-4">
                <div className="text-4xl sm:text-5xl animate-bounce-light">✨</div>
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-indigo-700">Custom Lesson</h3>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1">Type any subject and learn it with the same modes.</p>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-medium text-gray-600">Progress</span>
                    <span className="font-bold text-indigo-700">0%</span>
                  </div>
                  <div className="w-full bg-white/50 rounded-full h-2 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-500" style={{ width: '0%' }} />
                  </div>
                </div>

                <input
                  type="text"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const val = customSubject.trim()
                      if (val) onStartLearning(val)
                    }
                  }}
                  placeholder="Enter a subject..."
                  className="w-full px-3 sm:px-4 py-2 border-2 border-indigo-200 rounded-full focus:outline-none focus:border-indigo-400 transition-colors text-sm bg-white"
                />

                <Button
                  onClick={() => {
                    const val = customSubject.trim()
                    if (val) onStartLearning(val)
                  }}
                  disabled={!customSubject.trim()}
                  className="w-full bg-white text-foreground hover:bg-gray-50 active:bg-gray-100 font-semibold border-2 border-current border-opacity-20 text-sm sm:text-base transition-all duration-200"
                >
                  Start Lesson
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 animate-slideUp">
        <Button 
          size="lg" 
          className="bg-primary hover:bg-primary/90 text-primary-foreground w-full sm:w-auto"
          onClick={() => onStartLearning('Physics')}
        >
          Start Learning
        </Button>
        <Button 
          size="lg" 
          variant="outline"
          className="w-full sm:w-auto bg-transparent"
          onClick={onViewProgress}
        >
          View Progress
        </Button>
      </div>
    </div>
  )
}
