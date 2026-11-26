import { motion } from 'framer-motion'
import { HiMoon, HiSun } from 'react-icons/hi2'
import { useTheme } from '@/context/ThemeContext'

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme, isDark } = useTheme()

  return (
    <motion.button
      onClick={toggleTheme}
      whileTap={{ scale: 0.92 }}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      aria-label="Toggle theme"
      className={`relative flex items-center w-14 h-7 rounded-full p-1 transition-colors duration-300 border
        ${isDark
          ? 'bg-navy-700 border-white/10'
          : 'bg-navy-100 border-black/10'
        } ${className}`}
    >
      {/* Track icons */}
      <HiMoon  className="absolute left-1.5 w-3.5 h-3.5 text-lavender-300 opacity-70" />
      <HiSun   className="absolute right-1.5 w-3.5 h-3.5 text-amber-400 opacity-70" />

      {/* Thumb */}
      <motion.span
        className={`relative z-10 w-5 h-5 rounded-full flex items-center justify-center shadow-md
          ${isDark ? 'bg-lavender-400' : 'bg-amber-400'}`}
        animate={{ x: isDark ? 0 : 28 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      >
        {isDark
          ? <HiMoon className="w-3 h-3 text-white" />
          : <HiSun  className="w-3 h-3 text-white" />
        }
      </motion.span>
    </motion.button>
  )
}
