'use client'

interface StatsCardProps {
  label: string
  value: number
  color: 'primary' | 'secondary' | 'accent'
}

const colorClasses = {
  primary: 'bg-primary/10 text-primary border-primary/30',
  secondary: 'bg-secondary/10 text-secondary border-secondary/30',
  accent: 'bg-accent/10 text-accent border-accent/30',
}

export default function StatsCard({ label, value, color }: StatsCardProps) {
  return (
    <div className={`${colorClasses[color]} rounded-2xl p-6 border-2 backdrop-blur-sm`}>
      <p className="text-sm font-medium text-muted-foreground mb-2">{label}</p>
      <p className="text-4xl font-bold text-current">{value}</p>
    </div>
  )
}
