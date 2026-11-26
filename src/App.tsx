import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import Landing      from '@/pages/Landing'
import SignIn        from '@/pages/SignIn'
import Register      from '@/pages/Register'
import Dashboard     from '@/pages/Dashboard'
import DoctorDashboard from '@/pages/DoctorDashboard'
import AICompanion   from '@/pages/AICompanion'
import Meditation    from '@/pages/Meditation'
import WellbeingHub  from '@/pages/WellbeingHub'
import Community      from '@/pages/Community'
import AudioCall     from '@/pages/AudioCall'
import WebRTCCall    from '@/pages/WebRTCCall'
import WebRTCCallRoom from '@/pages/WebRTCCallRoom'
import CallOptions    from '@/pages/CallOptions'
import VolunteerDashboard from '@/pages/VolunteerDashboard'
import VolunteerDashboardLive from '@/pages/VolunteerDashboardLive'

function ProtectedRoute({ children, role }: { children: React.ReactNode; role?: 'patient' | 'doctor' | 'volunteer' | 'admin' | Array<'patient' | 'doctor' | 'volunteer' | 'admin'> }) {
  const { user, isAuthenticated, isLoading } = useAuth()
  if (isLoading) return null
  if (!isAuthenticated) return <Navigate to="/signin" replace />
  if (role && !(Array.isArray(role) ? role : [role]).includes(user?.role as never)) return <Navigate to={user?.role === 'doctor' ? '/doctor' : user?.role === 'volunteer' ? '/volunteer' : user?.role === 'admin' ? '/community' : '/dashboard'} replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route path="/"           element={<Landing />} />
      <Route path="/signin"     element={<SignIn />} />
      <Route path="/register"   element={<Register />} />
      <Route path="/dashboard"  element={<ProtectedRoute role="patient"><Dashboard /></ProtectedRoute>} />
      <Route path="/companion"  element={<ProtectedRoute role="patient"><AICompanion /></ProtectedRoute>} />
      <Route path="/meditation" element={<ProtectedRoute role="patient"><Meditation /></ProtectedRoute>} />
      <Route path="/journal"    element={<ProtectedRoute role="patient"><WellbeingHub screen="journal" /></ProtectedRoute>} />
      <Route path="/community"  element={<ProtectedRoute role={['patient', 'admin']}><Community /></ProtectedRoute>} />
      <Route path="/sessions"   element={<ProtectedRoute role="patient"><WellbeingHub screen="sessions" /></ProtectedRoute>} />
      <Route path="/progress"   element={<ProtectedRoute role="patient"><WellbeingHub screen="progress" /></ProtectedRoute>} />
      <Route path="/call"       element={<ProtectedRoute role="patient"><AudioCall /></ProtectedRoute>} />
      <Route path="/live-call"  element={<ProtectedRoute><WebRTCCallRoom /></ProtectedRoute>} />
      <Route path="/call-options" element={<ProtectedRoute role="patient"><CallOptions /></ProtectedRoute>} />
      <Route path="/doctor"     element={<ProtectedRoute role="doctor"><DoctorDashboard /></ProtectedRoute>} />
      <Route path="/volunteer"  element={<ProtectedRoute role="volunteer"><VolunteerDashboardLive /></ProtectedRoute>} />
      <Route path="*"           element={<Navigate to="/" replace />} />
    </Routes>
  )
}
