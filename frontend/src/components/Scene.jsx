import { timeToHour } from '../lib/util'
import { pillLook } from '../lib/pills'

const W = 400, H = 200

// Real-world sky colors for the time of day the dose is taken.
function sky(hour, bedtime) {
  if (bedtime || hour >= 21 || hour < 5) return { top: '#14203f', bottom: '#2c3e6b', body: 'moon' }
  if (hour < 11) return { top: '#8fcbf5', bottom: '#fde9b5', body: 'sun' }
  if (hour < 17) return { top: '#4fa3e3', bottom: '#a9d8f7', body: 'sun' }
  return { top: '#5b4b8a', bottom: '#f39c5a', body: 'sunset' }
}

function Pill({ look, cx, cy, s = 1 }) {
  const stroke = 'rgba(0,0,0,.28)'
  if (look.form === 'pen') {
    return (
      <g transform={`translate(${cx} ${cy}) rotate(-20) scale(${s})`}>
        <rect x="-58" y="-11" width="96" height="22" rx="10" fill="#b8bec4" stroke={stroke} strokeWidth="2" />
        <rect x="-10" y="-6" width="22" height="12" rx="3" fill="#f4f6f7" stroke={stroke} />
        <rect x="38" y="-8" width="18" height="16" rx="4" fill="#7d858c" />
        <rect x="56" y="-2" width="12" height="4" fill="#cfd4d8" />
        <rect x="-70" y="-9" width="14" height="18" rx="4" fill="#6c757d" />
      </g>
    )
  }
  if (look.form === 'inhaler') {
    return (
      <g transform={`translate(${cx} ${cy - 10}) scale(${s})`}>
        <rect x="-16" y="-44" width="32" height="64" rx="10" fill="#c9ced3" stroke={stroke} strokeWidth="2" />
        <rect x="-16" y="12" width="52" height="24" rx="8" fill="#9aa1a8" stroke={stroke} strokeWidth="2" />
      </g>
    )
  }
  const fill = look.color
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      <ellipse cx="3" cy="8" rx={look.form === 'round' ? 26 : 38} ry={look.form === 'round' ? 20 : 16} fill="rgba(0,0,0,.16)" />
      {look.form === 'round' && <>
        <circle r="24" fill={fill} stroke={stroke} strokeWidth="2" />
        <line x1="-16" y1="0" x2="16" y2="0" stroke="rgba(0,0,0,.18)" strokeWidth="2" />
      </>}
      {look.form === 'oval' && <>
        <ellipse rx="36" ry="18" fill={fill} stroke={stroke} strokeWidth="2" />
        <line x1="0" y1="-12" x2="0" y2="12" stroke="rgba(0,0,0,.15)" strokeWidth="2" />
      </>}
      {look.form === 'capsule' && <>
        <rect x="-38" y="-15" width="76" height="30" rx="15" fill={fill} stroke={stroke} strokeWidth="2" />
        <path d="M0 -14 H23 A14 14 0 0 1 23 14 H0 Z" fill="#ffffff" opacity=".7" />
      </>}
      <ellipse cx="-8" cy="-8" rx="8" ry="4" fill="#fff" opacity=".55" />
    </g>
  )
}

function Table({ x = 0, w = W }) {
  return <><rect x={x} y="140" width={w} height="60" fill="#d9b88f" /><rect x={x} y="140" width={w} height="6" fill="#c49c6c" /></>
}

function Label({ cx, text, wide = 92 }) {
  return (
    <g>
      <rect x={cx - wide / 2} y="164" width={wide} height="30" rx="15" fill="#ffffff" />
      <text x={cx} y="184.5" fontSize="16" fontWeight="800" textAnchor="middle" fill="#1d2420">{text}</text>
    </g>
  )
}

function SkyPanel({ x, w, time, look, food, extra = 0 }) {
  const h = timeToHour(time)
  const sk = sky(h ?? 9, /bedtime/i.test(time))
  const id = `sky-${Math.round(x)}-${Math.round((h ?? 0) * 10)}`
  const cx = x + w / 2
  const narrow = w < 150
  // keep sun/moon inside the area that stays visible when the art is cropped to a tall frame
  const bx = w >= 300 ? x + w * 0.74 : x + w - 30
  const lift = extra ? 120 : 0 // raise sun/moon into the extra sky, but keep them in the part that stays visible
  return (
    <g>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sk.top} /><stop offset="1" stopColor={sk.bottom} /></linearGradient></defs>
      <rect x={x} y={-extra} width={w} height={H + extra} fill={`url(#${id})`} />
      {sk.body === 'sun' && <circle cx={bx} cy={36 - lift} r="18" fill="#ffd23f" />}
      {sk.body === 'sunset' && <circle cx={narrow ? x + 34 : bx} cy={narrow ? 50 : 56} r={narrow ? 18 : 22} fill="#ffb347" />}
      {sk.body === 'moon' && <>
        <path d={`M${bx} ${20 - lift} a20 20 0 1 0 17 31 a15 15 0 1 1 -17 -31z`} fill="#f4e7a1" />
        <circle cx={x + 22} cy={30 - lift} r="1.8" fill="#fff" /><circle cx={x + w / 2} cy={16 - lift * 0.6} r="1.4" fill="#fff" /><circle cx={x + 36} cy={74 - lift * 0.8} r="1.4" fill="#fff" />
      </>}
      <Table x={x} w={w} />
      {food && <g><ellipse cx={cx + (narrow ? 34 : 52)} cy="138" rx={narrow ? 26 : 34} ry="9" fill="#fff" stroke="#cfc8b8" strokeWidth="2" /><text x={cx + (narrow ? 34 : 52)} y="134" fontSize={narrow ? 30 : 40} textAnchor="middle">🍲</text></g>}
      <Pill look={look} cx={food ? cx - (narrow ? 26 : 34) : cx} cy="114" s={w >= 300 ? 1.1 : narrow ? .7 : .85} />
      {time && <Label cx={cx} text={time.replace(':00', '')} wide={narrow ? 80 : 92} />}
      {x > 0 && <line x1={x} y1={-extra} x2={x} y2={H} stroke="#fff" strokeWidth="4" />}
    </g>
  )
}

