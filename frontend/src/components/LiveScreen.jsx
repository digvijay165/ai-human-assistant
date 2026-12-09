import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Globe, Lock, ShieldCheck, Pencil, Keyboard, MousePointerClick, X, CornerDownLeft, Delete,
  ArrowLeft, ArrowRight, RotateCw, Home, ExternalLink, Search, ChevronUp, ChevronDown,
  AppWindow, FileWarning, Landmark, Fingerprint, Receipt, ShieldAlert, Smartphone, ShoppingBag, Youtube,
  Lightbulb, Volume2
} from 'lucide-react'
import { useLang } from '../lib/lang'
import MediaPlayer from './MediaPlayer'

const T = {
  en: {
    address: 'Website address or search', addressHint: 'Type a website, or what you want to search',
    mirror: 'Also open in my browser', mirrorShort: 'My browser', back: 'Back', forward: 'Forward', reload: 'Reload', home: 'Start page', openMine: 'Open in my own browser',
    typeYourself: 'Type into the page yourself',
    startTitle: 'Your browser is ready',
    startBody: 'Search, or tap a website below. You can also just ask the AI Assistant to do it for you.',
    searchBtn: 'Search', quick: 'Useful websites',
    clickHint: 'Click on the page, then type with your keyboard',
    askTitle: 'The AI Assistant is waiting for your yes',
    askBody: (b) => <>It wants to press <b>“{b}”</b>. Check the form above first. Say <b>“yes”</b> or <b>“haan”</b>, or press the green button.</>,
    change: 'Make changes', approve: 'Yes, submit it',
    typeLabel: 'Type into the field you clicked', typeBtn: 'Type', close: 'Close typing bar',
    up: 'Scroll up', down: 'Scroll down',
    screenAlt: 'The website open in the browser', opening: 'Opening…',
    player: 'Video player', playMine: 'Play in my own browser',
    noSound: 'Sound can’t play on the live screen for this site.', soundMine: 'Play with sound in my browser',
    explain: 'Explain this page', explainSay: 'Explain this page to me in simple words',
    readAloud: 'Read aloud', readSay: 'Read this page out loud'
  },
  hi: {
    address: 'वेबसाइट का पता या खोज', addressHint: 'वेबसाइट लिखिए, या जो खोजना है वह लिखिए',
    mirror: 'मेरे ब्राउज़र में भी खोलें', mirrorShort: 'मेरा ब्राउज़र', back: 'पीछे', forward: 'आगे', reload: 'फिर से लोड करें', home: 'शुरुआती पेज', openMine: 'अपने ब्राउज़र में खोलें',
    typeYourself: 'पेज पर ख़ुद लिखें',
    startTitle: 'आपका ब्राउज़र तैयार है',
    startBody: 'कुछ खोजिए, या नीचे से कोई वेबसाइट चुनिए। या बस AI सहायक से कहिए, वह कर देगा।',
    searchBtn: 'खोजें', quick: 'काम की वेबसाइटें',
    clickHint: 'पेज पर क्लिक करें, फिर कीबोर्ड से लिखें',
    askTitle: 'AI सहायक आपकी हाँ का इंतज़ार कर रहा है',
    askBody: (b) => <>वह <b>“{b}”</b> दबाना चाहता है। पहले ऊपर फ़ॉर्म जाँच लीजिए। <b>“हाँ”</b> कहिए या हरा बटन दबाइए।</>,
    change: 'बदलाव करें', approve: 'हाँ, भेज दो',
    typeLabel: 'जिस खाने पर क्लिक किया, उसमें लिखें', typeBtn: 'लिखें', close: 'लिखने की पट्टी बंद करें',
    up: 'ऊपर जाएँ', down: 'नीचे जाएँ',
    screenAlt: 'ब्राउज़र में खुली वेबसाइट', opening: 'खुल रहा है…',
    player: 'वीडियो प्लेयर', playMine: 'अपने ब्राउज़र में चलाएँ',
    noSound: 'इस साइट की आवाज़ लाइव स्क्रीन पर नहीं आ सकती।', soundMine: 'अपने ब्राउज़र में आवाज़ के साथ चलाएँ',
    explain: 'यह पेज समझाएँ', explainSay: 'यह पेज मुझे आसान शब्दों में समझाइए',
    readAloud: 'पढ़कर सुनाएँ', readSay: 'यह पेज पढ़कर सुनाइए'
  }
}

