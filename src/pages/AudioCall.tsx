import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

/**
 * Legacy entry point kept for saved links. Calls must always be selected from
 * real scheduled sessions or live volunteers, never from placeholder data.
 */
export default function AudioCall() {
  const navigate = useNavigate()
  useEffect(() => { navigate('/call-options', { replace: true }) }, [navigate])
  return <main className="grid min-h-screen place-items-center bg-[#f7f8f5] p-5 text-[#315e50]">Loading real call options…</main>
}
