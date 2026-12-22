// Built app only: in development a cached page would hide the change you just made.
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // After load, so saving the app for later never slows down opening it now.
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      // The app works without it, just not offline.
      console.error('Offline support failed to start:', error)
    })
  })
}
