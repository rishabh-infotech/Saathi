import { useNavigate, useLocation } from 'react-router-dom'
import {
  HiHome, HiCalendar, HiUsers, HiDocumentText,
  HiSparkles, HiCurrencyDollar
} from 'react-icons/hi2'
import Logo from '@/components/ui/Logo'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'

const items = [
  { icon: HiHome,           label: 'Dashboard',         path: '/doctor' },
  { icon: HiCalendar,       label: "Today's schedule",  path: '/doctor#schedule' },
  { icon: HiUsers,          label: 'My patients',       path: '/doctor#patients' },
  { icon: HiDocumentText,   label: 'Session notes',     path: '/doctor#notes' },
  { icon: HiSparkles,       label: 'Prescribe meditation', path: '/doctor#prescribe' },
  { icon: HiCurrencyDollar, label: 'Earnings',          path: '/doctor#earnings' },
]

export default function DoctorSidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { isDark } = useTheme()

  return (
    <>
    <aside className={`fixed inset-y-0 left-0 z-40 hidden h-screen w-56 flex-col overflow-y-auto border-r px-3 py-5 md:flex ${isDark ? 'border-white/10 bg-[#1b1929]' : 'border-white/10 bg-[#123128]'}`}>
      <div className="px-2 mb-6">
        <Logo size="sm" light={false} />
      </div>

      {/* Doctor pill */}
      <div className="mx-2 mb-5 p-3 rounded-2xl bg-white/8 border border-white/10 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full bg-[#f1d9cf] flex items-center justify-center text-xs font-bold text-[#5d423b]">
          AM
        </div>
        <div>
          <div className="text-[11px] font-semibold text-white leading-none">{user?.name}</div>
          <div className="text-[10px] text-[#c6ddca] mt-0.5">Clinical Psychologist</div>
        </div>
      </div>

      <nav className="flex flex-col gap-0.5 flex-1">
        {items.map((item) => {
          const active = item.path === '/doctor' ? location.pathname === '/doctor' && !location.hash : location.hash === item.path.split('#')[1].replace(/^/, '#')
          return (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className={`sidebar-item ${active ? 'active' : ''}`}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              <span className="text-xs">{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="mx-2 mt-4 p-3 rounded-2xl bg-white/8 border border-white/10 text-center">
        <div className="text-[10px] text-[#c6ddca] font-semibold">Status</div>
        <div className="flex items-center justify-center gap-1.5 mt-1">
          <span className="w-2 h-2 rounded-full bg-sage-300 animate-pulse-slow" />
          <span className="text-[11px] text-sage-300">Available · 3 slots open</span>
        </div>
      </div>
    </aside>
    <nav className={`fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t px-1 py-2 md:hidden ${isDark ? 'border-white/10 bg-[#1b1929]/95' : 'border-white/10 bg-[#123128]/95'} backdrop-blur`} aria-label="Clinician navigation">
      {items.slice(0, 5).map((item) => {
        const active = item.path === '/doctor' ? location.pathname === '/doctor' && !location.hash : location.hash === `#${item.path.split('#')[1]}`
        return <button key={item.label} onClick={() => navigate(item.path)} className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-1 py-1 text-[9px] font-semibold ${active ? 'bg-white/15 text-[#cce7d1]' : 'text-[#c5d7c9]'}`}><item.icon className="h-4 w-4" /><span className="truncate">{item.label.replace("Today's ", '').replace('My ', '')}</span></button>
      })}
    </nav>
    </>
  )
}
