import { motion } from 'framer-motion'
import clsx from 'clsx'

interface StatCardProps {
  value: string | number
  label: string
  sub?: string
  icon?: React.ReactNode
  accent?: 'sage' | 'lavender' | 'amber'
  delay?: number
}

const accents = {
  sage:     'text-sage-300',
  lavender: 'text-lavender-300',
  amber:    'text-amber-400',
}

export default function StatCard({ value, label, sub, icon, accent = 'sage', delay = 0 }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="card p-4 flex flex-col gap-1"
    >
      {icon && <div className="mb-1 opacity-60">{icon}</div>}
      <div className={clsx('text-2xl font-serif', accents[accent])}>{value}</div>
      <div className="text-xs text-[var(--text-muted)] font-medium">{label}</div>
      {sub && <div className="text-[10px] text-sage-400">{sub}</div>}
    </motion.div>
  )
}
