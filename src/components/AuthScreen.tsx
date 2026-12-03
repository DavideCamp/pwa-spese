import { useState, type FormEvent } from 'react'
import { ArrowUpRight, LockKeyhole, Mail } from 'lucide-react'
import { supabase } from '../lib'
import { Button } from './ui'

export function AuthScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function signIn(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setMessage('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    setMessage(error?.message ?? '')
  }

  async function signUp() {
    if (!supabase) return
    setBusy(true)
    setMessage('')
    const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
    setBusy(false)
    setMessage(error?.message ?? 'Check your inbox to confirm your account.')
  }

  async function signInWithGoogle() {
    if (!supabase) return
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) setMessage(error.message)
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <a className="brand auth-brand" href="/" aria-label="Finance home"><span className="brand-mark">F</span><span>finance</span></a>
        <div className="auth-heading">
          <span className="eyebrow">PERSONAL FINANCE</span>
          <h1>Your money,<br />in clear view.</h1>
          <p>Sign in to see your finances in one quiet, focused place.</p>
        </div>
        <Button className="google-button" variant="secondary" onClick={signInWithGoogle} disabled={busy}>
          <GoogleMark /> Continue with Google
        </Button>
        <div className="divider"><span>or continue with email</span></div>
        <form className="auth-form" onSubmit={signIn}>
          <label htmlFor="email">Email</label>
          <div className="field-wrap"><Mail size={17} aria-hidden="true" /><input id="email" type="email" placeholder="you@example.com" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
          <label htmlFor="password">Password</label>
          <div className="field-wrap"><LockKeyhole size={17} aria-hidden="true" /><input id="password" type="password" placeholder="At least 8 characters" autoComplete="current-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} /></div>
          <Button type="submit" className="auth-submit" disabled={busy}>{busy ? 'Please wait…' : 'Sign in'}<ArrowUpRight size={16} /></Button>
          <button type="button" className="text-button" onClick={signUp} disabled={busy}>New here? Create an account</button>
          {message && <p className="form-message" role="status">{message}</p>}
        </form>
        <p className="auth-footnote">Your financial data stays private and encrypted.</p>
      </section>
      <aside className="auth-aside"><span className="aside-orbit orbit-one" /><span className="aside-orbit orbit-two" /><div className="aside-copy"><div className="aside-mini-card"><span className="mini-label">MONTHLY OVERVIEW</span><strong>Less noise.<br />More clarity.</strong><div className="mini-bars"><i /><i /><i /><i /><i /><i /><i /></div><div className="mini-caption"><span>Income</span><span>Spending</span></div></div><p>A simpler relationship with your finances starts here.</p></div><span className="aside-bottom">FINANCE / 001</span></aside>
    </main>
  )
}

function GoogleMark() {
  return <svg className="google-mark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-2 4.7-4.2 6.1v5h6.8c4-3.7 6-9 6-14.8Z"/><path fill="#FF3D00" d="M24 44c5.4 0 9.9-1.8 13.2-4.8l-6.8-5.3c-1.8 1.2-4 2-6.4 2-4.9 0-9-3.3-10.5-7.8h-7v5.4A20 20 0 0 0 24 44Z"/><path fill="#4CAF50" d="M13.5 28.1a12 12 0 0 1 0-7.7V15h-7a20 20 0 0 0 0 18.5l7-5.4Z"/><path fill="#1976D2" d="M24 12.6c2.9 0 5.4 1 7.4 3l5.8-5.8C33.9 6.6 29.4 4 24 4A20 20 0 0 0 6.5 15l7 5.4c1.5-4.5 5.6-7.8 10.5-7.8Z"/></svg>
}
