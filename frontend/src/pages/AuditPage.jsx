import { useEffect, useState, useCallback } from 'react'
import { getAudit, verifyAudit } from '../api/client'
import { safeJSON } from '../lib/util'

const EVENT_META = {
  SUBMISSION_CREATED: { icon: '⬆', label: 'Paperwork uploaded', color: '#2b6cb0' },
  PIPELINE_COMPLETE: { icon: '⚙', label: 'Pipeline finished', color: '#48524c' },
  SEGMENT_APPROVED: { icon: '✓', label: 'Section approved', color: '#2f7d4f' },
  SEGMENT_EDITED: { icon: '✎', label: 'Section edited', color: '#b45309' },
  SEGMENT_REJECTED: { icon: '✕', label: 'Section rejected', color: '#c0352b' },
  SUBMISSION_FINALIZED: { icon: '🔓', label: 'Released to patient', color: '#2f7d4f' },
}

function Entry({ e }) {
  const meta = EVENT_META[e.event_type] || { icon: '•', label: e.event_type, color: '#48524c' }
  const before = safeJSON(e.before_json), after = safeJSON(e.after_json)
  return (
    <div className="audit-item">
      <span className="audit-dot" style={{ color: '#fff', background: meta.color }} aria-hidden="true">{meta.icon}</span>
      <details className="audit-card">
        <summary className="row" style={{ gap: 12 }}>
          <b>{meta.label}</b>
          <span className="small muted">by {e.actor}</span>
          <span className="grow" />
          <span className="small muted">{new Date(e.created_at + 'Z').toLocaleString()}</span>
          <span className="tiny muted mono">#{e.sequence}</span>
        </summary>
        <div className="stack" style={{ marginTop: 12 }}>
          <div className="grid-2">
            {before && <div><div className="label">Before</div><div className="json">{JSON.stringify(before, null, 2)}</div></div>}
            {after && <div><div className="label">After</div><div className="json">{JSON.stringify(after, null, 2)}</div></div>}
          </div>
          <div className="tiny mono muted" style={{ wordBreak: 'break-all' }}>
            <div><b>entry hash</b> {e.entry_hash}</div>
            <div><b>prev hash</b>&nbsp; {e.prev_hash || '(genesis)'}</div>
            {e.submission_id && <div><b>plan</b>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; <a href={`#/guide/${e.submission_id}`}>{e.submission_id}</a></div>}
          </div>
        </div>
      </details>
    </div>
  )
}

export default function AuditPage({ submissionFilter }) {
  const [data, setData] = useState(null)
  const [verifyResult, setVerifyResult] = useState(null)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState(null)

  const reload = useCallback(() => {
    getAudit(0, 1000).then(setData).catch(e => setError(e.message))
  }, [])
  useEffect(() => { reload() }, [reload])

  async function handleVerify() {
    setVerifying(true); setVerifyResult(null)
    try { setVerifyResult(await verifyAudit()) }
    catch (e) { setVerifyResult({ valid: false, message: e.message }) }
    finally { setVerifying(false) }
  }

  if (error) return <div className="page"><div className="callout callout-red"><span className="ico">⚠</span>{error}</div></div>
  if (!data) return <div className="loading"><span className="spinner" /> Loading audit log…</div>

  const all = data.entries || []
  const entries = (submissionFilter ? all.filter(e => e.submission_id === submissionFilter) : all).slice().reverse()

  return (
    <div className="page page-narrow">
      <h1 className="title">Audit log</h1>
      <p className="lede">Every upload, model output and reviewer decision is recorded with who did it and when. Each entry carries the hash of the one before it, so any later change breaks the chain.</p>

      <div className="panel panel-pad row" style={{ margin: '24px 0', gap: 18 }}>
        <div style={{ fontSize: 34 }} aria-hidden="true">{verifyResult ? (verifyResult.valid ? '🛡' : '⚠') : '🔒'}</div>
        <div className="grow">
          <b>{data.total} entries in the chain</b>
          <div className="small" style={{ color: verifyResult ? (verifyResult.valid ? 'var(--green)' : 'var(--red)') : 'var(--muted)', fontWeight: verifyResult ? 700 : 400 }}>
            {verifyResult
              ? (verifyResult.valid ? `✓ Chain intact. ${verifyResult.message}` : `✕ Chain broken${verifyResult.first_break_at != null ? ` at #${verifyResult.first_break_at}` : ''}. ${verifyResult.message}`)
              : 'Check that no entry has been changed or deleted.'}
          </div>
        </div>
        <button className="btn btn-dark" onClick={handleVerify} disabled={verifying}>
          {verifying ? <><span className="spinner" /> Verifying…</> : 'Verify integrity'}
        </button>
      </div>

      {submissionFilter && (
        <div className="callout callout-blue" style={{ marginBottom: 18 }}>
          <span className="ico">🔎</span>
          <div className="grow">Showing events for one plan only.</div>
          <a href="#/audit">Show all</a>
        </div>
      )}

      {entries.length === 0
        ? <div className="panel locked muted">No audit entries yet.</div>
        : <div>{entries.map(e => <Entry key={e.id} e={e} />)}</div>}
    </div>
  )
}
