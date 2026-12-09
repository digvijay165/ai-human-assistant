// Voice in/out for the call.
// Speaking: the best voice available for the language — a natural browser voice (Edge/Chrome) when there
// is one, otherwise Piper TTS from our backend (free, offline). Languages: 'en', 'hi' and 'hinglish'.
// Listening: records the user, stops when they stop talking, and sends it to Groq Whisper, which detects
// Hindi, English or a mix by itself. The browser's own recogniser runs alongside for live captions and as
// the backup if the server can't be reached.

export const cleanForSpeech = (text) =>
  (text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[(\d+)\]/g, '')
    .replace(/[#*_`>|]/g, ' ')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/https?:\/\/\S+/g, 'the link')
    .replace(/\s+/g, ' ')
    .trim()

// Split into sentence chunks so the first audio starts quickly.
const chunk = (text, max = 220) => {
  const parts = text.match(/[^.!?।]+[.!?।]*/g) || [text]
  const out = []
  let cur = ''
  for (const p of parts) {
    if ((cur + p).length > max && cur) { out.push(cur.trim()); cur = '' }
    cur += p
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

// ---------- browser voices
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
let voices = []
const loadVoices = () => { voices = synth?.getVoices() || [] }
if (synth) { loadVoices(); synth.addEventListener?.('voiceschanged', loadVoices) }

const norm = (l) => (l || '').replace('_', '-').toLowerCase()
const GOOD = /natural|online|neural|wavenet|google/i

// A good voice for this language, or null to use Piper. Hinglish is read best by an Indian-English voice.
function pickVoice (lang, { goodOnly = true } = {}) {
  const want = lang === 'hi' ? ['hi-in', 'hi'] : ['en-in']
  for (const w of want) {
    const list = voices.filter(v => norm(v.lang).startsWith(w))
    const best = list.find(v => GOOD.test(v.name)) || (goodOnly ? null : list[0])
    if (best) return best
  }
  return null
}

class Speaker {
  constructor () {
    this.queue = []
    this.playing = false
    this.muted = false
    this.ctx = null
    this.analyser = null
    this.source = null
    this.fake = false // browser-speech fallback: fake mouth movement
    this.gen = 0
    this.listeners = new Set()
  }

  onChange (fn) { this.listeners.add(fn); return () => this.listeners.delete(fn) }
  _emit () { this.listeners.forEach(fn => fn(this.busy)) }
  get busy () { return this.playing || this.queue.length > 0 }

  unlock () {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)()
      this.analyser = this.ctx.createAnalyser()
      this.analyser.fftSize = 512
      this.analyser.connect(this.ctx.destination)
      this.buf = new Uint8Array(this.analyser.fftSize)
    }
    if (this.ctx.state === 'suspended') this.ctx.resume()
  }

  // 0..1 loudness right now (for lip sync)
  level () {
    if (this.fake) return 0.25 + 0.25 * Math.sin(performance.now() / 70) * Math.sin(performance.now() / 190)
    if (!this.analyser || !this.source) return 0
    this.analyser.getByteTimeDomainData(this.buf)
    let sum = 0
    for (let i = 0; i < this.buf.length; i++) { const v = (this.buf[i] - 128) / 128; sum += v * v }
    return Math.min(1, Math.sqrt(sum / this.buf.length) * 4)
  }

  say (text, lang = 'en') {
    const clean = cleanForSpeech(text)
    if (!clean || this.muted) return
    // Hinglish: any Indian-English voice beats reading Roman Hindi with an American one.
    const voice = pickVoice(lang, { goodOnly: lang !== 'hinglish' })
    for (const part of chunk(clean)) {
      if (voice) { this.queue.push({ text: part, lang, voice }); continue }
      const piperLang = lang === 'hi' ? 'hi' : 'en'
      const url = `/api/tts/speak?lang=${piperLang}&text=${encodeURIComponent(part)}`
      // Prefetch now so audio is ready by the time it's this chunk's turn.
      const audio = fetch(url).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('tts ' + r.status))))
      audio.catch(() => {})
      this.queue.push({ text: part, lang, audio })
    }
    this._emit()
    if (!this.playing) this._pump()
  }

  async _pump () {
    const gen = this.gen
    this.playing = true
    this._emit()
    while (this.queue.length && gen === this.gen) {
      const item = this.queue.shift()
      if (item.voice) { await this._browserSpeak(item.text, item.lang, item.voice); continue }
      try {
        const data = await item.audio
        if (gen !== this.gen) break
        this.unlock()
        const buffer = await this.ctx.decodeAudioData(data)
        if (gen !== this.gen) break
        await new Promise((resolve) => {
          const src = this.ctx.createBufferSource()
          src.buffer = buffer
          src.connect(this.analyser)
          src.onended = resolve
          this.source = src
          src.start()
        })
        this.source = null
      } catch (e) {
        if (gen !== this.gen) break
        await this._browserSpeak(item.text, item.lang)
      }
    }
    if (gen === this.gen) {
      this.playing = false
      this._emit()
    }
  }

  _browserSpeak (text, lang, voice) {
    return new Promise((resolve) => {
      if (!synth) return resolve()
      const u = new SpeechSynthesisUtterance(text)
      const v = voice || pickVoice(lang, { goodOnly: false })
      u.lang = v?.lang || (lang === 'hi' ? 'hi-IN' : 'en-IN')
      if (v) u.voice = v
      u.rate = 0.95 // a little slower: easier to follow
      this.fake = true
      const done = () => { this.fake = false; resolve() }
      u.onend = done
      u.onerror = done
      window.speechSynthesis.speak(u)
    })
  }

  stop () {
    this.gen++
    this.queue = []
    try { this.source?.stop() } catch {}
    this.source = null
    window.speechSynthesis?.cancel()
    this.fake = false
    this.playing = false
    this._emit()
  }

  whenIdle () {
    if (!this.busy) return Promise.resolve()
    return new Promise((resolve) => {
      const off = this.onChange((busy) => { if (!busy) { off(); resolve() } })
    })
  }
}

