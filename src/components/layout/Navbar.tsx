import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { HiMenu, HiX } from 'react-icons/hi'
import Logo from '@/components/ui/Logo'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { useAuth } from '@/context/AuthContext'

const navLinks = [
  { label: 'How it works', href: '#how' },
  { label: 'Meditation',   href: '#meditation' },
  { label: 'Community',    href: '#community' },
  { label: 'For doctors',  href: '#doctors' },
  { label: 'Pricing',      href: '#pricing' },
]

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate   = useNavigate()
  const location   = useLocation()
  const { isAuthenticated, user, logout } = useAuth()
  const isLanding  = location.pathname === '/'

  return (
    <header className="sticky top-0 z-50 bg-[var(--nav-bg)] border-b border-white/[0.07] backdrop-blur-md">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">

        {/* Logo */}
        <Logo size="md" showTagline={false} light />

        {/* Desktop links — only on landing */}
        {isLanding && (
          <div className="hidden md:flex items-center gap-6">
            {navLinks.map(l => (
              <a key={l.label} href={l.href} className="nav-link">{l.label}</a>
            ))}
          </div>
        )}

        {/* Right side */}
        <div className="flex items-center gap-3">
          <ThemeToggle />

          {isAuthenticated ? (
            <div className="hidden md:flex items-center gap-3">
              <span className="text-sm text-[var(--text-secondary)]">
                {user?.name}
              </span>
              <button
                onClick={() => { logout(); navigate('/') }}
                className="btn-ghost text-xs px-4 py-2"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-3">
              <button onClick={() => navigate('/signin')}  className="nav-link">Sign in</button>
              <button onClick={() => navigate('/register')} className="btn-primary text-xs px-5 py-2.5">
                Begin your journey
              </button>
            </div>
          )}

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            onClick={() => setMenuOpen(o => !o)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <HiX className="w-5 h-5" /> : <HiMenu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="md:hidden overflow-hidden bg-[var(--nav-bg)] border-t border-white/[0.07]"
          >
            <div className="px-4 py-4 flex flex-col gap-3">
              {isLanding && navLinks.map(l => (
                <a
                  key={l.label}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="nav-link text-base py-1"
                >
                  {l.label}
                </a>
              ))}
              {isAuthenticated ? (
                <button
                  onClick={() => { logout(); navigate('/'); setMenuOpen(false) }}
                  className="btn-ghost mt-2 w-full"
                >
                  Sign out
                </button>
              ) : (
                <>
                  <button onClick={() => { navigate('/signin'); setMenuOpen(false) }}
                    className="btn-ghost w-full">Sign in</button>
                  <button onClick={() => { navigate('/register'); setMenuOpen(false) }}
                    className="btn-primary w-full">Begin your journey</button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
