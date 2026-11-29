import axios from 'axios'

export const sessionKey = 'quickbite.session'
export function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(sessionKey))
    const encoded = session.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const expires = JSON.parse(atob(encoded)).exp * 1000
    if (expires > Date.now()) return { ...session, expires }
  } catch { return null }
  return null
}

export const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '/api', timeout: 12000 })
api.interceptors.request.use(config => {
  const session = readSession()
  if (session && !config.url.startsWith('/auth/')) config.headers.Authorization = 'Bearer ' + session.token
  return config
})
api.interceptors.response.use(response => response.data, error => {
  if (error.response?.status === 401 && error.config?.headers?.Authorization === 'Bearer ' + readSession()?.token) {
    window.dispatchEvent(new Event('quickbite:expired'))
  }
  return Promise.reject(error)
})
export function errorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const status = error.response?.status
  const body = error.response?.data
  if (!status) return 'Could not reach QuickBite. Check your connection and try again.'
  if (typeof body === 'object' && body?.errors) return Object.values(body.errors).join('. ')
  if (body?.message) return body.message
  if (status === 403) return 'You do not have access to this action.'
  if (status === 401) return 'Please check your credentials or sign in again.'
  if ([502, 503, 504].includes(status)) return 'This service is temporarily unavailable. Please try again.'
  return fallback
}
