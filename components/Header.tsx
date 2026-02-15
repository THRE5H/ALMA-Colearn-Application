'use client'

import { Flame, Zap, Trophy } from 'lucide-react'

interface HeaderProps {
  playerData: {
    name: string
    level: number
    points: number
    streak: number
  }
}

export default function Header({ playerData }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b-2 border-primary/20 dark:bg-background/90 animate-slideUp">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3 sm:py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <div className="text-2xl sm:text-3xl font-bold text-primary animate-bounce-light">🧠</div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-foreground truncate">ALMA Colearn</h1>
            <p className="text-xs text-muted-foreground hidden xs:inline">Collaborative learning with LLMs</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-6 flex-wrap justify-end">
          <div className="hidden md:flex items-center gap-3 sm:gap-4">
            {/* Streak */}
            <div className="flex items-center gap-2 bg-primary/10 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full hover:bg-primary/15 transition-colors animate-slideUp">
              <Flame className="w-4 h-4 sm:w-5 sm:h-5 text-primary flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Streak</p>
                <p className="text-sm sm:text-lg font-bold text-foreground">{playerData.streak}</p>
              </div>
            </div>

            {/* Points */}
            <div className="flex items-center gap-2 bg-secondary/10 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full hover:bg-secondary/15 transition-colors animate-slideUp">
              <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-secondary flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Points</p>
                <p className="text-sm sm:text-lg font-bold text-foreground">{playerData.points}</p>
              </div>
            </div>

            {/* Level */}
            <div className="flex items-center gap-2 bg-accent/10 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full hover:bg-accent/15 transition-colors animate-slideUp">
              <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-accent flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Level</p>
                <p className="text-sm sm:text-lg font-bold text-foreground">{playerData.level}</p>
              </div>
            </div>
          </div>

          {/* Mobile stat pills */}
          <div className="md:hidden flex items-center gap-2">
            <div className="flex items-center gap-1 bg-primary/10 px-2 py-1 rounded-full">
              <Flame className="w-3.5 h-3.5 text-primary" />
              <p className="text-xs font-bold text-foreground">{playerData.streak}</p>
            </div>
            <div className="flex items-center gap-1 bg-secondary/10 px-2 py-1 rounded-full">
              <Zap className="w-3.5 h-3.5 text-secondary" />
              <p className="text-xs font-bold text-foreground">{playerData.points}</p>
            </div>
          </div>

          {/* Player greeting */}
          <div className="text-right hidden sm:block">
            <p className="text-xs sm:text-sm font-medium text-foreground">Welcome back!</p>
            <p className="text-xs text-muted-foreground truncate max-w-[120px]">{playerData.name}</p>
          </div>
        </div>
      </div>
    </header>
  )
}
