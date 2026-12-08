import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Globe, ShieldCheck, Pencil, Keyboard, MousePointerClick, X, CornerDownLeft, Delete } from 'lucide-react'
import { useLang } from '../lib/lang'

const T = {
  en: {
    address: 'Website address', addressHint: 'Aarav will open websites here…',
    typeYourself: 'Type into the page yourself',
    emptyTitle: 'The website will open here',
    emptyBody: 'Ask Aarav to open a website or fill a form. You will see every step, and you can click on the page to fix anything yourself.',
    clickHint: 'Click a field to correct it',
    askTitle: 'Aarav is waiting for your yes',
    askBody: (b) => <>He wants to press <b>“{b}”</b>. Check the form above first. Say <b>“yes”</b> or <b>“haan”</b>, or press the green button.</>,
    change: 'Make changes', approve: 'Yes, submit it',
    typeLabel: 'Type into the field you clicked', typeBtn: 'Type', close: 'Close typing bar',
    screenAlt: 'The website Aarav is working on'
  },
  hi: {
    address: 'वेबसाइट का पता', addressHint: 'Aarav यहाँ वेबसाइट खोलेगा…',
    typeYourself: 'पेज पर ख़ुद लिखें',
    emptyTitle: 'वेबसाइट यहाँ खुलेगी',
    emptyBody: 'Aarav से कोई वेबसाइट खोलने या फ़ॉर्म भरने को कहिए। हर क़दम यहाँ दिखेगा, और कुछ ग़लत हो तो पेज पर क्लिक करके ख़ुद ठीक कर सकते हैं।',
    clickHint: 'ठीक करने के लिए खाने पर क्लिक करें',
    askTitle: 'Aarav आपकी हाँ का इंतज़ार कर रहा है',
    askBody: (b) => <>वह <b>“{b}”</b> दबाना चाहता है। पहले ऊपर फ़ॉर्म जाँच लीजिए। <b>“हाँ”</b> कहिए या हरा बटन दबाइए।</>,
    change: 'बदलाव करें', approve: 'हाँ, भेज दो',
    typeLabel: 'जिस खाने पर क्लिक किया, उसमें लिखें', typeBtn: 'लिखें', close: 'लिखने की पट्टी बंद करें',
    screenAlt: 'जिस वेबसाइट पर Aarav काम कर रहा है'
  }
}

/**
 * Live view of the AI's real browser. Polls screenshots while the AI works.
 * The user can click on the page or type into a field to correct things themselves.
 */
