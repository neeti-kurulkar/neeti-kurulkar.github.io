import * as THREE from 'three'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { EffectComposer, Bloom, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode, Effect } from 'postprocessing'
import Room from './Room'
import { useAnchors } from './anchors'
import { STOPS, INTRO, view } from './stops'
import { set, get, useStore } from '../store'

class ExposureEffect extends Effect {
  constructor() {
    super('Exposure', 'uniform float exposure; void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) { outputColor = vec4(inputColor.rgb * exposure, inputColor.a); }', {
      uniforms: new Map([['exposure', new THREE.Uniform(1)]]),
    })
  }
}
const exposureEffect = new ExposureEffect()

const smooth = (t) => t * t * (3 - 2 * t)
const easeOut = (t) => 1 - Math.pow(1 - t, 3)

function Rig() {
  const { scene } = useGLTF('/room/room.glb')
  const anchors = useAnchors(scene)
  const { camera, size, pointer } = useThree()
  const sections = useRef([])
  const cur = useRef(null)

  const stops = useMemo(() => {
    const out = {}
    for (const k of Object.keys(STOPS)) {
      const s = STOPS[k]
      const cam = s.cam ? new THREE.Vector3(...s.cam) : anchors[`CAM_${k}`]?.clone()
      const look = s.look ? new THREE.Vector3(...s.look) : anchors[`LOOK_${k}`]?.clone()
      if (cam && look) out[k] = { cam, look, hfov: s.hfov, shift: s.shift, exp: s.exp }
    }
    return out
  }, [anchors])

  useEffect(() => {
    const measure = () => {
      sections.current = [...document.querySelectorAll('[data-stop]')].map((el) => ({
        stop: el.dataset.stop,
        top: el.getBoundingClientRect().top + window.scrollY,
      }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(document.body)
    window.addEventListener('resize', measure)
    return () => { ro.disconnect(); window.removeEventListener('resize', measure) }
  }, [])

  const reduce = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const intro = useMemo(() => ({
    cam: new THREE.Vector3(...INTRO.cam), look: new THREE.Vector3(...INTRO.look),
    start: -1, skip: reduce || window.scrollY > window.innerHeight * 0.5,
  }), [reduce])
  const tmp = useMemo(() => ({ cam: new THREE.Vector3(), look: new THREE.Vector3(), right: new THREE.Vector3() }), [])

  useFrame((_, dt) => {
    const secs = sections.current.filter((s) => stops[s.stop])
    if (!secs.length) return
    const y = window.scrollY
    const vh = window.innerHeight
    const first = stops[secs[0].stop]
    const tc = tmp.cam.copy(first.cam)
    const tl = tmp.look.copy(first.look)
    let hfov = first.hfov
    let shift = first.shift
    let exp = first.exp
    for (let k = 1; k < secs.length; k++) {
      const s = stops[secs[k].stop]
      const a = secs[k].top - 0.95 * vh
      const b = secs[k].top - 0.05 * vh
      const t = smooth(THREE.MathUtils.clamp((y - a) / (b - a), 0, 1))
      if (t <= 0) break
      tc.lerp(s.cam, t)
      tl.lerp(s.look, t)
      hfov += (s.hfov - hfov) * t
      shift += (s.shift - shift) * t
      exp += (s.exp - exp) * t
    }
    // the opening shot: pull back from the glass into the hero framing
    if (!intro.skip) {
      const now = performance.now() / 1000
      // the clock starts once the room has drawn and begun to fade in
      if (intro.start < 0 && get().ready) intro.start = now + 0.25
      if (intro.start < 0) intro.start = Infinity
      if (intro.start === Infinity && get().ready) intro.start = now + 0.25
      const t = Number.isFinite(intro.start) ? THREE.MathUtils.clamp((now - intro.start) / INTRO.seconds, 0, 1) : 0
      const e = easeOut(t)
      if (t < 1) {
        tc.lerpVectors(intro.cam, tc, e)
        tl.lerpVectors(intro.look, tl, e)
        hfov = INTRO.hfov + (hfov - INTRO.hfov) * e
        shift *= e
      } else intro.skip = true
    }
    const portrait = size.width < size.height * 0.9
    if (portrait) shift = 0
    // gentle parallax from the pointer
    if (!reduce && !portrait) {
      const fwd = tmp.right.subVectors(tl, tc).normalize()
      const right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize()
      tc.addScaledVector(right, pointer.x * 0.035).addScaledVector(camera.up, pointer.y * 0.02)
    }
    if (!cur.current) cur.current = { cam: tc.clone(), look: tl.clone(), hfov, shift, exp }
    const c = cur.current
    const k = reduce || !intro.skip ? 1 : 1 - Math.exp(-dt * 4.5)
    c.cam.lerp(tc, k)
    c.look.lerp(tl, k)
    c.hfov += (hfov - c.hfov) * k
    c.shift += (shift - c.shift) * k
    c.exp += (exp - c.exp) * k
    view.exposure = c.exp
    exposureEffect.uniforms.get('exposure').value = c.exp
    camera.position.copy(c.cam)
    camera.lookAt(c.look)
    const aspect = size.width / size.height
    let vfov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(c.hfov / 2)) / aspect))
    vfov = THREE.MathUtils.clamp(vfov, 30, portrait ? 78 : 70)
    camera.fov = vfov
    const w = size.width
    const h = size.height
    camera.setViewOffset(w, h, -c.shift * w, 0, w, h)
    camera.updateProjectionMatrix()
  })
  return null
}

