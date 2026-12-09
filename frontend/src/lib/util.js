// Shared UI helpers. Pure presentation — no pipeline logic lives here.

export function safeJSON(val, fallback = null) {
  if (val === null || val === undefined) return fallback
  if (typeof val !== 'string') return val
  try { return JSON.parse(val) } catch { return fallback }
}

export const LANGS = {
  es: { name: 'Spanish', native: 'Español', speech: 'es-ES', flag: '🇪🇸' },
  vi: { name: 'Vietnamese', native: 'Tiếng Việt', speech: 'vi-VN', flag: '🇻🇳' },
}

// ── Navigation (hash routing so patient links / QR codes work) ─────────────
export function go(path) { window.location.hash = path }
export function parseHash() {
  const raw = window.location.hash.replace(/^#/, '') || '/new'
  const [path, query = ''] = raw.split('?')
  const parts = path.split('/').filter(Boolean)
  return { parts, query: new URLSearchParams(query) }
}

// ── Reviewer identity (passed as the `actor` the API already accepts) ──────
export function getReviewer() { return localStorage.getItem('decipher.reviewer') || '' }
export function setReviewer(name) { localStorage.setItem('decipher.reviewer', name) }

// ── Plain-English labels ───────────────────────────────────────────────────
export const MISMATCH_LABELS = {
  DRUG_MISMATCH: 'Medicine name changed',
  DOSE_MISMATCH: 'Dose changed',
  UNIT_MISMATCH: 'Dose unit changed',
  FREQUENCY_MISMATCH: 'How often changed',
  DURATION_MISMATCH: 'How long changed',
  MISSING_MEDICATION: 'Medicine missing in translation',
  EXTRA_MEDICATION: 'Extra medicine appeared',
  EXTRACTION_FAILED: 'Could not read the translation',
}
export const CONFLICT_LABELS = {
  TIMING_OVERLAP: 'Timing overlap',
  AMBIGUOUS_FREQUENCY: 'Ambiguous frequency',
  MISSING_DOSE: 'Missing dose',
  FREQUENCY_MISMATCH: 'Frequency mismatch',
}
export const STATUS_META = {
  FINAL: { label: 'Approved · ready for patient', cls: 'pill-green', icon: '✓' },
  REVIEW_REQUIRED: { label: 'Waiting for clinician review', cls: 'pill-amber', icon: '⏳' },
  PENDING: { label: 'Processing', cls: 'pill-gray', icon: '…' },
}
export const SEG_STATUS_META = {
  PENDING: { label: 'Needs review', cls: 'pill-amber' },
  APPROVED: { label: 'Approved', cls: 'pill-green' },
  EDITED: { label: 'Edited & approved', cls: 'pill-green' },
  REJECTED: { label: 'Rejected', cls: 'pill-red' },
  AUTO_APPROVED: { label: 'Auto-cleared', cls: 'pill-green' },
}
export function segStatus(s) { return SEG_STATUS_META[s] || { label: s, cls: 'pill-gray' } }
export const RISK_META = {
  HIGH: { label: 'High risk', cls: 'pill-red' },
  MEDIUM: { label: 'Medium risk', cls: 'pill-amber' },
  LOW: { label: 'Low risk', cls: 'pill-green' },
}

// ── Gather everything the pipeline produced for a submission ───────────────
export function collectPlan(segments = []) {
  const cards = [], entries = [], conflicts = [], warnings = [], appointments = [], mismatches = []
  for (const seg of segments) {
    const sched = safeJSON(seg.schedule_json, {}) || {}
    ;(safeJSON(seg.step_cards_json, []) || []).forEach(c => cards.push({ ...c, _seg: seg.id }))
    ;(sched.entries || []).forEach(e => entries.push({ ...e, _seg: seg.id }))
    ;(sched.conflicts || []).forEach(c => conflicts.push({ ...c, _seg: seg.id }))
    ;(safeJSON(seg.warnings_json, []) || []).forEach(w => warnings.push({ ...w, _seg: seg.id }))
    ;(safeJSON(seg.appointments_json, []) || []).forEach(a => appointments.push({ ...a, _seg: seg.id }))
    ;(seg.mismatches || []).forEach(m => mismatches.push({ ...m, _seg: seg.id }))
  }
  // Renumber cards so a multi-segment plan reads as one continuous guide.
  cards.forEach((c, i) => { c.n = i + 1 })
  return { cards, entries, conflicts, warnings, appointments, mismatches }
}

// Why did the risk engine flag this segment? Explain in words a reviewer can act on.
export function flagReasons(seg) {
  const reasons = []
  const cards = safeJSON(seg.step_cards_json, []) || []
  const sched = safeJSON(seg.schedule_json, {}) || {}
  for (const m of seg.mismatches || []) {
    const what = MISMATCH_LABELS[m.mismatch_type] || m.mismatch_type
    const vals = m.source_value != null || m.translated_value != null
      ? ` — source says “${m.source_value ?? '—'}”, translation says “${m.translated_value ?? '—'}”` : ''
    reasons.push({ level: m.severity === 'LOW' ? 'amber' : 'red', icon: '⇄', text: `${what}${m.drug_name ? ` (${m.drug_name})` : ''}${vals}` })
  }
  for (const c of sched.conflicts || []) {
    reasons.push({ level: 'amber', icon: '⏰', text: `${CONFLICT_LABELS[c.conflict_type] || c.conflict_type}: ${c.description}` })
  }
  const high = cards.filter(c => c.warning && /high-alert/i.test(c.warning))
  for (const c of high) {
    reasons.push({ level: 'red', icon: '⚠', text: `High-alert medicine: ${c.title.replace(/^\w+\s/, '')}. Always needs human sign-off.` })
  }
  if (seg.readability_grade != null && seg.readability_grade > 6) {
    reasons.push({ level: 'amber', icon: '📖', text: `Reading level is grade ${seg.readability_grade} (target ≤ 6). Consider simpler wording.` })
  }
  if (reasons.length === 0 && seg.risk_tier && seg.risk_tier !== 'LOW') {
    reasons.push({ level: 'amber', icon: '•', text: `Risk engine rated this ${seg.risk_tier.toLowerCase()} risk.` })
  }
  return reasons
}

// ── Time helpers for the timeline + patient checklist ──────────────────────
export function timeToHour(t) {
  if (!t) return null
  if (/bedtime/i.test(t)) return 22
  const m = t.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i)
  if (!m) return null
  let h = parseInt(m[1], 10) % 12
  if (m[3].toUpperCase() === 'PM') h += 12
  return h + parseInt(m[2], 10) / 60
}
export function partOfDay(t) {
  const h = timeToHour(t)
  if (h === null) return 'asneeded'
  if (/bedtime/i.test(t)) return 'bedtime'
  if (h >= 4 && h < 12) return 'morning'
  if (h >= 12 && h < 17) return 'afternoon'
  if (h >= 17 && h < 21) return 'evening'
  return 'night'
}
