import React, { useCallback, useEffect, useRef, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import {
  Mic, MicOff, Video, VideoOff, Volume2, VolumeX, PhoneOff, Phone,
  Send, Monitor, FolderKanban, Languages, Loader2, CheckCircle2, Circle
} from 'lucide-react'
import Avatar3D from '../components/Avatar3D'
import LiveScreen from '../components/LiveScreen'
import WorkPanel from '../components/WorkPanel'
import { speaker, listenOnce, canListen, yesOrNo } from '../lib/voice'

const AI_NAME = 'Aarav'

const T = {
  en: {
    greeting: `Hello! I'm ${AI_NAME}, your AI assistant. Tell me what you need, and I'll do it with you on the screen.`,
    sorry: 'Sorry, something went wrong. Could you say that again?',
    listening: 'Listening…', thinking: 'Working on it…', speaking: 'Speaking', ready: 'Your turn',
    start: 'Start video call', placeholder: 'Or type here…'
  },
  hi: {
    greeting: `नमस्ते! मैं ${AI_NAME} हूँ, आपका AI सहायक। बताइए, मैं आपकी क्या मदद करूँ? मैं स्क्रीन पर आपके साथ काम करूँगा।`,
    sorry: 'माफ़ कीजिए, कुछ गड़बड़ हो गई। क्या आप फिर से बता सकते हैं?',
    listening: 'सुन रहा हूँ…', thinking: 'काम हो रहा है…', speaking: 'बोल रहा हूँ', ready: 'आप बोलिए',
    start: 'वीडियो कॉल शुरू करें', placeholder: 'या यहाँ लिखें…'
  }
}

const EXAMPLES = [
  { en: 'Open the demo complaint portal at localhost:8000/demo/complaint, my phone was stolen', label: '🚔 File a complaint (demo)' },
  { en: 'Write a leave application for 2 days for a family function and save it as a Word file', label: '📄 Leave application' },
  { en: 'Search the web for how to apply for a PAN card', label: '🔎 Research' },
  { en: 'मेरी टू-डू लिस्ट में जोड़ो: शुक्रवार तक बिजली का बिल भरना', label: '✅ हिंदी में काम' }
]

const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export default function CallPage() {
  const [inCall, setInCall] = useState(false)
  const [lang, setLang] = useState('en')
  const [handsFree, setHandsFree] = useState(true)
  const [muted, setMuted] = useState(false)
  const [camOn, setCamOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [caption, setCaption] = useState('')
  const [messages, setMessages] = useState([])
  const [steps, setSteps] = useState([])
  const [currentStep, setCurrentStep] = useState('')
  const [pending, setPending] = useState(null)
  const [tab, setTab] = useState('screen')
  const [seconds, setSeconds] = useState(0)
  const [typed, setTyped] = useState('')
  const [connected, setConnected] = useState(false)
  const [panelRefresh, setPanelRefresh] = useState(0)
  const [listenCooldown, setListenCooldown] = useState(0)

  const socketRef = useRef(null)
  const convId = useRef(uuidv4())
  const listenerRef = useRef(null)
  const handlerRef = useRef(() => {})
  const camRef = useRef(null)
  const camStream = useRef(null)
  const transcriptEnd = useRef(null)
  const langRef = useRef(lang)
  langRef.current = lang
  const t = T[lang]

  // ---------- socket
  useEffect(() => {
    let closed = false
    let ws
    const connect = () => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      ws = new WebSocket(`${proto}//${window.location.host}/ws/${uuidv4()}`)
      socketRef.current = ws
      ws.onopen = () => setConnected(true)
      ws.onclose = () => { setConnected(false); if (!closed) setTimeout(connect, 1500) }
      ws.onmessage = (e) => handlerRef.current(JSON.parse(e.data))
    }
    connect()
    return () => { closed = true; ws?.close() }
  }, [])

  useEffect(() => speaker.onChange((b) => setSpeaking(b)), [])
  useEffect(() => { speaker.muted = muted; if (muted) speaker.stop() }, [muted])
  useEffect(() => { const el = transcriptEnd.current?.parentElement; if (el) el.scrollTop = el.scrollHeight }, [messages, interim])

  // call timer
  useEffect(() => {
    if (!inCall) return
    const id = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [inCall])

  const addMsg = (role, text) => setMessages(m => [...m, { id: uuidv4(), role, text, ts: new Date() }])

  const syncPending = useCallback(async () => {
    try {
      const st = await fetch('/api/browser/state').then(r => r.json())
      setPending(st.pending || null)
      if (st.open) setTab('screen')
    } catch {}
  }, [])

  // ---------- server events
  handlerRef.current = (data) => {
    switch (data.type) {
      case 'step': {
        const text = data.say || data.tool.replace(/_/g, ' ')
        setCurrentStep(text)
        setSteps(s => [...s.slice(-30), { id: uuidv4(), text, done: false }])
        if (data.tool?.startsWith('browser') || data.tool === 'open_website' || data.tool === 'web_search') setTab('screen')
        if (data.say) speaker.say(data.say, langRef.current)
        break
      }
      case 'step_done':
        setSteps(s => s.map((x, i) => (i === s.length - 1 ? { ...x, done: true, error: data.result?.error } : x)))
        setPanelRefresh(n => n + 1)
        break
      case 'ai_response':
        setBusy(false)
        setCurrentStep('')
        addMsg('ai', data.response)
        setCaption(data.response)
        speaker.say(data.response, langRef.current)
        if (data.needs_permission) setPending(data.needs_permission)
        else syncPending()
        setPanelRefresh(n => n + 1)
        break
      case 'error':
        setBusy(false)
        setCurrentStep('')
        addMsg('system', `⚠️ ${data.error}`)
        speaker.say(T[langRef.current].sorry, langRef.current)
        break
      default:
    }
  }

  // ---------- talking to the AI
  const send = useCallback((text) => {
    const clean = (text || '').trim()
    const ws = socketRef.current
    if (!clean || busy) return
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      addMsg('system', '⚠️ Not connected to the assistant server. Is the backend running?')
      return
    }
    // Auto-switch to Hindi if the user speaks/writes Devanagari
    const l = /[ऀ-ॿ]/.test(clean) ? 'hi' : langRef.current
    if (l !== langRef.current) setLang(l)
    addMsg('user', clean)
    setBusy(true)
    setCaption('')
    ws.send(JSON.stringify({ type: 'work', text: clean, conversation_id: convId.current, lang: l }))
  }, [busy])

  const confirm = useCallback((approved) => {
    const ws = socketRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN || busy) return
    speaker.stop()
    setPending(null)
    setBusy(true)
    addMsg('system', approved ? '✅ You approved the submission' : '✋ You asked for changes')
    ws.send(JSON.stringify({ type: 'confirm', approved, conversation_id: convId.current, lang: langRef.current }))
  }, [busy])

  const handleSpeech = useCallback((text) => {
    if (pending) {
      const yn = yesOrNo(text)
      if (yn) { addMsg('user', text); confirm(yn === 'yes'); return }
    }
    send(text)
  }, [pending, confirm, send])

  // ---------- listening
  const startListening = useCallback(() => {
    if (!canListen || listenerRef.current) return
    speaker.stop()
    setListening(true)
    setInterim('')
    const l = listenOnce({ lang: langRef.current, onInterim: setInterim })
    listenerRef.current = l
    l.promise
      .then((text) => { if (text) handleSpeech(text) })
      .catch((err) => {
        if (err.message === 'not-allowed' || err.message === 'service-not-allowed') {
          setHandsFree(false)
          addMsg('system', '⚠️ Microphone permission was denied. Allow the mic in the browser, or type instead.')
        } else {
          setListenCooldown(c => c + 1) // brief pause before retrying
        }
      })
      .finally(() => { listenerRef.current = null; setListening(false); setInterim('') })
  }, [handleSpeech])

  const stopListening = () => listenerRef.current?.stop()

  // Hands-free: listen again whenever the AI is idle and quiet
  useEffect(() => {
    if (!inCall || !handsFree || busy || speaking || listening || !canListen) return
    const id = setTimeout(startListening, listenCooldown ? 1500 : 350)
    return () => clearTimeout(id)
  }, [inCall, handsFree, busy, speaking, listening, startListening, listenCooldown])

  // While the AI talks or works, don't listen (avoids hearing itself)
  useEffect(() => { if ((busy || speaking) && listenerRef.current) listenerRef.current.abort() }, [busy, speaking])

  // ---------- call controls
  const startCall = () => {
    speaker.unlock()
    speaker.muted = muted
    setInCall(true)
    setSeconds(0)
    setCaption(t.greeting)
    addMsg('ai', t.greeting)
    speaker.say(t.greeting, lang)
  }

  const endCall = () => {
    speaker.stop()
    listenerRef.current?.abort()
    camStream.current?.getTracks().forEach(tr => tr.stop())
    camStream.current = null
    setCamOn(false)
    setInCall(false)
    setPending(null)
    fetch(`/api/work/conversation/${convId.current}`, { method: 'DELETE' }).catch(() => {})
    convId.current = uuidv4()
    setMessages([])
    setSteps([])
    setCaption('')
  }

  const toggleCam = async () => {
    if (camOn) {
      camStream.current?.getTracks().forEach(tr => tr.stop())
      camStream.current = null
      setCamOn(false)
      return
    }
    try {
      camStream.current = await navigator.mediaDevices.getUserMedia({ video: true })
      setCamOn(true)
    } catch {
      addMsg('system', '⚠️ Could not access the camera.')
    }
  }
  useEffect(() => { if (camOn && camRef.current) camRef.current.srcObject = camStream.current }, [camOn])

  const switchLang = () => {
    const next = lang === 'en' ? 'hi' : 'en'
    setLang(next)
    listenerRef.current?.abort()
    if (inCall) speaker.say(next === 'hi' ? 'ठीक है, अब हम हिंदी में बात करेंगे।' : "Okay, let's talk in English.", next)
  }

  const mood = listening ? 'listening' : speaking ? 'speaking' : busy ? 'thinking' : 'neutral'
  const status = listening ? t.listening : busy ? t.thinking : speaking ? t.speaking : t.ready

  return (
    <div className="min-h-screen bg-gradient-dark pt-16">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:h-[calc(100vh-6rem)]">
          {/* ---------------- LEFT: video call ---------------- */}
          <div className="lg:col-span-2 flex flex-col gap-3 min-h-0">
            {/* Call header */}
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2 text-gray-200">
                <span className={`w-2.5 h-2.5 rounded-full ${inCall ? 'bg-red-500 animate-pulse' : connected ? 'bg-green-500' : 'bg-gray-500'}`} />
                {inCall ? <>Live call with <b>{AI_NAME}</b> · {fmtTime(seconds)}</> : connected ? 'Assistant online' : 'Connecting…'}
              </div>
              <button onClick={switchLang} className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-gray-200">
                <Languages className="w-4 h-4" /> {lang === 'en' ? 'English' : 'हिंदी'}
              </button>
            </div>

            {/* Avatar tile */}
            <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 border border-white/10 h-[46vh] lg:h-auto lg:flex-[3] min-h-[280px]">
              <Avatar3D mood={mood} />

              <div className="absolute top-3 left-3 bg-black/50 backdrop-blur px-3 py-1 rounded-lg text-sm text-white">
                {AI_NAME} · AI Assistant
              </div>
              <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 ${
                listening ? 'bg-rose-500/80 text-white' : busy ? 'bg-amber-500/80 text-black' : speaking ? 'bg-emerald-500/80 text-white' : 'bg-black/50 text-gray-200'}`}>
                {busy && <Loader2 className="w-3 h-3 animate-spin" />}{inCall ? status : 'Ready'}
              </div>

              {/* User camera picture-in-picture */}
              {camOn && (
                <video ref={camRef} autoPlay muted playsInline
                  className="absolute bottom-20 right-3 w-32 h-24 object-cover rounded-lg border-2 border-white/30 shadow-lg -scale-x-100" />
              )}

              {/* Captions */}
              {inCall && (interim || caption) && (
                <div className="absolute bottom-3 inset-x-3">
                  <p className={`mx-auto max-w-[95%] text-center text-[15px] leading-snug px-3 py-2 rounded-lg bg-black/70 ${interim ? 'text-sky-200 italic' : 'text-white'} line-clamp-3`}>
                    {interim ? `You: ${interim}` : caption}
                  </p>
                </div>
              )}

              {!inCall && (
                <div className="absolute inset-0 flex flex-col items-center justify-end pb-8 bg-gradient-to-t from-black/70 to-transparent">
                  <button onClick={startCall} disabled={!connected}
                    className="flex items-center gap-2 px-7 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium shadow-xl">
                    <Phone className="w-5 h-5" /> {t.start}
                  </button>
                  {!canListen && <p className="text-amber-300 text-xs mt-3">Voice input needs Chrome or Edge; typing still works.</p>}
                </div>
              )}
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-3">
              <CtrlButton active={listening} onClick={listening ? stopListening : startListening} disabled={!inCall || busy}
                title={listening ? 'Stop listening' : 'Speak now'} danger={listening}>
                {listening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5 opacity-70" />}
              </CtrlButton>
              <button onClick={() => setHandsFree(!handsFree)} disabled={!inCall}
                className={`px-3 h-11 rounded-full text-xs font-medium transition ${handsFree ? 'bg-sky-600 text-white' : 'bg-white/10 text-gray-300'} disabled:opacity-40`}
                title="Hands-free: listens automatically after the AI speaks">
                Hands-free {handsFree ? 'ON' : 'OFF'}
              </button>
              <CtrlButton onClick={toggleCam} active={camOn} title="Your camera">
                {camOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
              </CtrlButton>
              <CtrlButton onClick={() => setMuted(!muted)} active={!muted} title={muted ? 'Unmute AI voice' : 'Mute AI voice'}>
                {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </CtrlButton>
              {inCall && (
                <button onClick={endCall} title="End call" className="w-14 h-11 rounded-full bg-red-600 hover:bg-red-500 flex items-center justify-center text-white">
                  <PhoneOff className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Transcript */}
            <div className="flex-[2] min-h-[180px] flex flex-col bg-black/30 border border-white/10 rounded-xl overflow-hidden">
              <div className="flex-1 overflow-y-auto p-3 space-y-2 text-sm">
                {messages.length === 0 && (
                  <div className="text-gray-400 text-center py-3">
                    <p className="mb-2">Start the call and just speak. Try:</p>
                    <div className="flex flex-wrap gap-2 justify-center">
                      {EXAMPLES.map(ex => (
                        <button key={ex.label} onClick={() => { if (!inCall) startCall(); setTimeout(() => send(ex.en), 50) }}
                          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-200 text-xs">{ex.label}</button>
                      ))}
                    </div>
                  </div>
                )}
                {messages.map(m => (
                  <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : m.role === 'system' ? 'justify-center' : 'justify-start'}`}>
                    <div className={`max-w-[85%] px-3 py-2 rounded-xl whitespace-pre-wrap ${
                      m.role === 'user' ? 'bg-blue-600/40 text-white' : m.role === 'system' ? 'bg-white/5 text-gray-300 text-xs' : 'bg-white/10 text-gray-100'}`}>
                      {m.text}
                    </div>
                  </div>
                ))}
                <div ref={transcriptEnd} />
              </div>
              <form onSubmit={(e) => { e.preventDefault(); if (!inCall) startCall(); handleSpeech(typed); setTyped('') }}
                className="flex items-center gap-2 p-2 border-t border-white/10">
                <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t.placeholder} disabled={busy}
                  className="flex-1 bg-white/5 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:ring-1 focus:ring-blue-500" />
                <button type="submit" disabled={!typed.trim() || busy} className="p-2 rounded-lg bg-blue-600 disabled:bg-white/10 text-white">
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>
            </div>
          </div>

          {/* ---------------- RIGHT: live working screen ---------------- */}
          <div className="lg:col-span-3 flex flex-col gap-3 min-h-0">
            <div className="flex items-center gap-1">
              {[['screen', 'Live Screen', Monitor], ['work', 'My Work', FolderKanban]].map(([key, label, Icon]) => (
                <button key={key} onClick={() => setTab(key)}
                  className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm ${tab === key ? 'bg-white/15 text-white' : 'text-gray-400 hover:text-white'}`}>
                  <Icon className="w-4 h-4" /> {label}
                </button>
              ))}
            </div>

            <div className="h-[60vh] lg:h-auto lg:flex-[4] min-h-0">
              {tab === 'screen' ? (
                <LiveScreen busy={busy} step={currentStep} pending={pending} refreshKey={panelRefresh}
                  onApprove={() => confirm(true)} onReject={() => confirm(false)} />
              ) : (
                <WorkPanel refreshKey={panelRefresh} onAsk={(x) => { if (!inCall) startCall(); send(x) }}
                  onUploaded={(name) => { if (!inCall) startCall(); send(`I uploaded ${name}. Summarise it and tell me the key points.`) }} />
              )}
            </div>

            {/* Step-by-step activity */}
            <div className="lg:flex-1 min-h-[110px] max-h-48 lg:max-h-none overflow-y-auto bg-black/30 border border-white/10 rounded-xl p-3">
              <p className="text-xs uppercase tracking-wide text-gray-400 mb-2">What the AI is doing</p>
              {steps.length === 0 ? (
                <p className="text-sm text-gray-500">Every action will be listed here and explained by voice.</p>
              ) : (
                <ul className="space-y-1">
                  {steps.map(s => (
                    <li key={s.id} className="flex items-center gap-2 text-sm">
                      {s.done ? (s.error ? <span className="text-amber-400">⚠</span> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />)
                        : <Circle className="w-4 h-4 text-amber-300 animate-pulse" />}
                      <span className={s.done ? 'text-gray-300' : 'text-white'}>{s.text}</span>
                      {s.error && <span className="text-xs text-amber-300 truncate">— {s.error}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function CtrlButton({ children, onClick, active, disabled, title, danger }) {
  return (
    <button onClick={onClick} disabled={disabled} title={title}
      className={`w-11 h-11 rounded-full flex items-center justify-center transition disabled:opacity-40 ${
        danger ? 'bg-rose-600 text-white ring-4 ring-rose-500/30' : active ? 'bg-white/20 text-white' : 'bg-white/10 text-gray-300 hover:bg-white/20'}`}>
      {children}
    </button>
  )
}
