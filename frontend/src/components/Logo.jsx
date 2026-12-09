// decipher mark: a page of dense text with a magnifying glass bringing one line into focus.
export default function Logo({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect x="0" y="0" width="48" height="48" rx="12" fill="#2f7d4f" />
      {/* paper with folded corner */}
      <path d="M10 8 H28 L36 16 V40 H10 Z" fill="#ffffff" />
      <path d="M28 8 V16 H36" fill="#d7e9dd" />
      {/* dense text lines */}
      <rect x="14" y="14" width="10" height="2.4" rx="1.2" fill="#b8c6bd" />
      <rect x="14" y="19.5" width="17" height="2.4" rx="1.2" fill="#b8c6bd" />
      <rect x="14" y="25" width="17" height="2.4" rx="1.2" fill="#b8c6bd" />
      <rect x="14" y="30.5" width="12" height="2.4" rx="1.2" fill="#b8c6bd" />
      {/* magnifying glass */}
      <circle cx="27" cy="27" r="8.5" fill="#fff8d6" stroke="#1d2420" strokeWidth="3" />
      <rect x="22.5" y="25.6" width="9" height="2.8" rx="1.4" fill="#2f7d4f" />
      <line x1="33.2" y1="33.2" x2="40" y2="40" stroke="#1d2420" strokeWidth="4.2" strokeLinecap="round" />
    </svg>
  )
}
