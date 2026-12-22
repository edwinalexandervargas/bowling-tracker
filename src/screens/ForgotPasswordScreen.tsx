import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useAuthStore } from '../auth/authStore'
import { emailError } from '../auth/validateCredentials'
import { supabaseConfigured } from '../lib/supabaseConfig'
import { AuthPage } from '../components/AuthPage'
import { inputClass, primaryButton, quietTextButton, secondaryButton } from '../components/styles'

const BACK = { to: '/login', label: 'Back to sign in' }

export function ForgotPasswordScreen() {
  // Sign in passes along whatever was typed there, so it isn't typed twice.
  const typed = (useLocation().state as { email?: string } | null)?.email ?? ''
  const session = useAuthStore((s) => s.session)
  const requestPasswordReset = useAuthStore((s) => s.requestPasswordReset)
  const [email, setEmail] = useState(typed)
  const [invalid, setInvalid] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setProblem(null)
    const wrong = emailError(email)
    setInvalid(wrong)
    if (wrong) return
    setBusy(true)
    const failed = await requestPasswordReset(email)
    setBusy(false)
    if (failed) setProblem(failed)
    else setSentTo(email.trim())
  }

  if (session || !supabaseConfigured) return <Navigate to="/" replace />

  // "If": saying whether an email has an account would let anyone check who uses the app.
  if (sentTo) {
    return (
      <AuthPage title="Check your email" back={BACK}
        intro={<>If <strong className="text-ink">{sentTo}</strong> has an account, a link to set a new password is on its way.</>}>
        <div role="status" className="space-y-3 text-center">
          <p className="text-sm text-muted">Nothing after a few minutes? Check your spam folder.</p>
          <Link to="/login" className={`${secondaryButton} w-full`}>Back to sign in</Link>
          <button type="button" onClick={() => setSentTo(null)} className={quietTextButton}>Use a different email</button>
        </div>
      </AuthPage>
    )
  }

  return (
    <AuthPage title="Forgot password" back={BACK} intro="Enter your email and we'll send you a link to set a new one.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <label className="block">
          <span className="text-sm text-muted">Email</span>
          <input type="email" autoComplete="email" inputMode="email" value={email}
            onChange={(e) => setEmail(e.target.value)} aria-invalid={!!invalid} className={inputClass} />
          {invalid && <span role="alert" className="text-xs text-danger">{invalid}</span>}
        </label>
        {problem && <p role="alert" className="rounded-lg bg-raised p-3 text-sm ring-1 ring-line">{problem}</p>}
        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>{busy ? 'Sending…' : 'Send link'}</button>
      </form>
    </AuthPage>
  )
}
