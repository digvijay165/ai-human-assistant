import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'
import {
  Mic, Video, VideoOff, Volume2, VolumeX, PhoneOff, Phone, Send, Monitor, FolderKanban,
  Loader2, CheckCircle2, AlertTriangle, Siren, FileText, Search, ListChecks, Ear, Keyboard, MessagesSquare
} from 'lucide-react'
import Avatar3D from '../components/Avatar3D'
import LiveScreen from '../components/LiveScreen'
import WorkPanel from '../components/WorkPanel'
import { speaker, listenOnce, canListen, yesOrNo } from '../lib/voice'
import { useLang } from '../lib/lang'

const T = {
  en: {
    greeting: "Hello! I'm Aarav. Tell me what you need, and I'll do it with you on the screen.",
    sorry: 'Sorry, something went wrong. Could you say that again?',
    listening: 'Listening', thinking: 'Working on it', speaking: 'Speaking', ready: 'Your turn', waiting: 'Ready',
    start: 'Start the call', placeholder: 'Or type your message here…',
    onCall: 'On call with Aarav', online: 'Aarav is ready', offline: 'Connecting to Aarav…',
    noVoice: 'Voice needs Chrome or Edge. You can still type.',
    notConnected: 'Aarav is not running on this computer. Double-click start-assistant.bat, then try again.',
    micDenied: 'The microphone is blocked. Allow it from the lock icon next to the address, or type instead.',
    camFail: 'The camera could not be opened.',
    approved: 'You approved it', changes: 'You asked for changes',
    speak: 'Speak', stop: 'Stop', auto: 'Auto listen', camera: 'Camera', sound: 'Sound', end: 'End call',
    screen: 'Live screen', work: 'My work',
    doing: 'What Aarav is doing', doingEmpty: 'Each step Aarav takes will appear here, and he will say it out loud.',
    you: 'You', send: 'Send', orSay: 'Or start with one of these:',
    tapToSpeak: 'Tap to speak', tapToStop: 'Tap when done', interrupt: 'Tap to interrupt',
    typeInstead: 'Type instead', showLog: 'Show conversation', hideLog: 'Hide conversation'
  },
  hi: {
    greeting: 'नमस्ते! मैं Aarav हूँ। बताइए, आपका क्या काम है? मैं स्क्रीन पर आपके साथ करूँगा।',
    sorry: 'माफ़ कीजिए, कुछ गड़बड़ हो गई। क्या आप फिर से बता सकते हैं?',
    listening: 'सुन रहा हूँ', thinking: 'काम हो रहा है', speaking: 'बोल रहा हूँ', ready: 'आप बोलिए', waiting: 'तैयार',
    start: 'कॉल शुरू करें', placeholder: 'या यहाँ लिखिए…',
    onCall: 'Aarav से कॉल चल रही है', online: 'Aarav तैयार है', offline: 'Aarav से जुड़ रहे हैं…',
    noVoice: 'बोलने के लिए Chrome या Edge चाहिए। लिखकर बात कर सकते हैं।',
    notConnected: 'Aarav इस कंप्यूटर पर चालू नहीं है। start-assistant.bat पर डबल-क्लिक करके फिर कोशिश कीजिए।',
    micDenied: 'माइक्रोफ़ोन बंद है। पते के पास ताले के निशान से उसे चालू कीजिए, या लिखकर बात कीजिए।',
    camFail: 'कैमरा नहीं खुल सका।',
    approved: 'आपने मंज़ूरी दी', changes: 'आपने बदलाव माँगे',
    speak: 'बोलिए', stop: 'रोकें', auto: 'अपने-आप सुने', camera: 'कैमरा', sound: 'आवाज़', end: 'कॉल ख़त्म',
    screen: 'लाइव स्क्रीन', work: 'मेरा काम',
    doing: 'Aarav क्या कर रहा है', doingEmpty: 'Aarav का हर क़दम यहाँ दिखेगा, और वह उसे बोलकर भी बताएगा।',
    you: 'आप', send: 'भेजें', orSay: 'या इनमें से किसी से शुरू कीजिए:',
    tapToSpeak: 'बोलने के लिए दबाएँ', tapToStop: 'बोल चुके तो दबाएँ', interrupt: 'बीच में बोलें',
    typeInstead: 'लिखकर बताएँ', showLog: 'पूरी बातचीत देखें', hideLog: 'बातचीत छिपाएँ'
  }
}

