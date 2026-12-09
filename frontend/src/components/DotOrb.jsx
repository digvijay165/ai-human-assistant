import React, { useEffect, useRef } from 'react'
import { speaker, mic } from '../lib/voice'

/**
 * The assistant's "face": a realistic glass sphere with living light inside, filling its box.
 * Soft room light and floating dust fill the background; the sphere sits on a reflective floor.
 * Calm blue when ready, red while listening (moves with the user's voice), a golden swirl while
 * thinking, and green while speaking (moves with the assistant's real voice).
 *
 * mood: 'neutral' | 'listening' | 'thinking' | 'speaking'
 * demo: animate as if speaking (for pictures of the product, no audio needed)
 * size: sphere size (1 = normal)
 * centerY / centerX: where the sphere sits in its box (0..1), so text and buttons can sit beside or below it
 * dots: detail level (number of floating particles scales with it)
 */
const PALETTE = {
  neutral: [[96, 128, 255], [150, 110, 255], [70, 205, 240]],
  listening: [[255, 84, 104], [255, 140, 90], [230, 60, 150]],
  thinking: [[245, 168, 30], [255, 210, 100], [255, 120, 60]],
  speaking: [[38, 200, 140], [70, 210, 200], [150, 230, 110]]
}

export default function DotOrb({ mood = 'neutral', demo = false, dots = 900, className = '', label, paused = false, centerY = 0.5, centerX = 0.5, size = 1 }) {
  const canvasRef = useRef(null)
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const moodRef = useRef(mood)
  moodRef.current = demo ? 'speaking' : mood
  const cyRef = useRef(centerY)
  cyRef.current = centerY
  const cxRef = useRef(centerX)
  cxRef.current = centerX
  const sizeRef = useRef(size)
  sizeRef.current = size

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0, h = 0, dpr = 1, raf = 0, last = performance.now()
    const s = { level: 0, swirl: 0, t: 0, colors: PALETTE.neutral.map(c => [...c]) }

    // Floating dust / bokeh across the whole box.
    const motes = Array.from({ length: Math.max(24, Math.min(70, Math.round(dots / 14))) }, () => ({
      x: Math.random(), y: Math.random(), z: Math.random(), // z: near (big, blurry) .. far (small)
      v: 0.004 + Math.random() * 0.012, ph: Math.random() * Math.PI * 2, c: Math.floor(Math.random() * 3)
    }))

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = r.width; h = r.height
      canvas.width = Math.max(1, w * dpr); canvas.height = Math.max(1, h * dpr)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const lerp = (a, b, k) => a + (b - a) * k
    const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
    const tint = (c, k) => [lerp(c[0], 255, k), lerp(c[1], 255, k), lerp(c[2], 255, k)]

    // The glowing plasma inside the sphere (also used, flipped and faded, for the floor reflection).
    const drawPlasma = (cx, cy, R, flow, alpha) => {
      const [c0, c1, c2] = s.colors
      const blobs = [
        { c: c0, fx: 0.9, fy: 1.3, ph: 0, r: 0.8 },
        { c: c1, fx: 1.25, fy: 0.75, ph: 2.1, r: 0.7 },
        { c: c2, fx: 0.7, fy: 1.1, ph: 4.2, r: 0.65 },
        { c: tint(c0, 0.5), fx: 1.6, fy: 1.4, ph: 1.0, r: 0.4 }
      ]
      ctx.globalCompositeOperation = 'lighter'
      for (const b of blobs) {
        const tt = s.t * flow
        const bx = cx + Math.cos(tt * b.fx + b.ph) * R * 0.4
        const by = cy + Math.sin(tt * b.fy + b.ph) * R * 0.36
        const br = R * (b.r + 0.12 * Math.sin(tt * 1.7 + b.ph) + s.level * 0.3)
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, br)
        g.addColorStop(0, rgba(b.c, 0.85 * alpha))
        g.addColorStop(0.5, rgba(b.c, 0.3 * alpha))
        g.addColorStop(1, rgba(b.c, 0))
        ctx.fillStyle = g
        ctx.fillRect(cx - R, cy - R, R * 2, R * 2)
      }
      // A bright, hot core that swells with the voice.
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * (0.35 + s.level * 0.35))
      core.addColorStop(0, rgba([255, 255, 255], (0.35 + s.level * 0.5) * alpha))
      core.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = core
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2)
      ctx.globalCompositeOperation = 'source-over'
    }

    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const m = moodRef.current
      const k = 1 - Math.pow(0.003, dt)
      const still = reduce || pausedRef.current

      let lvl = 0
      if (demo) lvl = 0.35 + 0.25 * Math.sin(s.t * 9.1) * Math.sin(s.t * 3.7) + 0.12 * Math.sin(s.t * 17.3)
      else if (m === 'speaking') lvl = Math.min(1, speaker.level() * 1.4)
      else if (m === 'listening') lvl = Math.min(1, mic.level() * 1.3)
      s.level = lerp(s.level, Math.max(0, lvl), m === 'speaking' || m === 'listening' ? 0.3 : k)
      s.swirl = lerp(s.swirl, m === 'thinking' ? 1 : 0, k)
      const target = PALETTE[m] || PALETTE.neutral
      s.colors = s.colors.map((c, i) => c.map((v, j) => lerp(v, target[i][j], k)))
      if (!still) s.t += dt
      const [c0, c1, c2] = s.colors

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const cx = w * cxRef.current
      const cy = h * cyRef.current
      const R = Math.min(w * 0.3, h * 0.31) * sizeRef.current * (1 + 0.02 * Math.sin(s.t * 1.4) + s.level * 0.08)
      const floorY = cy + R * 1.08

      // 1. Room light: two slow beams of coloured light behind the sphere, filling the box.
      const sweep = Math.sin(s.t * 0.25)
      const beamA = ctx.createRadialGradient(cx - w * 0.3 + sweep * w * 0.08, cy - R * 0.6, 0, cx - w * 0.3, cy - R * 0.6, Math.max(w, h) * 0.75)
      beamA.addColorStop(0, rgba(c1, 0.32))
      beamA.addColorStop(1, rgba(c1, 0))
      ctx.fillStyle = beamA
      ctx.fillRect(0, 0, w, h)
      const beamB = ctx.createRadialGradient(cx + w * 0.32 - sweep * w * 0.08, cy + R * 0.2, 0, cx + w * 0.32, cy + R * 0.2, Math.max(w, h) * 0.7)
      beamB.addColorStop(0, rgba(c2, 0.26))
      beamB.addColorStop(1, rgba(c2, 0))
      ctx.fillStyle = beamB
      ctx.fillRect(0, 0, w, h)
      const glow = ctx.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * (3.2 + s.level))
      glow.addColorStop(0, rgba(c0, 0.42 + s.level * 0.3))
      glow.addColorStop(1, rgba(c0, 0))
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w, h)

      // 2. A glossy floor: a light pool and the sphere's soft reflection.
      const pool = ctx.createRadialGradient(cx, floorY, 0, cx, floorY, R * 1.9)
      pool.addColorStop(0, rgba(c0, 0.35 + s.level * 0.2))
      pool.addColorStop(1, rgba(c0, 0))
      ctx.save()
      ctx.translate(cx, floorY)
      ctx.scale(1, 0.22)
      ctx.translate(-cx, -floorY)
      ctx.fillStyle = pool
      ctx.fillRect(cx - R * 2, floorY - R * 2, R * 4, R * 4)
      ctx.restore()
      if (floorY + R * 0.9 < h + R) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, floorY, w, h - floorY)
        ctx.clip()
        const ry = floorY + (floorY - cy) * 0.55
        ctx.translate(cx, ry); ctx.scale(1, -0.55); ctx.translate(-cx, -ry)
        ctx.beginPath(); ctx.arc(cx, ry, R, 0, Math.PI * 2); ctx.clip()
        drawPlasma(cx, ry, R, 0.5 + s.swirl * 1.4 + s.level * 1.6, 0.22)
        ctx.restore()
        const fade = ctx.createLinearGradient(0, floorY, 0, Math.min(h, floorY + R))
        fade.addColorStop(0, 'rgba(22,29,74,0)')
        fade.addColorStop(1, 'rgba(22,29,74,0.6)')
        ctx.fillStyle = fade
        ctx.fillRect(0, floorY, w, h - floorY)
      }

      // 3. Floating dust in the light (far ones behind the sphere).
      const drawMotes = (front) => {
        for (const p of motes) {
          if ((p.z > 0.6) !== front) continue
          if (!still) { p.y -= p.v * dt * (1 + s.level * 2); if (p.y < -0.05) { p.y = 1.05; p.x = Math.random() } }
          const x = (p.x + Math.sin(s.t * 0.3 + p.ph) * 0.015) * w
          const y = p.y * h
          const size = (1 + p.z * 5) * Math.max(1, Math.min(w, h) / 420)
          const a = (0.12 + 0.35 * (1 - Math.abs(p.z - 0.5) * 1.4)) * (0.6 + 0.4 * Math.sin(s.t * 1.3 + p.ph))
          const g = ctx.createRadialGradient(x, y, 0, x, y, size * 2.2)
          g.addColorStop(0, rgba(tint(s.colors[p.c], 0.6), Math.max(0, a)))
          g.addColorStop(1, rgba(tint(s.colors[p.c], 0.6), 0))
          ctx.fillStyle = g
          ctx.fillRect(x - size * 2.2, y - size * 2.2, size * 4.4, size * 4.4)
        }
      }
      drawMotes(false)

      // 4. The glass sphere.
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, R, 0, Math.PI * 2)
      ctx.clip()
      const body = ctx.createRadialGradient(cx, cy - R * 0.15, R * 0.05, cx, cy, R)
      body.addColorStop(0, rgba(c0, 0.45))
      body.addColorStop(0.7, 'rgba(14,18,52,0.92)')
      body.addColorStop(1, 'rgba(8,10,34,0.98)')
      ctx.fillStyle = body
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2)
      drawPlasma(cx, cy + R * 0.05, R, 0.5 + s.swirl * 1.4 + s.level * 1.6, 1)

      // Fine light streaks curling through the plasma (stronger while thinking).
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineWidth = Math.max(1, R / 90)
      for (let i = 0; i < 5; i++) {
        const a0 = s.t * (0.4 + s.swirl * 1.2) * (i % 2 ? -1 : 1) + i * 1.25
        ctx.beginPath()
        for (let j = 0; j <= 40; j++) {
          const u = j / 40
          const ang = a0 + u * Math.PI * 1.4
          const rr = R * (0.25 + 0.55 * u) * (1 + 0.08 * Math.sin(u * 9 + s.t * 2))
          const px = cx + Math.cos(ang) * rr
          const py = cy + Math.sin(ang) * rr * 0.85
          j ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
        }
        ctx.strokeStyle = rgba(tint(s.colors[i % 3], 0.5), 0.08 + s.swirl * 0.14 + s.level * 0.12)
        ctx.stroke()
      }
      ctx.globalCompositeOperation = 'source-over'

      // Edge darkening (gives depth), then a coloured rim light (Fresnel).
      const edge = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R)
      edge.addColorStop(0, 'rgba(6,8,28,0)')
      edge.addColorStop(0.85, 'rgba(6,8,28,0.35)')
      edge.addColorStop(1, 'rgba(6,8,28,0.1)')
      ctx.fillStyle = edge
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2)
      const rim = ctx.createRadialGradient(cx, cy + R * 0.1, R * 0.82, cx, cy, R * 1.02)
      rim.addColorStop(0, rgba(c2, 0))
      rim.addColorStop(1, rgba(tint(c2, 0.4), 0.55 + s.level * 0.35))
      ctx.fillStyle = rim
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2)

      // Reflections on the glass: a big soft window light and a small sharp highlight.
      ctx.save()
      ctx.translate(cx - R * 0.32, cy - R * 0.5)
      ctx.rotate(-0.5)
      ctx.scale(1, 0.55)
      const win = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.55)
      win.addColorStop(0, 'rgba(255,255,255,0.55)')
      win.addColorStop(0.6, 'rgba(255,255,255,0.12)')
      win.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = win
      ctx.fillRect(-R, -R, R * 2, R * 2)
      ctx.restore()
      const spark = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.55, 0, cx - R * 0.42, cy - R * 0.55, R * 0.1)
      spark.addColorStop(0, 'rgba(255,255,255,0.95)')
      spark.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = spark
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2)
      // Light bouncing up from the floor onto the bottom of the sphere.
      const bounce = ctx.createRadialGradient(cx, cy + R * 1.05, R * 0.1, cx, cy + R * 0.9, R * 0.7)
      bounce.addColorStop(0, rgba(tint(c0, 0.3), 0.35))
      bounce.addColorStop(1, rgba(c0, 0))
      ctx.fillStyle = bounce
      ctx.fillRect(cx - R, cy, R * 2, R)
      ctx.restore()

      // Thin bright outline of the glass.
      ctx.beginPath()
      ctx.arc(cx, cy, R, 0, Math.PI * 2)
      ctx.strokeStyle = rgba(tint(c2, 0.7), 0.35 + s.level * 0.3)
      ctx.lineWidth = Math.max(1, R / 120)
      ctx.stroke()

      // Voice: a halo of light that pulses out from the glass when someone talks.
      if (s.level > 0.02) {
        const pulse = ctx.createRadialGradient(cx, cy, R, cx, cy, R * (1.25 + s.level * 0.5))
        pulse.addColorStop(0, rgba(tint(c0, 0.3), 0.35 * s.level + 0.05))
        pulse.addColorStop(1, rgba(c0, 0))
        ctx.fillStyle = pulse
        ctx.beginPath()
        ctx.arc(cx, cy, R * (1.25 + s.level * 0.5), 0, Math.PI * 2)
        ctx.arc(cx, cy, R, 0, Math.PI * 2, true)
        ctx.fill()
      }

      drawMotes(true)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    // Save battery: stop drawing when the tab is hidden or the scene is scrolled out of view.
    let visible = true
    const restart = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden && visible) { last = performance.now(); raf = requestAnimationFrame(frame) }
    }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; restart() })
    io.observe(canvas)
    document.addEventListener('visibilitychange', restart)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', restart) }
  }, [dots, demo])

  return (
    <canvas ref={canvasRef} className={`block w-full h-full ${className}`}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'} />
  )
}
