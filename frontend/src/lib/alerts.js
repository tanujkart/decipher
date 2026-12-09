// Turn the step cards into reminders: calendar file, Gmail draft, phone notifications.
import { timeToHour } from './util'
import { cardKind, drugOf } from '../components/Scene'
import { doseOf } from './pills'

const UNIT = { unit: 'units', puff: 'puffs' }

// One entry per scheduled dose time (as-needed medicines get no alarm).
export function doseReminders(cards) {
  const out = []
  for (const c of cards) {
    if (cardKind(c) !== 'med' || !c.when || /as needed/i.test(c.detail)) continue
    const dose = doseOf(c.detail)
    const what = `${c.title.split(' ')[0]} ${drugOf(c)}${dose ? ` ${dose.value} ${UNIT[dose.unit] || dose.unit}` : ''}`
    const days = (c.detail.match(/for (\d+) days/i) || [])[1]
    for (const t of c.when.split(/\s+and\s+/)) {
      const h = timeToHour(t)
      if (h === null) continue
      out.push({ what, label: t, hour: Math.floor(h), minute: Math.round((h % 1) * 60), days: days ? +days : null })
    }
  }
  return out
}

export function planText(cards) {
  return cards.map((c, i) => `${i + 1}. ${c.title}: ${c.detail}`).join('\n')
}

const pad = n => String(n).padStart(2, '0')
function icsDate(d) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`
}

export function downloadCalendar(cards) {
  const now = new Date()
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const events = doseReminders(cards).map((r, i) => {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), r.hour, r.minute)
    if (start < now) start.setDate(start.getDate() + 1)
    const end = new Date(start.getTime() + 15 * 60000)
    return [
      'BEGIN:VEVENT',
      `UID:decipher-${stamp}-${i}@decipher.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsDate(start)}`,
      `DTEND:${icsDate(end)}`,
      `RRULE:FREQ=DAILY${r.days ? `;COUNT=${r.days}` : ''}`,
      `SUMMARY:💊 ${r.what}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${r.what}`, 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT',
    ].join('\r\n')
  })
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//decipher//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: 'my-medicine-reminders.ics' })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return events.length
}

export function openGmail(cards) {
  const body = `My medicine plan\n\n${planText(cards)}\n\nMade with decipher.`
  const url = `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent('My medicine plan')}&body=${encodeURIComponent(body)}`
  window.open(url, '_blank', 'noopener')
}

// Browser notifications at each dose time in the next 24 hours (page must stay open).
let timers = []
export async function enablePhoneAlerts(cards) {
  if (!('Notification' in window)) return 'unsupported'
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return 'denied'
  timers.forEach(clearTimeout); timers = []
  const now = new Date()
  for (const r of doseReminders(cards)) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), r.hour, r.minute)
    if (at < now) at.setDate(at.getDate() + 1)
    timers.push(setTimeout(() => new Notification('Time for your medicine', { body: r.what }), at - now))
  }
  new Notification('Reminders are on', { body: 'We will remind you when it is time for your medicine.' })
  return 'on'
}