/* Compile every shader before the first frame, in parallel where the
   browser supports it, instead of one by one as each object first draws
   (which froze the page for seconds). The frame loop waits meanwhile. */
function Warmup() {
  const { gl, scene, camera } = useThree()
  const setFrameloop = useThree((s) => s.setFrameloop)
  useLayoutEffect(() => {
    let live = true
    setFrameloop('never')
    // the effects pipeline draws the scene into an offscreen half-float
    // buffer, and shaders are built per target, so compile for one of those
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })
    const before = gl.getRenderTarget()
    gl.setRenderTarget(target)
    const compiled = gl.compileAsync(scene, camera) // creates the programs synchronously, then waits
    gl.setRenderTarget(before)
    compiled
      .catch(() => {})
      .finally(() => {
        target.dispose()
        if (live) setFrameloop('always')
      })
    return () => { live = false; setFrameloop('always') }
  }, [gl, scene, camera, setFrameloop])
  return null
}

function Ready() {
  const n = useRef(0)
  useFrame(() => {
    n.current += 1
    if (n.current === 3) set({ ready: true })
  })
  return null
}

export default function Stage() {
  const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches
  const ready = useStore((st) => st.ready)
  return (
    <div className={`stage ${ready ? 'is-ready' : ''}`} aria-hidden="true">
      <Canvas
        dpr={mobile ? [1, 1.5] : [1, 1.75]}
        gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: THREE.NoToneMapping, stencil: false }}
        camera={{ fov: 55, near: 0.03, far: 9000, position: [0, 1.28, 1.7] }}
        onCreated={({ gl }) => gl.setClearColor('#05070a')}
        eventSource={document.getElementById('root')}
        eventPrefix="client"
      >
        <Suspense fallback={null}>
          <Room />
          <Rig />
          <Warmup />
          <Ready />
        </Suspense>
        <EffectComposer multisampling={mobile ? 0 : 4} enableNormalPass={false}>
          <primitive object={exposureEffect} />
          <Bloom mipmapBlur luminanceThreshold={0.95} luminanceSmoothing={0.25} intensity={0.5} radius={0.7} />
          <ToneMapping mode={ToneMappingMode.AGX} />
          <Vignette offset={0.3} darkness={0.5} />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
