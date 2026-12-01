import type { ElementType, ReactNode } from 'react'

// A plain block. Sections used to fade up as they scrolled into view; now content is simply there,
// at rest, the moment you reach it (the way the rest of the site behaves). Kept as a component so
// the pages that wrap their sections in it need no changes. `delay` is accepted and ignored.
export function Reveal({ as: Tag = 'div', className = '', children }: { as?: ElementType; className?: string; delay?: number; children: ReactNode }) {
  return <Tag className={className || undefined}>{children}</Tag>
}
