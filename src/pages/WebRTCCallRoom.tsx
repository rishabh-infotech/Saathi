import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { HiMicrophone, HiPhone, HiVideoCamera, HiVideoCameraSlash } from 'react-icons/hi2'
import { useAuth } from '@/context/AuthContext'

type Call = { id: string; kind: string; mode: 'audio' | 'video' }

export default function WebRTCCallRoom() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = localStorage.getItem('saathi-token')
  const [call, setCall] = useState<Call | null>(null)
  const shouldAutoStart = params.get('autoStart') === '1'
  const [status, setStatus] = useState(shouldAutoStart ? 'Connecting your microphone…' : 'Enable your microphone to start the call.')
  const [muted, setMuted] = useState(false)
  const [cameraOff, setCameraOff] = useState(false)
  const [videoUnavailable, setVideoUnavailable] = useState(false)
  const [microphoneRequested, setMicrophoneRequested] = useState(shouldAutoStart)
  const [endedByOther, setEndedByOther] = useState(false)
  const peer = useRef<RTCPeerConnection | null>(null)
  const localStream = useRef<MediaStream | null>(null)
  const remoteAudio = useRef<HTMLAudioElement>(null)
  const localVideo = useRef<HTMLVideoElement>(null)
  const remoteVideo = useRef<HTMLVideoElement>(null)
  const signalCursor = useRef(0)
  const pendingCandidates = useRef<RTCIceCandidateInit[]>([])
  const ended = useRef(false)
  const signalPollInFlight = useRef(false)

  const stopMedia = () => {
    localStream.current?.getTracks().forEach(track => track.stop())
    peer.current?.close()
  }

  const api = async (path: string, init: RequestInit = {}) => {
    const response = await fetch(`/api${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.body ? { 'Content-Type': 'application/json' } : {}) } })
    const text = await response.text()
    let data: any = {}
    try { data = text ? JSON.parse(text) : {} } catch { throw new Error('Call server returned an invalid response') }
    if (!response.ok) throw new Error(data.detail || 'Call service unavailable')
    return data
  }

  const addCandidate = async (candidate: RTCIceCandidateInit) => {
    if (!peer.current?.remoteDescription) { pendingCandidates.current.push(candidate); return }
    await peer.current.addIceCandidate(candidate)
  }

  const addQueuedCandidates = async () => {
    const candidates = pendingCandidates.current.splice(0)
    for (const candidate of candidates) await peer.current?.addIceCandidate(candidate)
  }

  const waitForIceGathering = (connection: RTCPeerConnection) => new Promise<void>(resolve => {
    if (connection.iceGatheringState === 'complete') { resolve(); return }
    const timeout = window.setTimeout(() => { connection.removeEventListener('icegatheringstatechange', complete); resolve() }, 4_000)
    const complete = () => {
      if (connection.iceGatheringState === 'complete') {
        window.clearTimeout(timeout)
        connection.removeEventListener('icegatheringstatechange', complete)
        resolve()
      }
    }
    connection.addEventListener('icegatheringstatechange', complete)
  })

  const serialiseDescription = (description: RTCSessionDescription | null): RTCSessionDescriptionInit => ({
    type: description?.type || 'offer',
    sdp: description?.sdp || '',
  })

  useEffect(() => {
    if (!microphoneRequested) return
    let active = true

    ;(async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone access requires HTTPS or localhost. Open Saathi using HTTPS on this device.')
        const existingCallId = params.get('id')
        let room: Call
        if (existingCallId) {
          room = (await api(`/calls/${existingCallId}/join`, { method: 'POST' })).call
        } else {
          const volunteer = params.get('kind') === 'volunteer'
          room = (await api('/calls', { method: 'POST', body: JSON.stringify({ kind: volunteer ? 'volunteer' : 'session', mode: params.get('mode') === 'video' ? 'video' : 'audio', doctor_id: Number(params.get('doctorId')) || null }) })).call
          room = (await api(`/calls/${room.id}/join`, { method: 'POST' })).call
        }
        if (!active) return
        setCall(room)

        const wantsVideo = room.mode === 'video'
        let stream: MediaStream
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
            video: wantsVideo ? { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } : false,
          })
        } catch (error) {
          if (!wantsVideo) throw error
          stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false })
          setVideoUnavailable(true)
          setStatus('Camera unavailable — continuing with private audio only.')
        }
        if (!active) { stream.getTracks().forEach(track => track.stop()); return }
        localStream.current = stream
        if (localVideo.current) localVideo.current.srcObject = stream
        const connection = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })
        peer.current = connection
        stream.getTracks().forEach(track => connection.addTrack(track, stream))
        connection.ontrack = async event => {
          if (remoteAudio.current) {
            remoteAudio.current.srcObject = event.streams[0]
            await remoteAudio.current.play().catch(() => setStatus('Tap the call panel to enable incoming audio.'))
          }
          if (remoteVideo.current) remoteVideo.current.srcObject = event.streams[0]
        }
        connection.onconnectionstatechange = () => {
          const state = connection.connectionState
          if (state === 'connected') setStatus('Connected — audio is live')
          if (state === 'failed') setStatus('Connection failed. Please hang up and try again.')
          if (state === 'disconnected') setStatus('Connection interrupted. Reconnecting…')
        }
        connection.onicecandidate = event => {
          if (event.candidate) api(`/calls/${room.id}/signals`, { method: 'POST', body: JSON.stringify({ payload: { type: 'ice', candidate: event.candidate.toJSON() } }) }).catch(() => {})
        }
        if (user?.role === 'patient') {
          const offer = await connection.createOffer()
          await connection.setLocalDescription(offer)
          await waitForIceGathering(connection)
          const localOffer = serialiseDescription(connection.localDescription)
          if (!localOffer.sdp) throw new Error('Your browser could not prepare the call connection. Please try again.')
          await api(`/calls/${room.id}/signals`, { method: 'POST', body: JSON.stringify({ payload: { type: 'offer', sdp: localOffer } }) })
          setStatus('Calling — waiting for the volunteer to accept and enable their microphone…')
        } else setStatus('Waiting for the patient to connect…')
      } catch (error) { setStatus(error instanceof Error ? error.message : 'Unable to start call') }
    })()

    // React StrictMode runs an effect setup/cleanup cycle in development. Do not
    // retain a "started" latch here: it would make the real second setup silent.
    return () => { active = false; localStream.current?.getTracks().forEach(track => track.stop()); peer.current?.close() }
  }, [microphoneRequested])

  useEffect(() => {
    if (!call) return
    const pollSignals = async () => {
      if (signalPollInFlight.current) return
      signalPollInFlight.current = true
      try {
        const data = await api(`/calls/${call.id}/signals?after=${signalCursor.current}`)
        if (data.status === 'ended') {
          ended.current = true
          stopMedia()
          setEndedByOther(true)
          setStatus('The other participant ended the call.')
          return
        }
        if (data.status === 'active' && user?.role === 'patient' && !peer.current?.remoteDescription) setStatus('Volunteer accepted — connecting audio…')
        for (const signal of data.signals) {
          signalCursor.current = signal.id
          const payload = signal.payload
          if (payload.type === 'offer') {
            await peer.current?.setRemoteDescription(payload.sdp)
            await addQueuedCandidates()
            const answer = await peer.current?.createAnswer()
            await peer.current?.setLocalDescription(answer)
            if (peer.current) await waitForIceGathering(peer.current)
            const localAnswer = serialiseDescription(peer.current?.localDescription || null)
            if (!localAnswer.sdp) throw new Error('Your browser could not prepare the call connection. Please return and accept the call again.')
            await api(`/calls/${call.id}/signals`, { method: 'POST', body: JSON.stringify({ payload: { type: 'answer', sdp: localAnswer } }) })
          } else if (payload.type === 'answer') {
            await peer.current?.setRemoteDescription(payload.sdp)
            await addQueuedCandidates()
          } else if (payload.type === 'ice') await addCandidate(payload.candidate)
        }
      } catch {
        // The next poll retries transient network or signalling errors.
      } finally {
        signalPollInFlight.current = false
      }
    }
    pollSignals()
    const timer = window.setInterval(pollSignals, 1_500)
    return () => window.clearInterval(timer)
  }, [call])

  const toggleMute = () => {
    const nextMuted = !muted
    localStream.current?.getAudioTracks().forEach(track => { track.enabled = !nextMuted })
    setMuted(nextMuted)
  }
  const toggleCamera = () => {
    const nextCameraOff = !cameraOff
    localStream.current?.getVideoTracks().forEach(track => { track.enabled = !nextCameraOff })
    setCameraOff(nextCameraOff)
  }
  const leave = async () => {
    ended.current = true
    stopMedia()
    if (call) await api(`/calls/${call.id}/end`, { method: 'POST' }).catch(() => {})
    navigate(user?.role === 'volunteer' ? '/volunteer' : user?.role === 'doctor' ? '/doctor' : '/dashboard')
  }

  const isVideo = call?.mode === 'video'
  return <main className="grid min-h-screen place-items-center bg-[#14131d] p-5 text-white"><section onClick={() => remoteAudio.current?.play().catch(() => {})} className={`w-full ${isVideo ? 'max-w-5xl' : 'max-w-xl'} rounded-[2rem] bg-[#262238] p-6 text-center md:p-8`}><p className="text-xs font-bold uppercase tracking-wider text-[#c9bbda]">WebRTC {isVideo ? 'video' : 'audio'} call</p><h1 className="mt-3 font-serif text-3xl">{call?.kind === 'volunteer' ? 'Live volunteer support' : 'Counselling session'}</h1>{isVideo ? <div className="mt-7 grid gap-4 md:grid-cols-[1fr_210px]"><div className="relative aspect-video overflow-hidden rounded-3xl bg-[#171524]"><video ref={remoteVideo} autoPlay playsInline className="h-full w-full object-cover" /><div className="absolute inset-0 grid place-items-center text-sm text-[#d0c8dd]">{status.startsWith('Connected') ? '' : 'Waiting for the other camera…'}</div></div><div className="relative aspect-video overflow-hidden rounded-3xl bg-[#1d1a2c]"><video ref={localVideo} autoPlay muted playsInline className="h-full w-full object-cover" />{(cameraOff || videoUnavailable) && <div className="absolute inset-0 grid place-items-center bg-[#1d1a2c] px-4 text-sm text-[#d0c8dd]">{videoUnavailable ? 'Camera unavailable' : 'Camera off'}</div>}</div></div> : <div className="mx-auto mt-8 grid h-32 w-32 place-items-center rounded-full bg-[#89c898] text-3xl text-[#173b34]">{endedByOther || status.startsWith('Connected') ? '✓' : '…'}</div>}<p className="mt-6 text-sm text-[#d0c8dd]" aria-live="polite">{status}</p><audio ref={remoteAudio} autoPlay playsInline />{endedByOther ? <button onClick={() => navigate(user?.role === 'volunteer' ? '/volunteer' : user?.role === 'doctor' ? '/doctor' : '/dashboard')} className="mt-7 rounded-full bg-[#89c898] px-5 py-3 font-bold text-[#173b34]">Back to dashboard</button> : !microphoneRequested ? <button onClick={() => setMicrophoneRequested(true)} className="mt-7 rounded-full bg-[#89c898] px-5 py-3 font-bold text-[#173b34]"><HiMicrophone className="mr-2 inline" />Enable microphone{isVideo ? ' and camera' : ''}</button> : <div className="mt-8 flex justify-center gap-3"><button onClick={toggleMute} className={`rounded-full p-4 ${muted ? 'bg-[#ec9b92]' : 'bg-white/15'}`} aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}><HiMicrophone /></button>{isVideo && <button onClick={toggleCamera} disabled={videoUnavailable} className={`rounded-full p-4 ${cameraOff ? 'bg-[#ec9b92]' : 'bg-white/15'} disabled:cursor-not-allowed disabled:opacity-50`} aria-label={cameraOff ? 'Turn camera on' : 'Turn camera off'}>{cameraOff ? <HiVideoCameraSlash /> : <HiVideoCamera />}</button>}<button onClick={leave} className="rounded-full bg-[#ec9b92] p-4" aria-label="End call"><HiPhone className="rotate-[135deg]" /></button></div>}</section></main>
}
