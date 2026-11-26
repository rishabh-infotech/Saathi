import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { HiArrowLeft, HiCalendarDays, HiChartBar, HiChatBubbleLeftRight, HiCheckCircle, HiUserGroup } from 'react-icons/hi2'
import Sidebar from '@/components/layout/Sidebar'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { useAuth } from '@/context/AuthContext'
import { clearLegacyJournal, hasJournalVault, legacyJournalEntries, saveJournal as saveEncryptedJournal, unlockJournal, type JournalEntry } from '@/lib/journalVault'

const content = {
  journal: { eyebrow:'Private space', title:'Your journal', description:'A calm record of the moments that matter. Everything you write stays on this device.', icon:<HiChatBubbleLeftRight />, action:'Write a reflection' },
  community: { eyebrow:'Moderated community', title:'New in Mumbai', description:'A low-pressure circle for sharing, listening, and remembering you are not alone.', icon:<HiUserGroup />, action:'Join today’s conversation' },
  sessions: { eyebrow:'Care team', title:'Your sessions', description:'A clear view of your support, without the admin burden.', icon:<HiCalendarDays />, action:'Confirm your next session' },
  progress: { eyebrow:'Your practice', title:'Progress, not perfection', description:'Small patterns become useful when you view them with kindness.', icon:<HiChartBar />, action:'Download my weekly summary' },
} as const
export default function WellbeingHub({ screen }: { screen: keyof typeof content }) {
  if ((screen as string) === 'sessions') return <CounsellingSessions />
  const navigate = useNavigate()
  const item = content[screen]
  const [post, setPost] = useState('')
  const [posts, setPosts] = useState([{ author: 'Nisha', text: 'A slow walk without my phone helped me come back to myself today.', hearts: 12 }, { author: 'Aarav', text: 'What is one kind thing you can offer yourself this evening?', hearts: 8 }])
  const [confirmed, setConfirmed] = useState(() => localStorage.getItem('saathi-session-confirmed') === 'true')
  const [sessionTime, setSessionTime] = useState('Tomorrow · 4:30 PM')
  const [mood, setMood] = useState<number | null>(null)
  const [progress, setProgress] = useState<{ days: { date: string; label: string; value: number }[]; weekly_checkins: number; completed_sessions: number; total_checkins: number }>({ days: [], weekly_checkins: 0, completed_sessions: 0, total_checkins: 0 })
  const [notice, setNotice] = useState('')
  const notify = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(''), 3000) }
  const sharePost = () => {
    const message = post.trim()
    if (!message) return notify('Write a thought to share with the circle.')
    setPosts(current => [{ author: 'You', text: message, hearts: 0 }, ...current]); setPost(''); notify('Shared with the moderated community.')
  }
  const confirmSession = () => { setConfirmed(true); localStorage.setItem('saathi-session-confirmed', 'true'); notify('Your session is confirmed.') }
  const loadProgress = async () => { const token = localStorage.getItem('saathi-token'); if (!token) return; const response = await fetch('/api/progress', { headers: { Authorization: `Bearer ${token}` } }); if (!response.ok) return; const data = await response.json(); setProgress(data); setMood(data.today_mood || null) }
  useEffect(() => { if (screen === 'progress') void loadProgress() }, [screen])
  const recordMood = async (value: number) => { const token = localStorage.getItem('saathi-token'); if (!token) return; const response = await fetch('/api/progress/mood', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ value }) }); if (!response.ok) return notify('Unable to save your check-in.'); await loadProgress(); notify('Today’s check-in was added to your progress.') }
  const downloadSummary = () => {
    const summary = `Saathi weekly summary\nCheck-ins this week: ${progress.weekly_checkins}\nCurrent mood: ${mood || 'not recorded'}\nSessions attended: ${progress.completed_sessions}\n`
    const url = URL.createObjectURL(new Blob([summary], { type: 'text/plain' }))
    const link = document.createElement('a'); link.href = url; link.download = 'saathi-weekly-summary.txt'; link.click(); URL.revokeObjectURL(url); notify('Your weekly summary is downloading.')
  }
  return <div className="min-h-screen bg-[#f7f8f5] pb-20 text-[#18352f] md:pb-0"><Sidebar /><main className="min-h-screen md:ml-56"><header className="flex items-center justify-between border-b border-[#dfe6df] bg-[#f7f8f5]/90 px-5 py-4 backdrop-blur md:px-9"><button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-sm font-semibold text-[#527468]"><HiArrowLeft className="h-4 w-4" />Dashboard</button><ThemeToggle /></header><div className="mx-auto max-w-4xl p-5 md:p-10"><section className="rounded-[2rem] bg-[#173b34] p-7 text-white md:p-10"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-[#b7d2bd]">{item.icon}</div><p className="mt-7 text-xs font-bold uppercase tracking-[.18em] text-[#b7d2bd]">{item.eyebrow}</p><h1 className="mt-2 font-serif text-4xl">{item.title}</h1><p className="mt-4 max-w-lg leading-relaxed text-[#d2e1d5]">{item.description}</p></section>
    {screen === 'journal' && <JournalVault notify={notify} />}
    {screen === 'community' && <section className="mt-6 rounded-[1.75rem] border border-[#dfe6df] bg-white p-5 md:p-7"><h2 className="font-serif text-2xl">Today in the circle</h2><p className="mt-2 text-sm text-[#6d847b]">Share gently. This is a moderated peer space.</p><div className="mt-5 rounded-2xl bg-[#eef6ef] p-4"><textarea value={post} onChange={event => setPost(event.target.value)} placeholder="What would you like to share?" className="h-24 w-full resize-none bg-transparent text-sm outline-none" /><button onClick={sharePost} className="mt-2 rounded-full bg-[#173b34] px-4 py-2 text-xs font-bold text-white">Share with the circle</button></div><div className="mt-5 space-y-3">{posts.map((entry, index) => <article key={`${entry.author}-${index}`} className="rounded-2xl border border-[#edf0ec] p-4"><div className="flex items-center justify-between"><strong className="text-sm">{entry.author}</strong><button onClick={() => setPosts(current => current.map((value, itemIndex) => itemIndex === index ? { ...value, hearts: value.hearts + 1 } : value))} className="text-xs font-semibold text-[#477360]">♥ {entry.hearts}</button></div><p className="mt-2 text-sm leading-relaxed text-[#58736a]">{entry.text}</p></article>)}</div></section>}
    {screen === 'sessions' && <section className="mt-6 rounded-[1.75rem] border border-[#dfe6df] bg-white p-5 md:p-7"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#6d847b]">Next appointment</p><h2 className="mt-2 font-serif text-2xl">Dr. Ananya Mehta</h2><p className="mt-2 text-sm text-[#6d847b]">{sessionTime} · 50 minutes · Audio session</p><span className={`mt-4 inline-block rounded-full px-3 py-1 text-xs font-bold ${confirmed ? 'bg-[#e2f1e3] text-[#3d7450]' : 'bg-[#f8eadc] text-[#956544]'}`}>{confirmed ? 'Confirmed' : 'Awaiting confirmation'}</span></div><select value={sessionTime} onChange={event => { setSessionTime(event.target.value); setConfirmed(false); localStorage.removeItem('saathi-session-confirmed') }} className="rounded-xl border border-[#dbe5d9] px-3 py-2 text-sm"><option>Tomorrow · 4:30 PM</option><option>Friday · 11:00 AM</option><option>Monday · 5:15 PM</option></select></div><div className="mt-6 flex flex-wrap gap-3"><button onClick={confirmSession} className="rounded-full bg-[#173b34] px-5 py-3 text-sm font-bold text-white">{confirmed ? 'Confirmed ✓' : 'Confirm session'}</button><button onClick={() => navigate('/call')} className="rounded-full border border-[#c8dbcb] px-5 py-3 text-sm font-bold text-[#315e50]">Join audio call</button></div></section>}
    {screen === 'progress' && <section className="mt-6 rounded-[1.75rem] border border-[#dfe6df] bg-white p-5 md:p-7"><div className="grid gap-4 sm:grid-cols-3">{[[String(progress.weekly_checkins), 'check-ins this week'], [String(progress.total_checkins), 'total check-ins'], [String(progress.completed_sessions), 'sessions attended']].map(([value, label]) => <div key={label} className="rounded-2xl bg-[#f0ede5] p-4"><p className="font-serif text-3xl">{value}</p><p className="mt-1 text-xs text-[#80786c]">{label}</p></div>)}</div><h2 className="mt-8 font-serif text-2xl">How are you now?</h2><div className="mt-3 flex flex-wrap gap-2">{['Low', 'Tender', 'Okay', 'Good', 'Bright'].map((label, index) => <button key={label} onClick={() => void recordMood(index + 1)} className={`rounded-full px-4 py-2 text-sm font-bold ${mood === index + 1 ? 'bg-[#173b34] text-white' : 'bg-[#eef6ef] text-[#3f6b59]'}`}>{label}</button>)}</div><div className="mt-7 flex h-28 items-end gap-3">{progress.days.map((day, index) => <div key={day.date || index} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className={`w-full shrink-0 rounded-full ${day.value ? 'bg-[#79b78b]' : 'bg-[#e1e6df]'}`} style={{ height: `${day.value ? 12 + day.value * 15 : 8}px` }} /><span className="text-[10px] text-[#6d847b]">{day.label}</span></div>)}</div><button onClick={downloadSummary} className="mt-7 rounded-full border border-[#c8dbcb] px-5 py-3 text-sm font-bold text-[#315e50]">Download weekly summary</button></section>}
  </div></main>{notice && <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#173b34] px-5 py-3 text-sm text-white shadow-xl md:bottom-6">{notice}</div>}</div>
}

function JournalVault({ notify }: { notify: (message: string) => void }) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [unlocked, setUnlocked] = useState(false)
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const existingVault = hasJournalVault()
  const openVault = async () => {
    setError('')
    if (password.length < 8) return setError('Use at least 8 characters for your journal password.')
    if (!existingVault && password !== confirmPassword) return setError('The passwords do not match.')
    try {
      let unlockedEntries: JournalEntry[]
      if (existingVault) unlockedEntries = await unlockJournal(password)
      else {
        unlockedEntries = legacyJournalEntries()
        await saveEncryptedJournal(password, unlockedEntries)
        clearLegacyJournal()
      }
      setEntries(unlockedEntries); setUnlocked(true); setConfirmPassword('')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to open the journal.') }
  }
  const saveReflection = async () => {
    const body = draft.trim()
    if (!body) return
    const next = [{ id: crypto.randomUUID(), createdAt: new Date().toISOString(), body }, ...entries]
    try { await saveEncryptedJournal(password, next); setEntries(next); setDraft(''); notify('Reflection encrypted and saved in your private journal.') }
    catch { setError('Your journal was locked. Enter the password again to continue.'); setUnlocked(false) }
  }
  const folders = entries.reduce<Record<string, JournalEntry[]>>((groups, entry) => {
    const folder = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(entry.createdAt))
    ;(groups[folder] ||= []).push(entry)
    return groups
  }, {})
  if (!unlocked) return <section className="mt-6 rounded-[1.75rem] border border-[#dfe6df] bg-white p-5 md:p-7"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#6d847b]">Private encrypted journal</p><h2 className="mt-2 font-serif text-2xl">{existingVault ? 'Unlock your reflections' : 'Create a journal password'}</h2><p className="mt-2 max-w-xl text-sm text-[#6d847b]">Your password is never saved. It encrypts reflections on this device; if you forget it, saved entries cannot be recovered.</p><input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder={existingVault ? 'Journal password' : 'Create password (8+ characters)'} className="mt-5 w-full rounded-xl border border-[#dbe5d9] px-4 py-3 text-sm outline-none focus:border-[#719b7e]" />{!existingVault && <input type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} placeholder="Confirm password" className="mt-3 w-full rounded-xl border border-[#dbe5d9] px-4 py-3 text-sm outline-none focus:border-[#719b7e]" />}{error && <p className="mt-3 text-sm text-[#b45e58]">{error}</p>}<button onClick={() => void openVault()} className="mt-4 rounded-full bg-[#173b34] px-5 py-3 text-sm font-bold text-white">{existingVault ? 'Unlock journal' : 'Create encrypted journal'}</button></section>
  return <section className="mt-6 rounded-[1.75rem] border border-[#dfe6df] bg-white p-5 md:p-7"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#6d847b]">Private encrypted journal</p><h2 className="mt-1 font-serif text-2xl">Your reflections</h2></div><button onClick={() => { setUnlocked(false); setEntries([]); setPassword(''); setDraft('') }} className="rounded-full border border-[#c8dbcb] px-4 py-2 text-xs font-bold text-[#315e50]">Lock journal</button></div><textarea value={draft} onChange={event => setDraft(event.target.value)} placeholder="What feels most present today?" className="mt-5 h-36 w-full resize-none rounded-2xl border border-[#dbe5d9] p-4 text-sm outline-none focus:border-[#719b7e]" /><button onClick={() => void saveReflection()} className="mt-3 rounded-full bg-[#173b34] px-5 py-3 text-sm font-bold text-white">Encrypt & save reflection</button><div className="mt-8 border-t border-[#edf0ec] pt-5"><p className="text-xs font-bold uppercase tracking-wider text-[#6d847b]">Reflection folders</p>{Object.keys(folders).length === 0 ? <p className="mt-4 text-sm text-[#6d847b]">No saved reflections yet.</p> : <div className="mt-4 space-y-5">{Object.entries(folders).map(([folder, folderEntries]) => <section key={folder}><h3 className="flex items-center gap-2 text-sm font-bold text-[#315e50]">📁 {folder} <span className="text-xs font-normal text-[#779088]">{folderEntries.length}</span></h3><div className="mt-2 space-y-2">{folderEntries.map(entry => <article key={entry.id} className="rounded-2xl bg-[#f5f7f3] p-4"><time className="text-xs font-semibold text-[#779088]">{new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time><p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{entry.body}</p></article>)}</div></section>)}</div>}</div></section>
}

type DoctorProfile = { id: string; name: string; bio: string; education: string; experience_years: number; rating: number; review_count: number; profile_image?: string }

function CounsellingSessions() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [doctors, setDoctors] = useState<DoctorProfile[]>([])
  const [relationship, setRelationship] = useState<{ status: string; doctor_name: string } | null>(null)
  const [chosenDoctor, setChosenDoctor] = useState<DoctorProfile | null>(null)
  const [activeSession, setActiveSession] = useState<{ id: string; mode: string } | null>(null)
  const [notice, setNotice] = useState('')
  const token = localStorage.getItem('saathi-token')
  const notify = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(''), 3000) }
  const load = async () => {
    if (!token) return
    try {
      const [doctorResponse, relationshipResponse, callsResponse] = await Promise.all([fetch('/api/counsellors', { headers: { Authorization: `Bearer ${token}` } }), fetch('/api/patient/counselling', { headers: { Authorization: `Bearer ${token}` } }), fetch('/api/calls', { headers: { Authorization: `Bearer ${token}` } })])
      const doctorData = await doctorResponse.json(); const relationshipData = await relationshipResponse.json(); const callsData = callsResponse.ok ? await callsResponse.json() : { calls: [] }
      if (!doctorResponse.ok || !relationshipResponse.ok) throw new Error('Unable to load counselling options')
      const now = Date.now()
      const currentCall = (callsData.calls || []).find((call: { id: string; kind: string; mode: string; scheduled_for?: string }) => call.kind === 'session' && call.scheduled_for && new Date(call.scheduled_for).getTime() <= now && new Date(call.scheduled_for).getTime() + (30 * 60 * 1000) > now)
      setDoctors(doctorData.doctors || []); setRelationship(relationshipData.relationship || null); setActiveSession(currentCall || null)
    } catch (error) { notify(error instanceof Error ? error.message : 'Unable to load counselling options') }
  }
  useEffect(() => { load(); const timer = window.setInterval(load, 15_000); return () => window.clearInterval(timer) }, [])
  const requestCounselling = async () => {
    if (!chosenDoctor) return
    try {
      const response = await fetch('/api/counselling/request', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ doctor_id: Number(chosenDoctor.id) }) })
      const data = await response.json(); if (!response.ok) throw new Error(data.detail || 'Unable to request counselling')
      setRelationship(data.relationship); setChosenDoctor(null); notify(`Your request was sent to ${data.relationship.doctor_name}.`)
    } catch (error) { notify(error instanceof Error ? error.message : 'Unable to request counselling') }
  }
  const active = relationship?.status === 'active'
  return <div className="min-h-screen bg-[#f7f8f5] pb-20 text-[#18352f] md:pb-0"><Sidebar /><main className="min-h-screen md:ml-56"><header className="flex items-center justify-between border-b border-[#dfe6df] bg-[#f7f8f5]/90 px-5 py-4 backdrop-blur md:px-9"><button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-sm font-semibold text-[#527468]"><HiArrowLeft className="h-4 w-4" />Dashboard</button><ThemeToggle /></header><div className="mx-auto max-w-5xl p-5 md:p-10"><section className="rounded-[2rem] bg-[#173b34] p-7 text-white md:p-10"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#b7d2bd]">Care team</p><h1 className="mt-2 font-serif text-4xl">Find your psychologist</h1><p className="mt-4 max-w-xl leading-relaxed text-[#d2e1d5]">Compare registered clinicians and send a counselling request to the person you choose.</p></section>{relationship && <section className="mt-6 rounded-[1.75rem] border border-[#dfe6df] bg-white p-6"><p className="text-xs font-bold uppercase tracking-wider text-[#6d847b]">Current counselling request</p><h2 className="mt-2 font-serif text-2xl">Dr. {relationship.doctor_name}</h2><p className="mt-2 text-sm text-[#6d847b]">{active ? activeSession ? 'Your 30-minute session is currently active.' : 'Counselling connection active. Your psychologist will schedule a session time.' : 'Waiting for clinician acceptance.'}</p>{activeSession && <button onClick={() => navigate(`/live-call?id=${activeSession.id}`)} className="mt-4 rounded-full bg-[#173b34] px-4 py-2 text-sm font-bold text-white">Join {activeSession.mode} call</button>}</section>}<section className="mt-6"><div className="mb-4"><h2 className="font-serif text-2xl">All psychologist profiles</h2><p className="mt-1 text-sm text-[#6d847b]">{doctors.length} registered and available</p></div><div className="grid gap-4 md:grid-cols-2">{doctors.map(doctor => <PsychologistCard key={doctor.id} doctor={doctor} selected={chosenDoctor?.id === doctor.id} onSelect={() => setChosenDoctor(doctor)} />)}</div>{doctors.length === 0 && <div className="rounded-2xl bg-white p-5 text-sm text-[#6d847b]">No psychologist profiles are available yet.</div>}{chosenDoctor && <div className="sticky bottom-20 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#173b34] p-4 text-white shadow-xl md:bottom-5"><span className="text-sm">Request counselling with Dr. {chosenDoctor.name}?</span><button onClick={requestCounselling} disabled={!user} className="rounded-full bg-[#e0eedf] px-4 py-2 text-sm font-bold text-[#254e40]">Send request</button></div>}</section></div></main>{notice && <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#173b34] px-5 py-3 text-sm text-white shadow-xl md:bottom-6">{notice}</div>}</div>
}