const EXAMPLES = [
  { icon: Siren, send: 'Open the demo complaint portal at localhost:8000/demo/complaint, my phone was stolen', en: 'File a complaint (demo)', hi: 'शिकायत दर्ज करें (डेमो)' },
  { icon: FileText, send: 'Write a leave application for 2 days for a family function and save it as a Word file', en: 'Leave application', hi: 'छुट्टी की अर्ज़ी' },
  { icon: Search, send: 'Search the web for how to apply for a PAN card', en: 'PAN card help', hi: 'PAN कार्ड की जानकारी' },
  { icon: ListChecks, send: 'मेरी टू-डू लिस्ट में जोड़ो: शुक्रवार तक बिजली का बिल भरना', en: 'Bill reminder', hi: 'बिल याद दिलाना' }
]

const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export default function CallPage() {
  const { lang, setLang } = useLang()
  const [params, setParams] = useSearchParams()
  const [inCall, setInCall] = useState(false)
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
  const [showTyping, setShowTyping] = useState(false)
  const [showLog, setShowLog] = useState(false)
  const [connected, setConnected] = useState(false)
  const [panelRefresh, setPanelRefresh] = useState(0)
  const [listenCooldown, setListenCooldown] = useState(0)

  const socketRef = useRef(null)
  const convId = useRef(uuidv4())
  const listenerRef = useRef(null)
  const handlerRef = useRef(() => {})
  const camRef = useRef(null)
  const camStream = useRef(null)
  const transcriptRef = useRef(null)
  const langRef = useRef(lang)
  langRef.current = lang
  const t = T[lang]
  const queuedSay = useRef(params.get('say'))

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
  useEffect(() => { const el = transcriptRef.current; if (el) el.scrollTop = el.scrollHeight }, [messages, interim, showLog])

  useEffect(() => {
    if (!inCall) return
    const id = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [inCall])

  const addMsg = (role, text) => setMessages(m => [...m, { id: uuidv4(), role, text }])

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
        addMsg('system', data.error)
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
      addMsg('system', T[langRef.current].notConnected)
      return
    }
    const l = /[ऀ-ॿ]/.test(clean) ? 'hi' : langRef.current
    if (l !== langRef.current) { autoSwitch.current = true; setLang(l) }
    addMsg('user', clean)
    setBusy(true)
    setCaption('')
    ws.send(JSON.stringify({ type: 'work', text: clean, conversation_id: convId.current, lang: l }))
  }, [busy, setLang])

  const confirm = useCallback((approved) => {
    const ws = socketRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN || busy) return
    speaker.stop()
    setPending(null)
    setBusy(true)
    addMsg('system', approved ? T[langRef.current].approved : T[langRef.current].changes)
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
          addMsg('system', T[langRef.current].micDenied)
        } else {
          setListenCooldown(c => c + 1)
        }
      })
      .finally(() => { listenerRef.current = null; setListening(false); setInterim('') })
  }, [handleSpeech])

  const stopListening = () => listenerRef.current?.stop()

  useEffect(() => {
    if (!inCall || !handsFree || busy || speaking || listening || !canListen) return
    const id = setTimeout(startListening, listenCooldown ? 1500 : 350)
    return () => clearTimeout(id)
  }, [inCall, handsFree, busy, speaking, listening, startListening, listenCooldown])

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
    if (queuedSay.current) {
      const say = queuedSay.current
      queuedSay.current = null
      setParams({}, { replace: true })
      setTimeout(() => send(say), 50)
    }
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
      addMsg('system', T[langRef.current].camFail)
    }
  }
  useEffect(() => { if (camOn && camRef.current) camRef.current.srcObject = camStream.current }, [camOn])

  // Language can change from the navbar switch, or automatically when the user writes in Hindi
  const autoSwitch = useRef(false)
  const firstLang = useRef(true)
  useEffect(() => {
    if (firstLang.current) { firstLang.current = false; return }
    listenerRef.current?.abort()
    if (autoSwitch.current) { autoSwitch.current = false; return }
    if (inCall) speaker.say(lang === 'hi' ? 'ठीक है, अब हम हिंदी में बात करेंगे।' : "Okay, let's talk in English.", lang)
  }, [lang]) // eslint-disable-line react-hooks/exhaustive-deps

  const tryExample = (ex) => { if (!inCall) startCall(); setTimeout(() => send(ex.send), 50) }

  const mood = listening ? 'listening' : speaking ? 'speaking' : busy ? 'thinking' : 'neutral'
  const status = !inCall ? t.waiting : listening ? t.listening : busy ? t.thinking : speaking ? t.speaking : t.ready
  const last = messages[messages.length - 1]
  const lastUser = last?.role === 'user' ? last.text : ''
  const notice = last?.role === 'system' && !busy ? last.text : ''
  const talkLabel = listening ? t.tapToStop : busy ? t.thinking : speaking ? t.interrupt : t.tapToSpeak
  const statusTone = listening ? 'bg-alert text-white' : busy ? 'bg-marigold text-ink' : speaking ? 'bg-leaf text-white' : 'bg-white/90 text-ink'

  return (
    <div className="max-w-[1500px] mx-auto px-3 sm:px-6 py-4 lg:py-5">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-5 lg:h-[calc(100dvh-6rem)]">
        {/* ---------------- LEFT: the call ---------------- */}
        <section aria-label={t.onCall} className="flex flex-col gap-3 min-h-0">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <span className={`w-2.5 h-2.5 rounded-full ${inCall ? 'bg-alert animate-pulse' : connected ? 'bg-leaf' : 'bg-ink-faint'}`} aria-hidden="true" />
              {inCall ? t.onCall : connected ? t.online : t.offline}
              {inCall && <span className="tabular-nums text-ink-muted font-normal">{fmtTime(seconds)}</span>}
            </p>
            {messages.length > 0 && (
              <button onClick={() => setShowLog(!showLog)} aria-expanded={showLog}
                className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-full text-ink-muted hover:text-ink hover:bg-paper-deep transition-colors duration-200">
                <MessagesSquare className="w-4 h-4" aria-hidden="true" /> {showLog ? t.hideLog : t.showLog}
              </button>
            )}
          </div>

          {/* Aarav, face to face */}
          <div className="relative rounded-surface overflow-hidden bg-gradient-to-b from-ink-soft to-ink h-[52vh] lg:h-auto lg:flex-1 min-h-[300px] shadow-lift">
            <Avatar3D mood={mood} />

            <span className={`absolute top-3 right-3 px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1.5 ${statusTone}`}>
              {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}{status}
            </span>

            {camOn && (
              <video ref={camRef} autoPlay muted playsInline aria-label={t.camera}
                className="absolute top-3 left-3 w-28 h-20 sm:w-32 sm:h-24 object-cover rounded-xl border-2 border-white/60 shadow-lg -scale-x-100" />
            )}

            {/* Live subtitles: what you said, then what Aarav says */}
            {inCall && (
              <div className="absolute bottom-3 inset-x-3 flex flex-col items-center gap-2" aria-live="polite">
                {(interim || lastUser) && (
                  <p className="max-w-[92%] text-center text-sm sm:text-base px-3 py-1.5 rounded-xl bg-ink/70 text-marigold-tint">
                    <span className="line-clamp-2">{t.you}: {interim || lastUser}</span>
                  </p>
                )}
                {notice ? (
                  <p className="max-w-[95%] text-center text-base px-4 py-2 rounded-xl bg-marigold text-ink font-semibold">{notice}</p>
                ) : caption && !interim ? (
                  <p className="max-w-[95%] text-center text-base leading-snug px-4 py-2 rounded-xl bg-ink/80 text-white"><span className="line-clamp-3">{caption}</span></p>
                ) : null}
              </div>
            )}

          </div>

          {/* Before the call: one clear action below his face, plus things to say */}
          {!inCall && (
            <div className="flex flex-col items-center gap-3 pt-1">
              <button onClick={startCall} disabled={!connected} className="btn-call shadow-lift">
                <Phone className="w-5 h-5" aria-hidden="true" /> {t.start}
              </button>
              {!connected && <p className="text-ink-muted text-sm text-center">{t.offline}</p>}
              {connected && !canListen && <p className="text-marigold-deep text-sm text-center">{t.noVoice}</p>}
              {connected && (
                <div className="text-center">
                  <p className="text-ink-muted text-sm mb-2">{t.orSay}</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {EXAMPLES.map(ex => (
                      <button key={ex.en} onClick={() => tryExample(ex)}
                        className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full bg-white border border-paper-line hover:border-ink/40 text-ink font-medium transition-colors duration-200">
                        <ex.icon className="w-4 h-4 text-leaf" aria-hidden="true" /> {lang === 'hi' ? ex.hi : ex.en}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Talk bar: one big button to speak, small controls around it */}
          {inCall && (
            <div className="flex items-center justify-center gap-3 sm:gap-6">
              <div className="flex gap-2 sm:gap-3">
                <Ctrl label={t.auto} onClick={() => setHandsFree(!handsFree)} disabled={!canListen} pressed={handsFree}
                  tone={handsFree ? 'leaf' : 'quiet'}>
                  <Ear className="w-5 h-5" aria-hidden="true" />
                </Ctrl>
                <Ctrl label={t.camera} onClick={toggleCam} pressed={camOn} tone={camOn ? 'ink' : 'quiet'}>
                  {camOn ? <Video className="w-5 h-5" aria-hidden="true" /> : <VideoOff className="w-5 h-5" aria-hidden="true" />}
                </Ctrl>
              </div>

              <div className="flex flex-col items-center gap-1.5 w-28">
                <button onClick={listening ? stopListening : startListening} disabled={busy || !canListen}
                  aria-label={talkLabel} aria-pressed={listening}
                  className={`relative w-20 h-20 rounded-full flex items-center justify-center text-white shadow-lift transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                    listening ? 'bg-alert' : 'bg-leaf hover:bg-leaf-deep'}`}>
                  {listening && <span className="absolute inset-0 rounded-full bg-alert/40 animate-ping" aria-hidden="true" />}
                  {busy ? <Loader2 className="w-8 h-8 animate-spin relative" aria-hidden="true" /> : <Mic className="w-8 h-8 relative" aria-hidden="true" />}
                </button>
                <span className="text-sm font-semibold text-ink text-center leading-tight" aria-hidden="true">{talkLabel}</span>
              </div>

              <div className="flex gap-2 sm:gap-3">
                <Ctrl label={t.sound} onClick={() => setMuted(!muted)} pressed={!muted} tone={muted ? 'quiet' : 'ink'}>
                  {muted ? <VolumeX className="w-5 h-5" aria-hidden="true" /> : <Volume2 className="w-5 h-5" aria-hidden="true" />}
                </Ctrl>
                <Ctrl label={t.end} onClick={endCall} tone="alert">
                  <PhoneOff className="w-5 h-5" aria-hidden="true" />
                </Ctrl>
              </div>
            </div>
          )}

          {/* Typing is a fallback, not the main way to talk */}
          {(showTyping || !canListen) ? (
            <form onSubmit={(e) => { e.preventDefault(); if (!typed.trim()) return; if (!inCall) startCall(); handleSpeech(typed); setTyped('') }}
              className="flex items-center gap-2">
              <label htmlFor="typed" className="sr-only">{t.placeholder}</label>
              <input id="typed" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t.placeholder} disabled={busy}
                autoComplete="off" className="field !py-2.5" />
              <button type="submit" disabled={!typed.trim() || busy} aria-label={t.send} className="btn-ink !rounded-field !px-4 min-h-[46px]">
                <Send className="w-5 h-5" aria-hidden="true" />
              </button>
            </form>
          ) : (
            <button onClick={() => setShowTyping(true)}
              className="self-center inline-flex items-center gap-2 min-h-[40px] px-3 rounded-full text-ink-muted hover:text-ink underline underline-offset-4">
              <Keyboard className="w-4 h-4" aria-hidden="true" /> {t.typeInstead}
            </button>
          )}

          {/* Full conversation, only when asked for */}
          {showLog && messages.length > 0 && (
            <div ref={transcriptRef} className="max-h-60 lg:max-h-48 overflow-y-auto surface p-4 space-y-2">
              {messages.map(m => (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : m.role === 'system' ? 'justify-center' : 'justify-start'}`}>
                  <div className={`max-w-[85%] px-4 py-2 whitespace-pre-wrap ${
                    m.role === 'user' ? 'bg-ink text-white rounded-2xl rounded-br-sm'
                      : m.role === 'system' ? 'bg-marigold-tint text-ink text-sm rounded-xl'
                      : 'bg-paper text-ink rounded-2xl rounded-bl-sm'}`}>
                    {m.text}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ---------------- RIGHT: live working screen ---------------- */}
        <section aria-label={t.screen} className="flex flex-col gap-3 min-h-0">
          <div className="flex items-center justify-between gap-2">
            <div role="tablist" className="inline-flex bg-paper-deep rounded-full p-1 gap-1">
              {[['screen', t.screen, Monitor], ['work', t.work, FolderKanban]].map(([key, label, Icon]) => (
                <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full font-semibold transition-colors duration-200 ${
                    tab === key ? 'bg-white text-ink shadow-sm' : 'text-ink-muted hover:text-ink'}`}>
                  <Icon className="w-4 h-4" aria-hidden="true" /> {label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[62vh] lg:h-auto lg:flex-[4] min-h-0">
            {tab === 'screen' ? (
              <LiveScreen busy={busy} step={currentStep} pending={pending} refreshKey={panelRefresh}
                onApprove={() => confirm(true)} onReject={() => confirm(false)} />
            ) : (
              <WorkPanel refreshKey={panelRefresh} onAsk={(x) => { if (!inCall) startCall(); send(x) }}
                onUploaded={(name) => { if (!inCall) startCall(); send(`I uploaded ${name}. Summarise it and tell me the key points.`) }} />
            )}
          </div>

          {/* Step-by-step activity */}
          <div className="lg:flex-1 min-h-[120px] max-h-52 lg:max-h-none overflow-y-auto surface px-5 py-4">
            <h2 className="font-display font-bold text-lg mb-2">{t.doing}</h2>
            {steps.length === 0 ? (
              <p className="text-ink-muted">{t.doingEmpty}</p>
            ) : (
              <ol>
                {steps.map((s, i) => (
                  <li key={s.id} className="relative flex items-start gap-3 pb-3 last:pb-0">
                    {i < steps.length - 1 && <span className="absolute left-[11px] top-7 bottom-0 w-px bg-paper-line" aria-hidden="true" />}
                    <span className="w-6 h-6 shrink-0 flex items-center justify-center bg-white">
                      {s.done
                        ? (s.error ? <AlertTriangle className="w-5 h-5 text-marigold-deep" aria-hidden="true" />
                          : <CheckCircle2 className="w-5 h-5 text-leaf" aria-hidden="true" />)
                        : <Loader2 className="w-5 h-5 text-ink-muted animate-spin" aria-hidden="true" />}
                    </span>
                    <span className={`pt-0.5 ${s.done ? 'text-ink-soft' : 'text-ink font-semibold'}`}>
                      {s.text}
                      {s.error && <span className="block text-sm text-alert">{s.error}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

const TONES = {
  ink: 'bg-ink text-white hover:bg-ink-soft',
  leaf: 'bg-leaf text-white hover:bg-leaf-deep',
  alert: 'bg-alert text-white hover:brightness-110',
  quiet: 'bg-white text-ink border border-paper-line hover:border-ink/40'
}

function Ctrl({ children, label, onClick, disabled, tone = 'quiet', pressed, wide }) {
  return (
    <div className="flex flex-col items-center gap-1 w-16">
      <button onClick={onClick} disabled={disabled} aria-pressed={pressed} aria-label={label}
        className={`${wide ? 'w-16' : 'w-12'} h-12 rounded-full flex items-center justify-center transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${TONES[tone]}`}>
        {children}
      </button>
      <span className="text-xs sm:text-sm text-ink-muted text-center leading-tight" aria-hidden="true">{label}</span>
    </div>
  )
}
