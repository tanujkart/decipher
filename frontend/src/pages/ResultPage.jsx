import { useEffect, useState } from 'react'
import { getSubmission } from '../api/client'

function safeJSON(val) {
  if (val === null || val === undefined) return null
  if (typeof val === 'string') {
    try { return JSON.parse(val) } catch { return null }
  }
  return val
}

function MismatchBadge({ type }) {
  if (!type) return null
  const labels = {
    DRUG_MISMATCH: '⚠ Drug', DOSE_MISMATCH: '⚠ Dose', UNIT_MISMATCH: '⚠ Unit',
    FREQUENCY_MISMATCH: '⚠ Frequency', DURATION_MISMATCH: '⚠ Duration',
    MISSING_MEDICATION: '⚠ Missing', EXTRA_MEDICATION: '⚠ Extra', EXTRACTION_FAILED: '⚠ Extraction Failed',
  }
  return (
    <span style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fca5a5', borderRadius: 4, padding: '2px 8px', fontSize: 12, fontWeight: 700, marginLeft: 6 }}>
      {labels[type] || type}
    </span>
  )
}

function StepCards({ cards }) {
  if (!cards || cards.length === 0) return null
  return (
    <div>
      <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: '0.05em' }}>
        Step Cards
      </h4>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        {cards.map(c => (
          <div key={c.step_number} style={{
            border: '1px solid var(--border)',
            borderRadius: 10,
            padding: '14px 16px',
            width: 200,
            background: c.warning ? '#fef9f0' : 'var(--surface)',
            borderLeftWidth: 4,
            borderLeftColor: c.warning ? '#d97706' : 'var(--accent)',
            flexShrink: 0,
          }}>
            <div style={{ fontSize: 24, marginBottom: 6 }}>{c.icon}</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', marginBottom: 2 }}>Step {c.step_number}</div>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>{c.title}</div>
            <div style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--text)' }}>{c.detail}</div>
            {c.when && <div style={{ marginTop: 6, fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>⏰ {c.when}</div>}
            {c.warning && <div style={{ marginTop: 8, fontSize: 12, color: '#92400e', background: '#fffbeb', padding: '6px 8px', borderRadius: 4 }}>{c.warning}</div>}
          </div>
        ))}
      </div>
    </div>
  )
}

