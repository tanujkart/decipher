import { useEffect, useState, useCallback } from 'react'
import { getQueue, approveSegment, editSegment, rejectSegment } from '../api/client'

function safeJSON(val) {
  if (!val) return null
  if (typeof val === 'string') { try { return JSON.parse(val) } catch { return null } }
  return val
}

function StepCardsPreview({ cards }) {
  if (!cards || cards.length === 0) return null
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 8 }}>Step Cards (patient-facing)</div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {cards.map(c => (
          <div key={c.step_number} style={{
            border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px',
            width: 180, background: c.warning ? '#fef9f0' : 'var(--surface)',
            borderLeftWidth: 3, borderLeftColor: c.warning ? '#d97706' : 'var(--accent)',
            flexShrink: 0,
          }}>
            <div style={{ fontSize: 20, marginBottom: 4 }}>{c.icon}</div>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>{c.title}</div>
            <div style={{ fontSize: 12, lineHeight: 1.4 }}>{c.detail}</div>
            {c.when && <div style={{ marginTop: 4, fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>⏰ {c.when}</div>}
            {c.warning && <div style={{ marginTop: 6, fontSize: 11, color: '#92400e', background: '#fffbeb', padding: '4px 6px', borderRadius: 3 }}>{c.warning}</div>}
          </div>
        ))}
      </div>
    </div>
  )
}

function ConflictBanner({ schedule }) {
  if (!schedule || !schedule.has_conflicts) return null
  return (
    <div style={{ marginBottom: 14, padding: '10px 14px', background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 6 }}>
      <strong style={{ fontSize: 13, color: '#92400e' }}>⚠ Schedule Conflicts detected:</strong>
      <ul style={{ marginTop: 6, paddingLeft: 20 }}>
        {schedule.conflicts.map((c, i) => (
          <li key={i} style={{ fontSize: 13, color: '#92400e' }}>{c.description}</li>
        ))}
      </ul>
    </div>
  )
}

