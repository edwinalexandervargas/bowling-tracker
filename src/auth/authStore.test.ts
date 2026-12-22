import { afterEach, describe, it, expect, vi } from 'vitest'
import { MemoryStorage } from '../guest/testEnv'

type Callback = (event: string, session: unknown) => void

const KEY = 'sb-test-auth-token'
const saved = { access_token: 'old', refresh_token: 'r', expires_at: 1, user: { id: 'edwin' } }

// Opens the auth store with a stand-in for Supabase that reports `reported` as the session.
type Setup = {
  stored?: unknown
  reported: unknown
  hash?: string                 // what an email link left in the URL
  linkError?: unknown           // Supabase couldn't use that link
  tab?: MemoryStorage           // sessionStorage, to carry over a refresh
  updateError?: { message: string }
  resetError?: { message: string }
}
async function openAuth({ stored, reported, hash = '', linkError = null, tab = new MemoryStorage(), updateError, resetError }: Setup) {
  vi.resetModules()
  const updateUser = vi.fn(async () => ({ error: updateError ?? null }))
  const resetPasswordForEmail = vi.fn(async () => ({ error: resetError ?? null }))
  const storage = new MemoryStorage()
  if (stored !== undefined) storage.setItem(KEY, typeof stored === 'string' ? stored : JSON.stringify(stored))
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('sessionStorage', tab)
  const replaceState = vi.fn()
  vi.stubGlobal('window', { location: { search: '', hash, origin: 'https://kingpin.test', pathname: '/' }, history: { state: null, replaceState } })
  let emit: Callback = () => {}
  vi.doMock('../lib/supabaseConfig', () => ({ supabaseConfigured: true, supabaseProblem: null, authStorageKey: KEY }))
  vi.doMock('../lib/supabase', () => ({
    supabase: {
      auth: {
        onAuthStateChange: (cb: Callback) => {
          emit = cb
          return { data: { subscription: { unsubscribe() {} } } }
        },
        initialize: async () => ({ error: linkError }),
        getSession: async () => ({ data: { session: reported } }),
        signOut: async () => {
          storage.removeItem(KEY)
          reported = null
        },
        updateUser,
        resetPasswordForEmail,
      },
    },
  }))
  const { useAuthStore } = await import('./authStore')
  return { useAuthStore, storage, tab, replaceState, updateUser, resetPasswordForEmail, emit: (...args: Parameters<Callback>) => emit(...args) }
}

const settle = () => new Promise((r) => setTimeout(r, 20))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.doUnmock('../lib/supabase')
  vi.doUnmock('../lib/supabaseConfig')
})

describe('restoring the sign-in', () => {
  it('is signed in straight away from the saved copy, without waiting for Supabase', async () => {
    const { useAuthStore } = await openAuth({ stored: saved, reported: null })
    useAuthStore.getState().init()
    expect(useAuthStore.getState().session?.user.id).toBe('edwin')
    expect(useAuthStore.getState().loading).toBe(false)
  })

  it('no signal and an expired token: stays signed in when Supabase reports no session', async () => {
    const { useAuthStore, emit } = await openAuth({ stored: saved, reported: null })
    useAuthStore.getState().init()
    await settle()
    emit('INITIAL_SESSION', null)
    expect(useAuthStore.getState().session?.user.id).toBe('edwin')
  })

  it('the renewed sign-in replaces the saved one', async () => {
    const { useAuthStore, emit } = await openAuth({ stored: saved, reported: null })
    useAuthStore.getState().init()
    await settle()
    emit('TOKEN_REFRESHED', { ...saved, access_token: 'new' })
    expect(useAuthStore.getState().session?.access_token).toBe('new')
  })

  it('signed out, or refused by the server: the saved copy is gone, so the session is too', async () => {
    const { useAuthStore, storage, emit } = await openAuth({ stored: saved, reported: null })
    useAuthStore.getState().init()
    await settle()
    storage.removeItem(KEY) // Supabase does this before announcing SIGNED_OUT
    emit('SIGNED_OUT', null)
    expect(useAuthStore.getState().session).toBeNull()
  })

  it.each([['nothing saved', undefined], ['unreadable', '{oops'], ['no refresh token', { user: { id: 'x' } }]])(
    '%s: waits for the check, then is signed out',
    async (_name, stored) => {
      const { useAuthStore } = await openAuth({ stored, reported: null })
      useAuthStore.getState().init()
      expect(useAuthStore.getState().loading).toBe(true)
      await settle()
      expect(useAuthStore.getState()).toMatchObject({ session: null, loading: false })
    },
  )
})