function SchedulePanel({ schedule }) {
  if (!schedule) return null
  const { entries, conflicts } = schedule
  if (!entries || entries.length === 0) return null

  return (
    <div>
      <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 10, textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: '0.05em' }}>
        Daily Schedule
      </h4>
      {conflicts && conflicts.length > 0 && (
        <div style={{ marginBottom: 12, padding: '10px 14px', background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 6 }}>
          <strong style={{ fontSize: 13, color: '#92400e' }}>⚠ Schedule Conflicts:</strong>
          <ul style={{ marginTop: 6, paddingLeft: 20 }}>
            {conflicts.map((c, i) => (
              <li key={i} style={{ fontSize: 13, color: '#92400e' }}>{c.description}</li>
            ))}
          </ul>
        </div>
      )}
      <table>
        <thead>
          <tr>
            <th>Medication</th><th>Dose</th><th>When to Take</th><th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e, i) => (
            <tr key={i}>
              <td><strong>{e.drug}</strong></td>
              <td>{e.dose_str}</td>
              <td>{(e.times || []).join(' · ')}</td>
              <td style={{ fontSize: 12, color: 'var(--muted)' }}>{(e.notes || []).join('; ') || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function AppointmentsWarnings({ appointments, warnings }) {
  const appts = appointments || []
  const warns = warnings || []
  if (appts.length === 0 && warns.length === 0) return null
  return (
    <div style={{ marginTop: 16 }}>
      {warns.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 6 }}>Warnings & Restrictions</div>
          {warns.map((w, i) => (
            <div key={i} style={{
              padding: '8px 12px', borderRadius: 6, marginBottom: 6, fontSize: 13,
              background: w.category === 'emergency' ? '#fef2f2' : '#fffbeb',
              borderLeft: `3px solid ${w.category === 'emergency' ? '#dc2626' : '#d97706'}`,
            }}>
              <span style={{ fontWeight: 600 }}>
                {w.category === 'emergency' ? '🚨' : w.category === 'restriction' ? '🚫' : w.category === 'symptom' ? '⚠' : 'ℹ'}
                {' '}{w.category.charAt(0).toUpperCase() + w.category.slice(1)}:
              </span>{' '}
              {w.text}
              {w.source_line && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>Source: "{w.source_line}"</div>}
            </div>
          ))}
        </div>
      )}
      {appts.length > 0 && (
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 6 }}>Appointments</div>
          {appts.map((a, i) => (
            <div key={i} style={{ padding: '8px 12px', borderRadius: 6, marginBottom: 6, fontSize: 13, background: 'var(--surface)', border: '1px solid var(--border)' }}>
              📅 <strong>{a.description}</strong>
              {a.when && <span style={{ color: 'var(--muted)' }}> — {a.when}</span>}
              {a.location && <span style={{ color: 'var(--muted)' }}> @ {a.location}</span>}
              {a.source_line && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>Source: "{a.source_line}"</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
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
            <th>Drug</th><th>Dose</th><th>Route</th><th>Frequency</th><th>Duration</th><th>With Food</th><th>Confidence</th><th>Source Line</th>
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
                  {m.dose_value} {m.dose_unit}
                  {fields.has('dose_value') && <MismatchBadge type="DOSE_MISMATCH" />}
                  {fields.has('dose_unit') && <MismatchBadge type="UNIT_MISMATCH" />}
                </td>
                <td>{m.route || '—'}</td>
                <td>
                  {m.frequency_per_day != null ? `${m.frequency_per_day}×/day` : m.interval_hours ? `q${m.interval_hours}h` : '—'}
                  {fields.has('frequency') && <MismatchBadge type="FREQUENCY_MISMATCH" />}
                </td>
                <td>
                  {m.duration_days != null ? `${m.duration_days} days` : '—'}
                  {fields.has('duration_days') && <MismatchBadge type="DURATION_MISMATCH" />}
                </td>
                <td>{m.with_food === true ? 'Yes' : m.with_food === false ? 'Empty stomach' : '—'}</td>
                <td>{m.confidence != null ? `${(m.confidence * 100).toFixed(0)}%` : '—'}</td>
                <td style={{ fontSize: 11, color: 'var(--muted)', maxWidth: 180 }}>{m.source_line || '—'}</td>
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

  if (!submissionId) return (
    <div className="page">
      <div className="card" style={{ color: 'var(--muted)', textAlign: 'center', padding: '40px 20px' }}>
        <p>No submission yet. Go to <strong>Submit</strong> to run the pipeline.</p>
      </div>
    </div>
  )
  if (error) return <div className="page"><div className="error-box" role="alert">{error}</div></div>
  if (!data) return <div className="page"><span className="spinner" /> Loading results…</div>

  const { submission, segments } = data
  const langNames = { es: 'Spanish', vi: 'Vietnamese' }

  return (
    <div className="page">
      <h1 className="page-title">Pipeline Results</h1>

      {/* Submission summary */}
      <div className="card">
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
          <span><strong>Status:</strong> <span className={`badge badge-${submission.status === 'FINAL' ? 'APPROVED' : 'PENDING'}`}>{submission.status}</span></span>
          <span><strong>Language:</strong> {langNames[submission.target_language] || submission.target_language}</span>
          {submission.pct_needs_review != null && (
            <span><strong>Needs Review:</strong> {submission.pct_needs_review}% of segments</span>
          )}
          {submission.source_hash && (
            <span style={{ fontSize: 12, fontFamily: 'monospace', color: 'var(--muted)' }}>
              Source hash: {submission.source_hash.slice(0, 16)}…
            </span>
          )}
        </div>
        <div className="two-col">
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 6 }}>English Source</div>
            <p style={{ whiteSpace: 'pre-wrap', fontSize: 14 }}>{submission.source_text}</p>
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 6 }}>Translation</div>
            <p style={{ whiteSpace: 'pre-wrap', fontSize: 14 }}>{submission.translated_text || '—'}</p>
          </div>
        </div>
      </div>

      {/* Per-segment results */}
      {segments.map((seg, i) => {
        const srcMeds = safeJSON(seg.source_medications_json) || safeJSON(seg.source_medications) || []
        const mismatches = seg.mismatches || []
        const schedule = safeJSON(seg.schedule_json)
        const stepCards = safeJSON(seg.step_cards_json) || []
        const appointments = safeJSON(seg.appointments_json) || []
        const warnings = safeJSON(seg.warnings_json) || []
        const riskColor = seg.risk_tier === 'HIGH' ? '#dc2626' : seg.risk_tier === 'MEDIUM' ? '#d97706' : '#16a34a'

        return (
          <div key={seg.id} className="card" style={{ borderLeftWidth: 4, borderLeftColor: riskColor }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 14, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700 }}>Segment {i + 1}</span>
              <span className={`badge badge-${seg.risk_tier}`}>{seg.risk_tier}</span>
              <span className={`badge badge-${seg.review_status}`}>{seg.review_status}</span>
              {seg.readability_grade != null && (
                <span style={{ fontSize: 12, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 4, padding: '2px 8px' }}>
                  Readability: Grade {seg.readability_grade}
                </span>
              )}
            </div>

            {/* Source ↔ Translation side by side */}
            <div className="two-col" style={{ marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 4 }}>English Source</div>
                <p style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{seg.source_text}</p>
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 4 }}>Translation</div>
                <p style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{seg.translated_text || '—'}</p>
              </div>
            </div>

            {/* Simplified */}
            {seg.simplified_text && seg.simplified_text !== seg.translated_text && (
              <div style={{ marginBottom: 14, padding: '10px 14px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 6 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', marginBottom: 4 }}>
                  Simplified (~5th grade)
                </div>
                <p style={{ fontSize: 14 }}>{seg.simplified_text}</p>
              </div>
            )}

            {/* Mismatch alerts */}
            {mismatches.length > 0 && (
              <div style={{ marginBottom: 14, padding: '10px 14px', background: '#fef2f2', borderRadius: 6, border: '1px solid #fca5a5' }}>
                <strong style={{ fontSize: 13, color: '#dc2626' }}>⚠ Back-translation mismatches:</strong>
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

            {/* Step 2 — Extracted medications table */}
            <div style={{ marginBottom: 14 }}>
              <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: '0.05em' }}>
                Extracted Medications (with source provenance)
              </h4>
              <MedTable meds={srcMeds} mismatches={mismatches} />
            </div>

            {/* Step 3 — Daily schedule */}
            {schedule && schedule.entries && schedule.entries.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <SchedulePanel schedule={schedule} />
              </div>
            )}

            {/* Appointments + Warnings */}
            <AppointmentsWarnings appointments={appointments} warnings={warnings} />

            {/* Step 5 — Step cards */}
            {stepCards.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <StepCards cards={stepCards} />
              </div>
            )}

            {/* Back-translation detail */}
            {seg.back_translated_text && (
              <details style={{ marginTop: 14 }}>
                <summary style={{ cursor: 'pointer', fontSize: 13, color: 'var(--muted)' }}>Back-translation (meaning-drift check)</summary>
                <p style={{ marginTop: 6, fontSize: 13, padding: '8px 12px', background: 'var(--surface)', borderRadius: 4 }}>{seg.back_translated_text}</p>
              </details>
            )}
          </div>
        )
      })}
    </div>
  )
}
