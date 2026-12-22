import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import source from './sw.js?raw'

// Runs the real service worker file against stand-ins for the browser's cache and network.
const ORIGIN = 'https://app.test'
type Handler = (event: Record<string, unknown>) => void
type Store = Map<string, string>

function openWorker({ version = 'v2', existing = [] as string[] } = {}) {
  const handlers: Record<string, Handler> = {}
  const stores = new Map<string, Store>(existing.map((name) => [name, new Map()]))
  const pathOf = (r: string | { url: string }) => new URL(typeof r === 'string' ? r : r.url, ORIGIN).pathname
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map())
    const store = stores.get(name)!
    return {
      addAll: async (list: { url: string }[]) => {
        const pages = await Promise.all(list.map((r) => network(r)))
        if (pages.some((p) => !p.ok)) throw new TypeError('addAll failed')
        list.forEach((r, i) => store.set(pathOf(r), pages[i].body))
      },
      match: async (r: string | { url: string }) => {
        const body = store.get(pathOf(r))
        return body === undefined ? undefined : { ok: true, body }
      },
    }
  }
  const network = vi.fn(async (r: { url: string }) => ({ ok: true, body: `network ${pathOf(r)}` }))
  const self = {
    PRECACHE: { version, files: ['/', '/assets/app-1.js'] },
    location: { origin: ORIGIN },
    addEventListener: (type: string, fn: Handler) => { handlers[type] = fn },
    skipWaiting: vi.fn(async () => {}),
    clients: { claim: vi.fn(async () => {}) },
  }
  const caches = { open, keys: async () => [...stores.keys()], delete: async (n: string) => stores.delete(n) }
  class Req { url: string; constructor(url: string) { this.url = new URL(url, ORIGIN).href } }
  new Function('self', 'caches', 'fetch', 'Request', source)(self, caches, network, Req)

  const life = async (type: string) => {
    let work: unknown
    handlers[type]({ waitUntil: (p: unknown) => { work = p } })
    await work
  }
  // undefined = the worker left the request alone, so the browser handles it as usual
  const request = (path: string, init = {}) => {
    let answer: Promise<{ body: string }> | undefined
    const r = { url: new URL(path, ORIGIN).href, method: 'GET', mode: 'cors', ...init }
    handlers.fetch({ request: r, respondWith: (p: Promise<{ body: string }>) => { answer = p } })
    return answer
  }
  return { life, request, network, stores }
}

const page = { mode: 'navigate' }
const offline = async () => { throw new TypeError('Failed to fetch') }

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

async function installed() {
  const w = openWorker()
  await w.life('install')
  w.network.mockClear()
  return w
}

describe('opening the app', () => {
  it('online: always the newest page from the network', async () => {
    const w = await installed()
    w.network.mockResolvedValue({ ok: true, body: 'newer page' })
    expect((await w.request('/', page))!.body).toBe('newer page')
  })

  it('no signal: the saved page, for any address in the app', async () => {
    const w = await installed()
    w.network.mockImplementation(offline)
    expect((await w.request('/', page))!.body).toBe('network /')
    expect((await w.request('/nights/abc', page))!.body).toBe('network /')
  })

  it('signal that never answers: the saved page after 3 seconds', async () => {
    const w = await installed()
    w.network.mockReturnValue(new Promise(() => {}))
    const done = vi.fn()
    void w.request('/score', page)!.then(done)
    await vi.advanceTimersByTimeAsync(2900)
    expect(done).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(200)
    expect(done).toHaveBeenCalledWith(expect.objectContaining({ body: 'network /' }))
  })

  it('server error: the saved page', async () => {
    const w = await installed()
    w.network.mockResolvedValue({ ok: false, body: '500' })
    expect((await w.request('/', page))!.body).toBe('network /')
  })
})

describe('files', () => {
  it("the app's own files come from the device, no network needed", async () => {
    const w = await installed()
    expect((await w.request('/assets/app-1.js'))!.body).toBe('network /assets/app-1.js')
    expect(w.network).not.toHaveBeenCalled()
  })

  it('never touches Supabase, uploads, or files it does not know', async () => {
    const w = await installed()
    expect(w.request('https://x.supabase.co/rest/v1/sessions')).toBeUndefined()
    expect(w.request('https://x.supabase.co/')).toBeUndefined()
    expect(w.request('/', { method: 'POST' })).toBeUndefined()
    expect(w.request('/assets/app-2.js')).toBeUndefined()
  })
})

describe('new versions', () => {
  it('removes its own older versions and nobody else\'s cache', async () => {
    const w = openWorker({ version: 'v2', existing: ['kingpin-v1', 'something-else'] })
    await w.life('install')
    await w.life('activate')
    expect([...w.stores.keys()]).toEqual(['something-else', 'kingpin-v2'])
  })

  it('a download that fails partway fails the install, so the old version stays', async () => {
    const w = openWorker()
    w.network.mockResolvedValue({ ok: false, body: '404' })
    await expect(w.life('install')).rejects.toThrow()
  })
})
