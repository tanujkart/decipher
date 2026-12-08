import { useState } from 'react'
import SubmitPage from './pages/SubmitPage'
import ResultPage from './pages/ResultPage'
import QueuePage from './pages/QueuePage'
import AuditPage from './pages/AuditPage'
import EvalPage from './pages/EvalPage'

const BANNER = 'Prototype for demonstration. Not clinically validated. Not for patient care.'

const TABS = [
  { id: 'submit', label: 'Submit' },
  { id: 'result', label: 'Result' },
  { id: 'queue', label: 'Review Queue' },
  { id: 'audit', label: 'Audit Log' },
  { id: 'eval', label: 'Eval Dashboard' },
]

export default function App() {
  const [tab, setTab] = useState('submit')
  const [lastSubmission, setLastSubmission] = useState(null)

  function handleResult(submission) {
    setLastSubmission(submission)
    setTab('result')
  }

  return (
    <div>
      <div className="banner" role="alert" aria-live="polite">
        ⚕ {BANNER}
      </div>
      <header style={{ padding: '12px 24px 0', display: 'flex', alignItems: 'baseline', gap: 16 }}>
        <h1 style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em' }}>
          <span style={{ color: 'var(--accent)' }}>de</span>cipher
        </h1>
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>Medication Translation Safety</span>
      </header>
      <nav className="nav" role="navigation" aria-label="Main navigation">
        {TABS.map(t => (
          <button
            key={t.id}
            className={tab === t.id ? 'active' : ''}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? 'page' : undefined}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <main>
        {tab === 'submit' && <SubmitPage onResult={handleResult} />}
        {tab === 'result' && <ResultPage submissionId={lastSubmission?.id} />}
        {tab === 'queue' && <QueuePage />}
        {tab === 'audit' && <AuditPage />}
        {tab === 'eval' && <EvalPage />}
      </main>
      <footer style={{ textAlign: 'center', padding: '24px 20px', fontSize: 12, color: 'var(--muted)', borderTop: '1px solid var(--border)', marginTop: 32 }}>
        Made with IBM Bob &mdash; Synthetic data only. Not for clinical use.
      </footer>
    </div>
  )
}
