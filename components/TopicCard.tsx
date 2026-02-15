'use client'

import { Button } from '@/components/ui/button'

interface TopicCardProps {
  topic: {
    name: string
    emoji: string
    color: string
    accent: string
    description: string
  }
  progress: number
  onSelect: (topicName: string) => void
}

export default function TopicCard({ topic, progress, onSelect }: TopicCardProps) {
  return (
    <div className={`${topic.color} rounded-xl sm:rounded-2xl p-4 sm:p-6 border-2 border-current border-opacity-20 hover:border-opacity-40 transition-all duration-300 cursor-pointer hover:shadow-lg hover:-translate-y-1 animate-scaleIn`}>
      <div className="space-y-3 sm:space-y-4">
        <div className="text-4xl sm:text-5xl animate-bounce-light">{topic.emoji}</div>
        <div>
          <h3 className={`text-lg sm:text-xl font-bold ${topic.accent}`}>{topic.name}</h3>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">{topic.description}</p>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="font-medium text-gray-600">Progress</span>
            <span className={`font-bold ${topic.accent}`}>{progress}%</span>
          </div>
          <div className="w-full bg-white/50 rounded-full h-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <Button
          onClick={() => onSelect(topic.name)}
          className="w-full bg-white text-foreground hover:bg-gray-50 active:bg-gray-100 font-semibold border-2 border-current border-opacity-20 text-sm sm:text-base transition-all duration-200"
        >
          Start Lesson
        </Button>
      </div>
    </div>
  )
}
