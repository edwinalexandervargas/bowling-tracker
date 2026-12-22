import { useMemo, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuthStore } from '../auth/authStore'
import { validateCredentials, type CredentialErrors } from '../auth/validateCredentials'
import { supabaseConfigured, supabaseProblem } from '../lib/supabaseConfig'
import { Card, Segmented } from '../components/ui'
import { AuthPage } from '../components/AuthPage'
import { inputClass, primaryButton, secondaryButton, textButton } from '../components/styles'
import { useGuestStore } from '../guest/guestStore'
import { enterGuest, guestNightsToKeep, saveCarry, clearCarry } from '../guest/guest'
import { useGameStore } from '../store/gameStore'
import { count } from '../format'

type Mode = 'signin' | 'signup'

export function LoginScreen() {
  const location = useLocation()
  const navigate = useNavigate()
  // The guest banner and sign-up prompt link here asking for Sign up.
  const asked = location.state as { from?: string; mode?: Mode } | null
  const session = useAuthStore((s) => s.session)
  const problem = useAuthStore((s) => s.problem)
  const signIn = useAuthStore((s) => s.signIn)
  const signUp = useAuthStore((s) => s.signUp)
  const [mode, setMode] = useState<Mode>(asked?.mode === 'signup' ? 'signup' : 'signin')
  const guest = useGuestStore((s) => s.active)
  const sessions = useGameStore((s) => s.sessions)
  const keepable = useMemo(() => (guest ? guestNightsToKeep(sessions) : []), [guest, sessions])
  const [keep, setKeep] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<CredentialErrors>({})
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setMessage(null)
    const found = validateCredentials({ email, password })
    setErrors(found)
    if (Object.keys(found).length) return
    // A guest's kept games wait on the device until this account's first
    // sign-in here, which, with email confirmation, may be after clicking a link.
    // Only a guest changes them, so signing in later never throws them away.
    if (guest) {
      if (keepable.length > 0 && keep) saveCarry(keepable)
      else clearCarry()
    }
    setBusy(true)
    const result = mode === 'signin' ? await signIn(email, password) : await signUp(email, password)
    setBusy(false)
    setMessage(result)
  }

  // Already signed in (or just finished): carry on to wherever they were headed.
  // RequireAuth puts that path in the location state when it sends someone here.
  const sentFrom = asked?.from
  const from = sentFrom?.startsWith('/') && sentFrom !== '/login' ? sentFrom : '/'
  if (session) return <Navigate to={from} replace />

  // A guest can go back to the demo. Otherwise only a build without Supabase keys
  // can use the app signed out.
  const back = guest
    ? { to: '/', label: 'Back to the demo' }
    : supabaseConfigured ? undefined : { to: '/', label: 'Back to the app' }

  return (
    <AuthPage
      title={mode === 'signin' ? 'Sign in' : 'Create an account'}
      back={back}
      intro={supabaseConfigured
        ? 'Scores are saved on this device and backed up to your account, so they are there on every device you sign in on.'
        : 'Optional. Scores are always saved on this device. Signing in also backs them up and keeps your devices in step.'}
    >
      {(supabaseProblem ?? problem) && (
        <Card className="p-4 text-sm text-accent">
          <p role="alert">{supabaseProblem ?? problem}</p>
        </Card>
      )}

      <Segmented label="Mode" value={mode} onChange={(m) => { setMode(m); setMessage(null); setErrors({}) }}
        options={[{ key: 'signin', label: 'Sign in' }, { key: 'signup', label: 'Sign up' }]} />

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <label className="block">
          <span className="text-sm text-muted">Email</span>
          <input type="email" autoComplete="email" inputMode="email" value={email}
            onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} className={inputClass} />
          {errors.email && <span className="text-xs text-danger">{errors.email}</span>}
        </label>
        <label className="block">
          <span className="text-sm text-muted">Password</span>
          <input type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={password}
            onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errors.password} className={inputClass} />
          {errors.password && <span className="text-xs text-danger">{errors.password}</span>}
        </label>
        {mode === 'signin' && supabaseConfigured && (
          <Link to="/forgot-password" state={{ email }} className={`${textButton} -mt-2 -ml-2`}>Forgot password?</Link>
        )}

        {keepable.length > 0 && (
          <label className="flex min-h-tap items-center gap-3 text-sm">
            <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="h-5 w-5 accent-accent" />
            <span>Keep the {count(keepable.length, 'night')} you bowled as a guest</span>
          </label>
        )}

        {message && <p role="status" className="rounded-lg bg-raised p-3 text-sm ring-1 ring-line">{message}</p>}

        <button type="submit" disabled={busy || !supabaseConfigured} className={`${primaryButton} w-full`}>
          {busy ? 'Working…' : mode === 'signin' ? 'Sign in' : 'Create account'}
        </button>
      </form>

      {/* Try it with no account: everything works for the visit, nothing is saved. */}
      {supabaseConfigured && !guest && (
        <div className="space-y-2 border-t border-line pt-6 text-center">
          <button type="button" onClick={() => { enterGuest(); navigate('/') }} className={`${secondaryButton} w-full`}>
            Try as guest
          </button>
          <p className="text-xs text-muted">Score games and run side pots with no account. Nothing is saved.</p>
        </div>
      )}
    </AuthPage>
  )
}
