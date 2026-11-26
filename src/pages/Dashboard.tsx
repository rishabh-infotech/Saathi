import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { HiArrowRight, HiBookOpen, HiCalendarDays, HiChatBubbleLeftRight, HiCheckCircle, HiChevronRight, HiFire, HiHeart, HiPhone, HiSparkles, HiXMark } from 'react-icons/hi2'
import Sidebar from '@/components/layout/Sidebar'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'

const moods = [{ icon:'🌧️', name:'Low', value:1 }, { icon:'🌱', name:'Tender', value:2 }, { icon:'🌤️', name:'Okay', value:3 }, { icon:'☀️', name:'Good', value:4 }, { icon:'✨', name:'Bright', value:5 }]
type MoodEntry = { date: string; value: number; label: string }

export default function Dashboard() {
  const { user, logout } = useAuth(); const navigate = useNavigate()
  const { isDark } = useTheme()
  const [now, setNow] = useState(() => new Date())
  const [counselling, setCounselling] = useState<{ status: string; doctor_name: string } | null>(null)
  const [nextSession, setNextSession] = useState<{ id: string; doctor_name?: string; mode: string; scheduled_for?: string } | null>(null)
  const [recommendation, setRecommendation] = useState<{ recommended_stage: string; reason: string; mood_average: number | null; emotion_averages: { label: string; score: number }[] } | null>(null)
  const [moodHistory, setMoodHistory] = useState<MoodEntry[]>([])
  const [mood, setMood] = useState<number | null>(null)
  const [journal, setJournal] = useState(''); const [showJournal, setShowJournal] = useState(false); const [toast, setToast] = useState(''); const [tasks, setTasks] = useState([true, false, false])
  const notify = (m:string) => { setToast(m); window.setTimeout(() => setToast(''), 2800) }
  const loadProgress = async () => {
    const token = localStorage.getItem('saathi-token'); if (!token) return
    const response = await fetch('/api/progress', { headers: { Authorization: `Bearer ${token}` } })
    if (!response.ok) return
    const data = await response.json(); setMoodHistory(data.days || []); setMood(data.today_mood || null)
  }
  const saveMood = async (value: number, name: string) => {
    const token = localStorage.getItem('saathi-token'); if (!token) return
    const response = await fetch('/api/progress/mood', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ value }) })
    if (!response.ok) return notify('Unable to save your check-in.')
    await loadProgress(); notify(`${name} noted. Thanks for checking in.`)
  }
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => { void loadProgress() }, [])
  useEffect(() => {
    const token = localStorage.getItem('saathi-token')
    if (!token) return
    const loadSessions = async () => {
      try {
        const response = await fetch('/api/calls', { headers: { Authorization: `Bearer ${token}` } })
        const data = response.ok ? await response.json() : { calls: [] }
        const upcoming = (data.calls || []).filter((call: { kind: string; status: string; scheduled_for?: string }) => call.kind === 'session' && call.status === 'waiting' && call.scheduled_for).sort((a: { scheduled_for: string }, b: { scheduled_for: string }) => new Date(a.scheduled_for).getTime() - new Date(b.scheduled_for).getTime())[0]
        setNextSession(upcoming || null)
      } catch { setNextSession(null) }
    }
    loadSessions(); const timer = window.setInterval(loadSessions, 10_000); return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    const token = localStorage.getItem('saathi-token')
    if (!token) return
    fetch('/api/patient/counselling', { headers: { Authorization: `Bearer ${token}` } })
      .then(response => response.ok ? response.json() : null)
      .then(data => setCounselling(data?.relationship || null))
      .catch(() => setCounselling(null))
  }, [])
  useEffect(() => {
    const token = localStorage.getItem('saathi-token')
    if (!token) return
    fetch('/api/home-recommendation', { headers: { Authorization: `Bearer ${token}` } })
      .then(response => response.ok ? response.json() : null)
      .then(data => setRecommendation(data))
      .catch(() => setRecommendation(null))
  }, [])
  const saveJournal = () => {
    const reflection = journal.trim()
    if (!reflection) return
    let entries: string[] = []
    try { entries = JSON.parse(localStorage.getItem('saathi-journal-entries') || '[]') } catch { /* start a new private journal */ }
    localStorage.setItem('saathi-journal-entries', JSON.stringify([reflection, ...entries]))
    localStorage.removeItem('saathi-journal')
    setJournal(''); setShowJournal(false); notify('Your private reflection has been saved.')
  }
  const dateLabel = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).format(now)
  const timeLabel = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(now)
  const week = moodHistory
  const weeklyCheckIns = week.filter(day => day.value > 0).length
  return <div className={`dashboard-theme min-h-screen pb-20 md:pb-0 ${isDark ? 'bg-[#10201c] text-[#edf5ee]' : 'bg-[#f7f8f5] text-[#18352f]'}`}><Sidebar /><main className="min-h-screen md:ml-56">
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#dfe6df] bg-[#f7f8f5]/90 px-5 py-4 backdrop-blur md:px-9"><div><p aria-live="polite" className="text-xs font-semibold uppercase tracking-[.18em] text-[#6d847b]">{dateLabel} · {timeLabel}</p><h1 className="mt-1 font-serif text-2xl">Hello, {user?.name?.split(' ')[0] || 'there'}.</h1></div><div className="flex items-center gap-3"><button onClick={() => navigate('/call-options')} title="Call options" className="grid h-10 w-10 place-items-center rounded-full border border-[#c8dbcb] text-[#245742] hover:bg-[#e2f0e4]"><HiPhone className="h-4 w-4"/></button><button onClick={() => navigate('/journal')} className="hidden rounded-full bg-[#173b34] px-4 py-2 text-sm font-semibold text-white sm:block">Reflect</button><ThemeToggle /><button onClick={() => { logout(); navigate('/') }} className="text-xs font-semibold text-[#6d847b] hover:text-[#173b34]">Sign out</button></div></header>
    <div className="mx-auto max-w-7xl p-5 md:p-9">
      <section className="overflow-hidden rounded-[2rem] bg-[#173b34] px-6 py-7 text-white shadow-xl shadow-emerald-950/10 md:px-9 md:py-9"><div className="flex flex-col justify-between gap-6 md:flex-row md:items-end"><div><p className="text-sm text-[#b7d2bd]">A little care can change the shape of a day.</p><h2 className="mt-2 max-w-xl font-serif text-3xl leading-tight md:text-4xl">How are you arriving today?</h2></div><div className="rounded-2xl bg-white/10 px-4 py-3 text-sm"><span className="text-[#b7d2bd]">Your rhythm</span><strong className="ml-2 text-xl">{weeklyCheckIns} days</strong> ✦</div></div><div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">{moods.map(m => <button key={m.name} onClick={() => void saveMood(m.value, m.name)} className={`rounded-2xl border p-4 text-left transition ${mood === m.value ? 'border-[#bce8c5] bg-[#bce8c5] text-[#102b23] shadow-lg shadow-black/20' : 'border-white/10 bg-white/5 text-white hover:bg-white/15'}`}><span className="text-2xl">{m.icon}</span><span className="ml-2 text-sm font-semibold">{m.name}</span>{mood === m.value && <HiCheckCircle className="float-right mt-1 h-4 w-4" />}</button>)}</div></section>
      <section className="mt-7 grid gap-5 xl:grid-cols-[1.35fr_.85fr]"><div className="rounded-[1.75rem] border border-[#dfe6df] bg-white p-5 md:p-6"><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#779088]">Today’s gentle plan</p><h2 className="mt-1 font-serif text-2xl">One thing at a time.</h2></div><button onClick={() => navigate('/meditation')} className="rounded-full bg-[#dcefe0] p-2 text-[#245742]"><HiArrowRight className="h-5 w-5" /></button></div><div className="mt-6 grid gap-3 sm:grid-cols-3"><Action onClick={() => navigate('/meditation')} icon={<HiSparkles />} meta="5 min" title="Reset your nervous system" text="Guided breathwork" tone="bg-[#eef6ef]" /><Action onClick={() => navigate('/journal')} icon={<HiBookOpen />} meta="2 min" title="Clear your head" text="Private encrypted journal" tone="bg-[#f7f0e6]" /><Action onClick={() => navigate('/companion')} icon={<HiChatBubbleLeftRight />} meta="Anytime" title="Talk it through" text="With your companion" tone="bg-[#f0eff9]" /></div></div><div className="rounded-[1.75rem] bg-[#f0ede5] p-5 md:p-6"><div className="flex justify-between"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#8b806e]">This week</p><h2 className="mt-1 font-serif text-2xl">Your mood rhythm</h2></div><button onClick={() => navigate('/progress')} className="text-xs font-semibold text-[#5b766a]">Details <HiChevronRight className="inline h-3 w-3" /></button></div><div className="mt-7 flex h-24 items-end justify-between gap-2">{week.map((day, i) => <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className={`w-full max-w-7 shrink-0 rounded-full ${day.value ? 'bg-[#8fbea0]' : 'bg-[#ddd8cf]'}`} style={{ height: `${day.value ? 12 + day.value * 15 : 8}px` }} /><span className="text-[10px] text-[#887f70]">{day.label}</span></div>)}</div><p className="mt-2 text-xs text-[#77766e]">{weeklyCheckIns ? `You checked in ${weeklyCheckIns} of 7 days. That’s a practice.` : 'No check-ins recorded this week yet.'}</p></div></section>
      <section className="mt-5"><SupportPathCard recommendation={recommendation} onNavigate={navigate} /></section>
      <section className="mt-5 grid gap-5 lg:grid-cols-3">
        <CounsellingCard relationship={counselling} nextSession={nextSession} onStart={() => navigate('/sessions')} onCall={() => nextSession ? navigate(`/live-call?id=${nextSession.id}`) : navigate('/call')} />
        <div className="rounded-[1.75rem] border border-[#dfe6df] bg-white p-5"><Label icon={<HiFire />} text="Small wins" /><div className="mt-4 space-y-3">{['Morning breathing exercise','Mood journal — 3 entries','CBT thought record'].map((task,i) => <button key={task} onClick={() => setTasks(p => p.map((v,j) => i===j ? !v : v))} className="flex w-full items-center gap-3 text-left text-sm"><span className={`grid h-5 w-5 place-items-center rounded-full border ${tasks[i] ? 'border-[#4e8b68] bg-[#4e8b68] text-white' : 'border-[#bdc9c0]'}`}>{tasks[i] && '✓'}</span><span className={tasks[i] ? 'text-[#87958d] line-through' : ''}>{task}</span></button>)}</div></div>
        <div className="rounded-[1.75rem] bg-[#e1eee4] p-5"><Label icon={<HiHeart />} text="Your circle" /><p className="mt-5 font-serif text-xl">New in Mumbai</p><p className="mt-1 text-sm text-[#5e776b]">A quiet, moderated space with 342 people who get it.</p><button onClick={() => navigate('/community')} className="mt-5 rounded-full bg-[#173b34] px-4 py-2 text-sm font-semibold text-white">Visit the circle</button></div>
      </section>
    </div></main><AnimatePresence>{showJournal && <Journal value={journal} onChange={setJournal} close={() => setShowJournal(false)} save={saveJournal} viewSaved={() => { setShowJournal(false); navigate('/journal') }} />}</AnimatePresence><AnimatePresence>{toast && <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:12}} className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-[#173b34] px-5 py-3 text-sm text-white shadow-xl">{toast}</motion.div>}</AnimatePresence></div>
}
function Action({onClick,icon,meta,title,text,tone}:{onClick:()=>void,icon:React.ReactNode,meta:string,title:string,text:string,tone:string}) { return <button onClick={onClick} className={`${tone} rounded-2xl p-4 text-left transition hover:-translate-y-0.5`}>{icon}<p className="mt-6 text-xs font-bold uppercase tracking-wider text-[#6d847b]">{meta}</p><p className="mt-1 font-semibold">{title}</p><p className="mt-1 text-xs text-[#6d847b]">{text}</p></button> }
function Label({icon,text}:{icon:React.ReactNode,text:string}) { return <div className="flex items-center gap-2 text-[#4e7d66]"><span className="h-5 w-5">{icon}</span><span className="text-xs font-bold uppercase tracking-[.14em]">{text}</span></div> }
function SupportPathCard({ recommendation, onNavigate }: { recommendation: { recommended_stage: string; reason: string; mood_average: number | null; emotion_averages: { label: string; score: number }[] } | null; onNavigate: (path: string) => void }) {
  const stage = recommendation?.recommended_stage || 'AI companion'
  const route = stage.includes('Psychologist') ? '/sessions' : stage.includes('volunteer') ? '/call-options' : stage.includes('community') ? '/community' : '/companion'
  const action = stage.includes('Psychologist') ? 'Connect with a psychologist' : stage.includes('volunteer') ? 'Talk to a volunteer' : stage.includes('community') ? 'Visit your community' : 'Open companion'
  const emotions = recommendation?.emotion_averages?.map(item => item.label).join(' · ')
  return <div className="overflow-hidden rounded-[1.75rem] border-2 border-[#9dc8a5] bg-gradient-to-r from-[#e3f1e4] via-[#f6f9ed] to-[#e6edf8] p-5 shadow-[0_14px_35px_-28px_rgba(21,72,55,.8)]"><div className="flex flex-wrap items-start justify-between gap-4"><div><Label icon={<HiHeart />} text="Recommended support path" /><p className="mt-3 font-serif text-2xl">{stage}</p><p className="mt-1 max-w-2xl text-sm text-[#47665a]">{recommendation?.reason || 'Complete a chat or mood check-in to personalise your next step.'}</p>{emotions && <p className="mt-3 text-xs font-semibold text-[#567568]">Weekly emotions: {emotions}</p>}</div><button onClick={() => onNavigate(route)} className="rounded-full bg-[#173b34] px-5 py-3 text-sm font-semibold text-white shadow-lg">{action}</button></div></div>
}
function CounsellingCard({ relationship, nextSession, onStart, onCall }: { relationship: { status: string; doctor_name: string; doctor_id?: string } | null; nextSession: { id: string; doctor_name?: string; mode: string; scheduled_for?: string } | null; onStart: () => void; onCall: () => void }) {
  const isActive = relationship?.status === 'active'
  const [rating, setRating] = useState(0)
  const rate = async (stars: number) => { if (!relationship?.doctor_id) return; const response = await fetch(`/api/doctors/${relationship.doctor_id}/rating`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('saathi-token')}` }, body: JSON.stringify({ stars }) }); if (response.ok) setRating(stars) }
  const sessionLabel = nextSession?.scheduled_for ? new Date(nextSession.scheduled_for).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''
  const canJoin = Boolean(nextSession?.scheduled_for && new Date(nextSession.scheduled_for).getTime() <= Date.now() && new Date(nextSession.scheduled_for).getTime() + (30 * 60 * 1000) > Date.now())
  return <div className="rounded-[1.75rem] border border-[#dfe6df] bg-white p-5"><Label icon={<HiCalendarDays />} text={nextSession ? 'Next session' : isActive ? 'Your psychologist' : 'Counselling'} />{nextSession ? <><p className="mt-5 font-serif text-xl">Dr. {nextSession.doctor_name || relationship?.doctor_name || 'Your psychologist'}</p><p className="mt-1 text-sm text-[#71837b]">{sessionLabel} · {nextSession.mode === 'video' ? 'Video call' : 'Audio call'} · 30 min</p><div className="mt-5 flex flex-wrap gap-3">{canJoin ? <button onClick={onCall} className="rounded-full bg-[#173b34] px-4 py-2 text-sm font-bold text-white">Join {nextSession.mode} call →</button> : <span className="rounded-full bg-[#edf4ea] px-4 py-2 text-sm font-semibold text-[#577369]">{nextSession.scheduled_for && new Date(nextSession.scheduled_for).getTime() + (30 * 60 * 1000) <= Date.now() ? 'This 30-minute call window has closed' : 'Call link activates at the scheduled time'}</span>}<button onClick={onStart} className="text-sm font-bold text-[#245742]">View sessions →</button></div></> : relationship ? <><p className="mt-5 font-serif text-xl">Dr. {relationship.doctor_name}</p><p className="mt-1 text-sm text-[#71837b]">{isActive ? 'Counselling connection active — no session scheduled yet.' : 'Request awaiting clinician acceptance'}</p>{isActive && <div className="mt-4"><p className="text-xs font-semibold text-[#71837b]">Rate your experience</p><div className="mt-1 flex gap-1">{[1,2,3,4,5].map(star => <button key={star} onClick={() => rate(star)} className={`text-xl ${star <= rating ? 'text-[#d59e42]' : 'text-[#c8d5ca]'}`} aria-label={`Give ${star} stars`}>★</button>)}</div></div>}<div className="mt-5 flex flex-wrap gap-3"><button onClick={onStart} className="text-sm font-bold text-[#245742]">View sessions →</button></div></> : <><p className="mt-5 font-serif text-xl">Start counselling</p><p className="mt-1 text-sm text-[#71837b]">Browse registered psychologists and choose who feels right for you.</p><button onClick={onStart} className="mt-5 rounded-full bg-[#173b34] px-4 py-2 text-sm font-bold text-white">Find a psychologist</button></>}</div>
}
function Journal({value,onChange,close,save,viewSaved}:{value:string,onChange:(v:string)=>void,close:()=>void,save:()=>void,viewSaved:()=>void}) { return <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center bg-[#102a25]/35 p-4"><motion.div initial={{y:18,scale:.98}} animate={{y:0,scale:1}} className="w-full max-w-lg rounded-[2rem] bg-[#fffdf8] p-6 shadow-2xl"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#ae7550]">Private reflection</p><h2 className="mt-1 font-serif text-2xl">What do you need more of today?</h2></div><button onClick={close}><HiXMark className="h-5 w-5" /></button></div><textarea value={value} onChange={e=>onChange(e.target.value)} autoFocus placeholder="Write without editing yourself…" className="mt-5 h-36 w-full resize-none rounded-2xl border border-[#eadfd0] bg-white p-4 text-sm outline-none focus:border-[#b98a68]"/><div className="mt-4 flex flex-wrap justify-end gap-2"><button onClick={viewSaved} className="px-4 py-2 text-sm font-semibold text-[#315e50]">View saved reflections</button><button onClick={close} className="px-4 py-2 text-sm text-[#6f7f77]">Not now</button><button onClick={save} className="rounded-full bg-[#173b34] px-5 py-2 text-sm font-semibold text-white">Save reflection</button></div></motion.div></motion.div> }