function PsychologistCard({ doctor, selected, onSelect }: { doctor: DoctorProfile; selected: boolean; onSelect: () => void }) { return <article className={`rounded-[1.75rem] border bg-white p-5 ${selected ? 'border-[#719b7e] ring-2 ring-[#dcebdc]' : 'border-[#dfe6df]'}`}><div className="flex items-start justify-between"><div><div className="grid h-11 w-11 overflow-hidden place-items-center rounded-2xl bg-[#e1eee4] font-serif text-[#315e50]">{doctor.profile_image ? <img src={doctor.profile_image} alt="Doctor profile" className="h-full w-full object-cover" /> : doctor.name.slice(0, 2).toUpperCase()}</div><h3 className="mt-4 font-serif text-2xl">Dr. {doctor.name}</h3></div><span className="rounded-full bg-[#eef6ef] px-3 py-1 text-xs font-bold text-[#477360]">Available</span></div><p className="mt-3 text-sm text-[#557269]">{doctor.bio}</p><dl className="mt-5 grid grid-cols-2 gap-3 border-t border-[#edf0ec] pt-4 text-xs"><div><dt className="text-[#82928a]">Education</dt><dd className="mt-1 font-semibold">{doctor.education}</dd></div><div><dt className="text-[#82928a]">Experience</dt><dd className="mt-1 font-semibold">{doctor.experience_years ? `${doctor.experience_years} years` : 'Not listed'}</dd></div><div><dt className="text-[#82928a]">Rating</dt><dd className="mt-1 font-semibold">{doctor.rating ? `★ ${doctor.rating} / 5` : 'No ratings yet'}</dd></div><div><dt className="text-[#82928a]">Reviews</dt><dd className="mt-1 font-semibold">{doctor.review_count}</dd></div></dl><button onClick={onSelect} className={`mt-5 w-full rounded-full px-4 py-3 text-sm font-bold ${selected ? 'bg-[#173b34] text-white' : 'border border-[#c8dbcb] text-[#315e50]'}`}>{selected ? 'Selected' : 'Select psychologist'}</button></article> }

