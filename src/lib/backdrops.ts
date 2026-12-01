// Drawing for the site's background: contour lines like an Ordnance Survey map, behind the top of
// each public page (see Backdrop.tsx) and on the sign-in panel. Drawn in code; no images.

type Ctx = CanvasRenderingContext2D

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function rgba(hex: string, a: number): string {
  const n = parseInt(hex.replace('#', ''), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}

// Smooth value noise in a few octaves: gentle hills for the contour lines to trace.
function makeNoise(seed: number) {
  const r = rng(seed)
  const P = 256
  const g = new Float32Array(P * P)
  for (let i = 0; i < g.length; i++) g[i] = r()
  const at = (x: number, y: number) => g[(y & 255) * P + (x & 255)]
  const s = (t: number) => t * t * (3 - 2 * t)
  const v = (x: number, y: number) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const xf = s(x - xi)
    const yf = s(y - yi)
    const a = at(xi, yi)
    const b = at(xi + 1, yi)
    const c = at(xi, yi + 1)
    const d = at(xi + 1, yi + 1)
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf
  }
  return (x: number, y: number) => v(x, y) * 0.55 + v(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + v(x * 4.3 + 1, y * 4.3 + 9) * 0.15
}

// Height lines like an Ordnance Survey map (marching squares over the noise field), with every
// fifth line a little heavier, the way an OS map marks its index contours. `oy` draws a strip
// further down the same map (in pixels), so strips drawn one under another join up seamlessly;
// keep it a multiple of 7 (the grid step).
export function drawContours(ctx: Ctx, w: number, h: number, color: string, alpha: number, oy = 0) {
  const noise = makeNoise(11)
  const step = 7
  const sc = 0.0042
  const cols = Math.ceil(w / step) + 1
  const rows = Math.ceil(h / step) + 1
  const f = new Float32Array(cols * rows)
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) f[j * cols + i] = noise(i * step * sc, (j * step + oy) * sc)
  const levels = 22
  for (let L = 1; L < levels; L++) {
    const t = L / levels
    const index = L % 5 === 0
    ctx.strokeStyle = rgba(color, index ? alpha * 2 : alpha)
    ctx.lineWidth = index ? 1.3 : 0.8
    ctx.beginPath()
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < cols - 1; i++) {
        const a = f[j * cols + i]
        const b = f[j * cols + i + 1]
        const c = f[(j + 1) * cols + i + 1]
        const d = f[(j + 1) * cols + i]
        const k = (a > t ? 8 : 0) | (b > t ? 4 : 0) | (c > t ? 2 : 0) | (d > t ? 1 : 0)
        if (k === 0 || k === 15) continue
        const x = i * step
        const y = j * step
        const lerp = (p: number, q: number) => (t - p) / (q - p)
        const T: [number, number] = [x + step * lerp(a, b), y]
        const R: [number, number] = [x + step, y + step * lerp(b, c)]
        const B: [number, number] = [x + step * lerp(d, c), y + step]
        const Lf: [number, number] = [x, y + step * lerp(a, d)]
        const SEG: Record<number, Array<[number, number]>> = {
          1: [Lf, B], 2: [B, R], 3: [Lf, R], 4: [T, R], 5: [Lf, T, B, R], 6: [T, B], 7: [Lf, T],
          8: [Lf, T], 9: [T, B], 10: [T, R, Lf, B], 11: [T, R], 12: [Lf, R], 13: [B, R], 14: [Lf, B],
        }
        const seg = SEG[k]
        for (let s = 0; s < seg.length; s += 2) {
          ctx.moveTo(seg[s][0], seg[s][1])
          ctx.lineTo(seg[s + 1][0], seg[s + 1][1])
        }
      }
    }
    ctx.stroke()
  }
}