function objectFor(text) {
  const t = text.toLowerCase()
  if (/leafy|vegetable|spinach|greens/.test(t)) return '🥬'
  if (/drive|driving|machinery/.test(t)) return '🚗'
  if (/alcohol|wine|beer/.test(t)) return '🍺'
  if (/grapefruit/.test(t)) return '🍊'
  if (/sunlight|sun\b/.test(t)) return '☀️'
  if (/lift|strenuous|exercise/.test(t)) return '🏋️'
  return '⚠️'
}

export function cardKind(c) {
  if (c.icon === '📅' || /appointment/i.test(c.title)) return 'appt'
  if (c.icon === '🚨' || /emergency/i.test(c.title)) return 'emergency'
  if (c.icon === '🚫' || /restriction/i.test(c.title)) return 'dont'
  if (/^(Take|Inject|Inhale|Apply|Put|Place|Receive)\b/.test(c.title)) return 'med'
  return 'note'
}

export function drugOf(card) {
  return card.title.replace(/^(Take|Inject|Inhale|Apply|Put|Place under your tongue|Receive)\s+/, '')
}

// `tall` adds sky above the scene so it fills a tall frame instead of being cropped.
export default function Scene({ card, tall = false }) {
  const extra = tall ? 220 : 0
  // Medicine scenes get a lot of extra sky and are anchored to the bottom, so a tall or wide frame
  // only trims sky from the top and never cuts off the table, pills or time labels at the sides.
  const medExtra = tall ? 420 : 0
  const kind = cardKind(card)

  if (kind === 'med') {
    const look = pillLook(drugOf(card), card.detail)
    const food = /with food/i.test(card.detail)
    const prn = /as needed/i.test(card.detail)
    const times = prn || !card.when ? [null] : card.when.split(/\s+and\s+/)
    const w = W / times.length
    return (
      <svg viewBox={`0 ${-medExtra} ${W} ${H + medExtra}`} preserveAspectRatio="xMidYMax slice" role="img" aria-label={card.title}>
        {prn || !card.when ? (
          <g>
            <rect y={-medExtra} width={W} height={H + medExtra} fill="#f3eee4" />
            <Table />
            <Pill look={look} cx={W / 2} cy="116" s={1.1} />
            <Label cx={W / 2} text={prn ? 'Only if you need it' : 'As your doctor says'} wide={215} />
          </g>
        ) : times.map((t, i) => <SkyPanel key={i} x={i * w} w={w} time={t} look={look} food={food} extra={medExtra} />)}
      </svg>
    )
  }

  const bg = { dont: '#fdecea', emergency: '#fbe0dd', appt: '#e8f1fb', note: '#f3efe6' }[kind]
  const obj = kind === 'appt'
    ? (/blood test|inr|lab/i.test(card.detail) ? '🩸' : /blood pressure/i.test(card.detail) ? '🩺' : '🏥')
    : kind === 'emergency' ? '🚑' : objectFor(card.detail)
  return (
    <svg viewBox={`0 ${-extra / 2} ${W} ${H + extra}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={card.title}>
      <rect y={-extra / 2} width={W} height={H + extra} fill={bg} />
      {kind === 'appt' && (
        <g transform="translate(60 30)">
          <rect width="124" height="134" rx="14" fill="#fff" stroke="#2b6cb0" strokeWidth="4" />
          <rect width="124" height="34" rx="14" fill="#2b6cb0" /><rect y="18" width="124" height="16" fill="#2b6cb0" />
          {[0, 1, 2].map(r => [0, 1, 2, 3].map(c => <rect key={`${r}${c}`} x={12 + c * 27} y={50 + r * 27} width="19" height="17" rx="3" fill={r === 1 && c === 2 ? '#d62828' : '#d6e4f5'} />))}
        </g>
      )}
      <text x={kind === 'appt' ? 280 : W / 2} y="102" fontSize="84" textAnchor="middle" dominantBaseline="central">{obj}</text>
      {kind === 'dont' && (
        <g>
          <circle cx={W / 2} cy="100" r="74" fill="none" stroke="#d62828" strokeWidth="13" />
          <line x1={W / 2 - 52} y1="48" x2={W / 2 + 52} y2="152" stroke="#d62828" strokeWidth="14" strokeLinecap="round" />
        </g>
      )}
    </svg>
  )
}
