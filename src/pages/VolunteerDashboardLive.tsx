import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { HiClock, HiPhone, HiPower, HiUserGroup } from 'react-icons/hi2'
import { useAuth } from '@/context/AuthContext'

type Call = { id: string; patient_name?: string; connected_at?: string; ended_at?: string; duration_seconds?: number }
const callTime = (value?: string) => value ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Time unavailable'
const duration = (seconds = 0) => `${Math.floor(seconds / 60)}m ${seconds % 60}s`

export default function VolunteerDashboardLive() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const token = localStorage.getItem('saathi-token')
  const headers = { Authorization: `Bearer ${token}` }
  const [live, setLive] = useState(false)
  const [waitingCalls, setWaitingCalls] = useState<Call[]>([])
  const [history, setHistory] = useState<Call[]>([])
  const [notice, setNotice] = useState('')

  useEffect(() => { fetch('/api/volunteers/me', { headers }).then(response => response.json()).then(data => setLive(Boolean(data.live))).catch(() => {}) }, [])
  useEffect(() => {
    if (!live) return
    const heartbeat = async () => {
      try {
        const response = await fetch('/api/volunteers/heartbeat', { method: 'POST', headers })
        const data = response.ok ? await response.json() : { live: false }
        if (!data.live) setLive(false)
      } catch { /* The server will expire the volunteer after 45 seconds. */ }
    }
    heartbeat()
    const interval = window.setInterval(heartbeat, 15_000)
    const goOffline = () => {
      // keepalive gives the request a chance to finish while the browser closes.
      fetch('/api/volunteers/live?live=false', { method: 'POST', headers, keepalive: true }).catch(() => {})
    }
    window.addEventListener('pagehide', goOffline)
    return () => { window.clearInterval(interval); window.removeEventListener('pagehide', goOffline) }
  }, [live])
  useEffect(() => {
    const load = async () => {
      try {
        const [callsResponse, historyResponse] = await Promise.all([fetch('/api/calls', { headers }), fetch('/api/volunteers/history', { headers })])
        const callsData = callsResponse.ok ? await callsResponse.json() : { calls: [] }
        const historyData = historyResponse.ok ? await historyResponse.json() : { calls: [] }
        // A patient has already opened their microphone by the time the request is
        // marked active. Keep both states visible so the incoming call cannot vanish.
        setWaitingCalls((callsData.calls || []).filter((call: { kind: string; status: string }) => call.kind === 'volunteer' && ['waiting', 'active'].includes(call.status)))
        setHistory(historyData.calls || [])
      } catch { /* retry on the next refresh */ }
    }
    load(); const timer = window.setInterval(load, 4_000); return () => window.clearInterval(timer)
  }, [])

  const changeLive = async () => {
    const next = !live
    const response = await fetch(`/api/volunteers/live?live=${next}`, { method: 'POST', headers })
    if (response.ok) setLive(next)
  }

  const acceptCall = async (callId: string) => {
    setNotice('')
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone access is unavailable')
      // Ask during this button click so mobile browsers can show their permission prompt.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach(track => track.stop())
      navigate(`/live-call?id=${callId}&autoStart=1`)
    } catch {
      setNotice('Microphone permission is required to accept a call. Allow it in your browser settings, then try again.')
    }
  }

  return <main className="min-h-screen bg-[#14131d] p-5 text-white md:p-10"><div className="mx-auto max-w-4xl"><header className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider text-[#c9bbda]">Volunteer dashboard</p><h1 className="mt-2 font-serif text-4xl">Hello, {user?.name}</h1></div><button onClick={() => { logout(); navigate('/') }} className="text-sm text-[#d0c8dd]">Sign out</button></header>
    <section className="mt-8 rounded-[2rem] bg-[#262238] p-6"><h2 className="font-serif text-2xl">Availability</h2><p className="mt-2 text-sm text-[#d0c8dd]">{live ? 'Patients can see you and send you audio calls.' : 'You are invisible to patients until you go live.'}</p><button onClick={changeLive} className={`mt-5 flex items-center gap-2 rounded-full px-5 py-3 font-bold ${live ? 'bg-[#89c898] text-[#173b34]' : 'bg-white/10'}`}><HiPower />{live ? 'Live now — go offline' : 'Go live'}</button></section>
    <section className={`mt-6 rounded-[2rem] p-6 transition ${live && waitingCalls.length ? 'bg-[#34594b] ring-2 ring-[#89c898] ring-offset-4 ring-offset-[#14131d]' : 'bg-[#262238]'}`}><p className="text-xs font-bold uppercase tracking-wider text-[#c9bbda]">Incoming calls</p><h2 className="mt-2 font-serif text-2xl">Patients waiting for you</h2>{live && waitingCalls.length ? waitingCalls.map(call => <div key={call.id} className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/10 p-4"><div><p className="font-semibold">{call.patient_name || 'Saathi member'}</p><p className="mt-1 text-xs text-[#d8eadb]">Accepting opens your microphone and joins the patient automatically.</p></div><button onClick={() => acceptCall(call.id)} className="flex items-center gap-2 rounded-full bg-[#e0eedf] px-4 py-2 text-sm font-bold text-[#254e40]"><HiPhone />Accept & enable audio</button></div>) : <p className="mt-4 text-sm text-[#d0c8dd]">{live ? 'No patients are waiting right now.' : 'Go live to receive calls.'}</p>}{notice && <p className="mt-4 rounded-xl bg-red-500/15 p-3 text-sm text-red-100">{notice}</p>}</section>
    <section className="mt-6 rounded-[2rem] bg-[#262238] p-6"><div className="flex items-center gap-2"><HiClock className="text-[#89c898]" /><p className="text-xs font-bold uppercase tracking-wider text-[#c9bbda]">Call history</p></div><h2 className="mt-2 font-serif text-2xl">People you supported</h2>{history.length ? <div className="mt-4 space-y-3">{history.map(call => <article key={call.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/10 p-4"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-[#89c898]/20 text-[#bfe8c9]"><HiUserGroup /></span><div><p className="font-semibold">{call.patient_name || 'Saathi member'}</p><p className="mt-1 text-xs text-[#d0c8dd]">{callTime(call.connected_at || call.ended_at)}</p></div></div><p className="rounded-full bg-[#89c898]/15 px-3 py-1.5 text-sm font-bold text-[#bfe8c9]">{duration(call.duration_seconds)}</p></article>)}</div> : <p className="mt-4 text-sm text-[#d0c8dd]">Your completed volunteer calls will appear here with their time and duration.</p>}</section>
  </div></main>
}
