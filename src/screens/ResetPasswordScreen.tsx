import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { useAuthStore } from '../auth/authStore'
import { validateNewPassword, MIN_PASSWORD, type NewPasswordErrors } from '../auth/validateCredentials'
import { AuthPage } from '../components/AuthPage'
import { CheckingSignIn } from '../components/CheckingSignIn'
import { PasswordField } from '../components/PasswordField'
import { primaryButton, quietTextButton } from '../components/styles'

// Only reachable from an emailed reset link; RequireAuth sends people here.
export function ResetPasswordScreen() {
  const session = useAuthStore((s) => s.session)
  const loading = useAuthStore((s) => s.loading)
  const recovery = useAuthStore((s) => s.recovery)
  const setNewPassword = useAuthStore((s) => s.setNewPassword)
  const endRecovery = useAuthStore((s) => s.endRecovery)
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [errors, setErrors] = useState<NewPasswordErrors>({})
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setProblem(null)
    const found = validateNewPassword({ password, again })
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    const failed = await setNewPassword(password)
    setBusy(false)
    if (failed) setProblem(failed)
    else setDone(true)
  }

  if (done) {
    return (
      <AuthPage title="Password changed" intro="You're signed in. Use the new password next time.">
        <Link to="/" replace className={`${primaryButton} w-full`}>Open Kingpin</Link>
      </AuthPage>
    )
  }
  if (loading || recovery === 'checking') return <CheckingSignIn />
  // Still "ready" while the last render before `done` lands, so `busy` covers that gap.
  if (!session || (recovery !== 'ready' && !busy)) return <Navigate to="/" replace />

  const email = session.user.email ?? ''
  return (
    <AuthPage title="Set a new password" intro={email ? <>For <strong className="text-ink">{email}</strong></> : `At least ${MIN_PASSWORD} characters.`}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {/* Tells a password manager which account to update. */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <PasswordField label={`New password (at least ${MIN_PASSWORD} characters)`} value={password} onChange={setPassword}
          error={errors.password} autoComplete="new-password" />
        <PasswordField label="Type it again" value={again} onChange={setAgain} error={errors.again} autoComplete="new-password" />
        {problem && <p role="alert" className="rounded-lg bg-raised p-3 text-sm ring-1 ring-line">{problem}</p>}
        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>{busy ? 'Saving…' : 'Save password'}</button>
      </form>
      {/* The link already signed them in, so someone who remembers it can carry on. */}
      <div className="text-center">
        <button type="button" onClick={endRecovery} className={quietTextButton}>Keep my old password</button>
      </div>
    </AuthPage>
  )
}
