import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { HiArrowLeft, HiArrowUturnLeft, HiChatBubbleLeftRight, HiMagnifyingGlass, HiPaperAirplane, HiUserGroup, HiXMark } from 'react-icons/hi2'
import Sidebar from '@/components/layout/Sidebar'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { useAuth } from '@/context/AuthContext'

type Member = { id: string; name: string; role: string }
type Reaction = { emoji: string; count: number; reacted: boolean }
type Message = { id: string; parent_id: string | null; body: string; created_at: string; author: Member; reactions: Reaction[] }
const REACTIONS = ['❤️', '🤗', '🙏', '🌱', '💪']

const initials = (name: string) => name.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase()
const roleLabel = (role: string) => role === 'admin' ? 'Moderator' : 'Member'
const avatarTone = (name: string) => ['bg-[#dceccf] text-[#315e50]', 'bg-[#f0d9c7] text-[#714b42]', 'bg-[#d9d5ec] text-[#534a7a]', 'bg-[#cce5df] text-[#24584d]'][name.length % 4]

export default function Community() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const token = localStorage.getItem('saathi-token')
  const [members, setMembers] = useState<Member[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  const [memberSearch, setMemberSearch] = useState('')
  const [messageSearch, setMessageSearch] = useState('')
  const [membersOpen, setMembersOpen] = useState(false)
  const [communityRole, setCommunityRole] = useState<'user' | 'admin'>('user')
  const [circleName, setCircleName] = useState('The Saathi circle')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const composer = useRef<HTMLTextAreaElement>(null)

  const request = async (path: string, init: RequestInit = {}) => {
    const response = await fetch(path, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.body ? { 'Content-Type': 'application/json' } : {}) } })
    const data = await response.json().catch(() => ({}))
    if (response.status === 401) {
      localStorage.removeItem('saathi-token')
      navigate('/signin', { replace: true })
      throw new Error('Your session expired. Please sign in again.')
    }
    if (!response.ok) throw new Error(data.detail || 'Unable to update the community')
    return data
  }
  const notify = (text: string) => { setNotice(text); window.setTimeout(() => setNotice(''), 3000) }
  const load = async (initial = false) => {
    try {
      const [membersData, messagesData] = await Promise.all([request('/api/community/members'), request('/api/community/messages')])
      setMembers(membersData.members || [])
      setMessages(messagesData.messages || [])
      setCommunityRole(membersData.community?.role || 'user')
      setCircleName(membersData.community?.name || 'The Saathi circle')
    } catch (error) { if (initial) notify(error instanceof Error ? error.message : 'Community is unavailable') }
    finally { if (initial) setLoading(false) }
  }
  useEffect(() => { void load(true); const id = window.setInterval(() => void load(), 6000); return () => window.clearInterval(id) }, [])
  const threads = useMemo(() => messages.filter(message => !message.parent_id).filter(message => `${message.author.name} ${message.body}`.toLowerCase().includes(messageSearch.toLowerCase())), [messages, messageSearch])
  const replies = (id: string) => messages.filter(message => message.parent_id === id)
  const filteredMembers = members.filter(member => member.name.toLowerCase().includes(memberSearch.toLowerCase()))
  const chooseReply = (message: Message) => { setReplyTo(message); composer.current?.focus() }
  const send = async (event: FormEvent) => {
    event.preventDefault(); const body = draft.trim(); if (!body) return
    try { await request('/api/community/messages', { method: 'POST', body: JSON.stringify({ body, parent_id: replyTo ? Number(replyTo.id) : null }) }); setDraft(''); setReplyTo(null); await load(); }
    catch (error) { notify(error instanceof Error ? error.message : 'Could not send message') }
  }
  const react = async (message: Message, emoji: string) => {
    try { await request(`/api/community/messages/${message.id}/reactions`, { method: 'POST', body: JSON.stringify({ emoji }) }); await load() }
    catch (error) { notify(error instanceof Error ? error.message : 'Could not add reaction') }
  }
  const deleteMessage = async (message: Message) => {
    if (!window.confirm('Delete this message for everyone in this circle?')) return
    try { await request(`/api/community/messages/${message.id}`, { method: 'DELETE' }); await load() }
    catch (error) { notify(error instanceof Error ? error.message : 'Could not delete message') }
  }
  const removeMember = async (member: Member) => {
    if (!window.confirm(`Remove ${member.name} from this circle? Their messages in this circle will also be removed.`)) return
    try { await request(`/api/community/members/${member.id}`, { method: 'DELETE' }); await load() }
    catch (error) { notify(error instanceof Error ? error.message : 'Could not remove member') }
  }
  const canModerate = communityRole === 'admin'
  return <div className="min-h-screen bg-[#f6f8f5] text-[#18352f] dark:bg-[#11121a] dark:text-[#f4f1f8]"><Sidebar />
    <main className="min-h-screen md:ml-56"><header className="flex items-center justify-between border-b border-[#dfe6df] bg-[#f6f8f5]/90 px-5 py-4 backdrop-blur dark:border-white/10 dark:bg-[#11121a]/90 md:px-9"><button onClick={() => navigate(user?.role === 'admin' ? '/community' : '/dashboard')} className="flex items-center gap-2 text-sm font-semibold text-[#527468] dark:text-[#b6d3bf]"><HiArrowLeft className="h-4 w-4" />{user?.role === 'admin' ? 'Community' : 'Dashboard'}</button><div className="flex items-center gap-2"><button onClick={() => setMembersOpen(true)} className="grid h-10 w-10 place-items-center rounded-full border border-[#cfded1] text-[#315e50] dark:border-white/15 dark:text-[#d9d1e6] md:hidden" aria-label="View members"><HiUserGroup className="h-5 w-5" /></button><ThemeToggle /><button onClick={() => { void logout(); navigate('/') }} className="rounded-full px-3 py-2 text-xs font-bold text-[#59756a] hover:bg-[#e7efe8] dark:text-[#d6cfdf] dark:hover:bg-white/10">Sign out</button></div></header>
      <div className="mx-auto max-w-7xl p-4 sm:p-5 md:p-8"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#6b9477]">Moderated peer space · 10 members max</p><h1 className="mt-1 font-serif text-3xl sm:text-4xl">{circleName}</h1><p className="mt-1 text-sm text-[#6d847b] dark:text-[#b9b4c5]">Share kindly, reply thoughtfully, and take what helps.</p></div><button onClick={() => setMembersOpen(true)} className="hidden items-center gap-2 rounded-full border border-[#c8dbcb] bg-white px-4 py-2.5 text-sm font-bold text-[#315e50] shadow-sm dark:border-white/15 dark:bg-white/5 dark:text-[#d9e8dd] md:flex"><HiUserGroup className="h-4 w-4" />{members.length} verified members</button></div>
        <section className="overflow-hidden rounded-[1.8rem] border border-[#dfe6df] bg-white shadow-[0_18px_55px_-40px_rgba(18,59,48,.5)] dark:border-white/10 dark:bg-[#1d1b29]"><div className="grid min-h-[690px] lg:grid-cols-[minmax(0,1fr)_285px]"><div className="flex min-w-0 flex-col"><div className="flex items-center justify-between border-b border-[#edf0ec] px-5 py-4 dark:border-white/10"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-2xl bg-[#dcecdf] text-[#315e50] dark:bg-[#315449] dark:text-[#d5edd9]"><HiChatBubbleLeftRight className="h-5 w-5" /></div><div><h2 className="font-semibold">Everyone</h2><p className="text-xs text-[#719080] dark:text-[#b5c8ba]">A slower, safer group chat</p></div></div><span className="h-2.5 w-2.5 rounded-full bg-[#77b685]" title="Community is live" /></div>
            <div className="border-b border-[#edf0ec] px-5 py-3 dark:border-white/10"><label className="flex items-center gap-2 rounded-xl bg-[#f3f6f2] px-3 py-2 text-[#6d847b] dark:bg-white/5 dark:text-[#bbb3cb]"><HiMagnifyingGlass className="h-4 w-4" /><input value={messageSearch} onChange={event => setMessageSearch(event.target.value)} placeholder="Search messages" className="w-full bg-transparent text-sm outline-none placeholder:text-[#92a59b]" /></label></div>
            <div className="flex-1 space-y-5 overflow-y-auto bg-[#fbfcfa] px-4 py-5 dark:bg-[#171620] sm:px-6">{loading ? <p className="py-20 text-center text-sm text-[#6d847b]">Loading your circle…</p> : threads.length === 0 ? <p className="py-20 text-center text-sm text-[#6d847b]">No messages yet. A kind hello can begin the conversation.</p> : threads.map(message => <MessageCard key={message.id} message={message} mine={message.author.id === user?.id} currentUserId={user?.id} replies={replies(message.id)} onReply={chooseReply} onReact={react} canModerate={canModerate} onDelete={deleteMessage} />)}</div>
            <form onSubmit={send} className="border-t border-[#edf0ec] bg-white p-3 dark:border-white/10 dark:bg-[#1d1b29]"><div className="rounded-2xl border border-[#d5e2d7] bg-[#f9fbf8] p-2 dark:border-white/10 dark:bg-white/5">{replyTo && <div className="mb-2 flex items-center justify-between rounded-xl bg-[#e8f2e8] px-3 py-2 text-xs text-[#426b56] dark:bg-[#33463e] dark:text-[#d1e3d3]"><span className="truncate">Replying to {replyTo.author.name}: {replyTo.body}</span><button type="button" onClick={() => setReplyTo(null)} className="ml-2"><HiXMark className="h-4 w-4" /></button></div>}<div className="flex items-end gap-2"><textarea ref={composer} value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit() } }} maxLength={1500} placeholder="Write a message…" rows={1} className="max-h-28 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-[#91a399]" /><button aria-label="Send message" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#173b34] text-white transition hover:bg-[#285d4c]"><HiPaperAirplane className="h-4 w-4" /></button></div></div></form>
          </div><MemberPane members={filteredMembers} search={memberSearch} onSearch={setMemberSearch} canModerate={canModerate} currentUserId={user?.id} onRemove={removeMember} /></div></section></div></main>
    {membersOpen && <div className="fixed inset-0 z-50 bg-[#10261f]/35 p-4 backdrop-blur-sm md:hidden"><div className="ml-auto h-full max-w-sm overflow-hidden rounded-[1.8rem] bg-white shadow-2xl dark:bg-[#1d1b29]"><div className="flex items-center justify-between p-5"><h2 className="font-serif text-2xl">Members</h2><button onClick={() => setMembersOpen(false)}><HiXMark className="h-6 w-6" /></button></div><MemberPane mobile members={filteredMembers} search={memberSearch} onSearch={setMemberSearch} canModerate={canModerate} currentUserId={user?.id} onRemove={removeMember} /></div></div>}
    {notice && <div className="fixed bottom-20 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-[#173b34] px-5 py-3 text-sm text-white shadow-xl md:bottom-6">{notice}</div>}</div>
}