export const speaker = new Speaker()

const Recognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null
const canRecord = typeof window !== 'undefined' && !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder)
export const canListen = canRecord || !!Recognition

/**
 * Listen for one utterance. Resolves with the final text ('' if nothing was said).
 * onInterim gets live partial text for captions.
 */
export function listenOnce ({ lang = 'en', onInterim, onStart } = {}) {
  let rec
  const promise = new Promise((resolve, reject) => {
    if (!Recognition) return reject(new Error('Voice input needs Chrome or Edge'))
    rec = new Recognition()
    rec.lang = lang === 'en' ? 'en-IN' : 'hi-IN'
    rec.interimResults = true
    rec.continuous = false
    rec.maxAlternatives = 1
    let finalText = ''
    let failed = null
    rec.onstart = () => onStart?.()
    rec.onresult = (e) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript
        if (e.results[i].isFinal) finalText += t
        else interim += t
      }
      onInterim?.(finalText + interim)
    }
    rec.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') failed = e.error }
    rec.onend = () => (failed ? reject(new Error(failed)) : resolve(finalText.trim()))
    rec.start()
  })
  return { promise, stop: () => { try { rec?.stop() } catch {} }, abort: () => { try { rec?.abort() } catch {} } }
}

// ---------- microphone (shared by the recorder and the orb)
class Mic {
  constructor () { this.stream = null; this.ctx = null; this.analyser = null; this.buf = null }

  async open () {
    if (this.stream && this.stream.getAudioTracks().some(t => t.readyState === 'live')) return this.stream
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }
      })
    } catch (e) {
      throw new Error(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'not-allowed' : 'audio-capture')
    }
    this.ctx = new (window.AudioContext || window.webkitAudioContext)()
    this.analyser = this.ctx.createAnalyser()
    this.analyser.fftSize = 1024
    this.buf = new Uint8Array(this.analyser.fftSize)
    this.ctx.createMediaStreamSource(this.stream).connect(this.analyser)
    return this.stream
  }

  // 0..1 loudness of the user's voice right now
  level () {
    if (!this.analyser) return 0
    if (this.ctx.state === 'suspended') this.ctx.resume()
    this.analyser.getByteTimeDomainData(this.buf)
    let sum = 0
    for (let i = 0; i < this.buf.length; i++) { const v = (this.buf[i] - 128) / 128; sum += v * v }
    return Math.min(1, Math.sqrt(sum / this.buf.length) * 5)
  }

  close () {
    this.stream?.getTracks().forEach(t => t.stop())
    this.ctx?.close().catch(() => {})
    this.stream = null; this.ctx = null; this.analyser = null
  }
}

export const mic = new Mic()

const sleep = (ms) => new Promise(r => setTimeout(r, ms))

/**
 * Listen for one spoken command. Resolves with { text, lang } where lang is 'en' | 'hi' | 'hinglish'
 * (null if unknown). `lang` is only a hint for the live captions.
 */
