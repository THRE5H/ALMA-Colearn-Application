'use client'

import { useEffect } from 'react'
import { X } from 'lucide-react'

interface BadgeNotificationProps {
  badge: string
  onClose: () => void
}

export default function BadgeNotification({ badge, onClose }: BadgeNotificationProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000)
    return () => clearTimeout(timer)
  }, [onClose])

  return (
    <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
      <div className="pointer-events-auto bg-white rounded-3xl border-4 border-primary shadow-2xl p-8 space-y-4 max-w-sm animate-bounce">
        <div className="absolute top-4 right-4">
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="text-center space-y-3">
          <div className="text-6xl animate-pulse">🎉</div>
          <h3 className="text-3xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
            Achievement Unlocked!
          </h3>
          <p className="text-xl font-semibold text-foreground">{badge}</p>
        </div>

        <div className="text-center">
          <p className="text-sm text-muted-foreground">Keep up the amazing work!</p>
        </div>
      </div>
    </div>
  )
}
