import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { HiClock, HiExclamationTriangle, HiCheckCircle, HiSparkles, HiArrowTrendingUp } from 'react-icons/hi2'
import DoctorSidebar from '@/components/layout/DoctorSidebar'
import ThemeToggle from '@/components/ui/ThemeToggle'
import StatCard from '@/components/ui/StatCard'
import { useAuth } from '@/context/AuthContext'
import { useLocation, useNavigate } from 'react-router-dom'

const schedule = [
  { time:'10:00 AM', name:'Priya S.', session:'Session 8', note:'Mood improved · meditation adherent', status:'join' as const, flagged:false },
  { time:'11:30 AM', name:'Rahul M.', session:'Session 3', note:'AI flagged: mood dip this week', status:'review' as const, flagged:true },
  { time:'2:00 PM',  name:'Meera K.', session:'Intake',    note:'New patient · routed from mentor stage', status:'prepare' as const, flagged:false },
]

const alerts = [
  { initials:'RM', name:'Rahul M.', color:'bg-amber-400/15 text-amber-400', severity:'warning' as const,
    message:'3 consecutive mood dips · skipped meditation 4 days' },
  { initials:'PS', name:'Priya S.', color:'bg-sage-300/15 text-sage-300', severity:'info' as const,
    message:'47-day streak · mood improving consistently' },
]

const statusStyles = {
  join:    { label:'Join',    cls:'bg-sage-300 text-navy-900' },
  review:  { label:'Review',  cls:'bg-amber-400/20 text-amber-400 border border-amber-400/30' },
  prepare: { label:'Prepare', cls:'bg-[var(--surface-hover)] text-[var(--text-secondary)] border border-[var(--border-mid)]' },
}

const PATIENTS = ['Priya S.', 'Rahul M.', 'Meera K.']

type ConnectedPatient = { relationship_id: string; id: string; name: string; email: string }