function SegmentCard({ seg, onAction }) {
  const [mode, setMode] = useState(null) // 'edit' | 'reject' | null
  const [editText, setEditText] = useState(seg.edited_translation || seg.translated_text || '')
  const [rejectReason, setRejectReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const mismatches = seg.mismatches || []
  const schedule = safeJSON(seg.schedule_json)
  const stepCards = safeJSON(seg.step_cards_json) || []
  const appointments = safeJSON(seg.appointments_json) || []
  const warnings = safeJSON(seg.warnings_json) || []

  async function handleApprove() {
    setLoading(true)
    setError(null)
    try { await approveSegment(seg.id); onAction() }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function handleEdit() {
    setLoading(true)
    setError(null)
    try { await editSegment(seg.id, editText); onAction() }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function handleReject() {
    if (!rejectReason.trim()) { setError('Reason required'); return }
    setLoading(true)
    setError(null)
    try { await rejectSegment(seg.id, rejectReason); onAction() }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  const riskColor = seg.risk_tier === 'HIGH' ? '#dc2626' : seg.risk_tier === 'MEDIUM' ? '#d97706' : '#16a34a'

  return (
    <div className="card" style={{ borderLeftWidth: 4, borderLeftColor: riskColor }}>
      {/* Header */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 14, flexWrap: 'wrap' }}>
        <span className={`badge badge-${seg.risk_tier}`}>{seg.risk_tier}</span>
        <span className={`badge badge-${seg.review_status}`}>{seg.review_status}</span>
        {seg.readability_grade != null && (
          <span style={{ fontSize: 12, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 4, padding: '2px 8px' }}>
            Readability: Grade {seg.readability_grade}
          </span>
        )}
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>ID: {seg.id.slice(0, 8)}…</span>
      </div>

      {/* Schedule conflicts */}
      <ConflictBanner schedule={schedule} />

      {/* Source ↔ Translation side by side */}
      <div className="two-col" style={{ marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase' }}>English Source</div>
          <p style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{seg.source_text}</p>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase' }}>Translation</div>
          <p style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{seg.translated_text || '—'}</p>
        </div>
      </div>

      {/* Simplified */}
      {seg.simplified_text && (
        <div style={{ marginBottom: 14, padding: '10px 14px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 6 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', marginBottom: 4 }}>Simplified text (sent to patient)</div>
          <p style={{ fontSize: 14 }}>{seg.simplified_text}</p>
        </div>
      )}

      {/* Back-translation */}
      {seg.back_translated_text && (
        <div style={{ marginBottom: 14, padding: '10px 14px', background: 'var(--surface)', borderRadius: 6, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase' }}>Back-translation (meaning-drift check)</div>
          <p style={{ fontSize: 14 }}>{seg.back_translated_text}</p>
        </div>
      )}

      {/* Mismatch table */}
      {mismatches.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase' }}>Field-by-Field Mismatches</div>
          <table>
            <thead>
              <tr><th>Type</th><th>Drug</th><th>Source Value</th><th>Translated Value</th></tr>
            </thead>
            <tbody>
              {mismatches.map((m, i) => (
                <tr key={i} className="mismatch-row">
                  <td><strong>{m.mismatch_type}</strong></td>
                  <td>{m.drug_name || '—'}</td>
                  <td style={{ fontFamily: 'monospace' }}>{String(m.source_value ?? '—')}</td>
                  <td style={{ fontFamily: 'monospace' }}>{String(m.translated_value ?? '—')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Warnings */}
      {warnings.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 6 }}>Warnings & Restrictions</div>
          {warnings.map((w, i) => (
            <div key={i} style={{
              padding: '7px 12px', borderRadius: 5, marginBottom: 5, fontSize: 13,
              background: w.category === 'emergency' ? '#fef2f2' : '#fffbeb',
              borderLeft: `3px solid ${w.category === 'emergency' ? '#dc2626' : '#d97706'}`,
            }}>
              {w.category === 'emergency' ? '🚨 ' : w.category === 'restriction' ? '🚫 ' : '⚠ '}{w.text}
            </div>
          ))}
        </div>
      )}

      {/* Appointments */}
      {appointments.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 6 }}>Appointments</div>
          {appointments.map((a, i) => (
            <div key={i} style={{ padding: '7px 12px', borderRadius: 5, marginBottom: 5, fontSize: 13, background: 'var(--surface)', border: '1px solid var(--border)' }}>
              📅 <strong>{a.description}</strong>{a.when && ` — ${a.when}`}
            </div>
          ))}
        </div>
      )}

      {/* Step cards preview */}
      <StepCardsPreview cards={stepCards} />

      {error && <div className="error-box" role="alert">{error}</div>}

      {/* Edit mode */}
      {mode === 'edit' && (
        <div className="form-group" style={{ marginBottom: 12 }}>
          <label>Corrected Translation</label>
          <textarea rows={4} value={editText} onChange={e => setEditText(e.target.value)} />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="btn btn-primary" onClick={handleEdit} disabled={loading}>
              {loading ? 'Saving…' : 'Save & Re-verify'}
            </button>
            <button className="btn btn-secondary" onClick={() => setMode(null)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Reject mode */}
      {mode === 'reject' && (
        <div className="form-group" style={{ marginBottom: 12 }}>
          <label>Reason for Rejection (required)</label>
          <textarea rows={2} value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="Describe the issue…" />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="btn btn-danger" onClick={handleReject} disabled={loading}>
              {loading ? 'Rejecting…' : 'Confirm Reject'}
            </button>
            <button className="btn btn-secondary" onClick={() => setMode(null)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Action buttons */}
      {mode === null && seg.review_status === 'PENDING' && (
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <button className="btn btn-success" onClick={handleApprove} disabled={loading} aria-label="Approve this segment">
            ✓ Approve
          </button>
          <button className="btn btn-secondary" onClick={() => setMode('edit')} aria-label="Edit translation">
            ✎ Edit
          </button>
          <button className="btn btn-danger" onClick={() => setMode('reject')} aria-label="Reject this segment">
            ✕ Reject
          </button>
        </div>
      )}
    </div>
  )
}

export default function QueuePage() {
  const [segments, setSegments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const reload = useCallback(() => {
    setLoading(true)
    getQueue()
      .then(d => { setSegments(d.segments); setLoading(false) })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [])

  useEffect(() => { reload() }, [reload])

  if (loading) return <div className="page"><span className="spinner" /> Loading queue…</div>
  if (error) return <div className="page"><div className="error-box" role="alert">{error}</div></div>

  return (
    <div className="page">
      <h1 className="page-title">Step 6 — Clinician Review Queue</h1>
      <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 20 }}>
        Review source and output side by side. Flagged fields are highlighted.
        Only approved plans are released to patients.
      </p>
      {segments.length === 0 ? (
        <div className="card" style={{ color: 'var(--muted)', textAlign: 'center', padding: '40px 20px' }}>
          <p style={{ fontSize: 18, marginBottom: 8 }}>✓ No segments pending review</p>
          <p>All flagged segments have been processed.</p>
        </div>
      ) : (
        <>
          <p style={{ color: 'var(--muted)', marginBottom: 20 }}>
            <strong>{segments.length}</strong> segment{segments.length !== 1 ? 's' : ''} pending human review
          </p>
          {segments.map(seg => (
            <SegmentCard key={seg.id} seg={seg} onAction={reload} />
          ))}
        </>
      )}
    </div>
  )
}