const SITES = [
  { url: 'http://localhost:8000/demo/complaint', icon: FileWarning, tone: 'bg-alert-tint text-alert', en: 'Practice form', hi: 'अभ्यास फ़ॉर्म' },
  { url: 'https://www.myscheme.gov.in', icon: Landmark, tone: 'bg-leaf-tint text-leaf-deep', en: 'Govt schemes', hi: 'सरकारी योजनाएँ' },
  { url: 'https://myaadhaar.uidai.gov.in', icon: Fingerprint, tone: 'bg-marigold-tint text-marigold-deep', en: 'Aadhaar', hi: 'आधार' },
  { url: 'https://www.incometax.gov.in', icon: Receipt, tone: 'bg-sky-tint text-sky', en: 'PAN and tax', hi: 'पैन और टैक्स' },
  { url: 'https://cybercrime.gov.in', icon: ShieldAlert, tone: 'bg-alert-tint text-alert', en: 'Cyber crime', hi: 'साइबर अपराध' },
  { url: 'https://sancharsaathi.gov.in', icon: Smartphone, tone: 'bg-sky-tint text-sky', en: 'Lost phone', hi: 'खोया फ़ोन' },
  { url: 'https://consumerhelpline.gov.in', icon: ShoppingBag, tone: 'bg-marigold-tint text-marigold-deep', en: 'Consumer help', hi: 'उपभोक्ता सहायता' },
  { url: 'https://www.youtube.com', icon: Youtube, tone: 'bg-paper-deep text-ink', en: 'YouTube', hi: 'यूट्यूब' }
]

// A YouTube video on the live screen: the app plays it in its own player so it has sound.
function youTubeId (url) {
  try {
    const u = new URL(url)
    const host = u.hostname.replace(/^(www|m)\./, '')
    if (host === 'youtu.be') return u.pathname.slice(1, 12) || null
    if (host === 'youtube.com' || host === 'music.youtube.com') {
      if (u.pathname === '/watch') return u.searchParams.get('v')
      const m = u.pathname.match(/^\/(shorts|embed|live)\/([\w-]{6,})/)
      if (m) return m[2]
    }
  } catch {}
  return null
}

// Music sites whose sound cannot come through the live screen's pictures.
const AUDIO_SITES = /(^|\.)(jiosaavn\.com|gaana\.com|spotify\.com|wynk\.in|soundcloud\.com|hungama\.com|audiomack\.com|amazon\.\w+\/music)/i

