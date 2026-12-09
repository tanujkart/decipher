import { useEffect, useState } from 'react'

// Read-aloud. If a pre-recorded clip exists for the exact text (public/audio/manifest.json),
// play it so the voice is right on every device. Otherwise use the browser's own
// text-to-speech (Web Speech API), which depends on the voices installed on the device.
let currentId = null
const listeners = new Set()
function notify() { listeners.forEach(fn => fn(currentId)) }

let manifest = {}
fetch('/audio/manifest.json')
  .then(r => (r.ok ? r.json() : {}))
  .then(m => { manifest = m || {} })
  .catch(() => {})

let audio = null
function stopAll() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  if (audio) { audio.onended = audio.onerror = null; audio.pause(); audio = null }
}
function finish(id) { if (currentId === id) { currentId = null; notify() } }

function clipsFor(parts, lang) {
  const code = lang.slice(0, 2).toLowerCase()
  const files = parts.map(p => manifest[`${code}|${p.trim()}`])
  return files.length && files.every(Boolean) ? files : null
}

// Plays each clip in turn. MP3 first (plays in every browser on Windows, Mac, Android, iOS),
// then the M4A copy. If a clip still cannot play, read the text with the device voice instead
// of going silent.
function playClips(files, id, text, lang) {
  let k = 0
  const next = () => {
    if (currentId !== id) return
    if (k >= files.length) return finish(id)
    const base = `/audio/${files[k++]}`.replace(/\.m4a$/, '')
    tryPlay([`${base}.mp3`, `${base}.m4a`], id, next, () => speakTTS(text, lang, id))
  }
  next()
}

function tryPlay(srcs, id, onDone, onFail) {
  if (currentId !== id) return
  if (!srcs.length) return onFail()
  let failed = false
  const fail = () => {
    if (failed || currentId !== id) return
    failed = true
    if (audio) { audio.onended = audio.onerror = null; audio = null }
    tryPlay(srcs.slice(1), id, onDone, onFail)
  }
  audio = new Audio(srcs[0])
  audio.onended = onDone
  audio.onerror = fail
  const pr = audio.play()
  if (pr && pr.catch) pr.catch(e => { if (e && e.name !== 'AbortError') fail() })
}

function speakTTS(text, lang, id) {
  if (!('speechSynthesis' in window)) return finish(id)
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  u.rate = 0.9
  const voice = window.speechSynthesis.getVoices().find(v => v.lang?.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()))
  if (voice) u.voice = voice
  u.onend = u.onerror = () => finish(id)
  window.speechSynthesis.speak(u)
}

// parts: optional list of paragraphs that make up `text`, so each can use its own clip.
export function speak(text, lang = 'en-US', id = text, parts = null) {
  const wasPlaying = currentId === id
  stopAll()
  if (wasPlaying) { currentId = null; notify(); return true }
  currentId = id
  notify()
  const files = clipsFor(parts || [text], lang)
  if (files) playClips(files, id, text, lang)
  else speakTTS(text, lang, id)
  return true
}

export function HearButton({ text, parts = null, lang = 'en-US', label = 'Hear', className = '' }) {
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    const fn = id => setPlaying(id === text)
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, [text])
  return (
    <button type="button" className={`hear ${playing ? 'playing' : ''} ${className}`} onClick={() => speak(text, lang, text, parts)} aria-pressed={playing}>
      <span aria-hidden="true">{playing ? '■' : '🔊'}</span> {playing ? 'Stop' : label}
    </button>
  )
}
