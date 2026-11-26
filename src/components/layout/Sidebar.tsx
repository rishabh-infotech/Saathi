import { useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  HiHome, HiSparkles, HiUserGroup, HiCalendar,
  HiChartBar, HiChatBubbleLeftRight, HiExclamationTriangle
} from 'react-icons/hi2'
import Logo from '@/components/ui/Logo'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'

const items = [
  { icon: HiHome,                label: 'Home',         path: '/dashboard' },
  { icon: HiSparkles,            label: 'Meditate',     path: '/meditation' },
  { icon: HiUserGroup,           label: 'My community', path: '/community' },
  { icon: HiCalendar,            label: 'My sessions',  path: '/sessions' },
  { icon: HiChartBar,            label: 'Progress',     path: '/progress' },
  { icon: HiChatBubbleLeftRight, label: 'AI companion', path: '/companion' },
]

export default function Sidebar() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const { user }  = useAuth()
  const { isDark } = useTheme()

  return (
    <>
    <aside className={`fixed inset-y-0 left-0 z-40 hidden h-screen w-56 flex-col overflow-y-auto border-r px-3 py-5 md:flex ${isDark ? 'border-white/10 bg-[#1b1929]' : 'border-white/10 bg-[#123128]'}`}>
      <div className="px-2 mb-6">
        <Logo size="sm" showTagline={false} light={false} />
      </div>

      {/* User pill */}
      <div className="mx-2 mb-5 p-3 rounded-2xl bg-white/8 border border-white/10 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full bg-[#d9ead9] flex items-center justify-center text-xs font-bold text-[#193b33]">
          {user?.name?.[0] ?? 'P'}
        </div>
        <div>
          <div className="text-xs font-semibold text-white leading-none">{user?.name}</div>
          <div className="text-[10px] text-[#bcd7c0] mt-0.5">Day {user?.streak} rhythm ✦</div>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex flex-col gap-0.5 flex-1">
        {items.map((item) => {
          const active = location.pathname === item.path
          return (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className={`sidebar-item ${active ? 'active' : ''}`}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              <span>{item.label}</span>
              {item.label === 'AI companion' && (
                <span className="ml-auto badge badge-lav text-[9px] px-1.5 py-0.5">Live</span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Crisis button */}
      <motion.button
        whileTap={{ scale: 0.97 }}
        className="mx-2 mt-4 p-3 rounded-2xl bg-[#f2b9aa]/10 border border-[#f2b9aa]/25 text-center cursor-pointer hover:bg-[#f2b9aa]/20 transition-colors"
      >
        <div className="flex items-center justify-center gap-2">
          <HiExclamationTriangle className="w-4 h-4 text-red-400" />
          <span className="text-xs font-bold text-red-400">Crisis support</span>
        </div>
        <div className="text-[10px] text-red-400/60 mt-0.5">24/7 — always here</div>
      </motion.button>
    </aside>
    <nav className={`fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t px-1 py-2 md:hidden ${isDark ? 'border-white/10 bg-[#1b1929]/95' : 'border-white/10 bg-[#123128]/95'} backdrop-blur`} aria-label="Patient navigation">
      {items.map((item) => {
        const active = location.pathname === item.path
        return <button key={item.label} onClick={() => navigate(item.path)} className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-1 py-1 text-[9px] font-semibold ${active ? 'bg-white/15 text-[#cce7d1]' : 'text-[#c5d7c9]'}`}>
          <item.icon className="h-4 w-4" /><span className="truncate">{item.label.replace('My ', '')}</span>
        </button>
      })}
    </nav>
    </>
  )
}