function LegacyCounsellingSessionsOne() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [doctors, setDoctors] = useState<DoctorProfile[]>([])
  const [relationship, setRelationship] = useState<{ status: string; doctor_name: string } | null>(null)
  const [chosenDoctor, setChosenDoctor] = useState<DoctorProfile | null>(null)
  const [notice, setNotice] = useState('')
  const token = localStorage.getItem('saathi-token')
  const notify = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(''), 3000) }
  const load = async () => {
    if (!token) return
    try {
      const [doctorResponse, relationshipResponse] = await Promise.all([fetch('/api/counsellors', { headers: { Authorization: `Bearer ${token}` } }), fetch('/api/patient/counselling', { headers: { Authorization: `Bearer ${token}` } })])
      const doctorData = await doctorResponse.json(); const relationshipData = await relationshipResponse.json()
      if (!doctorResponse.ok || !relationshipResponse.ok) throw new Error('Unable to load counselling options')
      setDoctors(doctorData.doctors || []); setRelationship(relationshipData.relationship || null)
    } catch (error) { notify(error instanceof Error ? error.message : 'Unable to load counselling options') }
  }
  useEffect(() => { load() }, [])
  const requestCounselling = async () => {
    if (!chosenDoctor) return
    try {
      const response = await fetch('/api/counselling/request', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ doctor_id: Number(chosenDoctor.id) }) })
      const data = await response.json(); if (!response.ok) throw new Error(data.detail || 'Unable to request counselling')
      setRelationship(data.relationship); notify(`Your request was sent to ${data.relationship.doctor_name}.`)
    } catch (error) { notify(error instanceof Error ? error.message : 'Unable to request counselling') }
  }
  const active = relationship?.status === 'active'
  return <div className="min-h-screen bg-[#f7f8f5] pb-20 text-[#18352f] md:pb-0"><Sidebar /><main className="min-h-screen md:ml-56"><header className="flex items-center justify-between border-b border-[#dfe6df] bg-[#f7f8f5]/90 px-5 py-4 backdrop-blur md:px-9"><button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-sm font-semibold text-[#527468]"><HiArrowLeft className="h-4 w-4" />Dashboard</button><ThemeToggle /></header><div className="mx-auto max-w-5xl p-5 md:p-10"><section className="rounded-[2rem] bg-[#173b34] p-7 text-white md:p-10"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#b7d2bd]">Care team</p><h1 className="mt-2 font-serif text-4xl">Find your psychologist</h1><p className="mt-4 max-w-xl leading-relaxed text-[#d2e1d5]">Review real registered clinicians, then request counselling with the person who feels right. Your profile is shared only after they accept.</p></section>{relationship ? <section className="mt-6 rounded-[1.75rem] border border-[#dfe6df] bg-white p-6"><p className="text-xs font-bold uppercase tracking-wider text-[#6d847b]">Your counselling connection</p><h2 className="mt-2 font-serif text-2xl">{relationship.doctor_name}</h2><p className="mt-3 text-sm text-[#6d847b]">{active ? 'Your psychologist has accepted your request. You can now arrange a session.' : 'Your request is waiting for the psychologist to accept it.'}</p>{active && <button onClick={() => navigate('/call')} className="mt-5 rounded-full bg-[#173b34] px-5 py-3 text-sm font-bold text-white">Join audio call</button>}</section> : <section className="mt-6"><div className="mb-4 flex items-end justify-between"><div><h2 className="font-serif text-2xl">Available psychologists</h2><p className="mt-1 text-sm text-[#6d847b]">{doctors.length} registered and available</p></div></div>{doctors.length === 0 ? <div className="rounded-[1.75rem] border border-[#dfe6df] bg-white p-6 text-sm text-[#6d847b]">No registered psychologists are available yet.</div> : <div className="grid gap-4 md:grid-cols-2">{doctors.map(doctor => <article key={doctor.id} className={`rounded-[1.75rem] border bg-white p-5 transition ${chosenDoctor?.id === doctor.id ? 'border-[#719b7e] ring-2 ring-[#dcebdc]' : 'border-[#dfe6df]'}`}><div className="flex items-start justify-between gap-4"><div><div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e1eee4] font-serif text-[#315e50]">{doctor.name.slice(0, 2).toUpperCase()}</div><h3 className="mt-4 font-serif text-2xl">Dr. {doctor.name}</h3></div><span className="rounded-full bg-[#eef6ef] px-3 py-1 text-xs font-bold text-[#477360]">Available</span></div><p className="mt-3 text-sm leading-relaxed text-[#557269]">{doctor.bio}</p><dl className="mt-5 grid grid-cols-2 gap-3 border-t border-[#edf0ec] pt-4 text-xs"><div><dt className="text-[#82928a]">Education</dt><dd className="mt-1 font-semibold text-[#315e50]">{doctor.education}</dd></div><div><dt className="text-[#82928a]">Experience</dt><dd className="mt-1 font-semibold text-[#315e50]">{doctor.experience_years ? `${doctor.experience_years} years` : 'Not listed'}</dd></div><div><dt className="text-[#82928a]">Rating</dt><dd className="mt-1 font-semibold text-[#315e50]">{doctor.rating ? `★ ${doctor.rating}` : 'No ratings yet'}</dd></div><div><dt className="text-[#82928a]">Reviews</dt><dd className="mt-1 font-semibold text-[#315e50]">{doctor.review_count}</dd></div></dl><button onClick={() => setChosenDoctor(doctor)} className={`mt-5 w-full rounded-full px-4 py-3 text-sm font-bold ${chosenDoctor?.id === doctor.id ? 'bg-[#173b34] text-white' : 'border border-[#c8dbcb] text-[#315e50]'}`}>{chosenDoctor?.id === doctor.id ? 'Selected' : 'View & select'}</button></article>)}</div>}{chosenDoctor && <div className="sticky bottom-20 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#173b34] p-4 text-white shadow-xl md:bottom-5"><span className="text-sm">Request counselling with Dr. {chosenDoctor.name}?</span><button onClick={requestCounselling} disabled={!user} className="rounded-full bg-[#e0eedf] px-4 py-2 text-sm font-bold text-[#254e40]">Send request</button></div>}</section>}</div></main>{notice && <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#173b34] px-5 py-3 text-sm text-white shadow-xl md:bottom-6">{notice}</div>}</div>
}

