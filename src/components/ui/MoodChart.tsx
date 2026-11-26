import { motion } from 'framer-motion'

const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const values = [3.1, 3.4, 3.0, 3.8, 4.0, 3.9, 4.2]
const max = 5

export default function MoodChart() {
  return (
    <div className="flex items-end gap-2 h-24 w-full">
      {days.map((day, i) => {
        const pct = (values[i] / max) * 100
        const isLast = i === days.length - 1
        return (
          <div key={day} className="flex flex-col items-center gap-1 flex-1">
            <motion.div
              className={`w-full rounded-t-md ${isLast ? 'bg-sage-300' : 'bg-sage-300/30'}`}
              style={{ height: `${pct}%`, transformOrigin: 'bottom' }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ delay: i * 0.07, duration: 0.5, ease: [0.16,1,0.3,1] }}
            />
            <span className="text-[9px] text-[var(--text-muted)]">{day}</span>
          </div>
        )
      })}
    </div>
  )
}
