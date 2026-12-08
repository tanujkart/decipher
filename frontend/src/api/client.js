const BASE = ''  // uses Vite proxy

export async function createSubmission(sourceText, targetLanguage, patientOptions = {}) {
  const r = await fetch(`${BASE}/submissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source_text: sourceText,
      target_language: targetLanguage,
      patient_options: { large_text: false, audio_first: false, ...patientOptions },
    }),
  })
  if (!r.ok) {
    const err = await r.json().catch(() => ({ detail: r.statusText }))
    throw new Error(err.detail || 'Submission failed')
  }
  return r.json()
}

export async function getSubmission(id) {
  const r = await fetch(`${BASE}/submissions/${id}`)
  if (!r.ok) throw new Error('Not found')
  return r.json()
}

export async function getQueue() {
  const r = await fetch(`${BASE}/queue`)
  if (!r.ok) throw new Error('Failed to load queue')
  return r.json()
}

export async function approveSegment(id, actor = 'interpreter') {
  const r = await fetch(`${BASE}/segments/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ actor }),
  })
  if (!r.ok) throw new Error('Approve failed')
  return r.json()
}

export async function editSegment(id, editedTranslation, actor = 'interpreter') {
  const r = await fetch(`${BASE}/segments/${id}/edit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ edited_translation: editedTranslation, actor }),
  })
  if (!r.ok) throw new Error('Edit failed')
  return r.json()
}

export async function rejectSegment(id, reason, actor = 'interpreter') {
  const r = await fetch(`${BASE}/segments/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason, actor }),
  })
  if (!r.ok) throw new Error('Reject failed')
  return r.json()
}

export async function getAudit(skip = 0, limit = 100) {
  const r = await fetch(`${BASE}/audit?skip=${skip}&limit=${limit}`)
  if (!r.ok) throw new Error('Failed to load audit')
  return r.json()
}

export async function verifyAudit() {
  const r = await fetch(`${BASE}/audit/verify`)
  if (!r.ok) throw new Error('Verify failed')
  return r.json()
}

export async function getEvalLatest() {
  const r = await fetch(`${BASE}/eval/latest`)
  if (!r.ok) throw new Error('No eval results. Run: python -m eval.run --provider replay')
  return r.json()
}
