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

export default function SubmitPage({ onResult }) {
  const [text, setText] = useState('')
  const [lang, setLang] = useState('es')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!text.trim()) return
    setLoading(true)
    setError(null)
    try {
      const result = await createSubmission(text, lang)
      onResult(result)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <h1 className="page-title">Submit Instructions for Translation</h1>
      <div className="card">
        <div className="form-group">
          <label>Load Sample</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {Object.entries(SAMPLES).map(([key, s]) => (
              <button key={key} className="btn btn-secondary" onClick={() => setText(s.text)}>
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
              rows={8}
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Enter medication or discharge instructions in English..."
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="target-lang">Target Language</label>
            <select
              id="target-lang"
              value={lang}
              onChange={e => setLang(e.target.value)}
            >
              <option value="es">Spanish (Español)</option>
              <option value="vi">Vietnamese (Tiếng Việt)</option>
            </select>
          </div>
          {error && <div className="error-box" role="alert">{error}</div>}
          <button className="btn btn-primary" type="submit" disabled={loading || !text.trim()}>
            {loading && <span className="spinner" aria-hidden="true" />}
            {loading ? 'Processing...' : 'Run Translation & Safety Check'}
          </button>
        </form>
      </div>
    </div>
  )
}
