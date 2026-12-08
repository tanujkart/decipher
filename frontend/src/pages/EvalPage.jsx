import { useEffect, useState } from 'react'
import { getEvalLatest } from '../api/client'

function DetectionBar({ rate, label, baseline }) {
  const pct = Math.round((rate || 0) * 100)
  const basePct = Math.round((baseline || 0) * 100)
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
        <span style={{ fontWeight: 600 }}>{label}</span>
        <span style={{ color: 'var(--muted)', fontSize: 12 }}>Baseline: {basePct}%</span>
      </div>
      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{ width: `${pct}%`, background: pct >= 80 ? 'var(--success)' : pct >= 50 ? '#d97706' : 'var(--danger)' }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${label}: ${pct}%`}
        />
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
        <span style={{ fontWeight: 700, color: pct >= 80 ? 'var(--success)' : 'var(--danger)' }}>{pct}%</span> detection rate
      </div>
    </div>
  )
}

const ERROR_LABELS = {
  change_dose_number: 'Dose Change',
  change_frequency: 'Frequency Change',
  swap_drug: 'Drug Swap',
  change_duration: 'Duration Change',
  drop_medication: 'Dropped Medication',
}

export default function EvalPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    getEvalLatest()
      .then(setData)
      .catch(e => setError(e.message))
  }, [])

  if (error) return (
    <div className="page">
      <h1 className="page-title">Evaluation Dashboard</h1>
      <div className="error-box" role="alert">
        {error}<br />
        <small>To generate results, run: <code>python -m eval.run --provider replay</code></small>
      </div>
    </div>
  )
  if (!data) return <div className="page"><span className="spinner" /> Loading eval results...</div>

  const detection = data.detection_by_error_type || {}
  const baseline = data.baseline_comparison?.baseline_detection_by_error || {}
  const overallPct = Math.round((data.overall_detection_rate || 0) * 100)
  const fpPct = Math.round((data.false_positive_rate || 0) * 100)
  const baselineOverall = Math.round((data.baseline_comparison?.baseline_overall_detection_rate || 0) * 100)
  const baselineFP = Math.round((data.baseline_comparison?.baseline_false_positive_rate || 0) * 100)

  return (
    <div className="page">
      <h1 className="page-title">Evaluation Dashboard</h1>
      <p style={{ color: 'var(--muted)', marginBottom: 20, fontSize: 13 }}>
        Provider: <strong>{data.provider}</strong> · Dataset: <strong>{data.dataset_size}</strong> samples · Run: {data.generated_at?.slice(0, 16).replace('T', ' ')} UTC
      </p>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="value">{overallPct}%</div>
          <div className="label">Overall Detection</div>
        </div>
        <div className="stat-card">
          <div className="value" style={{ color: fpPct === 0 ? 'var(--success)' : 'var(--danger)' }}>{fpPct}%</div>
          <div className="label">False Positive Rate</div>
        </div>
        <div className="stat-card">
          <div className="value">{data.avg_pct_needs_review ?? '—'}%</div>
          <div className="label">Avg Sent to Review</div>
        </div>
        <div className="stat-card">
          <div className="value">{baselineOverall}%</div>
          <div className="label">Baseline Detection</div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 16, marginBottom: 20 }}>Detection Rate by Error Type</h2>
        {Object.entries(detection).map(([et, stats]) => (
          <DetectionBar
            key={et}
            label={ERROR_LABELS[et] || et}
            rate={stats.detection_rate}
            baseline={baseline[et]?.detection_rate}
          />
        ))}
      </div>

      <div className="card">
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Baseline Comparison</h2>
        <p style={{ fontSize: 14, color: 'var(--muted)' }}>
          {data.baseline_comparison?.description}
        </p>
        <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent)' }}>{overallPct}%</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>Decipher detection rate</div>
          </div>
          <div>
            <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--muted)' }}>{baselineOverall}%</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>Similarity baseline rate</div>
          </div>
        </div>
        <p style={{ marginTop: 16, fontSize: 13 }}>
          Decipher's structured field comparison outperforms the similarity baseline by{' '}
          <strong>{overallPct - baselineOverall} percentage points</strong>, particularly for subtle dose and frequency errors.
        </p>
      </div>
    </div>
  )
}
