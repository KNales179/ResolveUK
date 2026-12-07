import { registerSW } from 'virtual:pwa-register'

// The site keeps a copy of itself on the device (the service worker) so it opens fast and works
// offline. When a new version is deployed, that copy has to be swapped for the new one.
//
// - If the person hasn't typed anything on the page yet, the new version takes over straight away
//   with one automatic reload, so opening the site always shows the latest version.
// - If they have typed something (a half-written report, a comment), nothing reloads under them:
//   UpdateBanner shows "An update is ready" and they install it when it suits them.
// New versions are looked for when the page opens, whenever the tab or installed app comes back
// into view, and every 30 minutes.
export const SW_UPDATE_EVENT = 'resolve:sw-update-available'

let applyUpdate: ((reloadPage?: boolean) => Promise<void>) | null = null
let typed = false

export function initServiceWorker(): void {
  // Anything typed into a field counts as work that a reload would lose.
  document.addEventListener('input', () => (typed = true), { capture: true, passive: true })

  applyUpdate = registerSW({
    onNeedRefresh() {
      if (!typed && applyUpdate) void applyUpdate(true)
      else window.dispatchEvent(new CustomEvent(SW_UPDATE_EVENT))
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return
      const check = () => {
        if (navigator.onLine) registration.update().catch(() => {})
      }
      window.setInterval(check, 30 * 60 * 1000)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
    },
  })
}

// The banner's "Install update" button.
export async function applyPendingUpdate(): Promise<void> {
  if (applyUpdate) await applyUpdate(true)
}
