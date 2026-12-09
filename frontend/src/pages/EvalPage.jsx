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
      <div className="bar">
        <span
          style={{ width: `${pct}%`, background: pct >= 80 ? 'var(--green)' : pct >= 50 ? '#d97706' : 'var(--red)' }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${label}: ${pct}%`}
        />
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
        <span style={{ fontWeight: 700, color: pct >= 80 ? 'var(--green)' : 'var(--red)' }}>{pct}%</span> detection rate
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
    <div className="page page-narrow">
      <h1 className="title">Evaluation</h1>
      <div className="callout callout-amber" role="alert">
        {error}<br />
        <small>To generate results, run: <code>python -m eval.run --provider replay</code></small>
      </div>
    </div>
  )
  if (!data) return <div className="loading"><span className="spinner" /> Loading eval results…</div>

  const detection = data.detection_by_error_type || {}
  const baseline = data.baseline_comparison?.baseline_detection_by_error || {}
  const overallPct = Math.round((data.overall_detection_rate || 0) * 100)
  const fpPct = Math.round((data.false_positive_rate || 0) * 100)
  const baselineOverall = Math.round((data.baseline_comparison?.baseline_overall_detection_rate || 0) * 100)
  const baselineFP = Math.round((data.baseline_comparison?.baseline_false_positive_rate || 0) * 100)

  return (
    <div className="page page-narrow">
      <div className="eyebrow">Safety evaluation</div>
      <h1 className="title">How often does decipher catch translation errors?</h1>
      <p className="muted" style={{ marginBottom: 24, fontSize: 14 }}>
        Provider: <strong>{data.provider}</strong> · Dataset: <strong>{data.dataset_size}</strong> samples · Run: {data.generated_at?.slice(0, 16).replace('T', ' ')} UTC
      </p>

      <div className="stats" style={{ marginBottom: 22 }}>
        <div className="stat">
          <div className="v">{overallPct}%</div>
          <div className="k">Overall Detection</div>
        </div>
        <div className="stat">
          <div className="v" style={{ color: fpPct === 0 ? 'var(--green)' : 'var(--red)' }}>{fpPct}%</div>
          <div className="k">False Positive Rate</div>
        </div>
        <div className="stat">
          <div className="v">{data.avg_pct_needs_review ?? '—'}%</div>
          <div className="k">Avg Sent to Review</div>
        </div>
        <div className="stat">
          <div className="v">{baselineOverall}%</div>
          <div className="k">Baseline Detection</div>
        </div>
      </div>

      <div className="panel panel-pad" style={{ marginBottom: 22 }}>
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

      <div className="panel panel-pad" style={{ marginBottom: 22 }}>
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Baseline Comparison</h2>
        <p style={{ fontSize: 14, color: 'var(--muted)' }}>
          {data.baseline_comparison?.description}
        </p>
        <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--green)' }}>{overallPct}%</div>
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
