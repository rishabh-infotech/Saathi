import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { HiArrowLeft, HiSparkles, HiEllipsisVertical, HiExclamationTriangle } from 'react-icons/hi2'
import Sidebar from '@/components/layout/Sidebar'
import ThemeToggle from '@/components/ui/ThemeToggle'
import ChatWindow from '@/components/chat/ChatWindow'

export default function AICompanion() {
  const navigate = useNavigate()

  return (
    <div className="page-bg flex min-h-screen">
      <Sidebar />

      <div className="flex-1 flex min-h-screen flex-col overflow-hidden pb-16 md:ml-56 md:pb-0">
        {/* Chat header */}
        <header className="bg-[var(--surface)] border-b border-[var(--border)] px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate('/dashboard')}
            className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-muted)] md:hidden transition-colors">
            <HiArrowLeft className="w-5 h-5" />
          </button>

          <div className="w-9 h-9 rounded-full bg-lavender-400/15 flex items-center justify-center relative">
            <HiSparkles className="w-4.5 h-4.5 text-lavender-400" />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-sage-300 rounded-full border-2 border-[var(--surface)]" />
          </div>

          <div className="flex-1">
            <div className="text-sm font-semibold text-[var(--text-primary)]">Saathi companion</div>
            <div className="text-[11px] text-sage-300">Always here · responds instantly</div>
          </div>

          <div className="flex items-center gap-2">
            <motion.button whileTap={{ scale:0.95 }}
              className="hidden sm:flex text-xs px-3 py-1.5 rounded-full border border-[var(--border-mid)]
                text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] transition-colors">
              Start meditation
            </motion.button>
            <motion.button whileTap={{ scale:0.95 }}
              className="hidden sm:flex text-xs px-3 py-1.5 rounded-full border border-sage-300/30
                text-sage-300 hover:bg-sage-300/10 transition-colors">
              My stage
            </motion.button>
            <ThemeToggle />
            <button className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-muted)] transition-colors">
              <HiEllipsisVertical className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Chat */}
        <div className="flex-1 overflow-hidden bg-[var(--bg-layer1)]">
          <ChatWindow />
        </div>

        {/* Crisis footer */}
        <div className="bg-[var(--surface)] border-t border-[var(--border)] px-4 py-2 flex items-center justify-center gap-2">
          <HiExclamationTriangle className="w-3.5 h-3.5 text-red-400" />
          <span className="text-[10px] text-[var(--text-muted)]">
            In immediate danger?{' '}
            <button className="text-red-400 font-semibold hover:underline">Tap here for crisis support</button>
            {' '}· iCall: 9152987821
          </span>
        </div>
      </div>
    </div>
  )
}
