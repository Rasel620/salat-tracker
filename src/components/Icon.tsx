import type { CSSProperties } from 'react'

// Icon set: src/assets/icons/*.svg — 24x24 line icons, stroke currentColor,
// stroke-width 1.5, round caps/joins (unslop icon pass: one set, one size,
// one stroke, icon color follows the text role). The SVGs are inlined so
// `currentColor` works and icons inherit the surrounding text color.
const raw = import.meta.glob('../assets/icons/*.svg', {
  query: '?raw',
  eager: true,
  import: 'default',
}) as Record<string, string>

const BODIES: Record<string, string> = {}
for (const [path, svg] of Object.entries(raw)) {
  const name = path.split('/').pop()!.replace(/\.svg$/, '')
  BODIES[name] = svg
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
}

export type IconName = string

interface Props {
  name: IconName
  size?: number
  /** Fill the shape (e.g. an active bookmark star). */
  filled?: boolean
  className?: string
  style?: CSSProperties
}

export default function Icon({ name, size = 20, filled = false, className, style }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      dangerouslySetInnerHTML={{ __html: BODIES[name] ?? '' }}
    />
  )
}
