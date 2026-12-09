import { useEffect, useMemo, useState } from 'react'
import { getSubmission } from '../api/client'
import { LANGS, collectPlan } from '../lib/util'
import { pillLook } from '../lib/pills'
import Scene, { cardKind, drugOf } from '../components/Scene'
import { HearButton } from '../components/Speech'
import { simplerLines } from '../lib/simpler'
import { downloadCalendar, openGmail, enablePhoneAlerts, doseReminders } from '../lib/alerts'

const HEADINGS = { dont: 'Do not do this', emergency: 'Get help right away', appt: 'Go to your appointment', note: 'Remember this' }

function useWide() {
  const q = '(min-width: 1000px)'
  const [wide, setWide] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const fn = () => setWide(m.matches)
    m.addEventListener('change', fn)
    return () => m.removeEventListener('change', fn)
  }, [])
  return wide
}

function Step({ card, n, total, native }) {
  const wide = useWide()
  const kind = cardKind(card)
  const look = kind === 'med' ? pillLook(drugOf(card), card.detail) : null
  const title = kind === 'med' ? card.title : HEADINGS[kind]
  const [simple, setSimple] = useState(false)
  useEffect(() => setSimple(false), [card])
  const lines = simplerLines(card, kind, kind === 'med' ? drugOf(card) : '')
  const spoken = simple
    ? `Step ${n}. ${lines.map(l => l.text).join(' ')}`
    : `Step ${n}. ${title}. ${card.detail} ${card.warning ? card.warning.replace('⚠', '') : ''}`

  return (
    <article className="card" aria-label={`Step ${n} of ${total}`}>
      <div className="card-art"><Scene card={card} tall={wide} /></div>
      <div className="card-body">
        <div className="step-head">
          <div className="card-step">Step {n}</div>
          <button className={`ask ${simple ? 'on' : ''}`} onClick={() => setSimple(v => !v)} aria-pressed={simple}
            aria-label={simple ? 'Show the normal words' : "I don't understand. Make it simpler."}>
            {simple ? '↩ Normal words' : <><span className="q">?</span> I don't understand</>}
          </button>
        </div>
        <h2 className="card-title">{title}</h2>

        {simple ? (
          <ul className="simple-lines">
            {lines.map((l, k) => <li key={k}><span className="si" aria-hidden="true">{l.icon}</span>{l.text}</li>)}
          </ul>
        ) : (
          <>
            <p className="card-text">{card.detail}</p>
            {kind === 'appt' && card.when && <div className="times"><span className="time">📅 {card.when}</span></div>}
            {card.warning && <div className="note note-amber">⚠️ {card.warning.replace(/^⚠\s*/, '')}</div>}
          </>
        )}

        {look && look.form !== 'pen' && look.form !== 'inhaler' && (
          <div className="pill-note">
            <span className="swatch" style={{ background: look.color, borderStyle: look.sure ? 'solid' : 'dashed' }} />
            {look.note}
          </div>
        )}

        {native && (
          <div className="native-box" lang={native.code}>
            <div className="native-label">{native.name}</div>
            <p>{native.text}</p>
          </div>
        )}

        {native ? (
          <div className="hear-row">
            <HearButton text={native.text} lang={native.speech} label={`Read it in ${native.name}`} />
            <HearButton text={spoken} lang="en-US" label="English" className="ghost" />
          </div>
        ) : (
          <HearButton text={spoken} lang="en-US" label="Read it to me" />
        )}
      </div>
    </article>
  )
}

function AlertBar({ alerts, cards }) {
  const [msg, setMsg] = useState({})
  if (!alerts.length || !cards.length) return null
  const n = doseReminders(cards).length
  const actions = {
    phone: ['📱', 'Phone reminders', async () => {
      const r = await enablePhoneAlerts(cards)
      setMsg(m => ({ ...m, phone: { on: 'On ✓ Keep this page open', denied: 'Allow notifications in your browser first', unsupported: 'Not supported on this browser' }[r] }))
    }],
    calendar: ['📅', 'Add to calendar', () => { downloadCalendar(cards); setMsg(m => ({ ...m, calendar: `${n} daily reminders saved ✓` })) }],
    gmail: ['✉️', 'Email my plan', () => { openGmail(cards); setMsg(m => ({ ...m, gmail: 'Opened in Gmail ✓' })) }],
  }
  return (
    <div className="alert-bar">
      <span className="alert-bar-title">🔔 Your alerts</span>
      <div className="alert-btns">
        {alerts.filter(a => actions[a]).map(a => (
          <button key={a} className={`alert-btn ${msg[a] ? 'done' : ''}`} onClick={actions[a][2]}>
            <span>{actions[a][0]}</span>
            <span><b>{actions[a][1]}</b>{msg[a] && <small>{msg[a]}</small>}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default function GuidePage({ submissionId, english = false, alerts = [] }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [i, setI] = useState(0)

  useEffect(() => {
    setData(null); setI(0)
    getSubmission(submissionId).then(setData).catch(e => setError(e.message))
  }, [submissionId])

  const cards = useMemo(() => collectPlan(data?.segments).cards, [data])
  const total = cards.length + 1 // + final "in your language" card

  useEffect(() => {
    const fn = e => {
      if (e.key === 'ArrowRight') setI(v => Math.min(v + 1, total - 1))
      if (e.key === 'ArrowLeft') setI(v => Math.max(v - 1, 0))
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [total])

  if (error) return <div className="page-simple"><div className="note note-red">{error}</div></div>
  if (!data) return <div className="center-screen"><div className="big-spinner" /></div>

  const { submission, segments } = data
  const lang = english
    ? { native: 'English', speech: 'en-US' }
    : LANGS[submission.target_language] || { native: submission.target_language, speech: 'en-US' }
  const translated = english
    ? segments.map(s => s.source_text).filter(Boolean)
    : segments.map(s => s.edited_translation || s.simplified_text || s.translated_text).filter(Boolean)
  const last = i === total - 1
  // In Spanish/Vietnamese mode, each step also shows (and reads aloud) the translated paragraph it came from.
  const segText = Object.fromEntries(segments.map(s => [s.id, s.edited_translation || s.simplified_text || s.translated_text]))
  const nativeFor = c => (!english && c && segText[c._seg])
    ? { text: segText[c._seg], name: lang.native, speech: lang.speech, code: submission.target_language }
    : null

  const stepLabel = c => cardKind(c) === 'med' ? c.title : `${HEADINGS[cardKind(c)]}`
  const lastLabel = english ? 'All your instructions' : `In ${lang.native}`

  return (
    <div className="guide-page">
      <aside className="steps-nav">
        <AlertBar alerts={alerts} cards={cards} />
        <div className="steps-nav-head">
          <span className="eyebrow">Your plan</span>
          <b>{cards.length} steps</b>
        </div>
        <ol className="steps-list">
          {cards.map((c, k) => (
            <li key={k}>
              <button className={`step-link ${k === i ? 'on' : ''} ${k < i ? 'seen' : ''}`} onClick={() => setI(k)}>
                <span className="thumb"><Scene card={c} /></span>
                <span className="step-link-text"><small>Step {k + 1}</small>{stepLabel(c)}</span>
                {k < i && <span className="tick" aria-label="done">✓</span>}
              </button>
            </li>
          ))}
          <li>
            <button className={`step-link ${last ? 'on' : ''}`} onClick={() => setI(total - 1)}>
              <span className="thumb thumb-lang">🗣️</span>
              <span className="step-link-text"><small>Last step</small>{lastLabel}</span>
            </button>
          </li>
        </ol>
      </aside>

      <section className="guide-main">
        <div className="guide-top">
          <a href="#/new" className="muted">← New</a>
          <div className="progress" aria-hidden="true"><span style={{ width: `${((i + 1) / total) * 100}%` }} /></div>
          <span className="muted">{i + 1} / {total}</span>
        </div>

        {!last ? (
          <Step card={cards[i]} n={i + 1} total={total} native={nativeFor(cards[i])} />
        ) : (
          <article className="card">
            <div className="card-art lang-art"><span>🗣️</span><b>{english ? 'English' : lang.native}</b></div>
            <div className="card-body">
              <div className="card-step">{cards.length ? 'Last step' : 'Your instructions'}</div>
              <h2 className="card-title">{lastLabel}</h2>
              {translated.map((t, k) => <p key={k} className="card-text">{t}</p>)}
              <HearButton text={translated.join(' ')} parts={translated} lang={lang.speech} label={english ? 'Read it to me' : `Read it in ${lang.native}`} />
            </div>
          </article>
        )}

        <div className="pager">
          <button className="pager-btn ghost" disabled={i === 0} onClick={() => setI(i - 1)}>← Back</button>
          <div className="dots">
            {Array.from({ length: total }, (_, k) => (
              <button key={k} className={`dot ${k === i ? 'on' : ''}`} onClick={() => setI(k)} aria-label={`Go to step ${k + 1}`} />
            ))}
          </div>
          {last
            ? <a className="pager-btn" href="#/new">Done ✓</a>
            : <button className="pager-btn" onClick={() => setI(i + 1)}>Next →</button>}
        </div>
      </section>
    </div>
  )
}
