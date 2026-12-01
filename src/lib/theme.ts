import { useSyncExternalStore } from 'react'
import { onOtherTab, tellOtherTabs } from './tabSync'

// Switching the theme in one tab switches every other open tab of the site too (no animation
// there: the change happens while that tab is in the background).
onOtherTab((msg) => {
  if (msg.type === 'theme') document.documentElement.dataset.theme = msg.theme
})

// Follows the device's light or dark setting. The toggle only tries the other one for this visit;
// a refresh goes back to the device setting.
// Switching plays as a circle growing from the button that was clicked until it covers the screen,
// revealing the new theme underneath it; the sun/moon icon gives a small turn as it lands. Instant
// for anyone who prefers less motion, and in browsers without view transitions.
export function toggleTheme(origin?: { x: number; y: number }): void {
  const root = document.documentElement
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
  tellOtherTabs({ type: 'theme', theme: next })

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // The icon's turn starts at the same moment as the new theme, so the outgoing icon is never
  // caught mid-turn.
  const apply = () => {
    if (!still) {
      root.classList.add('theme-switching')
      window.setTimeout(() => root.classList.remove('theme-switching'), 700)
    }
    root.dataset.theme = next
  }
  if (!document.startViewTransition || still) {
    apply()
    return
  }
  // The circle starts at the click (or the top right, where the button sits, for a keyboard press)
  // and grows to the farthest corner of the screen.
  const x = origin?.x ?? window.innerWidth - 40
  const y = origin?.y ?? 40
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const t = document.startViewTransition(apply)
  void t.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
    )
  })
}

export type ThemeName = 'light' | 'dark'

const current = (): ThemeName => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

// The theme in use right now, for things that cannot be styled with CSS alone (like the map).
export function useThemeName(): ThemeName {
  return useSyncExternalStore(subscribe, current, () => 'light')
}
