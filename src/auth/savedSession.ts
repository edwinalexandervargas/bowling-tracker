import type { Session } from '@supabase/supabase-js'

// Reads the sign-in Supabase keeps on the device, straight from storage.
//
// Its access token lasts about an hour. Open the app later than that with no signal
// and Supabase can't renew it, so it reports "no session" even though the person
// never signed out. The saved copy is what tells the two apart: Supabase deletes it
// on sign out, and when the server refuses to renew it, but not when it's offline.
//
// This only decides which screens to show. The server still checks a real token on
// every request, so an out-of-date sign-in can't read or write anything there.
export function savedSession(key: string | null): Session | null {
  if (!key) return null
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<Session> | null
    return saved?.refresh_token && saved.user?.id ? (saved as Session) : null
  } catch {
    return null // storage blocked, or not something we can read
  }
}
