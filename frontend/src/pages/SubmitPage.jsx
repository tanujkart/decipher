import { useState } from 'react'
import { createSubmission } from '../api/client'
import { go } from '../lib/util'
import HeroArt from '../components/HeroArt'

// English needs no translation. The backend only accepts es/vi as a target,
// so English plans run with 'es' and the guide simply shows the original text.
const CHOICES = [['en', 'English'], ['es', 'Español'], ['vi', 'Tiếng Việt']]
const ALERTS = [['phone', '📱', 'Phone'], ['calendar', '📅', 'Calendar'], ['gmail', '✉️', 'Gmail']]

// Each paragraph is a real discharge section. Paragraphs are separated by a blank
// line because the pipeline checks each section on its own.
const EXAMPLES = [
  {
    label: 'Heart & blood thinner',
    text: [
      'Take warfarin 5 mg by mouth once daily. Monitor INR weekly. Avoid green leafy vegetables.',
      'Take metformin 500 mg twice daily with meals for 30 days. Take lisinopril 10 mg once daily for blood pressure.',
      'Take furosemide 40 mg orally once daily in the morning.',
      'Take amlodipine 5 mg once daily. Take metoprolol 25 mg twice daily. Take aspirin 81 mg once daily.',
    ].join('\n\n'),
  },
  {
    label: 'After surgery',
    text: [
      'Take insulin glargine 20 units subcutaneously at bedtime. Take oxycodone 5 mg by mouth every 6 hours as needed for pain. Do not drive while taking oxycodone.',
      'Take prednisone 40 mg orally once daily for 5 days. Take omeprazole 20 mg orally once daily for 30 days.',
      'Take amoxicillin 500 mg by mouth three times daily for 10 days.',
      'Take gabapentin 300 mg three times daily. May cause dizziness.',
    ].join('\n\n'),
  },
  {
    label: 'Breathing',
    text: [
      'Inhale albuterol 2 puffs every 4 to 6 hours as needed for shortness of breath.',
      'Take azithromycin 250 mg once daily for 5 days.',
      'Take prednisone 40 mg orally once daily for 5 days. Take omeprazole 20 mg orally once daily for 30 days.',
    ].join('\n\n'),
  },
  {
    label: 'Infection',
    text: [
      'Take clarithromycin 500 mg orally every 12 hours for 14 days.',
      'Take ibuprofen 400 mg orally every 8 hours for 5 days.',
      'Take levothyroxine 50 mcg orally once daily on an empty stomach.',
      'Take doxycycline 100 mg twice daily for 21 days. Avoid direct sunlight.',
    ].join('\n\n'),
  },
]

export default function PastePage() {
  const [text, setText] = useState('')
  const [lang, setLang] = useState('en')
  const [alerts, setAlerts] = useState([])
  const toggleAlert = k => setAlerts(a => a.includes(k) ? a.filter(x => x !== k) : [...a, k])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function make() {
    setBusy(true); setError(null)
    try {
      const r = await createSubmission(text, lang === 'en' ? 'es' : lang)
      const q = new URLSearchParams()
      if (lang === 'en') q.set('lang', 'en')
      if (alerts.length) q.set('alerts', alerts.join(','))
      go(`/guide/${r.id}${q.toString() ? `?${q}` : ''}`)
    } catch (e) {
      setError(e.message); setBusy(false)
    }
  }

  if (busy) return (
    <div className="center-screen">
      <div className="big-spinner" />
      <h2>Making your picture guide…</h2>
    </div>
  )

  return (
    <div className="home">
      <section className="home-left">
        <div className="kicker">For patients going home from the hospital</div>
        <h1 className="slogan">Doctor's orders,<br /><span>decoded.</span></h1>
        <p className="slogan-sub">Paste your discharge papers. Get simple picture steps you can follow at home.</p>
        <div className="hero-art"><HeroArt /></div>
        <ul className="perks">
          <li><span>🖼️</span>A picture for every step</li>
          <li><span>🔊</span>Read out loud</li>
          <li><span>❓</span>Simpler words any time</li>
        </ul>
      </section>

      <section className="home-right">
      <h2 className="form-title">Paste the instructions</h2>
      <textarea
        className="paste"
        rows={10}
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="Paste the discharge paperwork here…"
        aria-label="Discharge instructions"
      />

      <div className="examples">
        <span className="muted">Try an example:</span>
        {EXAMPLES.map(ex => (
          <button key={ex.label} className="chip" onClick={() => setText(ex.text)}>{ex.label}</button>
        ))}
      </div>

      <div className="lang-row" role="radiogroup" aria-label="Patient's language">
        <span className="muted">Patient speaks:</span>
        {CHOICES.map(([code, name]) => (
          <button key={code} role="radio" aria-checked={lang === code} className={`chip ${lang === code ? 'on' : ''}`} onClick={() => setLang(code)}>
            {name}
          </button>
        ))}
      </div>

      <div className="lang-row" role="group" aria-label="Alerts">
        <span className="muted">Alerts:</span>
        {ALERTS.map(([k, icon, name]) => (
          <button key={k} aria-pressed={alerts.includes(k)} className={`chip ${alerts.includes(k) ? 'on' : ''}`} onClick={() => toggleAlert(k)}>
            {alerts.includes(k) ? '✓' : icon} {name}
          </button>
        ))}
        <span className="muted tiny">Pick any</span>
      </div>

      {error && <div className="note note-red" role="alert">{error}</div>}

      <button className="go" disabled={!text.trim()} onClick={make}>Make the picture guide →</button>
      </section>
    </div>
  )
}
