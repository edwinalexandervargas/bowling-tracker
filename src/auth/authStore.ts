import { create } from 'zustand'
import type { Session } from '@supabase/supabase-js'
import { authStorageKey, supabaseConfigured, supabaseProblem } from '../lib/supabaseConfig'
import { authUrlError } from './authUrlError'
import { savedSession } from './savedSession'
import { isRecoveryLink, recoveryRemembered, rememberRecovery, type Recovery } from './recovery'

type AuthState = {
  session: Session | null
  loading: boolean           // true until the saved session has been checked
  problem: string | null     // why the check failed, if it did
  recovery: Recovery         // where a password reset has got to
  init: () => () => void     // returns an unsubscribe for useEffect cleanup
  signIn: (email: string, password: string) => Promise<string | null>   // error message or null
  signUp: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
  requestPasswordReset: (email: string) => Promise<string | null>
  setNewPassword: (password: string) => Promise<string | null>
  endRecovery: () => void
}

// Read at module load: an email link that failed comes back with the reason in
// the URL, and the Supabase client wipes the URL as soon as it is created.
const fromEmailLink = authUrlError(window.location.search, window.location.hash)
if (fromEmailLink) {
  // Don't let the error survive a refresh, or stick to a link they share.
  window.history.replaceState(null, '', window.location.pathname)
}

// Read now for the same reason. A reset link only counts once Supabase accepts it.
const startingRecovery: Recovery = isRecoveryLink(window.location.hash)
  ? 'checking'
  : recoveryRemembered() && savedSession(authStorageKey)
    ? 'ready'
    : 'none'

const BAD_RESET_LINK = "That reset link didn't work. Check your signal, then tap Forgot password to get a new one."
const UNREACHABLE = "Couldn't reach the sign-in service. Check your signal and try again."

// The Supabase library is loaded on demand, so the first screen never waits for it.
// After a redeploy, a tab that still holds the old page asks for a chunk that no longer
// exists. Reload once to pick up the new build; the flag stops it from looping.
const loadSupabase = () =>
  import('../lib/supabase')
    .then((m) => {
      try {
        sessionStorage.removeItem('chunk-reloaded')
      } catch {
        /* storage unavailable */
      }
      return m.supabase
    })
    .catch((err) => {
      try {
        if (!sessionStorage.getItem('chunk-reloaded')) {
          sessionStorage.setItem('chunk-reloaded', '1')
          window.location.reload()
          return new Promise<never>(() => {})
        }
      } catch {
        /* storage unavailable: fall through to the error */
      }
      throw err
    })

// "No session" from Supabase can also mean "couldn't renew it without signal". The
// copy it leaves on the device settles which; see savedSession.
const orSaved = (session: Session | null) => session ?? savedSession(authStorageKey)

// With no signal Supabase reports the browser's own wording ("Failed to fetch").
const inWords = (error: { name?: string; message: string }) =>
  error.name === 'AuthRetryableFetchError' ? UNREACHABLE : error.message

// Not persisted here: Supabase keeps the session in localStorage itself,
// so a signed-in user stays signed in at the alley with no signal.
export const useAuthStore = create<AuthState>()((set, get) => ({
  session: null,
  loading: true,
  problem: fromEmailLink,
  recovery: startingRecovery,

  init: () => {
    if (!supabaseConfigured) {
      set({ loading: false })
      return () => {}
    }
    // Signed in on this device: open the app now. Supabase can spend half a minute
    // retrying before it gives up on a bad connection.
    const saved = savedSession(authStorageKey)
    if (saved) set({ session: saved, loading: false })
    let cancelled = false
    let unsubscribe = () => {}
    loadSupabase()
      .then(async (supabase) => {
        if (cancelled) return
        const { data } = supabase.auth.onAuthStateChange((_event, session) => set({ session: orSaved(session), loading: false }))
        unsubscribe = () => data.subscription.unsubscribe()
        // Asked directly rather than waiting for Supabase's PASSWORD_RECOVERY event,
        // which it also sends to every other open tab.
        const { error: linkError } = await supabase.auth.initialize()
        const { data: current } = await supabase.auth.getSession()
        if (cancelled) return
        set({ session: orSaved(current.session), loading: false })
        if (get().recovery !== 'checking') return
        // A failed link leaves whoever was already signed in here signed in. Showing
        // the form then would change the wrong person's password.
        if (linkError || !current.session) {
          // Supabase only tidies the URL when the link works. This one holds a sign-in token.
          window.history.replaceState(window.history.state, '', window.location.pathname)
          return set({ recovery: 'none', problem: BAD_RESET_LINK })
        }
        rememberRecovery(true)
        set({ recovery: 'ready' })
      })
      // Never leave `loading` true: the app shows nothing while it is, and a
      // failed chunk fetch or a blocked request would hang there for good.
      .catch((error: unknown) => {
        if (cancelled) return
        console.error('Sign-in check failed:', error)
        set({ loading: false, recovery: 'none', problem: fromEmailLink ?? "Couldn't reach the sign-in service. Your scores are still on this device." })
      })
    return () => {
      cancelled = true
      unsubscribe()
    }
  },

  signIn: async (email, password) => {
    if (!supabaseConfigured) return supabaseProblem
    const supabase = await loadSupabase()
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    return error?.message ?? null
  },

  signUp: async (email, password) => {
    if (!supabaseConfigured) return supabaseProblem
    const supabase = await loadSupabase()
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) return error.message
    // With email confirmation on, there's no session until the link is clicked.
    return data.session ? null : 'Check your email to confirm your account, then sign in.'
  },

  signOut: async () => {
    if (!supabaseConfigured) return
    const supabase = await loadSupabase()
    await supabase.auth.signOut()
    // Read back what Supabase now holds, so the store is up to date by the time
    // this resolves (callers navigate straight after).
    const { data } = await supabase.auth.getSession()
    set({ session: orSaved(data.session) })
    if (!get().session) get().endRecovery()
  },

  requestPasswordReset: async (email) => {
    if (!supabaseConfigured) return supabaseProblem
    try {
      const supabase = await loadSupabase()
      // Back to the front page, like the sign-up link: Supabase already allows that
      // address, and RequireAuth takes it from there.
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin })
      return error ? inWords(error) : null
    } catch {
      return UNREACHABLE
    }
  },

  setNewPassword: async (password) => {
    if (!supabaseConfigured) return supabaseProblem
    try {
      const supabase = await loadSupabase()
      const { error } = await supabase.auth.updateUser({ password })
      if (error) return inWords(error)
    } catch {
      return UNREACHABLE
    }
    get().endRecovery()
    return null
  },

  endRecovery: () => {
    rememberRecovery(false)
    set({ recovery: 'none' })
  },
}))
