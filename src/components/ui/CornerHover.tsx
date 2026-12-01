import type { ElementType, ReactNode } from 'react'

// A plain wrapper. It used to tint list rows and slide corner brackets around them on hover, which
// made rows that open nothing look clickable. Hover effects now belong only to things you can
// click. Kept as a component so the pages using it need no changes.
export function CornerHover({ as: Tag = 'div', className = '', children }: { as?: ElementType; className?: string; children: ReactNode }) {
  return <Tag className={className || undefined}>{children}</Tag>
}
