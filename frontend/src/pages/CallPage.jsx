import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'
import {
  Mic, Video, VideoOff, Volume2, VolumeX, PhoneOff, Send, Monitor, FolderKanban,
  Loader2, CheckCircle2, AlertTriangle, Ear, MessagesSquare, ScanLine
} from 'lucide-react'
import DotOrb from '../components/DotOrb'
import ScanDocument from '../components/ScanDocument'
import TaskTile from '../components/TaskTile'
import { TASKS } from '../lib/tasks'
import LiveScreen from '../components/LiveScreen'
import WorkPanel from '../components/WorkPanel'
import { speaker, listen, mic, canListen, yesOrNo, detectLang } from '../lib/voice'
import { useLang } from '../lib/lang'
import { media, parseMediaCommand, mediaSaid } from '../lib/media'

const T = {
  en: {
    greeting: "Hello! I'm your AI Assistant. Say or type what you want done, and I'll do it.",
    sorry: 'Sorry, something went wrong. Could you say that again?',
    listening: 'Listening', thinking: 'Working on it', speaking: 'Speaking', ready: 'Your turn', waiting: 'Ready',
    start: 'Start talking', placeholder: 'Type a command…',
    onCall: 'On call', online: 'The AI Assistant is ready', offline: 'Connecting to the AI Assistant…',
    noVoice: 'Voice needs Chrome or Edge. You can still type.',
    notConnected: 'The AI Assistant is not running on this computer. Double-click start-assistant.bat, then try again.',
    micDenied: 'The microphone is blocked. Allow it from the lock icon next to the address, or type instead.',
    camFail: 'The camera could not be opened.',
    approved: 'You approved it', changes: 'You asked for changes',
    speak: 'Speak', stop: 'Stop', auto: 'Auto listen', camera: 'Camera', sound: 'Sound', end: 'End call',
    screen: 'Live screen', work: 'My work',
    doing: 'What the AI Assistant is doing', doingEmpty: 'Each step the AI Assistant takes will appear here, and you will hear it out loud.',
    you: 'You', send: 'Send', endConfirm: 'End the call? The conversation on screen will be cleared.', pickOne: 'Pick one, or say it', orSay: 'Or tap the job you need:',
    tapToSpeak: 'Tap to speak', tapToStop: 'Tap when done', interrupt: 'Tap to interrupt',
    showLog: 'Show conversation', hideLog: 'Hide conversation',
    scan: 'Scan a card or bill to fill forms', scanShort: 'Scan card',
    usedScan: (d) => `Use the details from my ${d}`
  },
  hi: {
    greeting: 'नमस्ते! मैं आपका AI सहायक हूँ। बोलकर या लिखकर बताइए क्या करना है, मैं कर दूँगा।',
    sorry: 'माफ़ कीजिए, कुछ गड़बड़ हो गई। क्या आप फिर से बता सकते हैं?',
    listening: 'सुन रहा हूँ', thinking: 'काम हो रहा है', speaking: 'बोल रहा हूँ', ready: 'आप बोलिए', waiting: 'तैयार',
    start: 'बात शुरू करें', placeholder: 'अपना काम लिखिए…',
    onCall: 'कॉल चल रही है', online: 'AI सहायक तैयार है', offline: 'AI सहायक से जुड़ रहे हैं…',
    noVoice: 'बोलने के लिए Chrome या Edge चाहिए। लिखकर बात कर सकते हैं।',
    notConnected: 'AI सहायक इस कंप्यूटर पर चालू नहीं है। start-assistant.bat पर डबल-क्लिक करके फिर कोशिश कीजिए।',
    micDenied: 'माइक्रोफ़ोन बंद है। पते के पास ताले के निशान से उसे चालू कीजिए, या लिखकर बात कीजिए।',
    camFail: 'कैमरा नहीं खुल सका।',
    approved: 'आपने मंज़ूरी दी', changes: 'आपने बदलाव माँगे',
    speak: 'बोलिए', stop: 'रोकें', auto: 'अपने-आप सुने', camera: 'कैमरा', sound: 'आवाज़', end: 'कॉल ख़त्म',
    screen: 'लाइव स्क्रीन', work: 'मेरा काम',
    doing: 'AI सहायक क्या कर रहा है', doingEmpty: 'AI सहायक का हर क़दम यहाँ दिखेगा, और वह उसे बोलकर भी बताएगा।',
    you: 'आप', send: 'भेजें', endConfirm: 'कॉल ख़त्म करें? स्क्रीन पर की बातचीत मिट जाएगी।', pickOne: 'एक चुनिए, या बोलकर बताइए', orSay: 'या अपना काम चुनिए:',
    tapToSpeak: 'बोलने के लिए दबाएँ', tapToStop: 'बोल चुके तो दबाएँ', interrupt: 'बीच में बोलें',
    showLog: 'पूरी बातचीत देखें', hideLog: 'बातचीत छिपाएँ',
    scan: 'फ़ॉर्म भरने के लिए कार्ड या बिल स्कैन करें', scanShort: 'कार्ड स्कैन',
    usedScan: (d) => `मेरे ${d} की जानकारी इस्तेमाल करो`
  }
}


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
  const [choices, setChoices] = useState(null)
  const [micBlocked, setMicBlocked] = useState(false)
  const [tab, setTab] = useState('screen')
  const [seconds, setSeconds] = useState(0)
  const [typed, setTyped] = useState('')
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
  // How the user is actually talking: 'en', 'hi' or 'hinglish' (the site itself is only English or Hindi).
  const talkRef = useRef(lang)
  const t = T[lang]
  const queuedSay = useRef(params.get('say'))
  const readingRef = useRef(false)
  const [scanOpen, setScanOpen] = useState(false)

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
  useEffect(() => () => mic.close(), []) // let go of the microphone when leaving the page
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
        if (data.tool?.startsWith('browser') || ['open_website', 'web_search', 'play_on_youtube', 'explain_page'].includes(data.tool) ||
          (data.tool === 'read_aloud' && /^(page|screen)?$/i.test(data.args?.source || ''))) setTab('screen')
        if (data.tool === 'scan_document') setScanOpen(true)
        if (data.tool === 'control_media') media.run(data.args?.action, data.args?.value)
        else if (data.say) speaker.say(data.say, langRef.current)
        break
      }
      case 'step_done':
        setSteps(s => s.map((x, i) => (i === s.length - 1 ? { ...x, done: true, error: data.result?.error } : x)))
        // Read the page or document out loud, word for word, in its own language.
        if (data.tool === 'read_aloud' && data.result?.read_aloud_text) {
          const text = data.result.read_aloud_text
          readingRef.current = true
          speaker.say(text, detectLang(text, 'en') === 'hi' ? 'hi' : 'en')
        }
        setPanelRefresh(n => n + 1)
        break
      case 'ai_response':
        setBusy(false)
        setCurrentStep('')
        if (data.lang) {
          talkRef.current = data.lang
          const site = data.lang === 'hi' ? 'hi' : data.lang === 'en' ? 'en' : langRef.current
          if (site !== langRef.current) { autoSwitch.current = true; setLang(site) }
        }
        addMsg('ai', data.response)
        setCaption(data.response)
        // While reading something aloud, don't talk over it with "Reading it now".
        if (!readingRef.current) speaker.say(data.response, data.lang || talkRef.current)
        readingRef.current = false
        setChoices(data.choices?.length ? data.choices : null)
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
  // `shown` is what the conversation log shows, when the text sent to the assistant is long or technical.
  const send = useCallback((text, heardLang, shown) => {
    const clean = (text || '').trim()
    const ws = socketRef.current
    if (!clean || busy) return
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      addMsg('system', T[langRef.current].notConnected)
      return
    }
    const l = heardLang || detectLang(clean, talkRef.current)
    talkRef.current = l
    if (l === 'hi' && langRef.current !== 'hi') { autoSwitch.current = true; setLang('hi') }
    addMsg('user', shown || clean)
    setChoices(null)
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

  const handleSpeech = useCallback((text, heardLang) => {
    if (pending) {
      const yn = yesOrNo(text)
      if (yn) { addMsg('user', text); confirm(yn === 'yes'); return }
    }
    // "Volume up", "pause", "aage karo": done straight away on the player, no waiting.
    if (media.active) {
      const cmd = parseMediaCommand(text)
      if (cmd && media.run(cmd.action, cmd.value)) {
        addMsg('user', text)
        addMsg('ai', mediaSaid(cmd.action, cmd.value, heardLang || detectLang(text, talkRef.current)))
        return
      }
    }
    send(text, heardLang)
  }, [pending, confirm, send])

  // The user checked the details read from their card or bill: hand them to the assistant to fill the form.
  const applyScan = useCallback(({ docName, docNameShown, fields }) => {
    const lines = Object.entries(fields).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join('; ')
    send(`(System: the user scanned their ${docName} and checked these details: ${lines}. Follow rule 9.)`,
      talkRef.current, T[langRef.current].usedScan(docNameShown))
  }, [send])

  // Turn the song down while the user is talking or the assistant is speaking.
  useEffect(() => { media.duck(listening || speaking) }, [listening, speaking])

  // ---------- listening
  const startListening = useCallback(() => {
    if (!canListen || listenerRef.current) return
    speaker.stop()
    setListening(true)
    setInterim('')
    const l = listen({ lang: talkRef.current, onInterim: setInterim })
    listenerRef.current = l
    l.promise
      .then(({ text, lang: heard }) => { setMicBlocked(false); if (text) handleSpeech(text, heard) })
      .catch((err) => {
        if (err.message === 'not-allowed' || err.message === 'service-not-allowed') {
          setHandsFree(false)
          setMicBlocked(true)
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
    mic.close()
    camStream.current?.getTracks().forEach(tr => tr.stop())
    camStream.current = null
    setCamOn(false)
    setInCall(false)
    setPending(null)
    fetch(`/api/work/conversation/${convId.current}`, { method: 'DELETE' }).catch(() => {})
    convId.current = uuidv4()
    setMessages([])
    setSteps([])
    setChoices(null)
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
    talkRef.current = lang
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
          <div className="flex items-center justify-between gap-3 min-h-[48px]">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <span className={`w-2.5 h-2.5 rounded-full ${inCall ? 'bg-alert animate-pulse' : connected ? 'bg-leaf' : 'bg-ink-faint'}`} aria-hidden="true" />
              {inCall ? t.onCall : connected ? t.online : t.offline}
              {inCall && <span className="tabular-nums text-ink-muted font-normal">{fmtTime(seconds)}</span>}
            </p>
            <div className="flex items-center gap-2">
              {messages.length > 0 && (
                <button onClick={() => setShowLog(!showLog)} aria-expanded={showLog} aria-label={showLog ? t.hideLog : t.showLog}
                  className="inline-flex items-center gap-2 min-h-[44px] px-3 rounded-full text-ink-muted hover:text-ink hover:bg-paper-deep transition-colors duration-200">
                  <MessagesSquare className="w-5 h-5" aria-hidden="true" /> <span className="hidden xl:inline whitespace-nowrap">{showLog ? t.hideLog : t.showLog}</span>
                </button>
              )}
              {inCall && (
                <button onClick={() => { if (messages.length < 3 || window.confirm(t.endConfirm)) endCall() }} className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full bg-alert text-white font-semibold whitespace-nowrap hover:brightness-110 transition">
                  <PhoneOff className="w-5 h-5" aria-hidden="true" /> {t.end}
                </button>
              )}
            </div>
          </div>

          {/* The AI Assistant: a dotted orb that listens, thinks and speaks */}
          <div className={`stage relative rounded-surface overflow-hidden shadow-lift min-h-[300px] ${inCall ? 'h-[46vh] lg:h-auto lg:flex-1 lg:min-h-[260px]' : 'h-[38vh] lg:h-auto lg:flex-1'}`}>
            <div className="absolute inset-0"><DotOrb mood={mood} label={status} centerY={inCall ? 0.36 : 0.36} size={inCall ? 0.72 : 0.9} /></div>

            <span className={`absolute top-3 right-3 px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1.5 ${statusTone}`}>
              {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}{status}
            </span>

            {/* Small settings live on the stage, out of the way */}
            {inCall && (
              <div className="absolute top-3 left-3 flex flex-col gap-2">
                <StageToggle on={!muted} onClick={() => setMuted(!muted)} label={t.sound}
                  icon={muted ? VolumeX : Volume2} />
                <StageToggle on={handsFree} onClick={() => setHandsFree(!handsFree)} label={t.auto} icon={Ear} disabled={!canListen} />
                <StageToggle on={camOn} onClick={toggleCam} label={t.camera} icon={camOn ? Video : VideoOff} />
              </div>
            )}

            {camOn && (
              <video ref={camRef} autoPlay muted playsInline aria-label={t.camera}
                className="absolute bottom-3 right-3 w-28 h-20 sm:w-36 sm:h-24 object-cover rounded-xl border-2 border-white/60 shadow-lg -scale-x-100" />
            )}

            {/* Live subtitles: what you said, then what the assistant says */}
            {inCall && (
              <div className="absolute bottom-4 inset-x-4 flex flex-col items-center gap-2" aria-live="polite">
                {(interim || lastUser) && (
                  <p className="max-w-[92%] text-center text-base px-3 py-1.5 rounded-xl bg-night/70 text-marigold-tint">
                    <span className="line-clamp-2">{t.you}: {interim || lastUser}</span>
                  </p>
                )}
                {notice ? (
                  <p className="max-w-[95%] text-center text-base px-4 py-2 rounded-xl bg-marigold text-ink font-semibold">{notice}</p>
                ) : caption && !interim ? (
                  <p className="max-w-[95%] text-center text-lg leading-snug px-4 py-2.5 rounded-2xl bg-night/80 backdrop-blur text-white"><span className="line-clamp-3">{caption}</span></p>
                ) : null}
              </div>
            )}

            {/* Before the call: one clear action on the stage */}
            {!inCall && (
              <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-2 px-4">
                <button onClick={startCall} disabled={!connected} className="btn-call shadow-lift !min-h-[60px] !px-8 !text-xl">
                  <Mic className="w-6 h-6" aria-hidden="true" /> {t.start}
                </button>
                {!connected && <p className="text-white/80 text-sm text-center">{t.offline}</p>}
                {connected && !canListen && <p className="text-marigold-tint text-sm text-center">{t.noVoice}</p>}
              </div>
            )}
          </div>

          {/* Before the call: the everyday jobs as big picture-buttons */}
          {!inCall && connected && (
            <div>
              <p className="text-ink-muted mb-2">{t.orSay}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TASKS.map(task => <TaskTile key={task.title.en} task={task} compact onPick={(say) => tryExample({ send: say })} />)}
              </div>
            </div>
          )}

          {/* Quick answers: tap one, or just say it */}
          {inCall && choices && !busy && (
            <div role="group" aria-label={t.pickOne}
              className={choices.length > 3 ? 'grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[38vh] overflow-y-auto p-0.5' : 'flex flex-wrap justify-center gap-2'}>
              {choices.map((c, i) => (
                <button key={c} onClick={() => send(c)}
                  className={`min-h-[48px] px-5 text-base font-semibold border transition-colors duration-200 ${choices.length > 3 ? 'rounded-2xl text-left py-2 leading-snug' : 'rounded-full'} ${
                    i === 0 && choices.length === 2 ? 'bg-leaf text-white border-leaf hover:bg-leaf-deep'
                      : 'bg-white text-ink border-paper-line hover:border-ink/40 shadow-card'}`}>
                  {c}
                </button>
              ))}
            </div>
          )}

          {/* One bar to talk: speak with the mic, or type */}
          <form onSubmit={(e) => { e.preventDefault(); if (!typed.trim() || busy) return; if (!inCall) startCall(); handleSpeech(typed); setTyped('') }}
            className="flex items-center gap-2 bg-white border border-paper-line rounded-full shadow-card p-1.5 focus-within:border-ink transition-colors duration-200">
            <button type="button" onClick={() => { if (!inCall) startCall(); listening ? stopListening() : startListening() }}
              disabled={busy || !canListen} aria-label={talkLabel} aria-pressed={listening}
              className={`relative w-14 h-14 shrink-0 rounded-full flex items-center justify-center text-white transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${
                listening ? 'bg-alert' : 'bg-leaf hover:bg-leaf-deep'}`}>
              {listening && <span className="absolute inset-0 rounded-full bg-alert/40 animate-ping" aria-hidden="true" />}
              {busy ? <Loader2 className="w-6 h-6 animate-spin relative" aria-hidden="true" /> : <Mic className="w-6 h-6 relative" aria-hidden="true" />}
            </button>
            <label htmlFor="typed" className="sr-only">{t.placeholder}</label>
            <input id="typed" name="command" value={typed} onChange={(e) => setTyped(e.target.value)}
              placeholder={listening ? t.listening + '…' : t.placeholder}
              autoComplete="off" enterKeyHint="send"
              className="flex-1 min-w-0 bg-transparent px-2 py-2 text-lg text-ink placeholder:text-ink-faint focus:outline-none" />
            <button type="button" onClick={() => { if (!inCall) startCall(); setScanOpen(true) }} disabled={busy}
              aria-label={t.scan} title={t.scan}
              className="h-12 shrink-0 rounded-full bg-marigold-tint text-marigold-deep px-3 inline-flex items-center gap-1.5 font-semibold hover:bg-marigold/25 disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-200">
              <ScanLine className="w-5 h-5" aria-hidden="true" />
              <span className="hidden 2xl:inline">{t.scanShort}</span>
            </button>
            <button type="submit" disabled={!typed.trim() || busy} aria-label={t.send}
              className="w-12 h-12 shrink-0 rounded-full bg-ink text-white flex items-center justify-center hover:bg-ink-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-200">
              <Send className="w-5 h-5" aria-hidden="true" />
            </button>
          </form>
          {micBlocked
            ? <p className="-mt-1 text-center text-sm text-marigold-deep" role="status">{t.micDenied}</p>
            : <p className="-mt-1 text-center text-sm text-ink-muted" aria-hidden="true">{canListen ? talkLabel : t.noVoice}</p>}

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
                onApprove={() => confirm(true)} onReject={() => confirm(false)}
                onAsk={(x) => { if (!inCall) startCall(); send(x) }} />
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

      <ScanDocument open={scanOpen} onClose={() => setScanOpen(false)} onUse={applyScan} />
    </div>
  )
}

function StageToggle({ on, onClick, label, icon: Icon, disabled }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} aria-label={label} title={label}
      className={`inline-flex items-center justify-center gap-2 min-h-[40px] min-w-[40px] px-2.5 sm:pr-3 rounded-full text-sm font-semibold backdrop-blur transition-colors duration-200 disabled:opacity-40 ${
        on ? 'bg-white/90 text-ink hover:bg-white' : 'bg-white/10 text-white/80 hover:bg-white/20'}`}>
      <Icon className="w-4 h-4" aria-hidden="true" /> <span className="hidden sm:inline" aria-hidden="true">{label}</span>
    </button>
  )
}