const SPECIAL_KEYS = new Set(['Backspace', 'Enter', 'Tab', 'Escape', 'Delete', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'])

/**
 * A real browser the user can use themselves, and watch the AI use.
 * The page runs in the backend; this shows live frames and sends clicks, keys and scrolls.
 */
export default function LiveScreen({ busy, step, pending, onApprove, onReject, onAsk, refreshKey }) {
  const { lang, pick } = useLang()
  const t = T[lang]
  const [src, setSrc] = useState(null)
  const [state, setState] = useState({ open: false, url: '', title: '', viewport: { width: 1280, height: 800 } })
  const [home, setHome] = useState(true)
  const [loading, setLoading] = useState(false)
  const [typing, setTyping] = useState('')
  const [showType, setShowType] = useState(false)
  const [addr, setAddr] = useState('')
  const [editing, setEditing] = useState(false)
  const [search, setSearch] = useState('')
  const [mirror, setMirror] = useState(() => localStorage.getItem('mirror') !== 'off')
  const lastUrl = useRef(null)
  const lastPage = useRef('')
  const imgRef = useRef(null)
  const screenRef = useRef(null)
  const queue = useRef(Promise.resolve())
  const keyBuf = useRef('')
  const keyTimer = useRef(null)

  const refresh = useCallback(async () => {
    try {
      const st = await fetch('/api/browser/state').then(r => r.json())
      setState(st)
      if (!st.open) return
      // The AI (or the user) went somewhere new: show the page, not the start screen.
      if (st.url && st.url !== lastPage.current) {
        if (lastPage.current) setHome(false)
        lastPage.current = st.url
      }
      const r = await fetch('/api/browser/screenshot', { cache: 'no-store' })
      if (r.status !== 200) return
      const url = URL.createObjectURL(await r.blob())
      setSrc(url)
      if (lastUrl.current) URL.revokeObjectURL(lastUrl.current)
      lastUrl.current = url
    } catch {}
  }, [])

  useEffect(() => {
    refresh()
    const id = setInterval(refresh, busy ? 700 : 2000)
    return () => clearInterval(id)
  }, [busy, refresh, refreshKey])

  // Keep the backend's "also open in my browser" switch in step with this screen.
  useEffect(() => {
    localStorage.setItem('mirror', mirror ? 'on' : 'off')
    fetch(`/api/browser/mirror?on=${mirror}`, { method: 'POST' }).catch(() => {})
  }, [mirror])

  // While the AI works, always show what it is doing.
  useEffect(() => { if (busy) setHome(false) }, [busy])

  // Send actions one after another so typing arrives in order.
  const act = useCallback((path) => {
    queue.current = queue.current
      .then(() => fetch(path, { method: 'POST' }))
      .catch(() => {})
      .then(refresh)
    return queue.current
  }, [refresh])

  const go = async (text) => {
    if (!text.trim()) return
    setHome(false)
    setLoading(true)
    setEditing(false)
    await act(`/api/browser/open?url=${encodeURIComponent(text.trim())}`)
    setLoading(false)
  }

  const onAddress = (e) => { e.preventDefault(); go(addr); screenRef.current?.focus() }
  const onSearch = (e) => { e.preventDefault(); go(search); setSearch('') }

  const nav = async (action) => {
    setHome(false)
    setLoading(true)
    await act(`/api/browser/nav?action=${action}`)
    setLoading(false)
  }

  const clickOnPage = (e) => {
    if (!state.open || busy) return
    const rect = imgRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * state.viewport.width
    const y = ((e.clientY - rect.top) / rect.height) * state.viewport.height
    screenRef.current?.focus()
    act(`/api/browser/click?x=${x}&y=${y}`)
  }

  // Typing straight onto the page with the keyboard.
  const flushKeys = useCallback(() => {
    clearTimeout(keyTimer.current)
    const text = keyBuf.current
    keyBuf.current = ''
    if (text) act(`/api/browser/type?text=${encodeURIComponent(text)}`)
  }, [act])

  const onKeyDown = (e) => {
    if (!state.open || home || busy || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.target !== screenRef.current) return
    if (e.key.length === 1) {
      e.preventDefault()
      keyBuf.current += e.key
      clearTimeout(keyTimer.current)
      keyTimer.current = setTimeout(flushKeys, 250)
    } else if (SPECIAL_KEYS.has(e.key)) {
      e.preventDefault()
      flushKeys()
      act(`/api/browser/type?key=${encodeURIComponent(e.key)}`)
    }
  }

  // Mouse wheel scrolls the page in the browser, not this website.
  useEffect(() => {
    const el = screenRef.current
    if (!el) return
    let dy = 0, timer = null
    const onWheel = (e) => {
      if (!state.open || home) return
      e.preventDefault()
      dy += e.deltaY
      if (!timer) timer = setTimeout(() => { act(`/api/browser/scroll?dy=${Math.round(dy * 1.5)}`); dy = 0; timer = null }, 120)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => { el.removeEventListener('wheel', onWheel); clearTimeout(timer) }
  }, [state.open, home, act])

  const typeText = async (e) => {
    e.preventDefault()
    await act(`/api/browser/type?text=${encodeURIComponent(typing)}`)
    setTyping('')
  }

  const showPage = state.open && src && !home
  const videoId = showPage ? youTubeId(state.url) : null
  let audioSite = false
  try { audioSite = showPage && AUDIO_SITES.test(new URL(state.url).hostname + new URL(state.url).pathname) } catch {}
  const secure = state.url.startsWith('https://')
  const iconBtn = 'w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-ink hover:bg-white disabled:opacity-35 disabled:hover:bg-transparent'
  const keyBtn = 'min-h-[44px] min-w-[44px] px-3 rounded-field bg-white border border-paper-line text-ink hover:border-ink/40 inline-flex items-center justify-center'
  const pillBtn = 'min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-paper-line shadow-card px-3.5 text-sm font-semibold text-ink hover:border-ink/40'
  const floatBtn ='w-10 h-10 rounded-full bg-white/95 border border-paper-line shadow-card flex items-center justify-center text-ink hover:border-ink/40'

  return (
    <div className="w-full h-full flex flex-col bg-white rounded-card overflow-hidden border border-paper-line shadow-card">
      {/* Toolbar */}
      <div className="flex items-center gap-1 px-2 py-2 bg-paper-deep border-b border-paper-line">
        <button onClick={() => nav('back')} disabled={!state.open || busy} className={iconBtn} aria-label={t.back} title={t.back}>
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <button onClick={() => nav('forward')} disabled={!state.open || busy} className={`${iconBtn} hidden sm:flex`} aria-label={t.forward} title={t.forward}>
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </button>
        <button onClick={() => nav('reload')} disabled={!state.open || busy} className={iconBtn} aria-label={t.reload} title={t.reload}>
          <RotateCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
        </button>
        <button onClick={() => setHome(true)} aria-pressed={home} className={`${iconBtn} ${home ? 'bg-white' : ''}`} aria-label={t.home} title={t.home}>
          <Home className="w-5 h-5" aria-hidden="true" />
        </button>

        <form onSubmit={onAddress} className="flex-1 flex items-center gap-2 bg-white rounded-full px-4 min-h-[44px] min-w-0 border border-paper-line focus-within:border-ink mx-1">
          {showPage && secure && !editing
            ? <Lock className="w-4 h-4 text-leaf shrink-0" aria-hidden="true" />
            : <Search className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />}
          <label htmlFor="addr" className="sr-only">{t.address}</label>
          <input id="addr" name="address" type="text" inputMode="url" enterKeyHint="go"
            value={editing ? addr : (showPage ? state.url : '')}
            onFocus={(e) => { setEditing(true); setAddr(showPage ? state.url : ''); requestAnimationFrame(() => e.target.select()) }}
            onBlur={() => setEditing(false)}
            onChange={(e) => setAddr(e.target.value)}
            placeholder={t.addressHint} autoComplete="off" spellCheck={false}
            className="flex-1 bg-transparent text-sm text-ink placeholder-ink-muted outline-none min-w-0 focus-visible:outline-none" />
        </form>

        <button onClick={() => setMirror(!mirror)} role="switch" aria-checked={mirror} title={t.mirror}
          className={`shrink-0 min-h-[40px] rounded-full px-2.5 inline-flex items-center gap-2 text-sm font-semibold border ${mirror ? 'bg-leaf-tint border-leaf/30 text-leaf-deep' : 'bg-white border-paper-line text-ink-muted'}`}>
          <AppWindow className="w-4 h-4" aria-hidden="true" />
          <span className="hidden 2xl:inline">{t.mirrorShort}</span>
          <span className="sr-only 2xl:hidden">{t.mirror}</span>
          <span className={`w-7 h-4 rounded-full relative transition-colors ${mirror ? 'bg-leaf' : 'bg-ink-faint'}`} aria-hidden="true">
            <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${mirror ? 'left-3.5' : 'left-0.5'}`} />
          </span>
        </button>

        {showPage && (
          <>
            <button onClick={() => setShowType(!showType)} aria-label={t.typeYourself} title={t.typeYourself} aria-pressed={showType}
              className={`${iconBtn} ${showType ? '!bg-ink !text-white' : ''}`}>
              <Keyboard className="w-5 h-5" aria-hidden="true" />
            </button>
            <a href={state.url} target="_blank" rel="noopener noreferrer" className={`${iconBtn} hidden sm:flex`} aria-label={t.openMine} title={t.openMine}>
              <ExternalLink className="w-5 h-5" aria-hidden="true" />
            </a>
          </>
        )}
      </div>

      {/* Screen */}
      <div ref={screenRef} tabIndex={-1} onKeyDown={onKeyDown}
        onPaste={(e) => {
          const text = e.clipboardData?.getData('text')
          if (!text || !showPage || busy) return
          e.preventDefault(); flushKeys(); act(`/api/browser/type?text=${encodeURIComponent(text)}`)
        }}
        className="relative flex-1 min-h-0 bg-paper flex items-center justify-center overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink/30">
        {videoId ? (
          <MediaPlayer videoId={videoId} onClose={() => setHome(true)} />
        ) : showPage ? (
          <img ref={imgRef} src={src} alt={t.screenAlt} onClick={clickOnPage} draggable={false} width="1280" height="800"
            className={`w-auto h-auto max-w-full max-h-full object-contain ${busy ? 'cursor-wait' : 'cursor-pointer'}`} />
        ) : (
          <div className="w-full h-full overflow-y-auto">
            <div className="max-w-xl mx-auto px-5 py-8 sm:py-10">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-full bg-ink text-white flex items-center justify-center shrink-0">
                  <Globe className="w-6 h-6" aria-hidden="true" />
                </span>
                <h2 className="text-2xl sm:text-3xl">{t.startTitle}</h2>
              </div>
              <p className="mt-3 text-ink-soft text-lg">{t.startBody}</p>

              <form onSubmit={onSearch} role="search" className="mt-6 flex items-center gap-2 bg-white rounded-full pl-5 pr-1.5 py-1.5 border-2 border-paper-line focus-within:border-ink shadow-card">
                <Search className="w-5 h-5 text-ink-muted shrink-0" aria-hidden="true" />
                <label htmlFor="start-search" className="sr-only">{t.addressHint}</label>
                <input id="start-search" name="q" type="search" enterKeyHint="search" value={search} onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.addressHint} autoComplete="off"
                  className="flex-1 min-w-0 bg-transparent text-lg text-ink placeholder-ink-muted outline-none min-h-[44px]" />
                <button type="submit" className="btn-ink !rounded-full !min-h-[44px] !px-5 shrink-0">{t.searchBtn}</button>
              </form>

              <h3 className="mt-8 text-lg">{t.quick}</h3>
              <ul className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {SITES.map(({ icon: Icon, ...s }) => (
                  <li key={s.url}>
                    <button onClick={() => go(s.url)}
                      className="w-full h-full min-h-[96px] rounded-card bg-white border border-paper-line hover:border-ink/40 p-3 flex flex-col items-center justify-center gap-2 text-center">
                      <span className={`w-10 h-10 rounded-full flex items-center justify-center ${s.tone}`}>
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-semibold text-ink leading-tight">{pick(s)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {audioSite && !busy && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[92%] bg-white border border-marigold rounded-full shadow-lift pl-4 pr-1.5 py-1.5 flex items-center gap-3">
            <span className="text-sm text-ink truncate">{t.noSound}</span>
            <a href={state.url} target="_blank" rel="noopener noreferrer" className="btn-call !min-h-[36px] !px-3 !text-sm shrink-0">{t.soundMine}</a>
          </div>
        )}

        {loading && !busy && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-ink text-white px-4 py-2 rounded-full text-sm shadow-lift" aria-live="polite">{t.opening}</div>
        )}

        {busy && step && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[90%] bg-ink text-white px-4 py-2 rounded-full flex items-center gap-2 shadow-lift" aria-live="polite">
            <span className="w-2 h-2 rounded-full bg-marigold animate-ping shrink-0" aria-hidden="true" />
            <span className="truncate">{step}</span>
          </div>
        )}

        {showPage && !videoId && !busy && !pending && (
          <>
            <div className="absolute bottom-2 left-3 flex flex-col gap-1.5">
              <button onClick={() => act('/api/browser/scroll?dy=-600')} className={floatBtn} aria-label={t.up} title={t.up}>
                <ChevronUp className="w-5 h-5" aria-hidden="true" />
              </button>
              <button onClick={() => act('/api/browser/scroll?dy=600')} className={floatBtn} aria-label={t.down} title={t.down}>
                <ChevronDown className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {onAsk && (
              <div className="absolute top-3 right-3 flex flex-col sm:flex-row items-end gap-2">
                <button onClick={() => onAsk(t.explainSay)} className={pillBtn}>
                  <Lightbulb className="w-4 h-4 text-marigold-deep" aria-hidden="true" /> {t.explain}
                </button>
                <button onClick={() => onAsk(t.readSay)} className={pillBtn}>
                  <Volume2 className="w-4 h-4 text-leaf-deep" aria-hidden="true" /> {t.readAloud}
                </button>
              </div>
            )}
            <div className="absolute bottom-2 right-3 hidden md:flex text-sm text-ink bg-white/90 border border-paper-line px-3 py-1 rounded-full items-center gap-1.5">
              <MousePointerClick className="w-4 h-4" aria-hidden="true" /> {t.clickHint}
            </div>
          </>
        )}

        {/* Permission gate */}
        {pending && (
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-ink/60 to-transparent pt-12 pb-4 px-4">
            <div role="alertdialog" aria-labelledby="ask-title" className="relative max-w-xl mx-auto bg-white border-2 border-marigold rounded-card p-5 sm:p-6 shadow-lift">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-7 h-7 text-marigold-deep shrink-0" aria-hidden="true" />
                <div className="flex-1">
                  <p id="ask-title" className="font-display font-bold text-xl text-ink">{t.askTitle}</p>
                  <p className="text-ink-soft mt-1">{t.askBody(pending.text || pending.button || 'Submit')}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 mt-4 justify-end">
                <button onClick={onReject} className="btn-quiet min-h-[48px]">
                  <Pencil className="w-4 h-4" aria-hidden="true" /> {t.change}
                </button>
                <button onClick={onApprove} className="btn btn-call !py-3 !text-base">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" /> {t.approve}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Typing bar (for touch screens, or to type a lot at once) */}
      {showType && showPage && (
        <form onSubmit={typeText} className="flex flex-wrap items-center gap-2 px-3 py-2 bg-paper-deep border-t border-paper-line">
          <label htmlFor="typein" className="text-sm text-ink-muted w-full sm:w-auto">{t.typeLabel}</label>
          <input id="typein" name="typein" value={typing} onChange={(e) => setTyping(e.target.value)} autoFocus autoComplete="off"
            className="field !py-2 flex-1 min-w-[8rem]" />
          <button type="submit" className="btn-ink !rounded-lg min-h-[40px]">{t.typeBtn}</button>
          <button type="button" onClick={() => act('/api/browser/type?key=Backspace')} className={keyBtn} aria-label="Backspace"><Delete className="w-4 h-4" aria-hidden="true" /></button>
          <button type="button" onClick={() => act('/api/browser/type?key=Tab')} className={keyBtn}>Tab</button>
          <button type="button" onClick={() => act('/api/browser/type?key=Enter')} className={keyBtn} aria-label="Enter"><CornerDownLeft className="w-4 h-4" aria-hidden="true" /></button>
          <button type="button" onClick={() => setShowType(false)} className={keyBtn} aria-label={t.close}><X className="w-4 h-4" aria-hidden="true" /></button>
        </form>
      )}
    </div>
  )
}
