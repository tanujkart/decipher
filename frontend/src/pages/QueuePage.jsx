import { useEffect, useState, useCallback } from 'react'
import { getQueue, approveSegment, editSegment, rejectSegment } from '../api/client'

function SegmentCard({ seg, onAction }) {
  const [mode, setMode] = useState(null) // 'edit' | 'reject' | null
  const [editText, setEditText] = useState(seg.edited_translation || seg.translated_text || '')
  const [rejectReason, setRejectReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const mismatches = seg.mismatches || []

  async function handleApprove() {
    setLoading(true)
    setError(null)
    try {
      await approveSegment(seg.id)
      onAction()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleEdit() {
    setLoading(true)
    setError(null)
    try {
      await editSegment(seg.id, editText)
      onAction()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleReject() {
    if (!rejectReason.trim()) { setError('Reason required'); return }
    setLoading(true)
    setError(null)
    try {
      await rejectSegment(seg.id, rejectReason)
      onAction()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const riskColor = seg.risk_tier === 'HIGH' ? '#dc2626' : seg.risk_tier === 'MEDIUM' ? '#d97706' : '#16a34a'

  return (
    <div className="card" style={{ borderLeftWidth: 4, borderLeftColor: riskColor }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
        <span className={`badge badge-${seg.risk_tier}`}>{seg.risk_tier}</span>
        <span className={`badge badge-${seg.review_status}`}>{seg.review_status}</span>
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>ID: {seg.id.slice(0, 8)}…</span>
      </div>

      <div className="two-col" style={{ marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase' }}>English Source</div>
          <p style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{seg.source_text}</p>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase' }}>Translation</div>
          <p style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{seg.translated_text || '—'}</p>
        </div>
      </div>

      {seg.back_translated_text && (
        <div style={{ marginBottom: 16, padding: '10px 14px', background: 'var(--surface)', borderRadius: 6, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase' }}>Back-Translation (independent verification)</div>
          <p style={{ fontSize: 14 }}>{seg.back_translated_text}</p>
        </div>
      )}

      {mismatches.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase' }}>Field-by-Field Mismatches</div>
          <table>
            <thead>
              <tr>
                <th>Type</th><th>Drug</th><th>Source Value</th><th>Translated Value</th>
              </tr>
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

      {error && <div className="error-box" role="alert">{error}</div>}

      {mode === 'edit' && (
        <div className="form-group" style={{ marginBottom: 12 }}>
          <label>Corrected Translation</label>
          <textarea rows={4} value={editText} onChange={e => setEditText(e.target.value)} />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="btn btn-primary" onClick={handleEdit} disabled={loading}>
              {loading ? 'Saving...' : 'Save & Re-verify'}
            </button>
            <button className="btn btn-secondary" onClick={() => setMode(null)}>Cancel</button>
          </div>
        </div>
      )}

      {mode === 'reject' && (
        <div className="form-group" style={{ marginBottom: 12 }}>
          <label>Reason for Rejection (required)</label>
          <textarea rows={2} value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="Describe the issue..." />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="btn btn-danger" onClick={handleReject} disabled={loading}>
              {loading ? 'Rejecting...' : 'Confirm Reject'}
            </button>
            <button className="btn btn-secondary" onClick={() => setMode(null)}>Cancel</button>
          </div>
        </div>
      )}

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

  if (loading) return <div className="page"><span className="spinner" /> Loading queue...</div>
  if (error) return <div className="page"><div className="error-box" role="alert">{error}</div></div>

  return (
    <div className="page">
      <h1 className="page-title">Interpreter Review Queue</h1>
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
