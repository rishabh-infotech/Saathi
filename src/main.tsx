import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ThemeProvider } from '@/context/ThemeContext'
import { AuthProvider } from '@/context/AuthContext'
import App from './App'
import './index.css'

// Vercel hosts the static React app. In production, VITE_API_ORIGIN is the
// public HTTPS tunnel URL that forwards only API requests to local FastAPI.
// Leaving it empty preserves the local Vite `/api` proxy during development.
const apiOrigin = (import.meta as any).env?.VITE_API_ORIGIN?.replace(/\/$/, '')
if (apiOrigin) {
  const browserFetch = window.fetch.bind(window)
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    const target = url.startsWith('/api/') || url === '/api'
      ? `${apiOrigin}${url}`
      : url
    return browserFetch(target, init)
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
)