describe('resetting a password', () => {
  const hash = '#access_token=new&refresh_token=r&expires_in=3600&token_type=bearer&type=recovery'

  it('asks for the email with a link back to this site, ignoring stray spaces', async () => {
    const { useAuthStore, resetPasswordForEmail } = await openAuth({ reported: null })
    expect(await useAuthStore.getState().requestPasswordReset(' e@x.co ')).toBeNull()
    expect(resetPasswordForEmail).toHaveBeenCalledWith('e@x.co', { redirectTo: 'https://kingpin.test' })
  })

  it('passes on why the email could not be sent', async () => {
    const { useAuthStore } = await openAuth({ reported: null, resetError: { message: 'email rate limit exceeded' } })
    expect(await useAuthStore.getState().requestPasswordReset('e@x.co')).toBe('email rate limit exceeded')
  })

  it('a reset link is checked first, then asks for the new password', async () => {
    const { useAuthStore } = await openAuth({ reported: saved, hash })
    expect(useAuthStore.getState().recovery).toBe('checking')
    useAuthStore.getState().init()
    await settle()
    expect(useAuthStore.getState()).toMatchObject({ recovery: 'ready', loading: false, session: { user: { id: 'edwin' } } })
  })

  it('a sign-up confirmation link is not a reset', async () => {
    const { useAuthStore } = await openAuth({ reported: saved, hash: hash.replace('recovery', 'signup') })
    useAuthStore.getState().init()
    await settle()
    expect(useAuthStore.getState().recovery).toBe('none')
  })

  // Otherwise the form would change the password of whoever was already signed in here.
  it('a link that fails never opens the form, even with someone signed in', async () => {
    const { useAuthStore, replaceState } = await openAuth({ stored: saved, reported: saved, hash, linkError: new Error('bad') })
    useAuthStore.getState().init()
    await settle()
    expect(useAuthStore.getState().recovery).toBe('none')
    expect(useAuthStore.getState().problem).toMatch(/reset link/)
    expect(replaceState).toHaveBeenCalledWith(null, '', '/') // the token is gone from the address bar
  })

  it('a refresh, or a trip to a password manager, keeps the form open', async () => {
    const first = await openAuth({ reported: saved, hash })
    first.useAuthStore.getState().init()
    await settle()
    const second = await openAuth({ stored: saved, reported: saved, tab: first.tab })
    expect(second.useAuthStore.getState().recovery).toBe('ready')
  })

  it('saving the new password finishes the reset for good', async () => {
    const first = await openAuth({ reported: saved, hash })
    first.useAuthStore.getState().init()
    await settle()
    expect(await first.useAuthStore.getState().setNewPassword('longenough')).toBeNull()
    expect(first.updateUser).toHaveBeenCalledWith({ password: 'longenough' })
    expect(first.useAuthStore.getState().recovery).toBe('none')
    const second = await openAuth({ stored: saved, reported: saved, tab: first.tab })
    expect(second.useAuthStore.getState().recovery).toBe('none')
  })

  it('a refused password keeps the form open and says why', async () => {
    const { useAuthStore } = await openAuth({ reported: saved, hash, updateError: { message: 'Too weak' } })
    useAuthStore.getState().init()
    await settle()
    expect(await useAuthStore.getState().setNewPassword('longenough')).toBe('Too weak')
    expect(useAuthStore.getState().recovery).toBe('ready')
  })

  it('signing out ends the reset', async () => {
    const { useAuthStore } = await openAuth({ reported: saved, hash })
    useAuthStore.getState().init()
    await settle()
    await useAuthStore.getState().signOut()
    expect(useAuthStore.getState().recovery).toBe('none')
  })
})
