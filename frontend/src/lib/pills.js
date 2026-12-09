// What the medicine physically looks like, so the drawing matches the real thing.
// Only warfarin and levothyroxine have colors that are standard across US makers
// (color-coded by strength). Everything else varies by pharmacy, so we draw a
// neutral pill and tell the patient to check the bottle instead of guessing.

const WARFARIN = { 1: ['#f2a7b8', 'pink'], 2: ['#b7a2d8', 'lavender'], 2.5: ['#93cf8e', 'green'], 3: ['#c8a079', 'tan'], 4: ['#7ea7dd', 'blue'], 5: ['#f6bf98', 'peach'], 6: ['#5cb8af', 'teal'], 7.5: ['#f2db6a', 'yellow'], 10: ['#ffffff', 'white'] }
const LEVOTHYROXINE = { 25: ['#f2a65a', 'orange'], 50: ['#ffffff', 'white'], 75: ['#a68ad0', 'violet'], 88: ['#9da35c', 'olive'], 100: ['#f2db6a', 'yellow'], 112: ['#e79aa6', 'rose'], 125: ['#a87c52', 'brown'], 137: ['#4fc0c8', 'turquoise'], 150: ['#6b8ed6', 'blue'], 175: ['#c6a5dc', 'lilac'], 200: ['#f2a7b8', 'pink'], 300: ['#7bbe73', 'green'] }

const cap = s => s.charAt(0).toUpperCase() + s.slice(1)
const NEUTRAL = '#e9e7e1'

export function doseOf(text = '') {
  const m = text.match(/(\d+(?:\.\d+)?)\s*(mg|mcg|unit|puff|mL)/i)
  return m ? { value: parseFloat(m[1]), unit: m[2].toLowerCase() } : null
}

export function pillLook(drug = '', detail = '') {
  const d = drug.toLowerCase()
  const dose = doseOf(detail)
  if (/inject/i.test(detail) || /insulin/.test(d)) return { form: 'pen' }
  if (/inhale/i.test(detail)) return { form: 'inhaler' }
  if (d.includes('warfarin') && dose && WARFARIN[dose.value]) {
    const [color, name] = WARFARIN[dose.value]
    return { form: 'round', color, sure: true, note: `${cap(drug)} ${dose.value} mg pills are ${name}.` }
  }
  if (d.includes('levothyroxine') && dose && LEVOTHYROXINE[dose.value]) {
    const [color, name] = LEVOTHYROXINE[dose.value]
    return { form: 'round', color, sure: true, note: `${cap(drug)} ${dose.value} mcg pills are ${name}.` }
  }
  const capsule = /amoxicillin|omeprazole/.test(d)
  return { form: capsule ? 'capsule' : 'oval', color: NEUTRAL, sure: false, note: 'Your pill may look different. Match the name on your bottle.' }
}