function MessageCard({ message, replies, mine, currentUserId, onReply, onReact, canModerate, onDelete }: { message: Message; replies: Message[]; mine: boolean; currentUserId?: string; onReply: (message: Message) => void; onReact: (message: Message, emoji: string) => void; canModerate: boolean; onDelete: (message: Message) => void }) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const canDelete = (item: Message) => canModerate || item.author.id === currentUserId
  const ReactionButtons = ({ item }: { item: Message }) => <>{item.reactions.map(reaction => <button key={reaction.emoji} onClick={() => onReact(item, reaction.emoji)} className={`rounded-full border px-2 py-0.5 text-xs ${reaction.reacted ? 'border-[#78a885] bg-[#e4f1e5] text-[#315e50] dark:bg-[#345747] dark:text-white' : 'border-[#e0e8df] bg-white text-[#59756a] dark:border-white/10 dark:bg-white/5 dark:text-[#d5cfdf]'}`}>{reaction.emoji} {reaction.count}</button>)}</>
  return <article className={`flex gap-2.5 ${mine ? 'flex-row-reverse' : ''}`}>
    <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[11px] font-bold ${avatarTone(message.author.name)}`}>{initials(message.author.name)}</div>
    <div className={`max-w-[85%] sm:max-w-[75%] ${mine ? 'items-end' : ''}`}>
      <div className={`rounded-2xl px-4 py-3 ${mine ? 'rounded-tr-sm bg-[#1f5a49] text-white' : 'rounded-tl-sm border border-[#e3ebe3] bg-white text-[#29473e] dark:border-white/10 dark:bg-[#242133] dark:text-[#f1eef7]'}`}>
        <div className="mb-1 flex items-center gap-2"><span className="text-xs font-bold">{mine ? 'You' : message.author.name}</span>{!mine && <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${message.author.role === 'admin' ? 'bg-[#e6f2e5] text-[#477360]' : 'bg-[#f2eee8] text-[#846e5a] dark:bg-white/10 dark:text-[#d1c4ae]'}`}>{roleLabel(message.author.role)}</span>}</div>
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.body}</p>
        <time className={`mt-1 block text-right text-[10px] ${mine ? 'text-white/60' : 'text-[#8ba097] dark:text-[#b7b0c4]'}`}>{new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
      </div>
      <div className={`mt-1 flex flex-wrap items-center gap-1 ${mine ? 'justify-end' : ''}`}>
        <ReactionButtons item={message} />
        <div className="relative"><button onClick={() => setPickerOpen(value => !value)} className="rounded-full px-2 py-1 text-xs text-[#6b887b] hover:bg-[#eaf0ea] dark:text-[#bfb6d1]">＋</button>{pickerOpen && <div className="absolute bottom-8 z-10 flex gap-1 rounded-xl border border-[#dfe6df] bg-white p-1.5 shadow-lg dark:border-white/10 dark:bg-[#292537]">{REACTIONS.map(emoji => <button key={emoji} onClick={() => { onReact(message, emoji); setPickerOpen(false) }} className="rounded-lg p-1 hover:bg-[#edf5ed]">{emoji}</button>)}</div>}</div>
        <button onClick={() => onReply(message)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-[#5d7b70] hover:bg-[#eaf0ea] dark:text-[#c5bfd0]"><HiArrowUturnLeft className="h-3.5 w-3.5" />Reply</button>
        {canDelete(message) && <button onClick={() => onDelete(message)} className="rounded-full px-2 py-1 text-xs text-[#b45e58] hover:bg-[#f9e6e4]">Delete</button>}
      </div>
      {replies.length > 0 && <div className={`mt-3 space-y-2 border-l-2 border-[#dcebdc] pl-3 ${mine ? 'mr-2' : 'ml-2'}`}>{replies.map(reply => <div key={reply.id} className="rounded-xl bg-[#f1f5f0] px-3 py-2 dark:bg-white/5"><p className="text-[11px] font-bold text-[#547a68] dark:text-[#c8ddcc]">{reply.author.name} <span className="font-normal text-[#8aa095]">· {roleLabel(reply.author.role)}</span></p><p className="mt-1 text-sm text-[#47655a] dark:text-[#ddd8e8]">{reply.body}</p><div className="mt-1 flex gap-1"><ReactionButtons item={reply} /><button onClick={() => onReply(reply)} className="text-[10px] text-[#5d7b70]">Reply</button>{canDelete(reply) && <button onClick={() => onDelete(reply)} className="text-[10px] text-[#b45e58]">Delete</button>}</div></div>)}</div>}
    </div>
  </article>
}

function MemberPane({ members, search, onSearch, mobile = false, canModerate, currentUserId, onRemove }: { members: Member[]; search: string; onSearch: (value: string) => void; mobile?: boolean; canModerate: boolean; currentUserId?: string; onRemove: (member: Member) => void }) {
  return <aside className={`${mobile ? 'block' : 'hidden lg:block'} border-l border-[#edf0ec] bg-[#fbfcfa] p-4 dark:border-white/10 dark:bg-[#191724]`}>
    <div className="flex items-center gap-2"><div className="grid h-9 w-9 place-items-center rounded-xl bg-[#e4f0e5] text-[#477360] dark:bg-[#31493e] dark:text-[#d0e8d3]"><HiUserGroup className="h-4 w-4" /></div><div><h2 className="font-semibold">Members</h2><p className="text-[11px] text-[#789086]">Verified people in this circle</p></div></div>
    <label className="mt-4 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[#6d847b] shadow-sm dark:bg-white/5"><HiMagnifyingGlass className="h-4 w-4" /><input value={search} onChange={event => onSearch(event.target.value)} placeholder="Find a member" className="min-w-0 w-full bg-transparent text-sm outline-none" /></label>
    <div className="mt-4 max-h-[530px] space-y-1 overflow-y-auto pr-1">{members.map(member => <div key={member.id} className="flex items-center gap-3 rounded-xl p-2 hover:bg-[#edf5ed] dark:hover:bg-white/5"><div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[10px] font-bold ${avatarTone(member.name)}`}>{initials(member.name)}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{member.name}</p><p className="text-[11px] text-[#6f8a7d] dark:text-[#b9b1c7]">{roleLabel(member.role)}</p></div>{canModerate && member.role === 'user' && member.id !== currentUserId && <button onClick={() => onRemove(member)} className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[#b45e58] hover:bg-[#f9e6e4]">Remove</button>}</div>)}{members.length === 0 && <p className="p-3 text-sm text-[#789086]">No members found.</p>}</div>
  </aside>
}
