// ─── User ────────────────────────────────────────────────────────────────────
export type UserRole = 'patient' | 'doctor' | 'volunteer' | 'admin'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  avatar?: string
  streak?: number
  plan?: 'free' | 'companion' | 'mentor' | 'clinical'
}

// ─── Theme ───────────────────────────────────────────────────────────────────
export type Theme = 'dark' | 'light'

// ─── Chat ────────────────────────────────────────────────────────────────────
export type MessageSender = 'bot' | 'user'

export interface MeditationCard {
  type: string
  duration: string
}

export interface ChatMessage {
  id: string
  sender: MessageSender
  text: string
  timestamp: Date
  meditationCard?: MeditationCard
  stagePill?: string
  moodButtons?: string[]
  quickReplies?: string[]
}

// ─── Dashboard ───────────────────────────────────────────────────────────────
export interface MoodEntry {
  day: string
  value: number
}

export interface Session {
  id: string
  patientName: string
  sessionNumber: number
  time: string
  status: 'join' | 'review' | 'prepare'
  note?: string
  flagged?: boolean
}

export interface PatientAlert {
  id: string
  name: string
  initials: string
  color: string
  message: string
  severity: 'warning' | 'info'
}

export interface MoodLog {
  label: string
  value: number
  color: string
}
