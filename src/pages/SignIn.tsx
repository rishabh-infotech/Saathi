import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { HiEye, HiEyeSlash, HiShieldCheck } from 'react-icons/hi2'
import { FcGoogle } from 'react-icons/fc'
import Logo from '@/components/ui/Logo'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { useAuth } from '@/context/AuthContext'
import type { UserRole } from '@/types'

export default function SignIn() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [role, setRole]         = useState<UserRole>('patient')
  const [loading, setLoading]   = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const user = await login(email, password, role)
      navigate(user.role === 'doctor' ? '/doctor' : user.role === 'volunteer' ? '/volunteer' : user.role === 'admin' ? '/community' : '/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-bg min-h-screen flex">
      {/* Left panel */}
      <div className="hidden md:flex flex-col justify-between w-[45%] bg-[#123128] p-10 relative overflow-hidden">
        <div className="absolute inset-0 hero-mesh" />
        <div className="absolute inset-0 bg-gradient-radial from-sage-300/5 via-transparent to-transparent" />

        <div className="relative z-10">
          <Logo size="md" showTagline light={false} />
        </div>

        <div className="relative z-10">
          <h2 className="font-serif text-4xl text-white mb-3">Welcome back.<br />We saved you a quiet corner.</h2>
          <p className="text-[#b8d1bd] text-sm leading-relaxed">
            Your progress, your community, your care<br />— all right where you left it.
          </p>
        </div>

        {/* Testimonial */}
        <motion.div
          initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.4 }}
          className="relative z-10 bg-white/5 border border-white/10 rounded-2xl p-5"
        >
          <p className="text-navy-200 text-sm italic leading-relaxed mb-3">
            "The meditation bot helped me through 3am anxiety attacks. I didn't even know I needed it until I tried it."
          </p>
          <div className="text-navy-400 text-xs">— Rohan, 28 · Bangalore</div>
        </motion.div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12 bg-[var(--bg-base)]">
        <div className="absolute top-4 right-4 md:top-6 md:right-6">
          <ThemeToggle />
        </div>

        <motion.div
          initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }}
          transition={{ duration:0.55, ease:[0.16,1,0.3,1] }}
          className="w-full max-w-sm"
        >
          <div className="md:hidden mb-8">
            <Logo size="md" showTagline light={false} />
          </div>

          <h1 className="font-serif text-3xl text-[var(--text-primary)] mb-1">Sign in</h1>
          <p className="text-sm text-[var(--text-secondary)] mb-8">Continue your healing journey</p>

          {/* Community access selector */}
          <div className="flex gap-2 mb-6 p-1 bg-[var(--surface)] rounded-xl border border-[var(--border)]">
            {(['patient','admin'] as UserRole[]).map(r => (
              <button key={r} onClick={() => setRole(r)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all
                  ${role===r ? 'bg-sage-300 text-navy-900 shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
              >
                {r === 'patient' ? 'User' : 'Admin'}
              </button>
            ))}
          </div>
          <p className="-mt-4 mb-5 text-center text-[11px] text-[var(--text-muted)]">Use User for patient, psychologist, or volunteer accounts. Admins moderate a small peer circle.</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1.5">Email address</label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com" className="input"
                autoComplete="email"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" className="input pr-10"
                  autoComplete="current-password"
                />
                <button type="button" onClick={() => setShowPw(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-secondary)]">
                  {showPw ? <HiEyeSlash className="w-4 h-4" /> : <HiEye className="w-4 h-4" />}
                </button>
              </div>
              <div className="text-right mt-1">
                <button type="button" className="text-xs text-lavender-400 hover:text-lavender-300">Forgot password?</button>
              </div>
            </div>

            <motion.button
              whileTap={{ scale:0.97 }}
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 text-base flex items-center justify-center gap-2 mt-1"
            >
              {loading ? (
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
              ) : 'Sign in'}
            </motion.button>
          </form>

          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-[var(--border)]" />
            <span className="text-xs text-[var(--text-muted)]">or</span>
            <div className="flex-1 h-px bg-[var(--border)]" />
          </div>

          <button className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-[var(--border-mid)]
            bg-[var(--surface)] text-sm text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors">
            <FcGoogle className="w-5 h-5" /> Continue with Google
          </button>

          <p className="text-center text-sm text-[var(--text-secondary)] mt-6">
            New here?{' '}
            <Link to="/register" className="text-sage-300 hover:text-sage-400 font-medium">Create a free account</Link>
          </p>

          <div className="mt-6 flex items-center justify-center gap-1.5">
            <HiShieldCheck className="w-3.5 h-3.5 text-sage-300" />
            <p className="text-[10px] text-[var(--text-muted)] text-center">
              Anonymous browsing available — no account needed for AI companion & first meditation
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
