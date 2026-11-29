import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth, homeFor } from '../contexts/Auth'
import { auth } from '../services/auth'
import { errorMessage } from '../services/client'

export function AuthPage({ register = false }) {
  const { session, login } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const location = useLocation()
  const navigate = useNavigate()
  if (session) return <Navigate replace to={homeFor(session.role)}/>
  async function submit(event) {
    event.preventDefault()
    const { name, email, password, role } = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      if (register) {
        await auth.register({ name: name.trim(), email: email.trim(), password, role })
        toast.success('Account created. You can now sign in.')
        navigate('/login', { replace: true, state: { email } })
      } else {
        const account = await auth.login({ email: email.trim(), password })
        login(account)
        navigate(account.role === 'CUSTOMER' && location.state?.from ? location.state.from : homeFor(account.role), { replace: true })
      }
    } catch (failure) {
      setError(errorMessage(failure, register ? 'Registration failed. Check your details or try a different email.' : 'Could not sign in. Check your email and password.'))
    } finally { setBusy(false) }
  }
  return <div className="container auth-wrap"><div className="auth-photo"><p>Good food.<br/>Great company.</p></div><section className="auth-form">
    <p className="eyebrow">QuickBite account</p><h1>{register ? 'Create an account' : 'Welcome back'}</h1>
    <form className="form" onSubmit={submit}>
      {register && <label>Full name<input autoComplete="name" name="name" required/></label>}
      <label>Email address<input autoComplete="email" name="email" type="email" defaultValue={location.state?.email} required/></label>
      <label>Password<input autoComplete={register ? 'new-password' : 'current-password'} name="password" type="password" minLength={register ? 6 : undefined} required/></label>
      {register && <label>Account type<select name="role" defaultValue={location.state?.role || 'CUSTOMER'}><option value="CUSTOMER">Customer</option><option value="RESTAURANT_OWNER">Restaurant owner</option></select></label>}
      {error && <p className="inline-error" role="alert">{error}</p>}
      <button className="button" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
    </form>
    <p className="muted">{register ? 'Already have an account?' : 'New to QuickBite?'} <Link className="text-link" to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link></p>
  </section></div>
}
