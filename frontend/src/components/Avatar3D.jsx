import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { speaker } from '../lib/voice'

/**
 * Realistic 3D human head (three.js "facecap" scan with 52 ARKit blendshapes).
 * - Lips follow the real audio loudness (works for Hindi and English alike)
 * - Natural blinking, breathing/idle head motion, eye movement
 * - Moods: neutral | listening | thinking | speaking | happy
 */
export default function Avatar3D({ mood = 'neutral' }) {
  const mountRef = useRef(null)
  const moodRef = useRef(mood)
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(true)
  moodRef.current = mood

  useEffect(() => {
    const mount = mountRef.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      setFailed(true)
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    const key = new THREE.DirectionalLight(0xfff1e0, 1.6)
    key.position.set(1, 1.5, 2)
    scene.add(key)
    const rim = new THREE.DirectionalLight(0x9fc4ff, 0.8)
    rim.position.set(-2, 1, -1.5)
    scene.add(rim)

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
    const resize = () => {
      const w = mount.clientWidth || 400
      const h = mount.clientHeight || 400
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(mount)

    const ktx2 = new KTX2Loader().setTranscoderPath('/basis/').detectSupport(renderer)
    const loader = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder)

    let root = null
    const faces = [] // meshes with morph targets
    const eyes = []
    const idx = {} // morph name -> [{mesh, i}]
    let raf = 0
    let disposed = false

    loader.load('/avatar/facecap.glb', (gltf) => {
      if (disposed) return
      root = gltf.scene
      scene.add(root)
      root.traverse((o) => {
        if (o.isMesh && o.morphTargetDictionary) {
          faces.push(o)
          for (const [name, i] of Object.entries(o.morphTargetDictionary)) {
            const k = name.toLowerCase().replace(/[^a-z]/g, '')
            ;(idx[k] = idx[k] || []).push({ mesh: o, i })
          }
        }
        if (o.isMesh && /eye/i.test(o.name) && !o.morphTargetDictionary) eyes.push(o)
        if (o.isMesh && o.material) {
          // The scan's texture is greyscale: tint it to a natural skin tone.
          const mat = o.material.clone()
          if (o.morphTargetDictionary) {
            mat.color = new THREE.Color('#d9a184')
            mat.roughness = 0.55
          } else if (/teeth/i.test(o.name)) {
            mat.color = new THREE.Color('#f1e9dd')
          } else if (/eye/i.test(o.name)) {
            mat.color = new THREE.Color('#5a3b28')
            mat.roughness = 0.15
          }
          o.material = mat
        }
      })

      // Frame the face like a video call
      const box = new THREE.Box3().setFromObject(root)
      const size = box.getSize(new THREE.Vector3())
      const center = box.getCenter(new THREE.Vector3())
      camera.position.set(center.x, center.y + size.y * 0.05, center.z + size.y * 2.1)
      camera.lookAt(center.x, center.y + size.y * 0.02, center.z)
      setLoading(false)
    }, undefined, (err) => {
      console.error('Avatar failed to load', err)
      setFailed(true)
    })

    const set = (name, value) => {
      for (const { mesh, i } of idx[name] || []) mesh.morphTargetInfluences[i] = value
    }
    const get = (name) => {
      const e = (idx[name] || [])[0]
      return e ? e.mesh.morphTargetInfluences[e.i] : 0
    }
    const ease = (name, target, k) => set(name, get(name) + (target - get(name)) * k)

    let nextBlink = performance.now() + 2000
    let blinkStart = 0
    let jaw = 0
    let gaze = { x: 0, y: 0, tx: 0, ty: 0, next: 0 }
    const clock = new THREE.Clock()

    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = clock.getElapsedTime()
      const now = performance.now()
      const m = moodRef.current

      if (root) {
        // Lip sync from real audio level
        const level = speaker.level()
        const target = Math.min(0.75, level * 1.1)
        jaw += (target - jaw) * (target > jaw ? 0.55 : 0.25)
        set('jawopen', jaw)
        set('mouthfunnel', jaw * 0.35 * (0.5 + 0.5 * Math.sin(t * 9)))
        set('mouthpucker', jaw * 0.15 * (0.5 + 0.5 * Math.sin(t * 6.3)))
        set('mouthclose', 0)

        // Blinking
        if (now > nextBlink) { blinkStart = now; nextBlink = now + 2500 + Math.random() * 3500 }
        const b = blinkStart ? Math.max(0, 1 - Math.abs((now - blinkStart) - 80) / 80) : 0
        set('eyeblinkl', b); set('eyeblinkr', b)

        // Mood expressions
        const smile = m === 'happy' ? 0.55 : m === 'speaking' ? 0.12 : m === 'listening' ? 0.18 : 0.08
        ease('mouthsmilel', smile, 0.06); ease('mouthsmiler', smile, 0.06)
        const brow = m === 'listening' ? 0.35 : m === 'thinking' ? 0.5 : 0.05
        ease('browinnerup', brow, 0.06)
        ease('browouterupl', m === 'listening' ? 0.2 : 0, 0.06); ease('browouterupr', m === 'listening' ? 0.2 : 0, 0.06)
        ease('eyesquintl', m === 'thinking' ? 0.3 : 0.05, 0.05); ease('eyesquintr', m === 'thinking' ? 0.3 : 0.05, 0.05)

        // Eye movement: look away while thinking, at the user otherwise
        if (now > gaze.next) {
          gaze.next = now + 1200 + Math.random() * 2500
          gaze.tx = m === 'thinking' ? 0.5 : (Math.random() - 0.5) * 0.3
          gaze.ty = m === 'thinking' ? 0.4 : (Math.random() - 0.5) * 0.15
        }
        gaze.x += (gaze.tx - gaze.x) * 0.08
        gaze.y += (gaze.ty - gaze.y) * 0.08
        set('eyelookoutl', Math.max(0, gaze.x)); set('eyelookinr', Math.max(0, gaze.x))
        set('eyelookinl', Math.max(0, -gaze.x)); set('eyelookoutr', Math.max(0, -gaze.x))
        set('eyelookupl', Math.max(0, gaze.y)); set('eyelookupr', Math.max(0, gaze.y))
        set('eyelookdownl', Math.max(0, -gaze.y)); set('eyelookdownr', Math.max(0, -gaze.y))
        for (const e of eyes) { e.rotation.y = gaze.x * 0.35; e.rotation.x = -gaze.y * 0.3 }

        // Idle head motion (+ nodding a little while speaking)
        const talk = m === 'speaking' ? 1 : 0
        root.rotation.y = Math.sin(t * 0.4) * 0.05 + Math.sin(t * 1.3) * 0.015 * talk
        root.rotation.x = Math.sin(t * 0.55) * 0.025 + jaw * 0.05 + (m === 'listening' ? 0.03 : 0)
        root.rotation.z = Math.sin(t * 0.3) * 0.015 + (m === 'listening' ? 0.04 : 0)
      }
      renderer.render(scene, camera)
    }
    tick()

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      ktx2.dispose()
      pmrem.dispose()
      renderer.dispose()
      mount.removeChild(renderer.domElement)
    }
  }, [])

  if (failed) {
    return (
      <div className="w-full h-full flex items-center justify-center text-8xl select-none">🧑‍💼</div>
    )
  }

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="absolute inset-0" />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm">
          Connecting video…
        </div>
      )}
    </div>
  )
}
