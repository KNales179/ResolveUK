import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useThemeName } from '../../lib/theme'
import { drawContours } from '../../lib/backdrops'

// The page background, kept to the top of the page only, so every section below sits on the plain
// page colour (the background is a moment, not wallpaper):
// - "home": contour lines, like an Ordnance Survey map, behind the hero.
// - "public": every other page of the website. The same contour lines behind the page heading.
// - "page": the app. Nothing: it is a working tool and sits on the plain page colour.
export function Backdrop({ kind }: { kind: 'home' | 'page' | 'public' }) {
  const theme = useThemeName()
  if (kind === 'page') return null
  return <TopContours dark={theme === 'dark'} />
}

// One canvas of contour lines across the top of the page (about a screen tall), fading out at its
// bottom edge. It sits at the top of the document and scrolls away with the page. Drawn off the
// main thread where the browser allows it; redrawn only when the width or the theme changes.
function TopContours({ dark }: { dark: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    let t = 0
    let lastW = 0
    const measure = () => {
      const w = document.documentElement.clientWidth
      // A phone's address bar sliding in and out changes the height, not the width: ignored.
      if (w === lastW) return
      lastW = w
      window.clearTimeout(t)
      t = window.setTimeout(() => setSize({ w, h: Math.max(window.innerHeight, 760) }), 120)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('resize', measure)
    }
  }, [])

  useEffect(() => {
    const el = box.current
    const { w, h } = size
    if (!el || !w) return
    // Thin lines look the same at normal resolution on a touch screen, at a quarter of the memory.
    const touch = matchMedia('(pointer: coarse)').matches
    const dpr = touch ? 1 : Math.min(2, window.devicePixelRatio || 1)
    const make = (color: string, alpha: number, cls: string) => {
      const c = document.createElement('canvas')
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
      c.className = cls
      const thread = drawingThread()
      if (thread) {
        const off = c.transferControlToOffscreen()
        thread.postMessage({ canvas: off, w, h, dpr, color, alpha, top: 0 }, [off])
      } else {
        const ctx = c.getContext('2d')!
        ctx.scale(dpr, dpr)
        drawContours(ctx, w, h, color, alpha, 0)
      }
      return c
    }
    const base = make(dark ? '#94c690' : '#0b3d36', dark ? 0.08 : 0.09, 'contour-lines')
    // The glow: the same lines again, stronger, shown only in a circle around the mouse (no glow on
    // touch screens, which have no pointer to follow).
    if (touch) el.replaceChildren(base)
    else el.replaceChildren(base, make(dark ? '#94c690' : '#0b3d36', dark ? 0.75 : 0.5, 'contour-glow'))
  }, [size, dark])

  // The glow follows the mouse across the contour area only (it sits at the top of the page and
  // scrolls with it, so page coordinates). Off for touch and for anyone who prefers less motion.
  useEffect(() => {
    const el = box.current
    if (!el || !size.w || matchMedia('(pointer: coarse)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    let x = -9999
    let y = -9999
    const paint = () => {
      raf = 0
      el.style.setProperty('--spot-x', `${x}px`)
      el.style.setProperty('--spot-y', `${y}px`)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      x = e.clientX + window.scrollX
      y = e.clientY + window.scrollY
      if (!raf) raf = requestAnimationFrame(paint)
    }
    const leave = () => {
      x = y = -9999
      if (!raf) raf = requestAnimationFrame(paint)
    }
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [size.w])

  if (!size.w) return null
  return createPortal(<div ref={box} className="contour-top" style={{ height: size.h }} aria-hidden="true" />, document.body)
}

// One shared drawing thread, started the first time it is needed. Browsers that can't hand a canvas
// to another thread draw on the page instead.
let contourThread: Worker | null | undefined
function drawingThread(): Worker | null {
  if (contourThread !== undefined) return contourThread
  try {
    contourThread =
      typeof OffscreenCanvas !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype
        ? new Worker(new URL('../../lib/contourWorker.ts', import.meta.url), { type: 'module' })
        : null
  } catch {
    contourThread = null
  }
  return contourThread
}
