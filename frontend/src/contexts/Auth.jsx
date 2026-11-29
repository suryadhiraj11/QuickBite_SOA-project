import { createContext, useContext, useEffect, useState } from 'react'
import { readSession, sessionKey } from '../services/client'

const Auth = createContext(null)
export const homeFor = role => role === 'RESTAURANT_OWNER' ? '/owner' : role === 'ADMIN' ? '/account' : '/'
export const useAuth = () => useContext(Auth)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession)
  const logout = () => {
    localStorage.removeItem(sessionKey)
    setSession(null)
  }
  useEffect(() => {
    const sync = event => { if (!event.key || event.key === sessionKey) setSession(readSession()) }
    window.addEventListener('storage', sync)
    window.addEventListener('quickbite:expired', logout)
    const timer = session && setTimeout(logout, Math.max(0, session.expires - Date.now()))
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('quickbite:expired', logout)
      clearTimeout(timer)
    }
  }, [session])
  function login(data) {
    localStorage.setItem(sessionKey, JSON.stringify(data))
    setSession(readSession())
  }
  return <Auth.Provider value={{ session, login, logout }}>{children}</Auth.Provider>
}
