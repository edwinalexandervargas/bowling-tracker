// Service worker: a script the browser keeps and runs between the app and the network,
// so the app opens with no signal. Scores were always saved on the device; this saves
// the app itself.
//
// The build (offlinePlugin.ts) puts `self.PRECACHE = { version, files }` above this
// code, listing every file in the build. The version changes when any file does.

const { version, files } = self.PRECACHE
const PREFIX = 'kingpin-'
const CACHE = PREFIX + version
const PAGE_TIMEOUT_MS = 3000

// Download the whole app. All or nothing: if one file fails, the install fails and
// the version already on the device stays.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(files.map((file) => new Request(file, { cache: 'no-cache' }))))
      .then(() => self.skipWaiting()),
  )
})

// This version is in charge now, so the older copies can go.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n))),
      )
      .then(() => self.clients.claim()),
  )
})

const saved = (path) => caches.open(CACHE).then((cache) => cache.match(path))

// Pages: network first, so a new release shows up the next time the app is opened.
// The saved page covers no signal, a server error, and signal too weak to answer.
async function openPage(request) {
  const network = fetch(request)
  const timeout = new Promise((resolve) => setTimeout(resolve, PAGE_TIMEOUT_MS))
  try {
    const response = await Promise.race([network, timeout])
    if (response?.ok) return response
  } catch {
    // no signal
  }
  // Every address in the app is the same page; the router works out what to show.
  return (await saved('/')) ?? network
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  // Supabase and everything else off this site is never touched, or cached.
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(openPage(request))
  } else if (files.includes(url.pathname)) {
    // Built files have a hash of their contents in the name, so a saved copy is never stale.
    event.respondWith(saved(url.pathname).then((hit) => hit ?? fetch(request)))
  }
})
