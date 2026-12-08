import React, { useEffect, useRef, useState } from 'react'
import { TalkingHead } from '@met4citizen/talkinghead'
import { speaker } from '../lib/voice'
import { useLang } from '../lib/lang'

/**
 * Full 3D human (MPFB / MakeHuman, CC0), restyled with Indian skin and hair tones, animated by TalkingHead (MIT):
 * natural idle posture, breathing, eye contact, blinking and moods.
 * The mouth follows the real audio loudness, so lip sync works in Hindi and English alike.
 * Moods: neutral | listening | thinking | speaking | happy
 */
const AVATAR_URL = '/avatar/mpfb.glb'

/** Natural look for an Indian helper: warm skin, dark hair, plain shirt, soft skin surface. */
function styleAvatar(head) {
  head.armature?.traverse((o) => {
    if (!o.isMesh) return
    const m = o.material
    const name = m?.name || ''
    if (name === 'Human.body') { m.color.set('#d6a07a'); m.roughness = 0.58 }
    else if (name.includes('ponytail') || name.includes('hair')) { m.color.set('#231812'); m.roughness = 0.55 }
    else if (name.includes('eyebrows')) m.color.set('#140d09')
    else if (name.includes('casualsuit')) { m.map = null; m.color.set('#f1ece2'); m.roughness = 0.9 }
    else return
    m.needsUpdate = true
  })
  if (head.renderer) head.renderer.toneMappingExposure = 1.0
}

export default function Avatar3D({ mood = 'neutral' }) {
  const mountRef = useRef(null)
  const headRef = useRef(null)
  const { pick } = useLang()
  const [state, setState] = useState('loading') // loading | ready | failed
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const node = mountRef.current
    let disposed = false
    let raf = 0
    let head

    try {
      head = new TalkingHead(node, {
        lipsyncModules: [], // our own audio-driven lip sync (works for Hindi too)
        cameraView: 'head', // pulled back a little: head and shoulders, like a video call
        cameraDistance: 0.45,
        cameraY: 0.12,
        cameraRotateEnable: false,
        avatarMute: true,
        avatarIdleEyeContact: 0.85,
        avatarSpeakingEyeContact: 0.8,
        avatarIdleHeadMove: 0.4,
        // Soft studio light: warm key, gentle fill, cool rim to separate him from the background
        lightAmbientColor: 0xfff4ea,
        lightAmbientIntensity: 0.8,
        lightDirectColor: 0xffe2c8,
        lightDirectIntensity: 9,
        lightDirectPhi: 0.9,
        lightDirectTheta: 1.6,
        lightSpotIntensity: 10,
        lightSpotColor: 0xbcd4ff,
        modelFPS: 30
      })
    } catch (e) {
      console.error('Avatar init failed', e)
      setState('failed')
      return
    }
    headRef.current = head
    if (import.meta.env.DEV) window.__avatarHead = head

    head.showAvatar(
      { url: AVATAR_URL, body: 'M', avatarMood: 'happy', lipsyncLang: 'en' },
      (ev) => { if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100)) }
    ).then(() => {
      if (disposed) return
      styleAvatar(head)
      setState('ready')
      head.lookAtCamera(1500)
    }).catch((e) => {
      console.error('Avatar failed to load', e)
      if (!disposed) setState('failed')
    })

    // Audio-driven mouth
    let jaw = 0
    let wasTalking = false
    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (!head.avatar) return
      const level = speaker.level()
      const target = Math.min(0.6, level * 0.55)
      jaw += (target - jaw) * (target > jaw ? 0.5 : 0.22)
      const talking = jaw > 0.02
      if (talking || wasTalking) {
        const t = performance.now() / 1000
        head.setFixedValue('jawOpen', talking ? jaw * 0.55 : null)
        head.setFixedValue('viseme_aa', talking ? jaw * 0.9 : null)
        head.setFixedValue('viseme_O', talking ? jaw * 0.4 * (0.5 + 0.5 * Math.sin(t * 8)) : null)
        head.setFixedValue('viseme_E', talking ? jaw * 0.35 * (0.5 + 0.5 * Math.sin(t * 11 + 1)) : null)
      }
      wasTalking = talking
    }
    tick()

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      try { head.stop() } catch {}
      try { head.renderer?.dispose() } catch {}
      node.innerHTML = ''
      headRef.current = null
    }
  }, [])

  // Moods and gaze
  useEffect(() => {
    const head = headRef.current
    if (!head?.avatar) return
    if (mood === 'happy') head.setMood('happy')
    else head.setMood(mood === 'thinking' ? 'neutral' : 'happy')
    if (mood === 'listening' || mood === 'speaking') head.lookAtCamera(2000)
    if (mood === 'thinking') {
      // glance up and to the side, like someone thinking
      const r = mountRef.current.getBoundingClientRect()
      head.lookAt(r.left + r.width * 0.15, r.top + r.height * 0.05, 1500)
    }
  }, [mood, state])

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="absolute inset-0" />
      {state === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/90 text-sm" role="status">
          <div className="w-40 h-1.5 rounded-full bg-white/15 overflow-hidden">
            <div className="h-full bg-white/70 transition-[width]" style={{ width: `${progress}%` }} />
          </div>
          {pick({ en: 'Connecting video…', hi: 'वीडियो जुड़ रहा है…' })}
        </div>
      )}
      {state === 'failed' && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="w-32 h-32 rounded-full bg-marigold text-ink font-display font-extrabold text-6xl flex items-center justify-center pt-2" aria-label="Aarav">A</span>
        </div>
      )}
    </div>
  )
}
