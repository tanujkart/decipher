// "I don't understand" mode: rewrite a step card as tiny one-idea lines.
// Built only from facts already on the card, so nothing new is invented.
import { timeToHour } from './util'
import { doseOf } from './pills'

const UNIT_WORDS = { mg: 'mg', mcg: 'mcg', unit: 'units', puff: 'puffs', ml: 'mL' }

function timeLine(t) {
  if (/bedtime/i.test(t)) return { icon: '🛏️', text: 'At night, right before you go to sleep' }
  const h = timeToHour(t)
  const clock = t.replace(':00', '')
  if (h === null) return { icon: '⏰', text: t }
  if (h >= 4 && h < 11) return { icon: '☀️', text: `In the morning (${clock})` }
  if (h >= 11 && h < 17) return { icon: '🌤️', text: `In the afternoon (${clock})` }
  if (h >= 17 && h < 21) return { icon: '🌇', text: `In the evening (${clock})` }
  return { icon: '🌙', text: `At night (${clock})` }
}

export function simplerLines(card, kind, drug) {
  const d = card.detail || ''
  const lines = []

  if (kind === 'med') {
    const verb = /^Inject/.test(card.title) ? 'Use a shot of' : /^Inhale/.test(card.title) ? 'Breathe in' : /^Apply/.test(card.title) ? 'Put on' : 'Take'
    lines.push({ icon: '💊', text: `${verb} ${drug}.` })
    const dose = doseOf(d)
    if (dose) lines.push({ icon: '📏', text: `How much: ${dose.value} ${UNIT_WORDS[dose.unit] || dose.unit}.` })
    if (/as needed/i.test(d)) {
      lines.push({ icon: '🩹', text: /pain/i.test(d) ? 'Only when you have pain.' : 'Only when you need it.' })
    } else if (card.when) {
      const times = card.when.split(/\s+and\s+/)
      if (times.length > 1) lines.push({ icon: '🔁', text: `${times.length} times every day:` })
      times.forEach(t => lines.push(timeLine(t)))
    }
    if (/with food/i.test(d)) lines.push({ icon: '🍽️', text: 'Eat some food with it.' })
    if (/empty stomach/i.test(d)) lines.push({ icon: '🚫🍽️', text: 'Do not eat before you take it.' })
    const days = d.match(/for (\d+) days/i)
    if (days) lines.push({ icon: '📆', text: `Do this for ${days[1]} days.` })
    if (card.warning) lines.push({ icon: '⚠️', text: 'Be careful. Never take more or less than this.' })
    return lines
  }

  if (kind === 'dont') {
    const t = d.toLowerCase()
    if (/leafy|vegetable/.test(t)) lines.push({ icon: '🥬', text: 'Do not eat green leafy vegetables.' }, { icon: '🥗', text: 'Like spinach or kale.' })
    if (/drive|machinery/.test(t)) lines.push({ icon: '🚗', text: 'Do not drive a car.' }, { icon: '🚜', text: 'Do not use big machines.' })
    if (/grapefruit/.test(t)) lines.push({ icon: '🍊', text: 'Do not eat or drink grapefruit.' })
    if (/alcohol/.test(t)) lines.push({ icon: '🍺', text: 'Do not drink alcohol.' })
    if (/sunlight/.test(t)) lines.push({ icon: '☀️', text: 'Stay out of the sun.' })
    const why = d.match(/—\s*(.+)$/)
    if (why && /interfere/.test(why[1])) lines.push({ icon: '❓', text: 'Why? It can stop your medicine from working right.' })
    if (!lines.length) lines.push({ icon: '🚫', text: d.split(/—|\. /)[0].replace(/\.$/, '') + '.' })
    return lines
  }

  if (kind === 'appt') {
    lines.push({ icon: /blood test|inr/i.test(d) ? '🩸' : '👩‍⚕️', text: /blood test|inr/i.test(d) ? 'Get a blood test.' : 'Go see your doctor.' })
    if (card.when) lines.push({ icon: '📅', text: `When: ${card.when}.` })
    return lines
  }

  return [{ icon: 'ℹ️', text: d }]
}