export function listen ({ lang = 'en', onInterim, onStart } = {}) {
  if (!canRecord) {
    const l = listenOnce({ lang, onInterim, onStart })
    return { promise: l.promise.then(text => ({ text, lang: null })), stop: l.stop, abort: l.abort }
  }
  let stopped = false
  let aborted = false
  let web = null
  const promise = (async () => {
    await mic.open()
    const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']
      .find(t => window.MediaRecorder.isTypeSupported?.(t))
    const rec = new MediaRecorder(mic.stream, type ? { mimeType: type } : undefined)
    const chunks = []
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
    const ended = new Promise(r => { rec.onstop = r })

    // Live captions (and backup text) from the browser's own recogniser.
    let webText = ''
    if (Recognition) {
      try {
        web = listenOnce({ lang, onInterim: (x) => { webText = x; onInterim?.(x) } })
        web.promise.then(x => { if (x) webText = x }).catch(() => {})
      } catch { web = null }
    }

    rec.start(250)
    onStart?.()

    // Wait for speech, then for ~1.1 s of quiet after it.
    const t0 = performance.now()
    let floor = 0.02
    let loudRun = 0
    let heard = false
    let lastLoud = t0
    while (!stopped) {
      await sleep(50)
      const now = performance.now()
      const lv = mic.level()
      if (now - t0 < 300) { floor = Math.max(floor, lv); continue } // learn the room noise first
      const loud = lv > Math.max(0.07, floor * 2.2)
      loudRun = loud ? loudRun + 1 : 0
      if (loudRun >= 3) heard = true
      if (loud) lastLoud = now
      if (heard && now - lastLoud > 1100) break
      if (!heard && now - t0 > 8000) break
      if (now - t0 > 25000) break
    }
    rec.stop()
    web?.stop()
    await ended
    if (aborted) return { text: '', lang: null }
    if (!heard && !webText) return { text: '', lang: null }

    const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' })
    const ext = blob.type.includes('ogg') ? 'ogg' : blob.type.includes('mp4') ? 'mp4' : 'webm'
    try {
      const fd = new FormData()
      fd.append('audio', blob, `speech.${ext}`)
      const r = await fetch('/api/stt/listen', { method: 'POST', body: fd })
      if (!r.ok) throw new Error('stt ' + r.status)
      const j = await r.json()
      if (j.text) onInterim?.(j.text)
      return { text: (j.text || '').trim(), lang: j.lang || null }
    } catch {
      const backup = webText || (web ? await Promise.race([web.promise.catch(() => ''), sleep(1500).then(() => '')]) : '')
      return { text: (backup || '').trim(), lang: null }
    }
  })()
  return {
    promise,
    stop: () => { stopped = true },
    abort: () => { aborted = true; stopped = true; web?.abort() }
  }
}

// Quick guess on the device, the same rules as the server: 'hi', 'hinglish' or 'en'.
const HINGLISH = new Set(('hai hain hoon hun kya kyu kyun kaise kab kahan kaun kitna mujhe mera meri mere hamara aap aapka aapki ' +
  'apna apni tum nahi nahin nhi haan ji acha accha theek thik bahut bhi toh aur lekin ko ka ki ke se mein liye wala karo karna karni ' +
  'kar kardo kijiye dijiye chahiye batao bataiye bolo suno sunao chalao bajao kholo bhejo likho dekho dikhao gaya gayi hua hoga raha rahi ' +
  'sakta sakte abhi aaj phir jaldi thoda sab kuch koi gana gaana chitthi shikayat paisa bijli ghar namaste dhanyavad shukriya kripya').split(' '))

export function detectLang (text, fallback = 'en') {
  const t = (text || '').trim()
  if (!t) return fallback
  const dev = (t.match(/[\u0900-\u097F]/g) || []).length
  const lat = (t.match(/[A-Za-z]/g) || []).length
  if (dev && dev >= lat * 0.5) return 'hi'
  const words = t.toLowerCase().match(/[a-z]+/g) || []
  if (!words.length) return fallback
  const hits = words.filter(w => HINGLISH.has(w)).length
  if (hits >= 2 || (hits >= 1 && (words.length <= 3 || hits / words.length >= 0.2))) return 'hinglish'
  if (words.length <= 2 && fallback !== 'en') return fallback
  return 'en'
}

// "Yes / haan / approve" vs "no / nahi / cancel", for spoken approval of a submit.
export function yesOrNo (text) {
  const t = (text || '').toLowerCase().trim().replace(/[.!?,।]/g, '')
  if (t.split(/\s+/).length > 6) return null
  if (/^(yes|yeah|yep|yup|ok|okay|sure|approve|approved|go ahead|do it|confirm|haan|han|ha|ji|ji haan|haan ji|theek hai|thik hai|kar do|kardo|bhej do|bhejo|haan bhej do|chalo|submit|submit karo|submit kar do|हाँ|हां|जी|जी हाँ|ठीक है|कर दो|सबमिट कर दो)(?=\s|$)/.test(t)) return 'yes'
  if (/^(no|nope|cancel|stop|wait|don't|dont|nahi|nahin|mat|ruko|नहीं|मत|रुको)(?=\s|$)/.test(t)) return 'no'
  return null
}