export default function DoctorDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [patients, setPatients] = useState<ConnectedPatient[]>([])
  const [requests, setRequests] = useState<ConnectedPatient[]>([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [selectedPatient, setSelectedPatient] = useState('')
  const [prescription, setPrescription] = useState('4-7-8 Breathing — 7 min')
  const [waitingCalls, setWaitingCalls] = useState<{ id: string; patient_name?: string; mode: string }[]>([])
  const [scheduledCalls, setScheduledCalls] = useState<{ id: string; patient_name?: string; mode: string; scheduled_for?: string }[]>([])
  const [sessionPatientId, setSessionPatientId] = useState('')
  const [sessionMode, setSessionMode] = useState<'audio' | 'video'>('audio')
  const [sessionTime, setSessionTime] = useState('')
  const [profile, setProfile] = useState({ bio: '', education: '', experience_years: 0, profile_image: '', rating: 0, review_count: 0 })
  const token = localStorage.getItem('saathi-token')
  const notify = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(''), 3000) }
  const loadDashboard = async () => {
    if (!token) return
    setLoading(true)
    try {
      const response = await fetch('/api/doctor/dashboard', { headers: { Authorization: `Bearer ${token}` } })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'Unable to load patients')
      setPatients(data.patients || []); setRequests(data.requests || [])
    } catch (error) { notify(error instanceof Error ? error.message : 'Unable to load clinician data') }
    finally { setLoading(false) }
  }
  useEffect(() => { loadDashboard() }, [])
  useEffect(() => { if (!token) return; fetch('/api/doctor/profile', { headers: { Authorization: `Bearer ${token}` } }).then(response => response.ok ? response.json() : null).then(data => data?.profile && setProfile({ ...data.profile, profile_image: data.profile.profile_image || '' })).catch(() => {}) }, [])
  useEffect(() => { if (!token) return; const loadCalls = () => fetch('/api/calls', { headers: { Authorization: `Bearer ${token}` } }).then(response => response.ok ? response.json() : null).then(data => { const calls = data?.calls || []; setWaitingCalls(calls.filter((call: { kind: string; status: string }) => call.kind === 'volunteer' && call.status === 'waiting')); setScheduledCalls(calls.filter((call: { kind: string; status: string }) => call.kind === 'session' && call.status === 'waiting')) }).catch(() => {}); loadCalls(); const interval = window.setInterval(loadCalls, 5000); return () => window.clearInterval(interval) }, [])
  useEffect(() => { const target = location.hash && document.getElementById(location.hash.slice(1)); if (target) window.setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0) }, [location.hash])
  const acceptRequest = async (relationshipId: string, name: string) => {
    try {
      const response = await fetch(`/api/counselling/${relationshipId}/accept`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
      const data = await response.json(); if (!response.ok) throw new Error(data.detail || 'Unable to accept request')
      notify(`${name} is now an active counselling patient.`); await loadDashboard()
    } catch (error) { notify(error instanceof Error ? error.message : 'Unable to accept request') }
  }
  const prescribe = () => {
    if (!selectedPatient) return notify('Select an active counselling patient first.')
    localStorage.setItem('saathi-last-prescription', JSON.stringify({ patient: selectedPatient, session: prescription, doctor: user?.name }))
    notify(`${prescription} prescribed for ${selectedPatient}.`)
  }
  const scheduleSession = async () => {
    if (!sessionPatientId || !sessionTime) return notify('Choose a patient and session time first.')
    try {
      const response = await fetch('/api/calls/schedule', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ patient_id: Number(sessionPatientId), mode: sessionMode, scheduled_for: new Date(sessionTime).toISOString() }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'Unable to schedule session')
      const patient = patients.find(item => item.id === sessionPatientId)
      notify(`${sessionMode === 'audio' ? 'Audio' : 'Video'} session scheduled with ${patient?.name || 'your patient'}.`)
      setSessionTime('')
    } catch (error) { notify(error instanceof Error ? error.message : 'Unable to schedule session') }
  }
  const saveProfile = async () => {
    try { const response = await fetch('/api/doctor/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(profile) }); const data = await response.json(); if (!response.ok) throw new Error(data.detail || 'Unable to save profile'); notify('Your public profile was updated.') } catch (error) { notify(error instanceof Error ? error.message : 'Unable to save profile') }
  }
  const selectPhoto = (file?: File) => { if (!file) return; if (!file.type.startsWith('image/')) return notify('Please choose an image file.'); if (file.size > 1_000_000) return notify('Choose an image smaller than 1 MB.'); const reader = new FileReader(); reader.onload = () => setProfile(current => ({ ...current, profile_image: String(reader.result) })); reader.readAsDataURL(file) }
  return <div className="page-bg min-h-screen pb-20 md:pb-0"><DoctorSidebar /><main className="min-h-screen md:ml-56"><header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--nav-bg)] px-5 py-3 md:px-8"><div><p className="text-sm font-semibold text-[var(--text-primary)]">{user?.name}</p><p className="text-[11px] text-[var(--text-muted)]">Clinical psychologist</p></div><div className="flex items-center gap-3"><ThemeToggle /><button onClick={() => { logout(); navigate('/') }} className="text-xs text-[var(--text-muted)]">Sign out</button></div></header><div className="mx-auto max-w-6xl space-y-6 p-5 md:p-8">
    <section id="earnings" className="grid grid-cols-2 gap-3 scroll-mt-6 md:grid-cols-4"><Metric value={String(patients.length)} label="Active patients" detail="Accepted counselling" /><Metric value={String(requests.length)} label="Pending requests" detail="Awaiting your review" /><Metric value="0" label="Sessions today" detail="No appointments recorded" /><Metric value="₹0" label="Earnings this month" detail="No payments recorded" /></section>
    <section id="profile" className="card scroll-mt-6 p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider text-sage-300">Public profile</p><h2 className="mt-1 font-serif text-2xl">How patients see you</h2><p className="mt-2 text-sm text-[var(--text-muted)]">Your average rating is calculated only from active counselling patients.</p></div><div className="rounded-2xl bg-sage-300/15 px-4 py-3 text-right"><p className="text-2xl font-bold text-sage-300">{profile.rating ? `★ ${Number(profile.rating).toFixed(1)}` : '—'}</p><p className="text-xs text-[var(--text-muted)]">{profile.review_count} {profile.review_count === 1 ? 'patient rating' : 'patient ratings'} · max 5</p></div></div><div className="mt-5 grid gap-5 md:grid-cols-[150px_1fr]"><div><div className="grid h-28 w-28 overflow-hidden place-items-center rounded-3xl bg-sage-300/15 font-serif text-3xl text-sage-300">{profile.profile_image ? <img src={profile.profile_image} alt="Doctor profile" className="h-full w-full object-cover" /> : user?.name?.slice(0, 2).toUpperCase()}</div><label className="mt-3 inline-block cursor-pointer rounded-full border border-[var(--border-mid)] px-3 py-2 text-xs font-bold text-[var(--text-secondary)]">Add profile photo<input type="file" accept="image/*" className="hidden" onChange={event => selectPhoto(event.target.files?.[0])} /></label></div><div className="grid gap-3"><textarea value={profile.bio} onChange={event => setProfile(current => ({ ...current, bio: event.target.value }))} placeholder="Short introduction for patients" className="input min-h-24 resize-y text-sm" /><input value={profile.education} onChange={event => setProfile(current => ({ ...current, education: event.target.value }))} placeholder="Education and qualifications" className="input text-sm" /><input type="number" min="0" max="80" value={profile.experience_years} onChange={event => setProfile(current => ({ ...current, experience_years: Number(event.target.value) }))} placeholder="Years of experience" className="input text-sm" /><button onClick={saveProfile} className="btn-primary w-fit px-5 py-2.5 text-sm">Save profile</button></div></div></section>
    <section id="schedule" className="card scroll-mt-6 p-5"><p className="text-xs font-bold uppercase tracking-wider text-lavender-300">Today’s schedule</p><h1 className="mt-1 font-serif text-2xl">Your appointments</h1>{scheduledCalls.length ? <div className="mt-4 space-y-3">{scheduledCalls.map(call => <div key={call.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--surface-hover)] p-4"><span className="text-sm text-[var(--text-primary)]">{call.patient_name || 'Saathi member'} · {call.mode} · {call.scheduled_for ? new Date(call.scheduled_for).toLocaleString() : 'Time pending'}</span><button onClick={() => navigate(`/live-call?id=${call.id}`)} className="rounded-full bg-sage-300 px-4 py-2 text-xs font-bold text-navy-900">Join call</button></div>)}</div> : loading ? <p className="mt-5 text-sm text-[var(--text-muted)]">Loading your connected patients…</p> : <p className="mt-4 rounded-2xl bg-[var(--surface-hover)] p-4 text-sm text-[var(--text-secondary)]">No appointments have been scheduled yet. Schedule one below for an active patient.</p>}</section>
    <section className="card p-5"><p className="text-xs font-bold uppercase tracking-wider text-sage-300">Live volunteer queue</p><h2 className="mt-1 font-serif text-2xl">People waiting now</h2>{waitingCalls.length ? <div className="mt-4 space-y-3">{waitingCalls.map(call => <div key={call.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--surface-hover)] p-4"><span className="text-sm text-[var(--text-primary)]">{call.patient_name || 'Saathi member'} · audio support</span><button onClick={() => navigate(`/live-call?id=${call.id}`)} className="rounded-full bg-sage-300 px-4 py-2 text-xs font-bold text-navy-900">Accept & join</button></div>)}</div> : <p className="mt-4 text-sm text-[var(--text-muted)]">No one is waiting for live audio support.</p>}</section>
    <section id="patients" className="card scroll-mt-6 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-lavender-300">My patients</p><h2 className="mt-1 font-serif text-2xl">People in your care</h2></div><span className="text-xs text-[var(--text-muted)]">{patients.length} active</span></div>{patients.length === 0 && !loading ? <p className="mt-5 rounded-2xl bg-[var(--surface-hover)] p-4 text-sm text-[var(--text-secondary)]">Only patients whose counselling request you accept appear here. There are no active counselling patients yet.</p> : <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{patients.map(patient => <button key={patient.relationship_id} onClick={() => { setSelectedPatient(patient.name); notify(`${patient.name} selected for care actions.`) }} className={`rounded-2xl border p-4 text-left transition ${selectedPatient === patient.name ? 'border-sage-300 bg-sage-300/10' : 'border-[var(--border)] hover:border-lavender-300/50'}`}><p className="font-semibold text-[var(--text-primary)]">{patient.name}</p><p className="mt-1 truncate text-xs text-[var(--text-muted)]">{patient.email}</p><span className="mt-4 inline-block text-xs font-bold text-sage-300">Active counselling</span></button>)}</div>}</section>
    <section className="grid gap-6 md:grid-cols-2"><div className="card p-5"><p className="text-xs font-bold uppercase tracking-wider text-amber-400">Counselling requests</p><h2 className="mt-1 font-serif text-2xl">Awaiting review</h2>{requests.length === 0 ? <p className="mt-5 text-sm text-[var(--text-muted)]">No new counselling requests.</p> : <div className="mt-5 space-y-3">{requests.map(request => <div key={request.relationship_id} className="rounded-2xl border border-[var(--border)] p-4"><p className="font-semibold text-[var(--text-primary)]">{request.name}</p><p className="mt-1 text-xs text-[var(--text-muted)]">{request.email}</p><button onClick={() => acceptRequest(request.relationship_id, request.name)} className="mt-4 rounded-lg bg-sage-300 px-3 py-2 text-xs font-bold text-navy-900">Accept counselling request</button></div>)}</div>}</div><div id="schedule-session" className="card scroll-mt-6 p-5"><p className="text-xs font-bold uppercase tracking-wider text-sage-300">Schedule a session</p><h2 className="mt-1 font-serif text-2xl">Plan a private call</h2><p className="mt-2 text-sm text-[var(--text-muted)]">Only active counselling patients can be scheduled. Every audio or video slot lasts 30 minutes and closes automatically.</p><select value={sessionPatientId} onChange={event => setSessionPatientId(event.target.value)} className="input mt-5 w-full text-sm"><option value="">Select active patient…</option>{patients.map(patient => <option key={patient.id} value={patient.id}>{patient.name}</option>)}</select><div className="mt-3 grid grid-cols-2 gap-3"><select value={sessionMode} onChange={event => setSessionMode(event.target.value as 'audio' | 'video')} className="input w-full text-sm"><option value="audio">Audio call</option><option value="video">Video call</option></select><input type="datetime-local" value={sessionTime} onChange={event => setSessionTime(event.target.value)} className="input w-full text-sm" /></div><button onClick={scheduleSession} disabled={!sessionPatientId || !sessionTime} className="btn-primary mt-3 w-full py-2.5 text-sm disabled:opacity-50">Schedule {sessionMode} session →</button></div></section>
    <section id="prescribe" className="card scroll-mt-6 p-5"><p className="text-xs font-bold uppercase tracking-wider text-sage-300">Prescribe meditation</p><h2 className="mt-1 font-serif text-2xl">A small practice</h2><select value={selectedPatient} onChange={event => setSelectedPatient(event.target.value)} className="input mt-5 w-full text-sm"><option value="">Select active patient…</option>{patients.map(patient => <option key={patient.id} value={patient.name}>{patient.name}</option>)}</select><select value={prescription} onChange={event => setPrescription(event.target.value)} className="input mt-3 w-full text-sm"><option>4-7-8 Breathing — 7 min</option><option>Box Breathing — 5 min</option><option>Sleep Prep — 8 min</option></select><button onClick={prescribe} disabled={!selectedPatient} className="btn-primary mt-3 w-full py-2.5 text-sm disabled:opacity-50">Prescribe session →</button></section>
    <section id="notes" className="card scroll-mt-6 p-5"><p className="text-xs font-bold uppercase tracking-wider text-lavender-300">Session notes</p><h2 className="mt-1 font-serif text-2xl">Clinical record</h2><p className="mt-4 text-sm text-[var(--text-secondary)]">Select an active patient to create session notes. Notes are intentionally empty until a real session is recorded.</p></section>
  </div></main>{notice && <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#1d483c] px-5 py-3 text-sm text-white shadow-xl md:bottom-6">{notice}</div>}</div>
}

function Metric({ value, label, detail }: { value: string; label: string; detail: string }) { return <div className="card p-4"><p className="font-serif text-2xl text-[var(--text-primary)]">{value}</p><p className="mt-1 text-xs font-semibold text-[var(--text-secondary)]">{label}</p><p className="mt-1 text-[10px] text-[var(--text-muted)]">{detail}</p></div> }

function LegacyDoctorDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [prescribePatient, setPrescribePatient] = useState('')
  const [prescription, setPrescription] = useState('4-7-8 Breathing — 7 min')
  const [notice, setNotice] = useState('')
  const [summarySaved, setSummarySaved] = useState(false)
  const notify = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(''), 3000) }
  useEffect(() => {
    const target = location.hash && document.getElementById(location.hash.slice(1))
    if (target) window.setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
  }, [location.hash])

  return (
    <div className="page-bg flex min-h-screen">
      <DoctorSidebar />

      <div className="flex-1 flex flex-col overflow-hidden md:ml-56">
        {/* Header */}
        <header className="bg-[var(--nav-bg)] border-b border-white/[0.07] px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-lavender-400/20 flex items-center justify-center text-sm font-bold text-lavender-300">
              AM
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">{user?.name}</div>
              <div className="text-[11px] text-[var(--text-muted)]">Clinical Psychologist</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <button onClick={() => { logout(); navigate('/') }}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-secondary)]">
              Sign out
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-5 pb-20 md:p-6 md:pb-6">
          <div className="max-w-6xl mx-auto space-y-6">

            {/* Stats */}
            <div id="earnings" className="grid grid-cols-2 scroll-mt-6 md:grid-cols-4 gap-4">
              <StatCard value="6"    label="Sessions today" sub="Next in 40 min"       accent="sage"     delay={0}    />
              <StatCard value="23"   label="Active patients" sub="2 flagged by AI"     accent="amber"    delay={0.07} />
              <StatCard value="₹42k" label="This month"      sub="↑ 18% vs last month" accent="sage"     delay={0.14} />
              <StatCard value="4.9★" label="Patient rating"  sub="48 reviews"          accent="lavender" delay={0.21} />
            </div>

            {/* Schedule + Alerts */}
            <div id="schedule" className="grid scroll-mt-6 md:grid-cols-5 gap-6">
              {/* Schedule */}
              <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.15 }}
                className="card p-5 md:col-span-3">
                <div className="flex items-center gap-2 mb-4">
                  <HiClock className="w-4 h-4 text-lavender-300" />
                  <span className="text-xs font-bold text-lavender-300 uppercase tracking-wider">Today's schedule</span>
                </div>
                <div className="flex flex-col gap-3">
                  {schedule.map(s => (
                    <div key={s.name}
                      className={`flex items-center gap-3 p-3 rounded-xl border transition-all
                        ${s.flagged ? 'border-amber-400/25 bg-amber-400/5' : 'border-[var(--border)] hover:border-[var(--border-mid)]'}`}
                    >
                      <div className="text-xs font-mono text-[var(--text-muted)] w-16 flex-shrink-0">{s.time}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-medium text-[var(--text-primary)]">{s.name}</span>
                          <span className="text-xs text-[var(--text-muted)]">· {s.session}</span>
                          {s.flagged && <HiExclamationTriangle className="w-3.5 h-3.5 text-amber-400" />}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] truncate">{s.note}</div>
                      </div>
                      <button onClick={() => notify(`${statusStyles[s.status].label}: ${s.name}'s ${s.session} is ready.`)} className={`text-xs px-3 py-1.5 rounded-lg font-semibold flex-shrink-0 ${statusStyles[s.status].cls}`}>
                        {statusStyles[s.status].label}
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* AI Alerts */}
              <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.2 }}
                className="card p-5 md:col-span-2">
                <div className="flex items-center gap-2 mb-4">
                  <HiSparkles className="w-4 h-4 text-lavender-300" />
                  <span className="text-xs font-bold text-lavender-300 uppercase tracking-wider">AI patient alerts</span>
                </div>
                <div className="flex flex-col gap-3">
                  {alerts.map(a => (
                    <button key={a.name} onClick={() => notify(`Opened ${a.name}'s care overview.`)}
                      className={`w-full p-3 rounded-xl border text-left transition hover:brightness-110 ${a.severity==='warning' ? 'border-amber-400/25 bg-amber-400/5' : 'border-sage-300/20 bg-sage-300/5'}`}
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className={`w-6 h-6 rounded-full ${a.color} flex items-center justify-center text-[10px] font-bold`}>
                          {a.initials}
                        </div>
                        <span className="text-xs font-semibold text-[var(--text-primary)]">{a.name}</span>
                        {a.severity==='warning'
                          ? <HiExclamationTriangle className="w-3.5 h-3.5 text-amber-400 ml-auto" />
                          : <HiArrowTrendingUp className="w-3.5 h-3.5 text-sage-300 ml-auto" />}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{a.message}</p>
                    </button>
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Prescribe meditation + Session summary */}
            <section id="patients" className="card scroll-mt-6 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-lavender-300">My patients</p><h2 className="mt-1 font-serif text-2xl">Care at a glance</h2></div><span className="text-xs text-[var(--text-muted)]">23 active patients</span></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">{PATIENTS.map((patient, index) => <button key={patient} onClick={() => notify(`${patient}'s care overview opened.`)} className="rounded-2xl border border-[var(--border)] p-4 text-left transition hover:border-lavender-300/50"><p className="font-semibold text-[var(--text-primary)]">{patient}</p><p className="mt-1 text-xs text-[var(--text-muted)]">{['Steady progress', 'Needs a check-in', 'New intake'][index]}</p><span className="mt-4 inline-block text-xs font-bold text-sage-300">Open overview →</span></button>)}</div>
            </section>
            <div className="grid md:grid-cols-5 gap-6">
              {/* Session summary */}
              <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.25 }}
                id="notes" className="card scroll-mt-6 p-5 md:col-span-3">
                <div className="flex items-center gap-2 mb-4">
                  <HiCheckCircle className="w-4 h-4 text-sage-300" />
                  <span className="text-xs font-bold text-sage-300 uppercase tracking-wider">
                    AI-generated session summary — Priya S. (last session)
                  </span>
                </div>
                <div className="space-y-2">
                  {[
                    { label:'S', text:'Patient reports reduced anxiety in social situations. Sleep improved from 4h to 6h avg. Still experiencing occasional rumination.' },
                    { label:'O', text:'Mood journal shows consistent 3.8–4.2 scores this week. Meditation adherence 85%.' },
                    { label:'A', text:'Good progress on CBT thought records. Social anxiety responding well to activation approach.' },
                    { label:'P', text:'Continue weekly sessions. Prescribe 4-7-8 breathing for sleep. Review cognitive distortions next session.' },
                  ].map(row => (
                    <div key={row.label} className="flex gap-3 text-xs">
                      <span className="w-4 font-bold font-mono text-lavender-300 flex-shrink-0 mt-0.5">{row.label}:</span>
                      <span className="text-[var(--text-secondary)] leading-relaxed">{row.text}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4"><span className="text-[10px] text-[var(--text-muted)]">{summarySaved ? 'Saved to patient record' : 'AI draft — review and approve before saving to patient record'}</span><button onClick={() => { setSummarySaved(true); notify('Session note saved to Priya S.’s record.') }} className="rounded-lg bg-sage-300 px-3 py-1.5 text-xs font-bold text-navy-900">{summarySaved ? 'Saved ✓' : 'Approve & save'}</button></div>
              </motion.div>

              {/* Prescribe meditation */}
              <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.3 }}
                id="prescribe" className="card scroll-mt-6 p-5 md:col-span-2">
                <div className="flex items-center gap-2 mb-4">
                  <HiSparkles className="w-4 h-4 text-sage-300" />
                  <span className="text-xs font-bold text-sage-300 uppercase tracking-wider">Prescribe meditation</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mb-4">Send a session directly to a patient's dashboard</p>

                <div className="flex flex-col gap-3">
                  <select
                    value={prescribePatient}
                    onChange={e => setPrescribePatient(e.target.value)}
                    className="input text-sm"
                  >
                    <option value="">Select patient…</option>
                    {PATIENTS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>

                  <select value={prescription} onChange={event => setPrescription(event.target.value)} className="input text-sm">
                    <option>4-7-8 Breathing — 7 min</option>
                    <option>Box Breathing — 5 min</option>
                    <option>Sleep Prep — 8 min</option>
                    <option>Body Scan — 10 min</option>
                  </select>

                  <motion.button
                    whileTap={{ scale:0.97 }}
                    disabled={!prescribePatient}
                    onClick={() => { localStorage.setItem('saathi-last-prescription', JSON.stringify({ patient: prescribePatient, session: prescription })); notify(`${prescription} prescribed for ${prescribePatient}.`) }}
                    className="btn-primary w-full py-2.5 text-sm disabled:opacity-50"
                  >
                    Prescribe session →
                  </motion.button>
                </div>
              </motion.div>
            </div>

          </div>
        </main>
      </div>
      {notice && <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#1d483c] px-5 py-3 text-sm text-white shadow-xl md:bottom-6">{notice}</div>}
    </div>
  )
}
