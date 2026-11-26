import React, { createContext, useContext, useEffect, useState } from 'react'
import type { User } from '@/types'

interface AuthContextValue {
  user: User | null
  login: (email: string, password: string, role?: User['role']) => Promise<User>
  register: (name: string, email: string, password: string, role: User['role'], onboarding?: Record<string, unknown>) => Promise<User>
  logout: () => Promise<void>
  isAuthenticated: boolean
  isLoading: boolean
}

const TOKEN_KEY = 'saathi-token'
const DEMO_USER_KEY = 'saathi-demo-user'
const isDevelopment = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)
const AuthContext = createContext<AuthContextValue>({
  user: null,
  login: async () => { throw new Error('Authentication is unavailable') },
  register: async () => { throw new Error('Authentication is unavailable') },
  logout: async () => {},
  isAuthenticated: false,
  isLoading: true,
})

type AuthResponse = { token: string; user: User }

async function authRequest<T = { detail?: string }>(path: string, body?: object, token?: string): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/auth/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
  } catch {
    throw new Error('The account service is not running. Start the Saathi API and try again.')
  }

  const responseText = await response.text()
  let data: { detail?: string; [key: string]: unknown } = {}
  if (responseText) {
    try {
      data = JSON.parse(responseText)
    } catch {
      throw new Error(response.ok
        ? 'The account service returned an invalid response. Please try again.'
        : 'The account service is unavailable. Please try again shortly.')
    }
  }
  if (!response.ok) throw new Error(data.detail || 'Unable to connect to the account service')
  if (!responseText) throw new Error('The account service returned an empty response. Please try again.')
  return data as T
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) {
      if (isDevelopment) {
        try { setUser(JSON.parse(localStorage.getItem(DEMO_USER_KEY) || 'null')) } catch { localStorage.removeItem(DEMO_USER_KEY) }
      }
      setReady(true); return
    }
    authRequest<{ user: User }>('me', undefined, token)
      .then(data => setUser(data.user))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setReady(true))
  }, [])

  const accept = (data: AuthResponse) => {
    localStorage.setItem(TOKEN_KEY, data.token)
    setUser(data.user)
    return data.user
  }

  const makeDemoUser = (email: string, role: User['role']): User => ({
    id: 'local-demo-user',
    name: email.split('@')[0]?.replace(/[._-]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()) || 'Saathi member',
    email,
    role,
    streak: 1,
    plan: role === 'doctor' ? 'clinical' : 'companion',
  })

  const useLocalDemo = (email: string, role: User['role']) => {
    const demoUser = makeDemoUser(email, role)
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(demoUser))
    setUser(demoUser)
    return demoUser
  }

  const login = async (email: string, password: string, role: User['role'] = 'patient') => {
    try { return accept(await authRequest<AuthResponse>('login', { email, password, role })) }
    catch (error) {
      if (isDevelopment && error instanceof Error && error.message.includes('account service')) return useLocalDemo(email, role)
      throw error
    }
  }

  const register = async (name: string, email: string, password: string, role: User['role'], onboarding: Record<string, unknown> = {}) => {
    try { return accept(await authRequest<AuthResponse>('register', { name, email, password, role, onboarding })) }
    catch (error) {
      if (isDevelopment && error instanceof Error && error.message.includes('account service')) {
        const demoUser = { ...useLocalDemo(email, role), name: name || 'Saathi member' }
        localStorage.setItem(DEMO_USER_KEY, JSON.stringify(demoUser)); setUser(demoUser)
        return demoUser
      }
      throw error
    }
  }

  const logout = async () => {
    const token = localStorage.getItem(TOKEN_KEY)
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(DEMO_USER_KEY)
    setUser(null)
    if (token) await authRequest('logout', {}, token).catch(() => {})
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isAuthenticated: !!user, isLoading: !ready }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
