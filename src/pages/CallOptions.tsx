import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { HiArrowLeft, HiPhone } from 'react-icons/hi2'

type Volunteer = { id: string; name: string; bio: string; is_busy: boolean }
type Call = { id: string; kind: string; mode: string; doctor_name?: string; scheduled_for?: string }

export default function CallOptions() {
  const navigate = useNavigate()
  const token = localStorage.getItem('saathi-token')
  const [tab, setTab] = useState<'volunteer' | 'doctor'>('volunteer')
  const [volunteers, setVolunteers] = useState<Volunteer[]>([])
  const [calls, setCalls] = useState<Call[]>([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')

  const loadAvailability = useCallback(async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const [volunteerResponse, callsResponse] = await Promise.all([
        fetch('/api/volunteers', { headers }), fetch('/api/calls', { headers }),
      ])
      const volunteerData = volunteerResponse.ok ? await volunteerResponse.json() : { volunteers: [] }
      const callsData = callsResponse.ok ? await callsResponse.json() : { calls: [] }
      setVolunteers(volunteerData.volunteers || [])
      setCalls((callsData.calls || []).filter((call: Call) => call.kind === 'session'))
    } catch { setVolunteers([]) } finally { setLoading(false) }
  }, [token])

  useEffect(() => {
    loadAvailability()
    const refresh = window.setInterval(loadAvailability, 8_000)
    return () => window.clearInterval(refresh)
  }, [loadAvailability])

  return <main className="min-h-screen bg-[#f7f8f5] p-5 text-[#18352f] md:p-10"><div className="mx-auto max-w-5xl">
    <button onClick={() => navigate('/dashboard')} className="flex gap-2 text-sm font-bold text-[#477360]"><HiArrowLeft />Dashboard</button>
    <div className="mt-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider">Talk to someone</p><h1 className="mt-2 font-serif text-4xl">Choose your call</h1></div><button onClick={loadAvailability} className="rounded-full border border-[#b9d2c2] px-4 py-2 text-sm font-bold text-[#315d4d]">Refresh availability</button></div>
    <div className="mt-5 flex gap-2"><button onClick={() => setTab('volunteer')} className={`rounded-full px-5 py-3 font-bold ${tab === 'volunteer' ? 'bg-[#173b34] text-white' : 'bg-white'}`}>Live volunteers</button><button onClick={() => setTab('doctor')} className={`rounded-full px-5 py-3 font-bold ${tab === 'doctor' ? 'bg-[#173b34] text-white' : 'bg-white'}`}>Doctor sessions</button></div>
    {notice && <p className="mt-5 rounded-2xl bg-[#fff1ee] p-4 text-sm font-medium text-[#8a4137]">{notice}</p>}{tab === 'volunteer' ? <section className="mt-6 grid gap-4 md:grid-cols-2">{volunteers.map(volunteer => <article key={volunteer.id} className={`rounded-[1.75rem] bg-white p-5 ${volunteer.is_busy ? 'opacity-80' : ''}`}><div className="flex justify-between gap-3"><h2 className="font-serif text-2xl">{volunteer.name}</h2><span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${volunteer.is_busy ? 'bg-[#f8eadc] text-[#956544]' : 'bg-[#e2f1e3]'}`}>{volunteer.is_busy ? 'On a call' : 'Live volunteer'}</span></div><p className="mt-3 text-sm text-[#557269]">{volunteer.is_busy ? 'Currently supporting another Saathi member. Please choose another live volunteer or try again shortly.' : volunteer.bio}</p><button disabled={volunteer.is_busy} onClick={async () => { setNotice(''); const response = await fetch('/api/calls', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ kind: 'volunteer', mode: 'audio', doctor_id: Number(volunteer.id) }) }); const data = await response.json().catch(() => ({})); if (!response.ok) { setNotice(data.detail || 'This volunteer is no longer available. Refresh and try another person.'); void loadAvailability(); return }; navigate(`/live-call?id=${data.call.id}`) }} className={`mt-5 flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${volunteer.is_busy ? 'cursor-not-allowed bg-[#e8ece8] text-[#71837b]' : 'bg-[#173b34] text-white'}`}><HiPhone />{volunteer.is_busy ? 'Currently busy' : 'Call now'}</button></article>)}{!loading && volunteers.length === 0 && <div className="rounded-[1.75rem] bg-white p-6 text-sm text-[#557269]">No volunteers are live right now. Please check back shortly.</div>}</section> : <section className="mt-6 rounded-[1.75rem] bg-white p-6"><h2 className="font-serif text-2xl">Sessions assigned by your psychologist</h2>{calls.length ? calls.map(call => <SessionEntry key={call.id} call={call} onJoin={() => navigate(`/live-call?id=${call.id}`)} />) : <p className="mt-4 text-sm text-[#6d847b]">No doctor session is scheduled. Your accepted psychologist will assign a date, time, and audio/video mode.</p>}</section>}
  </div></main>
}

function SessionEntry({ call, onJoin }: { call: Call; onJoin: () => void }) {
  const start = call.scheduled_for ? new Date(call.scheduled_for).getTime() : 0
  const now = Date.now()
  const isOpen = Boolean(start && now >= start && now < start + (30 * 60 * 1000))
  const isClosed = Boolean(start && now >= start + (30 * 60 * 1000))
  return <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#eef6ef] p-4"><span>{call.doctor_name || 'Your psychologist'} · {call.mode} · {call.scheduled_for ? new Date(call.scheduled_for).toLocaleString() : 'Time pending'} · 30 min</span>{isOpen ? <button onClick={onJoin} className="rounded-full bg-[#173b34] px-4 py-2 text-sm font-bold text-white">Join</button> : <span className="rounded-full bg-white px-4 py-2 text-xs font-bold text-[#577369]">{isClosed ? 'Call window closed' : 'Link activates at start time'}</span>}</div>
}
