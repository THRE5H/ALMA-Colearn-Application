'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/Header'
import Dashboard from '@/components/Dashboard'
import GameInterface from '@/components/GameInterface'
import ProgressTracker from '@/components/ProgressTracker'

export default function Home() {
  const defaultTopicProgress: Record<string, number> = {
    physics: 0,
    chemistry: 0,
    biology: 0,
    mathematics: 0,
    'data science': 0,
    programmation: 0,
    'ethics of ai': 0,
  }

  const [gameState, setGameState] = useState<'dashboard' | 'learning' | 'progress'>('dashboard')
  const [selectedTopic, setSelectedTopic] = useState<string>('Physics')
  const [playerData, setPlayerData] = useState({
    name: 'Learner',
    level: 1,
    points: 0,
    streak: 0,
    badges: [],
    topicProgress: defaultTopicProgress,
    completedLessons: 0,
  })

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('playerData')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setPlayerData({
          ...parsed,
          topicProgress: {
            ...defaultTopicProgress,
            ...(parsed?.topicProgress || {}),
          },
        })
      } catch (e) {
        console.error('Failed to load player data')
      }
    }
  }, [])

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('playerData', JSON.stringify(playerData))
  }, [playerData])

  const updatePlayerData = (updates: Partial<typeof playerData>) => {
    setPlayerData(prev => ({ ...prev, ...updates }))
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <Header playerData={playerData} />
      
      {gameState === 'dashboard' && (
        <Dashboard 
          playerData={playerData} 
          onStartLearning={(topic) => {
            const key = topic.toLowerCase()
            if (playerData.topicProgress?.[key] === undefined) {
              setPlayerData((prev) => ({
                ...prev,
                topicProgress: {
                  ...(prev.topicProgress || {}),
                  [key]: 0,
                },
              }))
            }
            setSelectedTopic(topic)
            setGameState('learning')
          }}
          onViewProgress={() => setGameState('progress')}
        />
      )}
      
      {gameState === 'learning' && (
        <GameInterface 
          playerData={playerData}
          updatePlayerData={updatePlayerData}
          selectedTopic={selectedTopic}
          onBack={() => setGameState('dashboard')}
        />
      )}
      
      {gameState === 'progress' && (
        <ProgressTracker 
          playerData={playerData}
          onBack={() => setGameState('dashboard')}
        />
      )}
    </main>
  )
}
