import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Play, Pause, Volume2, Volume1, VolumeX, Plus, Minus, RotateCcw, RotateCw, SkipBack,
  Maximize, Minimize, Gauge, ExternalLink, X
} from 'lucide-react'
import { useLang } from '../lib/lang'
import { media, mediaSaid } from '../lib/media'

const T = {
  en: {
    player: 'Video player', play: 'Play', pause: 'Pause', louder: 'Volume up', softer: 'Volume down',
    mute: 'Sound off', unmute: 'Sound on', volume: 'Volume', back: 'Back 10 seconds', forward: 'Forward 10 seconds',
    restart: 'Play from the start', speed: 'Speed', full: 'Full screen', exitFull: 'Exit full screen',
    seek: 'Position in the video', mine: 'Play in my own browser', close: 'Close the player'
  },
  hi: {
    player: 'वीडियो प्लेयर', play: 'चलाएँ', pause: 'रोकें', louder: 'आवाज़ बढ़ाएँ', softer: 'आवाज़ कम करें',
    mute: 'आवाज़ बंद', unmute: 'आवाज़ चालू', volume: 'आवाज़', back: '10 सेकंड पीछे', forward: '10 सेकंड आगे',
    restart: 'शुरू से चलाएँ', speed: 'रफ़्तार', full: 'पूरी स्क्रीन', exitFull: 'पूरी स्क्रीन बंद',
    seek: 'वीडियो में जगह', mine: 'अपने ब्राउज़र में चलाएँ', close: 'प्लेयर बंद करें'
  }
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]
const ORIGIN = 'https://www.youtube-nocookie.com'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const fmt = (s) => {
  s = Math.max(0, Math.floor(s || 0))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

/**
 * The YouTube player on the live screen, with big, simple controls.
 * Talks to the embedded player with YouTube's postMessage commands.
 */
export default function MediaPlayer ({ videoId, onClose }) {
  const { lang } = useLang()
  const t = T[lang]
  const frame = useRef(null)
  const box = useRef(null)
  const [info, setInfo] = useState({ volume: 100, muted: false, time: 0, duration: 0, state: -1, rate: 1 })
  const infoRef = useRef(info)
  infoRef.current = info
  const [toast, setToast] = useState('')
  const [full, setFull] = useState(false)
  const toastTimer = useRef(null)
  const ducked = useRef(null) // volume to go back to after ducking

  const post = useCallback((func, args = []) => {
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: 1, channel: 'widget' }), ORIGIN)
  }, [])

  const flash = useCallback((text) => {
    setToast(text)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 1600)
  }, [])

  // Listen to what the player reports (volume, time, playing or paused).
  useEffect(() => {
    const onMsg = (e) => {
      if (e.origin !== ORIGIN || e.source !== frame.current?.contentWindow) return
      let d
      try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data } catch { return }
      const i = d?.info
      if (!i || typeof i !== 'object') return
      setInfo((o) => ({
        volume: typeof i.volume === 'number' && ducked.current == null ? i.volume : o.volume,
        muted: typeof i.muted === 'boolean' ? i.muted : o.muted,
        time: typeof i.currentTime === 'number' ? i.currentTime : o.time,
        duration: typeof i.duration === 'number' && i.duration > 0 ? i.duration : o.duration,
        state: typeof i.playerState === 'number' ? i.playerState : o.state,
        rate: typeof i.playbackRate === 'number' ? i.playbackRate : o.rate
      }))
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [])

  // Ask the player to start reporting once it has loaded.
  const onLoad = () => {
    const hello = () => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), ORIGIN)
    hello()
    setTimeout(hello, 800)
  }

  const setVolume = useCallback((v) => {
    v = clamp(Math.round(v), 0, 100)
    ducked.current = null
    post('setVolume', [v])
    if (v > 0) post('unMute')
    setInfo((o) => ({ ...o, volume: v, muted: v === 0 ? o.muted : false }))
  }, [post])

  const seekBy = useCallback((sec) => {
    const to = clamp(infoRef.current.time + sec, 0, infoRef.current.duration || 1e9)
    post('seekTo', [to, true])
    setInfo((o) => ({ ...o, time: to }))
  }, [post])

  const setRate = useCallback((r) => { post('setPlaybackRate', [r]); setInfo((o) => ({ ...o, rate: r })) }, [post])

  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else box.current?.requestFullscreen?.().catch(() => {})
  }, [])

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === box.current)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  const command = useCallback((action, value) => {
    const i = infoRef.current
    const step = SPEEDS.indexOf(i.rate) < 0 ? 2 : SPEEDS.indexOf(i.rate)
    switch (action) {
      case 'play': post('playVideo'); setInfo((o) => ({ ...o, state: 1 })); break
      case 'pause': post('pauseVideo'); setInfo((o) => ({ ...o, state: 2 })); break
      case 'toggle': return command(i.state === 1 ? 'pause' : 'play')
      case 'volume_up': setVolume((i.muted ? 0 : i.volume) + 10); break
      case 'volume_down': setVolume(i.volume - 10); break
      case 'set_volume': setVolume(value ?? 50); break
      case 'mute': post('mute'); setInfo((o) => ({ ...o, muted: true })); break
      case 'unmute': post('unMute'); setInfo((o) => ({ ...o, muted: false })); break
      case 'forward': seekBy(value || 10); break
      case 'back': seekBy(-(value || 10)); break
      case 'restart': post('seekTo', [0, true]); post('playVideo'); setInfo((o) => ({ ...o, time: 0 })); break
      case 'faster': setRate(SPEEDS[Math.min(SPEEDS.length - 1, step + 1)]); break
      case 'slower': setRate(SPEEDS[Math.max(0, step - 1)]); break
      case 'normal_speed': setRate(1); break
      case 'fullscreen': toggleFull(); break
      case 'stop': post('stopVideo'); onClose?.(); break
      default: return
    }
    const v = action === 'set_volume' ? clamp(value ?? 50, 0, 100)
      : action === 'volume_up' ? clamp((i.muted ? 0 : i.volume) + 10, 0, 100)
        : action === 'volume_down' ? clamp(i.volume - 10, 0, 100) : value
    flash(mediaSaid(action, v, lang))
  }, [post, setVolume, seekBy, setRate, toggleFull, flash, onClose, lang])

  // Lower the sound while someone is talking, so the mic and the user can hear.
  const duck = useCallback((on) => {
    const i = infoRef.current
    if (on && ducked.current == null && !i.muted && i.state === 1) {
      ducked.current = i.volume
      post('setVolume', [Math.round(i.volume * 0.25)])
    } else if (!on && ducked.current != null) {
      post('setVolume', [ducked.current])
      ducked.current = null
    }
  }, [post])

  useEffect(() => media.attach({ command, duck }), [command, duck])

  // Controls fade away after a few seconds of no mouse movement while playing.
  const [awake, setAwake] = useState(true)
  const hovering = useRef(false)
  const controls = useRef(null)
  const hideTimer = useRef(null)
  const poke = useCallback(() => {
    setAwake(true)
    clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => {
      const el = document.activeElement
      const keyboardInside = controls.current?.contains(el) && el.matches(':focus-visible')
      if (!hovering.current && !keyboardInside) setAwake(false)
    }, 2500)
  }, [])
  useEffect(() => { poke(); return () => clearTimeout(hideTimer.current) }, [poke])
  useEffect(() => () => clearTimeout(toastTimer.current), [])

  // Keyboard shortcuts while the player area has focus.
  const onKeyDown = (e) => {
    const map = { ' ': 'toggle', k: 'toggle', ArrowUp: 'volume_up', ArrowDown: 'volume_down', ArrowRight: 'forward', ArrowLeft: 'back', m: i => (i.muted ? 'unmute' : 'mute'), f: 'fullscreen' }
    let a = map[e.key]
    if (typeof a === 'function') a = a(infoRef.current)
    if (a) { e.preventDefault(); command(a) }
  }

  const playing = info.state === 1
  const vol = info.muted ? 0 : info.volume
  const VolIcon = vol === 0 ? VolumeX : vol < 50 ? Volume1 : Volume2
  const btn = 'w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-white hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white'

  const shown = awake || !playing

  return (
    <div ref={box} onKeyDown={onKeyDown} onFocus={poke} className="absolute inset-0 bg-black">
      <iframe ref={frame} key={videoId} title={t.player} onLoad={onLoad} className="absolute inset-0 w-full h-full border-0"
        src={`${ORIGIN}/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      {toast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/75 text-white text-lg font-semibold px-5 py-2 rounded-full pointer-events-none" aria-live="polite">
          {toast}
        </div>
      )}

      {/* While hidden, moving the mouse or tapping near the bottom brings the controls back. */}
      {!shown && (
        <div className="absolute inset-x-0 bottom-0 h-24" onMouseMove={poke} onTouchStart={poke} onClick={poke} aria-hidden="true" />
      )}

      {/* Controls: hide while the video plays, come back on mouse move, tap or pause */}
      <div ref={controls} onMouseEnter={() => { hovering.current = true; poke() }} onMouseMove={poke} onMouseLeave={() => { hovering.current = false; poke() }}
        className={`absolute inset-x-0 bottom-0 text-white px-3 pt-8 pb-2.5 bg-gradient-to-t from-black/90 via-black/70 to-transparent transition-opacity duration-300 ${shown ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
        <div className="flex items-center gap-2 text-xs tabular-nums text-white/70">
          <span>{fmt(info.time)}</span>
          <label className="sr-only" htmlFor="seek">{t.seek}</label>
          <input id="seek" type="range" min="0" max={Math.max(1, Math.floor(info.duration))} step="1" value={Math.min(info.time, info.duration || 0)}
            onChange={(e) => { const v = +e.target.value; post('seekTo', [v, true]); setInfo((o) => ({ ...o, time: v })) }}
            className="flex-1 accent-marigold h-1.5 cursor-pointer" disabled={!info.duration} />
          <span>{fmt(info.duration)}</span>
        </div>

        <div className="mt-1.5 flex items-center gap-1 flex-wrap">
          <button onClick={() => command('toggle')} className={`${btn} !w-12 !h-12 bg-white/10`} aria-label={playing ? t.pause : t.play} title={playing ? t.pause : t.play}>
            {playing ? <Pause className="w-6 h-6" aria-hidden="true" /> : <Play className="w-6 h-6" aria-hidden="true" />}
          </button>
          <button onClick={() => command('back')} className={btn} aria-label={t.back} title={t.back}><RotateCcw className="w-5 h-5" aria-hidden="true" /></button>
          <button onClick={() => command('forward')} className={btn} aria-label={t.forward} title={t.forward}><RotateCw className="w-5 h-5" aria-hidden="true" /></button>
          <button onClick={() => command('restart')} className={`${btn} hidden sm:flex`} aria-label={t.restart} title={t.restart}><SkipBack className="w-5 h-5" aria-hidden="true" /></button>

          {/* Volume */}
          <div className="flex items-center gap-1 ml-1 sm:ml-3 bg-white/10 rounded-full pr-1">
            <button onClick={() => command(info.muted ? 'unmute' : 'mute')} className={btn} aria-label={info.muted ? t.unmute : t.mute} title={info.muted ? t.unmute : t.mute}>
              <VolIcon className="w-5 h-5" aria-hidden="true" />
            </button>
            <button onClick={() => command('volume_down')} className={`${btn} !w-9 !h-9`} aria-label={t.softer} title={t.softer}><Minus className="w-4 h-4" aria-hidden="true" /></button>
            <label className="sr-only" htmlFor="vol">{t.volume}</label>
            <input id="vol" type="range" min="0" max="100" step="5" value={vol} onChange={(e) => setVolume(+e.target.value)}
              className="w-16 sm:w-24 accent-marigold cursor-pointer" />
            <span className="w-8 text-center text-sm tabular-nums" aria-hidden="true">{vol}</span>
            <button onClick={() => command('volume_up')} className={`${btn} !w-9 !h-9`} aria-label={t.louder} title={t.louder}><Plus className="w-4 h-4" aria-hidden="true" /></button>
          </div>

          <div className="ml-auto flex items-center gap-1">
            <label className="hidden md:flex items-center gap-1.5 text-sm text-white/80 bg-white/10 rounded-full pl-3 pr-1 h-11" title={t.speed}>
              <Gauge className="w-4 h-4" aria-hidden="true" />
              <span className="sr-only">{t.speed}</span>
              <select value={info.rate} onChange={(e) => setRate(+e.target.value)} className="bg-transparent text-white outline-none cursor-pointer pr-1">
                {SPEEDS.map((s) => <option key={s} value={s} className="text-ink">{s}×</option>)}
              </select>
            </label>
            <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`} target="_blank" rel="noopener noreferrer"
              className={`${btn} hidden sm:flex`} aria-label={t.mine} title={t.mine}><ExternalLink className="w-5 h-5" aria-hidden="true" /></a>
            <button onClick={toggleFull} className={btn} aria-label={full ? t.exitFull : t.full} title={full ? t.exitFull : t.full}>
              {full ? <Minimize className="w-5 h-5" aria-hidden="true" /> : <Maximize className="w-5 h-5" aria-hidden="true" />}
            </button>
            {onClose && (
              <button onClick={() => command('stop')} className={btn} aria-label={t.close} title={t.close}><X className="w-5 h-5" aria-hidden="true" /></button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
