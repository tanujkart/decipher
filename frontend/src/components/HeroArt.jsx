// Home illustration: a dense discharge sheet, a magnifying glass, and the
// simple picture step it turns into.
export default function HeroArt() {
  return (
    <svg viewBox="0 0 460 300" role="img" aria-label="A crowded discharge paper becomes a simple picture step">
      {/* dense paper */}
      <g transform="translate(18 24) rotate(-4)">
        <rect width="190" height="250" rx="10" fill="#fff" stroke="#e4e0d6" strokeWidth="2" />
        <rect x="18" y="20" width="96" height="9" rx="4" fill="#1d2420" opacity=".75" />
        {Array.from({ length: 16 }, (_, i) => (
          <rect key={i} x="18" y={44 + i * 12} width={[150, 140, 154, 120, 148, 136, 152, 110, 146, 154, 128, 150, 142, 118, 150, 96][i]} height="5" rx="2.5" fill="#cfd6d1" />
        ))}
      </g>

      {/* magnifying glass over one line */}
      <g>
        <circle cx="150" cy="150" r="52" fill="#fff8d6" fillOpacity=".92" stroke="#1d2420" strokeWidth="9" />
        <text x="150" y="146" textAnchor="middle" fontSize="16" fontWeight="800" fill="#1d2420">Take 5 mg</text>
        <text x="150" y="166" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#2f7d4f">each morning</text>
        <line x1="188" y1="188" x2="222" y2="222" stroke="#1d2420" strokeWidth="14" strokeLinecap="round" />
      </g>

      {/* arrow */}
      <path d="M232 132 C 256 112, 270 112, 286 124" fill="none" stroke="#2f7d4f" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 10" />
      <path d="M280 112 L292 127 L274 132" fill="none" stroke="#2f7d4f" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />

      {/* picture step card */}
      <g transform="translate(290 46) rotate(3)">
        <rect width="156" height="214" rx="16" fill="#fff" stroke="#e4e0d6" strokeWidth="2" />
        <clipPath id="hero-clip"><rect width="156" height="96" rx="16" /></clipPath>
        <g clipPath="url(#hero-clip)">
          <defs><linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fcbf5" /><stop offset="1" stopColor="#fde9b5" /></linearGradient></defs>
          <rect width="156" height="96" fill="url(#hero-sky)" />
          <circle cx="128" cy="24" r="12" fill="#ffd23f" />
          <rect y="70" width="156" height="26" fill="#d9b88f" />
          <circle cx="78" cy="62" r="14" fill="#f6bf98" stroke="rgba(0,0,0,.25)" strokeWidth="1.5" />
          <line x1="69" y1="62" x2="87" y2="62" stroke="rgba(0,0,0,.18)" strokeWidth="1.5" />
        </g>
        <circle cx="22" cy="20" r="12" fill="#1d2420" />
        <text x="22" y="25" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff">1</text>
        <rect x="14" y="110" width="104" height="11" rx="5" fill="#1d2420" />
        <rect x="14" y="132" width="126" height="7" rx="3.5" fill="#b8c2bc" />
        <rect x="14" y="146" width="96" height="7" rx="3.5" fill="#b8c2bc" />
        <rect x="14" y="170" width="90" height="28" rx="14" fill="#e7f2ea" stroke="#b9d9c4" strokeWidth="2" />
        <text x="59" y="189" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1f5c39">🔊 Read it</text>
      </g>
    </svg>
  )
}
