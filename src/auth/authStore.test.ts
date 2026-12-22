import { afterEach, describe, it, expect, vi } from 'vitest'
import { MemoryStorage } from '../guest/testEnv'

type Callback = (event: string, session: unknown) => void

const KEY = 'sb-test-auth-token'
const saved = { access_token: 'old', refresh_token: 'r', expires_at: 1, user: { id: 'edwin' } }

// Opens the auth store with a stand-in for Supabase that reports `reported` as the session.
async function openAuth({ stored, reported }: { stored?: unknown; reported: unknown }) {
  vi.resetModules()
  const storage = new MemoryStorage()
  if (stored !== undefined) storage.setItem(KEY, typeof stored === 'string' ? stored : JSON.stringify(stored))
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('sessionStorage', new MemoryStorage())
  vi.stubGlobal('window', { location: { search: '', hash: '' } })
  let emit: Callback = () => {}
  vi.doMock('../lib/supabaseConfig', () => ({ supabaseConfigured: true, supabaseProblem: null, authStorageKey: KEY }))
  vi.doMock('../lib/supabase', () => ({
    supabase: {
      auth: {
        onAuthStateChange: (cb: Callback) => {
          emit = cb
          return { data: { subscription: { unsubscribe() {} } } }
        },
        getSession: async () => ({ data: { session: reported } }),
      },
    },
  }))
  const { useAuthStore } = await import('./authStore')
  return { useAuthStore, storage, emit: (...args: Parameters<Callback>) => emit(...args) }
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
