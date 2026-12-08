import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Globe, ShieldCheck, Pencil, Keyboard, MousePointerClick, X, CornerDownLeft } from 'lucide-react'

/**
 * Live view of the AI's real browser. Polls screenshots while the AI works.
 * The user can click on the page or type into a field to correct things themselves.
 */
export default function LiveScreen({ busy, step, pending, onApprove, onReject, refreshKey }) {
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
      const blob = await r.blob()
      const url = URL.createObjectURL(blob)
      setSrc(url)
      if (lastUrl.current) URL.revokeObjectURL(lastUrl.current)
      lastUrl.current = url
    } catch {}
  }, [])

  // Fast refresh while the AI is working, slow otherwise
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

  return (
    <div className="w-full h-full flex flex-col bg-gray-900 rounded-xl overflow-hidden border border-white/10">
      {/* Browser bar */}
      <div className="flex items-center gap-2 px-3 py-2 bg-black/50 border-b border-white/10">
        <div className="flex gap-1.5 mr-1">
          <span className="w-3 h-3 rounded-full bg-red-500/70" />
          <span className="w-3 h-3 rounded-full bg-yellow-500/70" />
          <span className="w-3 h-3 rounded-full bg-green-500/70" />
        </div>
        <form onSubmit={openUrl} className="flex-1 flex items-center gap-2 bg-white/5 rounded-lg px-3 py-1.5 min-w-0">
          <Globe className="w-4 h-4 text-gray-400 shrink-0" />
          <input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={state.url || 'The AI will open websites here…'}
            className="flex-1 bg-transparent text-sm text-gray-200 placeholder-gray-400 outline-none min-w-0"
          />
        </form>
        {state.open && (
          <button onClick={() => setShowType(!showType)} title="Type into the page yourself"
            className={`p-1.5 rounded-lg ${showType ? 'bg-blue-500/30 text-blue-200' : 'text-gray-400 hover:bg-white/10'}`}>
            <Keyboard className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Screen */}
      <div className="relative flex-1 min-h-0 bg-gray-950 flex items-center justify-center overflow-hidden">
        {state.open && src ? (
          <img
            ref={imgRef}
            src={src}
            alt="AI working screen"
            onClick={clickOnPage}
            className={`max-w-full max-h-full object-contain ${busy ? 'cursor-wait' : 'cursor-pointer'}`}
            draggable={false}
          />
        ) : (
          <div className="text-center p-8">
            <Globe className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-300 font-medium">Live working screen</p>
            <p className="text-gray-500 text-sm mt-1 max-w-sm">
              Ask me to open a website or fill a form. You’ll see every action here, and you can click
              on the page to correct anything yourself.
            </p>
          </div>
        )}

        {/* What the AI is doing right now */}
        {busy && step && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-black/75 text-white text-sm px-4 py-2 rounded-full flex items-center gap-2 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />
            {step}
          </div>
        )}

        {!busy && state.open && !pending && (
          <div className="absolute bottom-2 right-3 text-[11px] text-gray-400 bg-black/50 px-2 py-1 rounded flex items-center gap-1">
            <MousePointerClick className="w-3 h-3" /> Click the page to correct a field
          </div>
        )}

        {/* Permission gate */}
        {pending && (
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black via-black/90 to-transparent pt-10 pb-4 px-4">
            <div className="max-w-xl mx-auto bg-gray-900 border border-amber-400/40 rounded-xl p-4 shadow-2xl">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-6 h-6 text-amber-300 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-white font-medium">Your permission is needed</p>
                  <p className="text-gray-300 text-sm">
                    The AI wants to press <b>“{pending.text || pending.button || 'Submit'}”</b>. Check the form above.
                    Say <b>“yes / haan”</b> or press Approve.
                  </p>
                </div>
              </div>
              <div className="flex gap-2 mt-3 justify-end">
                <button onClick={onReject} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-gray-200 text-sm">
                  <Pencil className="w-4 h-4" /> Make changes
                </button>
                <button onClick={onApprove} className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium">
                  <ShieldCheck className="w-4 h-4" /> Approve & submit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Manual correction: type into the field you clicked */}
      {showType && state.open && (
        <form onSubmit={typeText} className="flex items-center gap-2 px-3 py-2 bg-black/40 border-t border-white/10">
          <span className="text-xs text-gray-400 whitespace-nowrap">Type into selected field:</span>
          <input value={typing} onChange={(e) => setTyping(e.target.value)} autoFocus
            className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1 text-sm text-white outline-none focus:border-blue-500" />
          <button type="submit" className="px-3 py-1 text-sm bg-blue-600 rounded text-white">Type</button>
          <button type="button" onClick={() => pressKey('Backspace')} className="px-2 py-1 text-xs bg-white/10 rounded text-gray-200">⌫</button>
          <button type="button" onClick={() => pressKey('Tab')} className="px-2 py-1 text-xs bg-white/10 rounded text-gray-200">Tab</button>
          <button type="button" onClick={() => pressKey('Enter')} className="px-2 py-1 text-xs bg-white/10 rounded text-gray-200"><CornerDownLeft className="w-3 h-3" /></button>
          <button type="button" onClick={() => setShowType(false)} className="p-1 text-gray-400"><X className="w-4 h-4" /></button>
        </form>
      )}
    </div>
  )
}
