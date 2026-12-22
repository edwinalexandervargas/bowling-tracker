// Resetting a password: the emailed link signs the person in, and nothing in a
// signed-in session says a new password is still owed. This is what remembers it.

export type Recovery =
  | 'none'
  | 'checking'   // arrived on a reset link; Supabase hasn't confirmed it yet
  | 'ready'      // the link was good: ask for the new password

// Supabase puts the sign-in and the kind of link in the hash.
export function isRecoveryLink(hash: string): boolean {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  return params.get('type') === 'recovery' && params.has('access_token')
}

// Kept for the life of the tab, because phones often reload a page after a trip to
// a password manager, and the link only works once.
const KEY = 'password-reset'

export function rememberRecovery(on: boolean) {
  try {
    if (on) sessionStorage.setItem(KEY, '1')
    else sessionStorage.removeItem(KEY)
  } catch {
    /* storage unavailable: a refresh just means asking for another link */
  }
}

export function recoveryRemembered(): boolean {
  try {
    return sessionStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}
