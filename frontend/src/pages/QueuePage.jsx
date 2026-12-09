import { useCallback, useEffect, useState } from 'react'
import { getQueue, getSubmission, approveSegment, editSegment, rejectSegment } from '../api/client'
import {
  LANGS, RISK_META, flagReasons, collectPlan, segStatus, getReviewer, setReviewer, go,
} from '../lib/util'
import Scene from '../components/Scene'
import { HearButton } from '../components/Speech'

function SegmentReview({ seg, index, lang, reviewer, onDone }) {
  const [mode, setMode] = useState(null) // 'edit' | 'reject'
  const [editText, setEditText] = useState(seg.edited_translation || seg.translated_text || '')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const reasons = flagReasons(seg)
  const cards = collectPlan([seg]).cards
  const risk = RISK_META[seg.risk_tier]
  const actor = reviewer.trim() || 'interpreter'

  async function act(fn) {
    if (!reviewer.trim()) { setError('Enter your name above so the audit log records who reviewed this.'); return }
    setBusy(true); setError(null)
    try { await fn(); onDone() } catch (e) { setError(e.message); setBusy(false) }
  }

  return (
    <section className="panel" style={{ marginBottom: 22 }}>
      <div className="panel-head">
        <b>Section {index + 1}</b>
        {risk && <span className={`pill ${risk.cls}`}>{risk.label}</span>}
        <span className={`pill ${segStatus(seg.review_status).cls}`}>{segStatus(seg.review_status).label}</span>
        {seg.readability_grade != null && <span className={`pill ${seg.readability_grade <= 6 ? 'pill-green' : 'pill-amber'}`}>Grade {seg.readability_grade}</span>}
      </div>

      {/* Why it's here */}
      {reasons.length > 0 && (
        <div style={{ padding: '16px 20px 0' }}>
          <div className="label">Why this needs a human</div>
          <div className="stack" style={{ marginBottom: 16 }}>
            {reasons.map((r, i) => (
              <div key={i} className={`callout callout-${r.level}`} style={{ padding: '8px 12px' }}><span className="ico">{r.icon}</span><div className="small">{r.text}</div></div>
            ))}
          </div>
        </div>
      )}

      {/* Side by side */}
      <div className="compare">
        <div>
          <div className="label">Source · English</div>
          <p className="source-doc">{seg.source_text}</p>
          {seg.back_translated_text && (
            <>
              <div className="label" style={{ marginTop: 16 }}>Translated back to English</div>
              <p className="small" style={{ fontFamily: 'Georgia, serif', fontSize: 15 }}>{seg.back_translated_text}</p>
            </>
          )}
        </div>
        <div>
          <div className="label">Patient gets · {lang.native}</div>
          {mode === 'edit' ? (
            <>
              <textarea rows={6} value={editText} onChange={e => setEditText(e.target.value)} style={{ fontSize: 16 }} autoFocus />
              <p className="tiny muted" style={{ marginTop: 6 }}>Saving re-runs the back-translation check on your wording.</p>
            </>
          ) : (
            <>
              <p style={{ fontSize: 17, lineHeight: 1.6 }}>{seg.edited_translation || seg.simplified_text || seg.translated_text || '—'}</p>
              {(seg.simplified_text || seg.translated_text) && <div style={{ marginTop: 10 }}><HearButton text={seg.edited_translation || seg.simplified_text || seg.translated_text} lang={lang.speech} label="Listen" /></div>}
              {seg.simplified_text && seg.translated_text && seg.simplified_text !== seg.translated_text && (
                <details style={{ marginTop: 12 }}>
                  <summary className="small muted" style={{ cursor: 'pointer' }}>Show full (unsimplified) translation</summary>
                  <p className="small" style={{ marginTop: 6 }}>{seg.translated_text}</p>
                </details>
              )}
            </>
          )}
        </div>
      </div>

      {cards.length > 0 && (
        <div style={{ padding: 20, borderTop: '1px solid var(--line)' }}>
          <div className="label">Step cards the patient will see</div>
          <div className="guide" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
            {cards.map(c => (
              <div key={c.n} className="mini">
                <Scene card={c} />
                <div className="mini-body"><b>{c.n}. {c.title}</b><div className="small">{c.detail}</div>{c.warning && <div className="tiny" style={{ color: 'var(--amber)', marginTop: 4 }}>{c.warning}</div>}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === 'reject' && (
        <div style={{ padding: '0 20px 16px' }}>
          <label className="label" htmlFor={`r-${seg.id}`}>Reason for rejecting (goes in the audit log)</label>
          <textarea id={`r-${seg.id}`} rows={2} value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Dose in translation doesn't match the source" autoFocus />
        </div>
      )}

      {error && <div style={{ padding: '0 20px 12px' }}><div className="callout callout-red" role="alert"><span className="ico">⚠</span>{error}</div></div>}

      {seg.review_status === 'PENDING' && (
        <div className="decision-bar">
          {mode === null && <>
            <button className="btn btn-primary" disabled={busy} onClick={() => act(() => approveSegment(seg.id, actor))}>{busy ? <span className="spinner" /> : '✓'} Approve</button>
            <button className="btn btn-ghost" disabled={busy} onClick={() => setMode('edit')}>✎ Edit wording</button>
            <span className="grow" />
            <button className="btn btn-danger" disabled={busy} onClick={() => setMode('reject')}>✕ Reject</button>
          </>}
          {mode === 'edit' && <>
            <button className="btn btn-primary" disabled={busy || !editText.trim()} onClick={() => act(() => editSegment(seg.id, editText, actor))}>{busy ? <><span className="spinner" /> Re-checking…</> : '✓ Save edit & approve'}</button>
            <button className="btn btn-ghost" disabled={busy} onClick={() => setMode(null)}>Cancel</button>
          </>}
          {mode === 'reject' && <>
            <button className="btn btn-danger-solid btn" disabled={busy || !reason.trim()} onClick={() => act(() => rejectSegment(seg.id, reason, actor))}>{busy ? <span className="spinner" /> : '✕'} Confirm reject</button>
            <button className="btn btn-ghost" disabled={busy} onClick={() => setMode(null)}>Cancel</button>
          </>}
        </div>
      )}
    </section>
  )
}

export default function ReviewPage({ selectedId }) {
  const [queue, setQueue] = useState(null)
  const [detail, setDetail] = useState(null)
  const [reviewer, setReviewerState] = useState(getReviewer())
  const [error, setError] = useState(null)

  const loadQueue = useCallback(() => getQueue().then(d => {
    const groups = {}
    d.segments.forEach(s => { (groups[s.submission_id] ||= []).push(s) })
    const list = Object.entries(groups).map(([id, segs]) => ({ id, segs, worst: segs.some(s => s.risk_tier === 'HIGH') ? 'HIGH' : 'MEDIUM' }))
    setQueue(list)
    return list
  }).catch(e => setError(e.message)), [])

  const loadDetail = useCallback(id => { if (id) getSubmission(id).then(setDetail).catch(e => setError(e.message)) }, [])

  useEffect(() => {
    loadQueue().then(list => {
      if (!selectedId && list?.length) go(`/review/${list[0].id}`)
    })
  }, [loadQueue, selectedId])
  useEffect(() => { setDetail(null); loadDetail(selectedId) }, [selectedId, loadDetail])

  function refresh() { loadQueue(); loadDetail(selectedId) }

  if (error) return <div className="page"><div className="callout callout-red"><span className="ico">⚠</span>{error}</div></div>
  if (!queue) return <div className="loading"><span className="spinner" /> Loading review queue…</div>

  const lang = detail ? (LANGS[detail.submission.target_language] || { native: detail.submission.target_language, speech: 'en-US' }) : null
  const pending = detail ? detail.segments.filter(s => s.review_status === 'PENDING') : []
  const cleared = detail ? detail.segments.filter(s => s.review_status !== 'PENDING') : []

  return (
    <div className="page">
      <h1 className="title">Clinician review</h1>
      <p className="lede" style={{ marginBottom: 24 }}>Check each flagged section against the source. Approve it, fix the wording, or reject it. Only approved plans are released to patients.</p>

      <div className="review-layout">
        <aside className="queue-list">
          <div className="panel" style={{ padding: 14, marginBottom: 14 }}>
            <label className="label" htmlFor="reviewer">Reviewing as</label>
            <input id="reviewer" type="text" value={reviewer} placeholder="Your name & role, e.g. J. Lee, PharmD"
              onChange={e => { setReviewerState(e.target.value); setReviewer(e.target.value) }} />
          </div>
          <div className="label">{queue.length} plan{queue.length !== 1 ? 's' : ''} waiting</div>
          {queue.length === 0 && <div className="panel" style={{ padding: 18, textAlign: 'center' }}><div style={{ fontSize: 28 }}>✓</div><b>All caught up</b><p className="small muted">Nothing is waiting for review.</p></div>}
          {queue.map(q => (
            <button key={q.id} className={`queue-item ${q.id === selectedId ? 'on' : ''}`} onClick={() => go(`/review/${q.id}`)}>
              <div className="row" style={{ gap: 6 }}>
                <span className={`pill ${RISK_META[q.worst].cls}`}>{RISK_META[q.worst].label}</span>
                <span className="tiny muted">{q.segs.length} section{q.segs.length > 1 ? 's' : ''}</span>
              </div>
              <div className="snip">{q.segs[0].source_text}</div>
            </button>
          ))}
        </aside>

        <div>
          {!selectedId && queue.length === 0 && (
            <div className="panel locked">
              <div style={{ fontSize: 44 }}>🎉</div>
              <h2 className="section-title">No plans need review</h2>
              <p className="muted" style={{ margin: '6px 0 18px' }}>New plans with flagged sections will show up here.</p>
              <a className="btn btn-primary" href="#/new">Start a new plan</a>
            </div>
          )}
          {selectedId && !detail && <div className="loading"><span className="spinner" /> Loading plan…</div>}
          {detail && (
            <>
              <div className="row" style={{ marginBottom: 16 }}>
                <div className="grow">
                  <div className="small muted">{lang.flag} {lang.name} · {detail.segments.length} section{detail.segments.length > 1 ? 's' : ''} · {pending.length} waiting</div>
                </div>
                <a className="btn btn-ghost btn-sm" href={`#/guide/${detail.submission.id}`}>See the guide →</a>
              </div>

              {pending.length === 0 && (
                <div className="panel locked" style={{ marginBottom: 22 }}>
                  <div style={{ fontSize: 44 }}>{detail.submission.status === 'FINAL' ? '✅' : '🛑'}</div>
                  <h2 className="section-title">{detail.submission.status === 'FINAL' ? 'Plan approved' : 'Review finished: plan not released'}</h2>
                  <p className="muted" style={{ margin: '6px 0 18px' }}>
                    {detail.submission.status === 'FINAL' ? 'Your decision is recorded in the audit log. The patient view is now unlocked.' : 'At least one section was rejected, so this plan stays blocked.'}
                  </p>
                  <div className="row" style={{ justifyContent: 'center' }}>
                    {detail.submission.status === 'FINAL' && <a className="btn btn-primary" href={`#/guide/${detail.submission.id}`}>Open the guide</a>}
                    {queue.find(q => q.id !== selectedId) && <button className="btn btn-ghost" onClick={() => go(`/review/${queue.find(q => q.id !== selectedId).id}`)}>Next plan →</button>}
                  </div>
                </div>
              )}

              {detail.segments.map((seg, i) => seg.review_status === 'PENDING' && (
                <SegmentReview key={seg.id} seg={seg} index={i} lang={lang} reviewer={reviewer} onDone={refresh} />
              ))}

              {cleared.length > 0 && (
                <details className="panel" style={{ padding: '14px 20px' }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{cleared.length} section{cleared.length > 1 ? 's' : ''} already cleared</summary>
                  <div className="stack" style={{ marginTop: 12 }}>
                    {cleared.map(seg => (
                      <div key={seg.id} className="row small">
                        <span className={`pill ${segStatus(seg.review_status).cls}`}>{segStatus(seg.review_status).label}</span>
                        <span className="grow">{seg.source_text}</span>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
