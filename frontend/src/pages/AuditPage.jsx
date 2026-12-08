import { useEffect, useState, useCallback } from 'react'
import { getAudit, verifyAudit } from '../api/client'

export default function AuditPage() {
  const [data, setData] = useState(null)
  const [verifyResult, setVerifyResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState(null)

  const reload = useCallback(() => {
    setLoading(true)
    getAudit()
      .then(d => { setData(d); setLoading(false) })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [])

  useEffect(() => { reload() }, [reload])

  async function handleVerify() {
    setVerifying(true)
    setVerifyResult(null)
    try {
      const r = await verifyAudit()
      setVerifyResult(r)
    } catch (e) {
      setVerifyResult({ valid: false, message: e.message })
    } finally {
      setVerifying(false)
    }
  }

  if (loading) return <div className="page"><span className="spinner" /> Loading audit log...</div>
  if (error) return <div className="page"><div className="error-box" role="alert">{error}</div></div>

  const entries = data?.entries || []

  return (
    <div className="page">
      <h1 className="page-title">Audit Log</h1>

      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <strong>{data?.total ?? 0}</strong> total entries
          {verifyResult && (
            <span style={{
              marginLeft: 16,
              color: verifyResult.valid ? 'var(--success)' : 'var(--danger)',
              fontWeight: 700
            }}>
              {verifyResult.valid ? '✓ Chain intact' : `✕ Break at sequence ${verifyResult.first_break_at}`}
              {' '}{verifyResult.message}
            </span>
          )}
        </div>
        <button className="btn btn-primary" onClick={handleVerify} disabled={verifying}>
          {verifying ? <><span className="spinner" aria-hidden="true" />Verifying...</> : '🔒 Verify Integrity'}
        </button>
      </div>

      {entries.length === 0 ? (
        <div className="card" style={{ color: 'var(--muted)', textAlign: 'center' }}>No audit entries yet.</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Time (UTC)</th>
                <th>Actor</th>
                <th>Event</th>
                <th>Submission</th>
                <th style={{ fontFamily: 'monospace', fontSize: 11 }}>Hash (truncated)</th>
              </tr>
            </thead>
            <tbody>
              {entries.map(e => (
                <tr key={e.id}>
                  <td>{e.sequence}</td>
                  <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                    {new Date(e.created_at).toISOString().replace('T', ' ').slice(0, 19)}
                  </td>
                  <td>{e.actor}</td>
                  <td><strong>{e.event_type}</strong></td>
                  <td style={{ fontSize: 12, fontFamily: 'monospace' }}>
                    {e.submission_id ? e.submission_id.slice(0, 8) + '…' : '—'}
                  </td>
                  <td style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--muted)' }}>
                    {e.entry_hash.slice(0, 16)}…
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