function LegacyCounsellingSessionsTwo() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [doctors, setDoctors] = useState<{ id: string; name: string }[]>([])
  const [relationship, setRelationship] = useState<{ status: string; doctor_name: string } | null>(null)
  const [doctorId, setDoctorId] = useState('')
  const [notice, setNotice] = useState('')
  const token = localStorage.getItem('saathi-token')
  const notify = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(''), 3000) }
  const load = async () => {
    if (!token) return
    try {
      const [doctorResponse, relationshipResponse] = await Promise.all([
        fetch('/api/counsellors', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/patient/counselling', { headers: { Authorization: `Bearer ${token}` } }),
      ])
      const doctorData = await doctorResponse.json(); const relationshipData = await relationshipResponse.json()
      if (!doctorResponse.ok || !relationshipResponse.ok) throw new Error('Unable to load counselling options')
      setDoctors(doctorData.doctors || []); setRelationship(relationshipData.relationship || null)
    } catch (error) { notify(error instanceof Error ? error.message : 'Unable to load counselling options') }
  }
  useEffect(() => { load() }, [])
  const requestCounselling = async () => {
    if (!doctorId) return notify('Choose a registered psychologist first.')
    try {
      const response = await fetch('/api/counselling/request', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ doctor_id: Number(doctorId) }) })
      const data = await response.json(); if (!response.ok) throw new Error(data.detail || 'Unable to request counselling')
      setRelationship(data.relationship); notify(`Your request was sent to ${data.relationship.doctor_name}.`)
    } catch (error) { notify(error instanceof Error ? error.message : 'Unable to request counselling') }
  }
  const active = relationship?.status === 'active'
  return <div className="min-h-screen bg-[#f7f8f5] pb-20 text-[#18352f] md:pb-0"><Sidebar /><main className="min-h-screen md:ml-56"><header className="flex items-center justify-between border-b border-[#dfe6df] bg-[#f7f8f5]/90 px-5 py-4 backdrop-blur md:px-9"><button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-sm font-semibold text-[#527468]"><HiArrowLeft className="h-4 w-4" />Dashboard</button><ThemeToggle /></header><div className="mx-auto max-w-3xl p-5 md:p-10"><section className="rounded-[2rem] bg-[#173b34] p-7 text-white md:p-10"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#b7d2bd]">Care team</p><h1 className="mt-2 font-serif text-4xl">Your counselling</h1><p className="mt-4 max-w-lg leading-relaxed text-[#d2e1d5]">Choose a registered psychologist. Only a clinician who accepts your request can see you in their patient dashboard.</p></section><section className="mt-6 rounded-[1.75rem] border border-[#dfe6df] bg-white p-5 md:p-7">{relationship ? <><p className="text-xs font-bold uppercase tracking-wider text-[#6d847b]">Your request</p><h2 className="mt-2 font-serif text-2xl">{relationship.doctor_name}</h2><p className="mt-3 text-sm text-[#6d847b]">{active ? 'Your counselling connection is active. You can now arrange your session.' : 'Your request is waiting for the psychologist to accept it.'}</p><div className="mt-5 flex flex-wrap gap-3">{active && <button onClick={() => navigate('/call')} className="rounded-full bg-[#173b34] px-5 py-3 text-sm font-bold text-white">Join audio call</button>}<button onClick={() => { setRelationship(null); setDoctorId('') }} className="rounded-full border border-[#c8dbcb] px-5 py-3 text-sm font-bold text-[#315e50]">Choose another psychologist</button></div></> : <><h2 className="font-serif text-2xl">Choose your psychologist</h2><p className="mt-2 text-sm text-[#6d847b]">Only registered doctor accounts are shown here.</p><select value={doctorId} onChange={event => setDoctorId(event.target.value)} className="mt-5 w-full rounded-xl border border-[#dbe5d9] px-3 py-3 text-sm"><option value="">Select psychologist…</option>{doctors.map(doctor => <option key={doctor.id} value={doctor.id}>{doctor.name}</option>)}</select>{doctors.length === 0 && <p className="mt-3 text-sm text-[#9a6a52]">No psychologists are registered yet. Ask your clinician to create a doctor account first.</p>}<button onClick={requestCounselling} disabled={!doctorId || !user} className="mt-4 rounded-full bg-[#173b34] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">Request counselling</button></>}</section></div></main>{notice && <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#173b34] px-5 py-3 text-sm text-white shadow-xl md:bottom-6">{notice}</div>}</div>
}