export default function LiveScreen({ busy, step, pending, onApprove, onReject, refreshKey }) {
  const { lang } = useLang()
  const t = T[lang]
  const [src, setSrc] = useState(null)
  const [state, setState] = useState({ open: false, url: '', title: '', viewport: { width: 1280, height: 800 } })
  const [typing, setTyping] = useState('')
  const [showType, setShowType] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const lastUrl = useRef(null)
  const imgRef = useRef(null)

  const refresh = useCallback(async () => {
    try {
      const st = await fetch('/api/browser/state').then(r => r.json())
      setState(st)
      if (!st.open) return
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
    const id = setInterval(refresh, busy ? 700 : 2500)
    return () => clearInterval(id)
  }, [busy, refresh, refreshKey])

  const clickOnPage = async (e) => {
    if (!state.open || busy) return
    const rect = imgRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * state.viewport.width
    const y = ((e.clientY - rect.top) / rect.height) * state.viewport.height
    await fetch(`/api/browser/click?x=${x}&y=${y}`, { method: 'POST' })
    setShowType(true)
    refresh()
  }

  const typeText = async (e) => {
    e.preventDefault()
    await fetch(`/api/browser/type?text=${encodeURIComponent(typing)}`, { method: 'POST' })
    setTyping('')
    refresh()
  }

  const pressKey = async (key) => {
    await fetch(`/api/browser/type?key=${encodeURIComponent(key)}`, { method: 'POST' })
    refresh()
  }

  const openUrl = async (e) => {
    e.preventDefault()
    if (!urlInput.trim()) return
    await fetch(`/api/browser/open?url=${encodeURIComponent(urlInput.trim())}`, { method: 'POST' })
    setUrlInput('')
    refresh()
  }

  const keyBtn = 'min-h-[44px] min-w-[44px] px-3 rounded-field bg-white border border-paper-line text-ink hover:border-ink/40 inline-flex items-center justify-center'

  return (
    <div className="w-full h-full flex flex-col bg-white rounded-card overflow-hidden border border-paper-line shadow-card">
      {/* Address bar */}
      <div className="flex items-center gap-2 px-3 py-2 bg-paper-deep border-b border-paper-line">
        <form onSubmit={openUrl} className="flex-1 flex items-center gap-2 bg-white rounded-full px-4 min-h-[44px] min-w-0 border border-paper-line focus-within:border-ink">
          <Globe className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
          <label htmlFor="addr" className="sr-only">{t.address}</label>
          <input id="addr" value={urlInput} onChange={(e) => setUrlInput(e.target.value)}
            placeholder={state.url || t.addressHint} autoComplete="off" spellCheck={false}
            className="flex-1 bg-transparent text-sm text-ink placeholder-ink-muted outline-none min-w-0 focus-visible:outline-none" />
        </form>
        {state.open && (
          <button onClick={() => setShowType(!showType)} aria-label={t.typeYourself} aria-pressed={showType}
            className={`w-10 h-10 rounded-full flex items-center justify-center ${showType ? 'bg-ink text-white' : 'text-ink hover:bg-white'}`}>
            <Keyboard className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Screen */}
      <div className="relative flex-1 min-h-0 bg-paper flex items-center justify-center overflow-hidden">
        {state.open && src ? (
          <img ref={imgRef} src={src} alt={t.screenAlt} onClick={clickOnPage} draggable={false}
            className={`max-w-full max-h-full object-contain ${busy ? 'cursor-wait' : 'cursor-pointer'}`} />
        ) : (
          <div className="text-center p-8 max-w-md">
            <Globe className="w-12 h-12 text-ink-faint mx-auto mb-3" aria-hidden="true" />
            <p className="font-display font-bold text-xl text-ink">{t.emptyTitle}</p>
            <p className="text-ink-muted mt-2">{t.emptyBody}</p>
          </div>
        )}

        {busy && step && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[90%] bg-ink text-white px-4 py-2 rounded-full flex items-center gap-2 shadow-lift" aria-live="polite">
            <span className="w-2 h-2 rounded-full bg-marigold animate-ping shrink-0" aria-hidden="true" />
            <span className="truncate">{step}</span>
          </div>
        )}

        {!busy && state.open && !pending && (
          <div className="absolute bottom-2 right-3 text-sm text-ink bg-white/90 border border-paper-line px-3 py-1 rounded-full flex items-center gap-1.5">
            <MousePointerClick className="w-4 h-4" aria-hidden="true" /> {t.clickHint}
          </div>
        )}

        {/* Permission gate: the stamp moment */}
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

      {/* Manual correction */}
      {showType && state.open && (
        <form onSubmit={typeText} className="flex flex-wrap items-center gap-2 px-3 py-2 bg-paper-deep border-t border-paper-line">
          <label htmlFor="typein" className="text-sm text-ink-muted w-full sm:w-auto">{t.typeLabel}</label>
          <input id="typein" value={typing} onChange={(e) => setTyping(e.target.value)} autoFocus autoComplete="off"
            className="field !py-2 flex-1 min-w-[8rem]" />
          <button type="submit" className="btn-ink !rounded-lg min-h-[40px]">{t.typeBtn}</button>
          <button type="button" onClick={() => pressKey('Backspace')} className={keyBtn} aria-label="Backspace"><Delete className="w-4 h-4" aria-hidden="true" /></button>
          <button type="button" onClick={() => pressKey('Tab')} className={keyBtn}>Tab</button>
          <button type="button" onClick={() => pressKey('Enter')} className={keyBtn} aria-label="Enter"><CornerDownLeft className="w-4 h-4" aria-hidden="true" /></button>
          <button type="button" onClick={() => setShowType(false)} className={keyBtn} aria-label={t.close}><X className="w-4 h-4" aria-hidden="true" /></button>
        </form>
      )}
    </div>
  )
}
