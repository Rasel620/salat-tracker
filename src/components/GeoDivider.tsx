/**
 * Signature detail — a thin Islamic geometric divider: hairline, an
 * eight-point star (two overlapping squares, Rub el Hizb geometry),
 * hairline. Drawn inline here because it is the product's signature
 * motif, not a UI icon. Used ONLY as a section divider (drawer header,
 * between home sections, above the footer), nowhere else.
 */
export default function GeoDivider() {
  return (
    <div className="geo-divider" aria-hidden="true">
      <span className="geo-line" />
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        <rect x="6.2" y="6.2" width="11.6" height="11.6" rx="1" />
        <rect x="6.2" y="6.2" width="11.6" height="11.6" rx="1" transform="rotate(45 12 12)" />
        <circle cx="12" cy="12" r="1.4" />
      </svg>
      <span className="geo-line" />
    </div>
  )
}
