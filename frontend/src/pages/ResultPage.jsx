import { useEffect, useState } from 'react'
import { getSubmission } from '../api/client'

function MismatchBadge({ type }) {
  if (!type) return null
  const labels = {
    DRUG_MISMATCH: '⚠ Drug',
    DOSE_MISMATCH: '⚠ Dose',
    UNIT_MISMATCH: '⚠ Unit',
    FREQUENCY_MISMATCH: '⚠ Frequency',
    DURATION_MISMATCH: '⚠ Duration',
    MISSING_MEDICATION: '⚠ Missing',
    EXTRA_MEDICATION: '⚠ Extra',
    EXTRACTION_FAILED: '⚠ Extraction Failed',
  }
  return (
    <span style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fca5a5', borderRadius: 4, padding: '2px 8px', fontSize: 12, fontWeight: 700, marginLeft: 6 }}>
      {labels[type] || type}
    </span>
  )
}

function RiskBadge({ tier }) {
  if (!tier) return null
  return <span className={`badge badge-${tier}`}>{tier}</span>
}

function MedTable({ meds, mismatches }) {
  if (!meds || meds.length === 0) return <p style={{ color: 'var(--muted)', fontSize: 13 }}>No medications extracted.</p>

  const mismatchFields = {}
  ;(mismatches || []).forEach(m => {
    if (m.drug_name && m.field) {
      if (!mismatchFields[m.drug_name]) mismatchFields[m.drug_name] = new Set()
      mismatchFields[m.drug_name].add(m.field)
    }
  })

  return (
    <div style={{ overflowX: 'auto' }}>
      <table>
        <thead>
          <tr>
            <th>Drug</th><th>Dose</th><th>Unit</th><th>Route</th><th>Frequency</th><th>Duration</th><th>Confidence</th>
          </tr>
        </thead>
        <tbody>
          {meds.map((m, i) => {
            const drug = (m.drug || '').toLowerCase()
            const fields = mismatchFields[drug] || new Set()
            const hasMismatch = mismatches && mismatches.some(mm => (mm.drug_name || '').toLowerCase() === drug)
            return (
              <tr key={i} className={hasMismatch ? 'mismatch-row' : ''}>
                <td><strong>{m.drug}</strong></td>
                <td>
                  {m.dose_value}
                  {fields.has('dose_value') && <MismatchBadge type="DOSE_MISMATCH" />}
                </td>
                <td>
                  {m.dose_unit}
                  {fields.has('dose_unit') && <MismatchBadge type="UNIT_MISMATCH" />}
                </td>
                <td>{m.route || '—'}</td>
                <td>
                  {m.frequency_per_day != null ? `${m.frequency_per_day}x/day` : m.interval_hours ? `q${m.interval_hours}h` : '—'}
                  {fields.has('frequency') && <MismatchBadge type="FREQUENCY_MISMATCH" />}
                </td>
                <td>
                  {m.duration_days != null ? `${m.duration_days} days` : '—'}
                  {fields.has('duration_days') && <MismatchBadge type="DURATION_MISMATCH" />}
                </td>
                <td>{m.confidence != null ? `${(m.confidence * 100).toFixed(0)}%` : '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function ResultPage({ submissionId }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!submissionId) return
    getSubmission(submissionId)
      .then(setData)
      .catch(e => setError(e.message))
  }, [submissionId])

  if (error) return <div className="page"><div className="error-box" role="alert">{error}</div></div>
  if (!data) return <div className="page"><span className="spinner" /> Loading results...</div>

  const { submission, segments } = data
  const langNames = { es: 'Spanish', vi: 'Vietnamese' }

  return (
    <div className="page">
      <h1 className="page-title">Translation Results</h1>

      <div className="card">
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
          <span><strong>Status:</strong> <span className={`badge badge-${submission.status === 'FINAL' ? 'APPROVED' : 'PENDING'}`}>{submission.status}</span></span>
          <span><strong>Language:</strong> {langNames[submission.target_language] || submission.target_language}</span>
          {submission.pct_needs_review != null && (
            <span><strong>Needs Human Review:</strong> {submission.pct_needs_review}% of segments</span>
          )}
        </div>
        <div className="two-col">
          <div>
            <h3 style={{ marginBottom: 8, fontSize: 14, color: 'var(--muted)', textTransform: 'uppercase' }}>English Source</h3>
            <p style={{ whiteSpace: 'pre-wrap', fontSize: 14 }}>{submission.source_text}</p>
          </div>
          <div>
            <h3 style={{ marginBottom: 8, fontSize: 14, color: 'var(--muted)', textTransform: 'uppercase' }}>Translation</h3>
            <p style={{ whiteSpace: 'pre-wrap', fontSize: 14 }}>{submission.translated_text || '—'}</p>
          </div>
        </div>
      </div>

      {segments.map((seg, i) => {
        const srcMeds = safeJSON(seg.source_medications ?? null) || []
        const mismatches = seg.mismatches || []
        return (
          <div key={seg.id} className="card" style={{ borderLeftWidth: 4, borderLeftColor: seg.risk_tier === 'HIGH' ? '#dc2626' : seg.risk_tier === 'MEDIUM' ? '#d97706' : '#16a34a' }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontWeight: 700 }}>Segment {i + 1}</span>
              <RiskBadge tier={seg.risk_tier} />
              <span className={`badge badge-${seg.review_status}`}>{seg.review_status}</span>
            </div>

            {mismatches.length > 0 && (
              <div style={{ marginBottom: 12, padding: '10px 14px', background: '#fef2f2', borderRadius: 6, border: '1px solid #fca5a5' }}>
                <strong style={{ fontSize: 13, color: '#dc2626' }}>⚠ Mismatches Detected:</strong>
                <ul style={{ marginTop: 6, paddingLeft: 20 }}>
                  {mismatches.map((m, mi) => (
                    <li key={mi} style={{ fontSize: 13 }}>
                      <strong>{m.mismatch_type}</strong>
                      {m.drug_name && ` — ${m.drug_name}`}
                      {m.source_value != null && `: source=${m.source_value}`}
                      {m.translated_value != null && `, translated=${m.translated_value}`}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Extracted Medications</h4>
            <MedTable meds={srcMeds} mismatches={mismatches} />

            {seg.back_translated_text && (
              <details style={{ marginTop: 12 }}>
                <summary style={{ cursor: 'pointer', fontSize: 13, color: 'var(--muted)' }}>Back-translation</summary>
                <p style={{ marginTop: 6, fontSize: 13, padding: '8px 12px', background: 'var(--surface)', borderRadius: 4 }}>{seg.back_translated_text}</p>
              </details>
            )}
          </div>
        )
      })}
    </div>
  )
}

function safeJSON(val) {
  if (val === null || val === undefined) return null
  if (typeof val === 'string') {
    try { return JSON.parse(val) } catch { return null }
  }
  return val
}
