import { useState } from 'react'
import { createSubmission } from '../api/client'

const SAMPLES = {
  s1: {
    label: 'Warfarin (High-Alert)',
    text: 'Take warfarin 5 mg by mouth once daily. Monitor INR weekly. Avoid green leafy vegetables.',
  },
  s2: {
    label: 'Multi-Drug',
    text: 'Take metformin 500 mg twice daily with meals for 30 days. Take lisinopril 10 mg once daily for blood pressure.',
  },
  s3: {
    label: 'High-Alert Opioid',
    text: 'Take insulin glargine 20 units subcutaneously at bedtime. Take oxycodone 5 mg by mouth every 6 hours as needed for pain. Do not drive while taking oxycodone.',
  },
}

const LANG_NAMES = { es: 'Spanish (Español)', vi: 'Vietnamese (Tiếng Việt)' }

const FLOW_STEPS = [
  { n: '1', label: 'Upload', desc: 'Paste discharge text, pick language & options' },
  { n: '2', label: 'Extract', desc: 'AI pulls out meds, appointments, warnings — each linked to its source line' },
  { n: '3', label: 'Check', desc: 'Code builds daily schedule and flags conflicts' },
  { n: '4', label: 'Simplify', desc: 'Translation simplified to ~5th-grade, verified with readability score' },
  { n: '5', label: 'Illustrate', desc: 'Each instruction becomes a step card' },
  { n: '6', label: 'Review', desc: 'Clinician sees source + output side by side, approves or edits' },
  { n: '7', label: 'Audit', desc: 'Source hash, model outputs, reviewer, timestamp — all recorded' },
]

export default function SubmitPage({ onResult }) {
  const [text, setText] = useState('')
  const [lang, setLang] = useState('es')
  const [largeText, setLargeText] = useState(false)
  const [audioFirst, setAudioFirst] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!text.trim()) return
    setLoading(true)
    setError(null)
    try {
      const result = await createSubmission(text, lang, { large_text: largeText, audio_first: audioFirst })
      onResult(result)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      {/* Flow overview */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>How it works</h2>
        <div style={{ display: 'flex', gap: 0, overflowX: 'auto', paddingBottom: 4 }}>
          {FLOW_STEPS.map((s, i) => (
            <div key={s.n} style={{ display: 'flex', alignItems: 'flex-start', flexShrink: 0 }}>
              <div style={{ textAlign: 'center', width: 110 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%',
                  background: 'var(--accent)', color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 700, fontSize: 14, margin: '0 auto 6px'
                }}>{s.n}</div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{s.label}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.4, marginTop: 2 }}>{s.desc}</div>
              </div>
              {i < FLOW_STEPS.length - 1 && (
                <div style={{ width: 20, paddingTop: 14, color: 'var(--muted)', fontSize: 16, flexShrink: 0 }}>→</div>
              )}
            </div>
          ))}
        </div>
      </div>

      <h1 className="page-title">Step 1 — Upload Discharge Instructions</h1>

      <div className="card">
        <div className="form-group">
          <label>Load Sample</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {Object.entries(SAMPLES).map(([key, s]) => (
              <button key={key} className="btn btn-secondary" type="button" onClick={() => setText(s.text)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="source-text">English Discharge / Medication Instructions</label>
            <textarea
              id="source-text"
              rows={largeText ? 12 : 8}
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Paste discharge paperwork or medication instructions here…&#10;&#10;Tip: separate instructions into paragraphs (blank line between) to process each as its own segment."
              required
              style={{ fontSize: largeText ? 18 : 14 }}
            />
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
              PDF upload: paste the text here. OCR integration is planned for a future release.
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="target-lang">Target Language</label>
              <select id="target-lang" value={lang} onChange={e => setLang(e.target.value)}>
                {Object.entries(LANG_NAMES).map(([code, name]) => (
                  <option key={code} value={code}>{name}</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Patient Presentation Options</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, textTransform: 'none', letterSpacing: 0, fontWeight: 400 }}>
                  <input type="checkbox" checked={largeText} onChange={e => setLargeText(e.target.checked)} />
                  Large text mode
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, textTransform: 'none', letterSpacing: 0, fontWeight: 400 }}>
                  <input type="checkbox" checked={audioFirst} onChange={e => setAudioFirst(e.target.checked)} />
                  Audio-first (flag for TTS in patient-facing output)
                </label>
              </div>
            </div>
          </div>

          {error && <div className="error-box" role="alert">{error}</div>}

          <button className="btn btn-primary" type="submit" disabled={loading || !text.trim()}>
            {loading && <span className="spinner" aria-hidden="true" />}
            {loading ? 'Processing pipeline…' : 'Run — Extract · Check · Translate · Simplify'}
          </button>
        </form>
      </div>
    </div>
  )
}