function LegacyHub({screen}:{screen:keyof typeof content}) {
 const navigate = useNavigate(); const item = content[screen]; const [done,setDone] = useState(false)
 return <div className="min-h-screen bg-[#f7f8f5] text-[#18352f]"><Sidebar/><main className="min-h-screen md:ml-56"><header className="flex items-center justify-between border-b border-[#dfe6df] px-5 py-4 md:px-9"><button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-sm font-semibold text-[#527468]"><HiArrowLeft className="h-4 w-4"/>Dashboard</button><ThemeToggle/></header><div className="mx-auto max-w-4xl p-5 md:p-12"><div className="rounded-[2rem] bg-[#173b34] p-7 text-white md:p-10"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-[#b7d2bd]">{item.icon}</div><p className="mt-8 text-xs font-bold uppercase tracking-[.18em] text-[#b7d2bd]">{item.eyebrow}</p><h1 className="mt-2 font-serif text-4xl">{item.title}</h1><p className="mt-4 max-w-lg leading-relaxed text-[#d2e1d5]">{item.description}</p></div><div className="mt-6 rounded-[1.75rem] border border-[#dfe6df] bg-white p-6"><h2 className="font-serif text-2xl">A thoughtful next step</h2><p className="mt-2 text-sm leading-relaxed text-[#6d847b]">This demo keeps your actions local and ready to connect to a secure API when you are. You can still try the complete interaction flow now.</p>{screen==='community' && <div className="mt-5 rounded-2xl bg-[#eef6ef] p-4 text-sm"><strong>Today in the circle:</strong><p className="mt-1 text-[#557269]">“What helps you feel grounded in a new city?” — 18 people are listening.</p></div>}{screen==='sessions' && <div className="mt-5 rounded-2xl bg-[#f7f0e6] p-4 text-sm"><strong>Tomorrow · 4:30 PM</strong><p className="mt-1 text-[#856e5f]">Audio appointment with Dr. Ananya Mehta · 50 minutes</p><button onClick={() => navigate('/call')} className="mt-4 rounded-full bg-[#173b34] px-4 py-2 text-xs font-bold text-white">Join audio call</button></div>}{screen==='progress' && <div className="mt-5 grid grid-cols-3 gap-3">{[['5','check-ins'],['47','day rhythm'],['12','sessions']].map(x=><div key={x[1]} className="rounded-2xl bg-[#f0ede5] p-4"><p className="font-serif text-2xl">{x[0]}</p><p className="text-xs text-[#80786c]">{x[1]}</p></div>)}</div>}<button onClick={() => setDone(true)} className="mt-6 rounded-full bg-[#173b34] px-5 py-3 text-sm font-semibold text-white">{done ? <><HiCheckCircle className="mr-1 inline h-4 w-4"/>Done</> : item.action}</button></div></div></main></div>
}
