import * as THREE from 'three'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useAnchors } from './anchors'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF, useTexture, Environment, Lightformer } from '@react-three/drei'
import { person, projects, archive, skills, spoken, education, internships, achievements } from '../content'
import { get, set, useStore } from '../store'
import { STOPS } from './stops'
import {
  drawLeftScreen, drawRightScreen, drawLaptopScreen, drawSpine, drawBookSpine, drawBookCover,
  drawProjectPage, drawEndpaper, drawLeftPage, drawArchiveSpine, drawArchiveCover, drawArchiveLeft, drawArchiveRight, drawCertificate, drawStickyNote, drawBadge, drawLanyard, drawTrophyPlate, toTexture, clothColours,
} from './textures'

/* Exposure: the lightmaps were scaled x1.36 before saving (ROOM_root extras
   lightmap_intensity = 0.7353) and the Blender renders used +1 stop. */
const EXPOSURE = 2.0
const LM_INTENSITY = 0.7353 * EXPOSURE
const SPILL = 0.1 // strength of the monitors' light on the desk

/* Objects the bake left too dark to read. warm follows the lamp, cool is the
   city and screens; albedo stands in for near-black base colours, which would
   otherwise take no light at all. */
const LIFT = {
  KEYBOARD: { spill: 1.5, warm: [0.26, 0.21, 0.15], cool: [0.05, 0.06, 0.08], albedo: { MAT_keyboard_body: [0.028, 0.028, 0.032], MAT_keycaps: [0.045, 0.045, 0.05] } },
  MOUSE: { spill: 1.5, warm: [0.26, 0.21, 0.15], cool: [0.05, 0.06, 0.08], albedo: { MAT_keyboard_body: [0.035, 0.035, 0.04] } },
  PLANT_pothos_trailing: { warm: [0.5, 0.42, 0.3], cool: [0.16, 0.19, 0.24], albedo: { MAT_leaf_variegated: [0.17, 0.22, 0.11] } },
}

const vert = /* glsl */ `
attribute vec2 uv1;
varying vec2 vUv;
varying vec2 vUv1;
varying vec3 vW;
varying vec3 vN;
void main() {
  vUv = uv;
  vUv1 = uv1;
  vW = (modelMatrix * vec4(position, 1.0)).xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const frag = /* glsl */ `
uniform sampler2D uOn;
uniform sampler2D uOff;
uniform float uMix;
uniform float uInt;
uniform float uOpacity;
#ifdef USE_CUTOUT
uniform sampler2D uMap;
#endif
#if defined(USE_ART) || defined(USE_NOTE)
uniform sampler2D uArt;
#endif
#ifdef USE_ALBEDO
uniform sampler2D uAlbedo;
#endif
uniform vec3 uColor;
uniform vec3 uScrP[3];
uniform vec3 uScrN[3];
uniform float uGlow;
uniform float uSpill;
uniform vec3 uLiftWarm;
uniform vec3 uLiftCool;
varying vec2 vUv;
varying vec2 vUv1;
varying vec3 vW;
varying vec3 vN;

/* The monitors are lit at night, so they spill a little cool light onto the
   desk in front of them. The bake has none of it (the screens were dark), so
   it is added live: each screen as a small soft light facing the room. */
vec3 screenSpill() {
  vec3 alb = uColor;
#ifdef USE_ALBEDO
  alb *= texture2D(uAlbedo, vUv).rgb;
#endif
  vec3 n = normalize(vN);
  float g = 0.0;
  for (int i = 0; i < 3; i++) {
    vec3 d = uScrP[i] - vW;
    float r2 = dot(d, d);
    vec3 l = d * inversesqrt(r2);
    float facing = max(dot(-l, uScrN[i]), 0.0);
    float lambert = max(dot(n, l), 0.0);
    float reach = 1.0 - smoothstep(0.35, 0.95, sqrt(r2)); // the desk, not the room
    g += facing * lambert * reach / (0.03 + r2) * (i == 2 ? 0.45 : 1.0);
  }
  return alb * (vec3(0.56, 0.68, 1.0) * g * uGlow * uSpill + uLiftWarm * uMix + uLiftCool);
}

void main() {
#ifdef USE_CUTOUT
  if (texture2D(uMap, vUv).a < 0.5) discard;
#endif
  vec3 c = mix(texture2D(uOff, vUv1).rgb, texture2D(uOn, vUv1).rgb, uMix) * uInt;
  c += screenSpill();
#ifdef USE_ART
  c = texture2D(uArt, vUv).rgb * (dot(c, vec3(0.3333)) * 1.35 + 0.015);
#endif
#ifdef USE_NOTE
  c *= texture2D(uArt, vUv).rgb; // ink over the paper's own lighting
#endif
  gl_FragColor = vec4(c, uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

/* Rain on the glass. Real drops at night are lenses: each shows a small,
   flipped, blurred piece of the city behind it, with a dark rim where the
   light bends away and a glint of the lamp. The city is a flat plate at a
   known distance (CITY_plate), so each drop bends the view ray by its normal
   and reads the skyline where the bent ray lands. Flat glass is left alone. */
const glassFrag = /* glsl */ `
uniform sampler2D uDrops;
uniform sampler2D uStreaks;
uniform sampler2D uCity;
uniform float uCityK;
uniform float uTime;
uniform float uLamp;
varying vec3 vW;

vec2 cityUv(vec3 dir) {
  float t = (-2498.3 - cameraPosition.z) / min(dir.z, -1e-3);
  vec3 p = cameraPosition + dir * t;
  return vec2(mix(-0.4, 1.4, (p.x + 4726.4) / 9452.8), mix(1.9, -0.34, (p.y + 2998.72) / 5238.94));
}

void main() {
  vec2 p = vec2(vW.x - vW.z, vW.y) / 1.05;
  vec2 nd = texture2D(uDrops, p).xy * 2.0 - 1.0;
  // trails stay put; only a slow creep so they are not frozen
  vec2 ns = texture2D(uStreaks, p * vec2(1.0, 0.55) + vec2(0.0, uTime * 0.0035)).xy * 2.0 - 1.0;
  vec2 g = nd + ns * 0.7;
  float s = length(g);
  float mask = smoothstep(0.03, 0.2, s);
  if (mask < 0.004) discard;
  vec3 dir = normalize(vW - cameraPosition);
  vec3 bent = normalize(dir - vec3(g * 0.2, 0.0));
  // side panes look out at the dark, not at the city plate
  float facing = smoothstep(-0.2, -0.55, bent.z);
  vec3 city = texture2D(uCity, cityUv(bent)).rgb * uCityK * facing;
  float rim = smoothstep(0.5, 0.95, s);
  vec3 col = city * (1.0 - 0.5 * rim);
  vec3 n = normalize(vec3(g, 0.55));
  float glint = pow(max(dot(n, normalize(vec3(-0.45, 0.75, 0.5))), 0.0), 28.0);
  col += vec3(1.0, 0.76, 0.5) * glint * (0.05 + 0.22 * uLamp);
  gl_FragColor = vec4(col, mask * 0.82);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const glassVert = /* glsl */ `
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

/* Monitors: the drawn desktop, plus what makes a panel read as a panel: a
   lifted black level, uneven backlight towards the edges, and a faint glass
   reflection at grazing angles. */
const screenVert = /* glsl */ `
varying vec2 vUv;
varying vec3 vN;
varying vec3 vV;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const screenFrag = /* glsl */ `
uniform sampler2D uMap;
uniform float uBright;
uniform float uLamp;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vV;
void main() {
  vec3 c = texture2D(uMap, vUv).rgb;
  c = c * 0.92 + vec3(0.004, 0.006, 0.01);
  vec2 q = (vUv - 0.5) * vec2(1.0, 1.5);
  c *= 1.0 - dot(q, q) * 0.42;
  c *= uBright;
  float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0);
  float fr = pow(1.0 - ndv, 3.0);
  c += vec3(1.0, 0.78, 0.55) * fr * 0.12 * uLamp + vec3(0.55, 0.65, 0.85) * 0.012 * (1.0 - vUv.y);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

function srgb(t, repeat = false) {
  t.colorSpace = THREE.SRGBColorSpace
  t.flipY = false
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.needsUpdate = true
  return t
}

function chairMaterial(part) {
  if (/metal/.test(part)) return new THREE.MeshStandardMaterial({ color: '#8d9198', metalness: 0.9, roughness: 0.32 })
  if (/mesh/.test(part)) return new THREE.MeshStandardMaterial({ color: '#3d4149', roughness: 0.82, metalness: 0.05 })
  return new THREE.MeshStandardMaterial({ color: '#2c2f35', roughness: 0.55, metalness: 0.1 })
}

/* How far into the desk view the page is, from the scroll position: 0 away
   from it, 1 from early in the approach until the camera starts to leave. */
function deskWeight() {
  const sk = document.querySelector('.skills')
  const ed = document.querySelector('.education')
  if (!sk) return 0
  const vh = window.innerHeight
  const ramp = (top) => THREE.MathUtils.clamp((0 - (top - 0.95 * vh)) / (0.9 * vh), 0, 1)
  const arrive = ramp(sk.getBoundingClientRect().top)
  const leave = ed ? ramp(ed.getBoundingClientRect().top) : 0
  return THREE.MathUtils.clamp(Math.min(arrive, 1 - leave) * 2.2, 0, 1)
}

export default function Room() {
  const { scene } = useGLTF('/room/room.glb')
  const city = useGLTF('/room/city.glb')
  const [lmOn, lmOff, drops, streaks] = useTexture([
    '/room/lightmap_on.webp', '/room/lightmap_off.webp',
    '/room/rain_drops_normal.webp', '/room/rain_streaks_normal.webp',
  ])
  const anchors = useAnchors(scene)
  const { gl } = useThree()

  const shared = useMemo(() => ({
    uOn: { value: srgb(lmOn) },
    uOff: { value: srgb(lmOff) },
    uMix: { value: 1 },
    uInt: { value: LM_INTENSITY },
    uScrP: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
    uScrN: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
    uGlow: { value: SPILL },
  }), [lmOn, lmOff])

  const glass = useMemo(() => {
    for (const t of [drops, streaks]) {
      t.colorSpace = THREE.NoColorSpace
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.flipY = false
      t.needsUpdate = true
    }
    return new THREE.ShaderMaterial({
      uniforms: { uDrops: { value: drops }, uStreaks: { value: streaks }, uCity: { value: null }, uCityK: { value: 1 }, uTime: { value: 0 }, uLamp: shared.uMix },
      vertexShader: glassVert,
      fragmentShader: glassFrag,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  }, [drops, streaks, shared])

  const special = useRef({})

  useLayoutEffect(() => {
    const max = gl.capabilities.getMaxAnisotropy()
    lmOn.anisotropy = lmOff.anisotropy = Math.min(8, max)
    const s = special.current
    scene.traverse((o) => {
      // the chair is a group of three parts (frame, metal, fabric) that rolls as one
      if (o.name === 'CHAIR') {
        s.chair = o
        o.userData.home ||= { p: o.position.clone(), r: o.rotation.y }
      }
      if (!o.isMesh) return
      o.frustumCulled = true
      const name = o.name
      const old = (o.userData.orig ||= o.material)
      if (/^WINDOW_glass/.test(name)) {
        o.material = glass
        o.renderOrder = 10
        return
      }
      if (name === 'LAMP_bulb') {
        o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.78, 0.5).multiplyScalar(6) })
        s.bulb = o.material
        return
      }
      if (name === 'LANTERN_flame') {
        o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.6, 0.25).multiplyScalar(5) })
        s.flame = o.material
        return
      }
      if (/^SCREEN_/.test(name)) {
        o.material = new THREE.ShaderMaterial({
          uniforms: { uMap: { value: null }, uBright: { value: 1.35 }, uLamp: shared.uMix },
          vertexShader: screenVert,
          fragmentShader: screenFrag,
        })
        s[name] = o
        return
      }
      // the hooks are polished brass, lit live so they read against the dark panel
      // only the top two hooks carry lanyards
      if (name === 'HOOK_3' || name === 'HOOK_4') {
        o.visible = false
        return
      }
      if (/^HOOK_\d$/.test(name)) {
        o.material = new THREE.MeshStandardMaterial({ color: '#8a7246', metalness: 0.85, roughness: 0.42 })
        return
      }
      // the chair moves, so its bake would be wrong: light its parts live instead
      if (o.parent?.name === 'CHAIR' || name === 'CHAIR') {
        o.material = chairMaterial(old.name)
        return
      }
      if (!o.geometry.attributes.uv1) return
      const defines = {}
      const lift = LIFT[name] || LIFT[o.parent?.name]
      const uniforms = {
        ...shared,
        uOpacity: { value: 1 },
        uColor: { value: lift?.albedo?.[old.name] ? new THREE.Color(...lift.albedo[old.name]) : old.color ? old.color.clone() : new THREE.Color(0.5, 0.5, 0.5) },
        uSpill: { value: lift?.spill ?? 1 },
        uLiftWarm: { value: new THREE.Vector3(...(lift?.warm ?? [0, 0, 0])) },
        uLiftCool: { value: new THREE.Vector3(...(lift?.cool ?? [0, 0, 0])) },
      }
      if (old.map) {
        defines.USE_ALBEDO = ''
        uniforms.uAlbedo = { value: old.map }
      }
      if (old.alphaTest > 0 && old.map) {
        defines.USE_CUTOUT = ''
        uniforms.uMap = { value: old.map }
      }
      if (name === 'STICKY_note') {
        defines.USE_NOTE = ''
        uniforms.uArt = { value: null }
        s[name] = uniforms.uArt
      }
      if (/^FRAME_edu_\d_art$/.test(name)) {
        defines.USE_ART = ''
        uniforms.uArt = { value: null }
        s[name] = uniforms.uArt
      }
      const m = new THREE.ShaderMaterial({
        uniforms, defines, vertexShader: vert, fragmentShader: frag,
        side: old.side, transparent: old.transparent,
      })
      if (old.transparent) {
        uniforms.uOpacity.value = 0.35
        m.depthWrite = false
      }
      o.material = m
    })
    // place the screen lights where the screens are, facing into the room
    scene.updateMatrixWorld(true)
    ;['SCREEN_left', 'SCREEN_right', 'SCREEN_laptop'].forEach((name, i) => {
      const o = s[name]
      if (!o) return
      o.getWorldPosition(shared.uScrP.value[i])
      const n = o.getWorldDirection(shared.uScrN.value[i])
      if (n.z < 0) n.negate()
    })
    city.scene.traverse((o) => {
      if (!o.isMesh) return
      const old = (o.userData.orig ||= o.material)
      const k = (old.emissiveIntensity ?? 1) * EXPOSURE * 0.62
      o.material = new THREE.MeshBasicMaterial({
        map: old.emissiveMap || null,
        color: new THREE.Color(1, 1, 1).multiplyScalar(k),
        side: THREE.DoubleSide,
      })
      if (o.material.map) srgb(o.material.map)
      o.renderOrder = -1
      // the drops on the glass refract this plate
      if (o.name === 'CITY_plate') {
        glass.uniforms.uCity.value = o.material.map
        glass.uniforms.uCityK.value = k
      }
    })
  }, [scene, city, glass, shared, gl, lmOn, lmOff])

  useFrame((state, dt) => {
    const lamp = get().lamp ? 1 : 0
    const u = shared.uMix
    u.value += (lamp - u.value) * Math.min(1, dt * 5)
    glass.uniforms.uTime.value = state.clock.elapsedTime
    const s = special.current
    if (s.bulb) s.bulb.color.setRGB(1, 0.78, 0.5).multiplyScalar(0.15 + 5.85 * u.value)
    // the chair rolls aside while the camera is at the desk
    if (s.chair) {
      // follows the same scroll window the camera uses for the desk, and is
      // fully out of the shot well before the camera settles there
      const near = deskWeight()
      const h = s.chair.userData.home
      const k = Math.min(1, dt * 2.6)
      const tx = h.p.x - 1.1 * near
      const tz = h.p.z + 0.08 * near
      s.chair.position.x += (tx - s.chair.position.x) * k
      s.chair.position.z += (tz - s.chair.position.z) * k
      s.chair.rotation.y += (h.r + 0.6 * near - s.chair.rotation.y) * k
    }
    if (s.flame) {
      const t = state.clock.elapsedTime
      const f = 0.82 + 0.1 * Math.sin(t * 11.3) + 0.08 * Math.sin(t * 23.7 + 1.3)
      s.flame.color.setRGB(1, 0.6, 0.25).multiplyScalar(5 * f)
    }
  })

  return (
    <>
      <primitive object={city.scene} />
      <primitive object={scene} />
      <RuntimeLights />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#ffd2a0" position={[-1.2, 2.4, -1.2]} scale={[2.5, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#9fb7e8" position={[0, 1.6, -4]} scale={[6, 2, 1]} />
        <Lightformer form="ring" intensity={1.6} color="#ffffff" position={[2, 3, 1]} scale={1.2} />
      </Environment>
      <Screens special={special} />
      <ProjectBooks anchors={anchors} />
      <ArchiveBook anchors={anchors} />
      <ShelfDressing anchors={anchors} />
      <Certificates special={special} />
      <Badges anchors={anchors} />
      <Trophies anchors={anchors} />
    </>
  )
}

/* Lights only touch the objects added at runtime (books, badges, trophies).
   The baked room ignores them. */
function RuntimeLights() {
  const key = useRef()
  const target = useMemo(() => new THREE.Object3D(), [])
  useFrame(() => {
    if (key.current) key.current.intensity = THREE.MathUtils.lerp(key.current.intensity, get().lamp ? 1.6 : 0.05, 0.08)
  })
  return (
    <>
      <ambientLight intensity={0.22} color="#9aa8c4" />
      <pointLight ref={key} position={[-0.48, 1.32, -1.66]} color="#ffbe7a" intensity={1.6} distance={4} decay={1.6} />
      <pointLight position={[-2.08, 0.25, -1.86]} color="#ff9a4a" intensity={0.5} distance={2.5} decay={1.8} />
      <primitive object={target} position={[2.12, 1.9, -0.66]} />
      <spotLight position={[1.95, 2.3, -0.66]} target={target} color="#ffd9a0" intensity={6} angle={0.55} penumbra={0.6} distance={2} decay={1.5} />
      <pointLight position={[0.9, 1.05, -1.6]} color="#9fb7e8" intensity={0.35} distance={1.8} decay={1.6} />
      <pointLight position={[-1.2, 1.95, -0.7]} color="#ffcf9a" intensity={0.9} distance={2.4} decay={1.6} />
      {/* soft warm fill on the hooks and lanyards by the right bookcase */}
      <pointLight position={[1.78, 1.82, -1.62]} color="#ffd6a8" intensity={0.32} distance={1.3} decay={1.6} />
    </>
  )
}

function useFontsReady() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    let live = true
    Promise.all([
      document.fonts.load('800 40px "Unbounded"'),
      document.fonts.load('400 40px "Onest"'),
      document.fonts.load('500 40px "Onest"'),
      document.fonts.load('500 40px "Newsreader"'),
      document.fonts.load('400 40px "Newsreader"'),
      document.fonts.load('600 40px "Caveat"'),
    ]).catch(() => {}).finally(() => live && setOk(true))
    return () => { live = false }
  }, [])
  return ok
}

function Screens({ special }) {
  const skill = useStore((st) => st.skill)
  const fonts = useFontsReady()
  const painted = useRef({})
  useEffect(() => {
    if (!fonts) return
    const state = skill >= 0 ? { kind: 'skills', index: skill, skills, spoken } : null
    const pairs = [['SCREEN_left', drawLeftScreen(state)], ['SCREEN_right', drawRightScreen(state)], ['SCREEN_laptop', drawLaptopScreen(state)]]
    for (const [name, c] of pairs) {
      painted.current[name]?.dispose()
      painted.current[name] = toTexture(c)
    }
  }, [skill, fonts])
  // re-attach every frame: the room may rebuild its materials (hot reload, context restore)
  useFrame(() => {
    const s = special.current
    for (const name in painted.current) {
      const u = s[name]?.material.uniforms?.uMap
      if (u && u.value !== painted.current[name]) u.value = painted.current[name]
    }
  })
  return null
}

/* ------------------------------------------------------------------ books
   One cloth-bound book per featured project on the middle shelf of the left
   bookcase (SHELF_2). The active project's book slides out, turns to face the
   camera and opens to the project's page. */
const BOOK = { d: 0.21, h: 0.3, t: 0.052 }
const DURATION = 1.9 // seconds from the shelf to fully open

const clamp01 = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const phase = (p, a, b) => ease(clamp01((p - a) / (b - a)))

function useBookMaterials(fonts) {
  return useMemo(() => {
    if (!fonts) return null
    return projects.map((p, i) => {
      const cloth = new THREE.MeshStandardMaterial({ color: clothColours[i % clothColours.length], roughness: 0.78 })
      const spine = new THREE.MeshStandardMaterial({ map: toTexture(drawBookSpine(p, i), { flip: true, aniso: 8 }), roughness: 0.62 })
      const cover = new THREE.MeshStandardMaterial({ map: toTexture(drawBookCover(p, i), { flip: true }), roughness: 0.66 })
      const end = new THREE.MeshStandardMaterial({ map: toTexture(drawEndpaper(p, i), { flip: true }), roughness: 0.92 })
      const left = new THREE.MeshStandardMaterial({ map: toTexture(drawLeftPage(p, i), { flip: true }), roughness: 0.92 })
      const page = new THREE.MeshStandardMaterial({ map: toTexture(drawProjectPage(p, i), { flip: true }), roughness: 0.92 })
      const edge = new THREE.MeshStandardMaterial({ color: '#e9e3d4', roughness: 0.95 })
      return { cloth, spine, cover, end, left, page, edge }
    })
  }, [fonts])
}

/* A book is pulled by its top edge, slides off the shelf, rises on an arc
   while turning to face the reader, then the cover opens with two leaves
   following it. Closing is the same path backwards. */
function ProjectBooks({ anchors }) {
  const fonts = useFontsReady()
  const mats = useBookMaterials(fonts)
  const active = useStore((st) => st.project)
  const [hover, setHover] = useState(-1)
  const groups = useRef([])
  const covers = useRef([])
  const leaves = useRef([])
  const prog = useRef(projects.map(() => 0))
  const hov = useRef(projects.map(() => 0))
  const lamp = useRef()
  const lampTarget = useMemo(() => new THREE.Object3D(), [])
  const a = anchors.SHELF_2_start
  const b = anchors.SHELF_2_end
  const home = useMemo(() => {
    if (!a || !b) return []
    const dir = new THREE.Vector3().subVectors(b, a).normalize()
    return projects.map((_, i) => {
      const p = a.clone().addScaledVector(dir, 0.14 + i * (BOOK.t + 0.012))
      p.x = -1.962 - BOOK.d / 2
      p.y = a.y + BOOK.h / 2 + 0.001
      return p
    })
  }, [a, b])
  const pose = useMemo(() => {
    const cam = new THREE.Vector3(...STOPS.projects.cam)
    const look = new THREE.Vector3(...STOPS.projects.look)
    const P = cam.clone().lerp(look, 0.34)
    P.y = 1.28
    const m = new THREE.Matrix4().lookAt(P, cam, new THREE.Vector3(0, 1, 0))
    const Q = new THREE.Quaternion().setFromRotationMatrix(m)
    return { P, Q }
  }, [])
  const tmp = useMemo(() => ({
    pulled: new THREE.Vector3(), ctrl: new THREE.Vector3(), pos: new THREE.Vector3(),
    tilt: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.2), q: new THREE.Quaternion(), id: new THREE.Quaternion(),
  }), [])

  useFrame((st, dt) => {
    const t = st.clock.elapsedTime
    let lit = 0
    groups.current.forEach((g, i) => {
      if (!g || !home[i]) return
      const on = active === projects[i].id
      prog.current[i] = clamp01(prog.current[i] + (on ? dt : -dt * 1.25) / DURATION)
      hov.current[i] += ((hover === i && !on ? 1 : 0) - hov.current[i]) * Math.min(1, dt * 8)
      const p = prog.current[i]
      const H = home[i]
      // 1. pull: the top tips out and the book slides forward
      const pa = phase(p, 0, 0.24)
      tmp.pulled.copy(H)
      tmp.pulled.x += 0.11
      tmp.pos.copy(H).lerp(tmp.pulled, pa)
      tmp.pos.x += 0.028 * hov.current[i]
      tmp.q.copy(tmp.id).slerp(tmp.tilt, pa * (1 - phase(p, 0.24, 0.5)))
      // 2. rise on an arc and turn to the reader
      const pb = phase(p, 0.2, 0.72)
      if (pb > 0) {
        tmp.ctrl.copy(tmp.pulled).lerp(pose.P, 0.5)
        tmp.ctrl.y += 0.16
        const u = pb
        const v = 1 - u
        tmp.pos.set(
          v * v * tmp.pulled.x + 2 * v * u * tmp.ctrl.x + u * u * pose.P.x,
          v * v * tmp.pulled.y + 2 * v * u * tmp.ctrl.y + u * u * pose.P.y,
          v * v * tmp.pulled.z + 2 * v * u * tmp.ctrl.z + u * u * pose.P.z,
        )
        tmp.q.slerp(pose.Q, pb)
      }
      // a slow breath while it is held open
      const held = phase(p, 0.85, 1)
      tmp.pos.y += Math.sin(t * 1.1 + i) * 0.004 * held
      g.position.copy(tmp.pos)
      g.quaternion.copy(tmp.q)
      if (held > 0) g.rotateY(Math.sin(t * 0.7 + i) * 0.03 * held)
      // 3. open: cover first, two leaves a beat behind it
      const pc = phase(p, 0.7, 1)
      if (covers.current[i]) covers.current[i].rotation.y = -2.78 * pc
      const l = leaves.current[i] || []
      if (l[0]) l[0].rotation.y = -2.7 * phase(p, 0.76, 1)
      if (l[1]) l[1].rotation.y = -2.62 * phase(p, 0.82, 1)
      lit = Math.max(lit, pc)
    })
    if (lamp.current) lamp.current.intensity = 2.4 * lit
  })

  if (!mats || !home.length) return null
  const { d, h, t } = BOOK
  const hingeZ = -t / 2 + 0.0016
  return (
    <>
      <primitive object={lampTarget} position={pose.P.toArray()} />
      <spotLight ref={lamp} position={[pose.P.x + 0.5, pose.P.y + 0.75, pose.P.z + 0.25]} target={lampTarget} color="#ffe2bd" intensity={0} angle={0.42} penumbra={0.9} distance={2.2} decay={1.4} />
      {projects.map((p, i) => {
        const m = mats[i]
        return (
          <group
            key={p.id}
            ref={(g) => { if (g && !groups.current[i]) g.position.copy(home[i]); groups.current[i] = g }}
            onPointerOver={(e) => { e.stopPropagation(); setHover(i); document.body.style.cursor = 'pointer' }}
            onPointerOut={() => { setHover(-1); document.body.style.cursor = '' }}
            onClick={(e) => { e.stopPropagation(); set({ project: get().project === p.id ? null : p.id }) }}
          >
            {/* text block; its front (-z) face is the right-hand page */}
            <mesh position={[-0.003, 0, 0.002]} material={[m.edge, m.edge, m.edge, m.edge, m.edge, m.page]}>
              <boxGeometry args={[d - 0.008, h - 0.008, t - 0.011]} />
            </mesh>
            <mesh position={[0, 0, t / 2 - 0.0016]} material={m.cloth}>
              <boxGeometry args={[d, h, 0.0032]} />
            </mesh>
            <mesh position={[d / 2 - 0.0016, 0, 0]} material={[m.spine, m.cloth, m.cloth, m.cloth, m.cloth, m.cloth]}>
              <boxGeometry args={[0.0032, h, t]} />
            </mesh>
            {/* two leaves that lift after the cover; the upper one carries the left-hand page */}
            {[0, 1].map((k) => (
              <group key={k} ref={(g) => { (leaves.current[i] ||= [])[k] = g }} position={[d / 2 - 0.004, 0, hingeZ + 0.0026 + k * 0.0016]}>
                <mesh position={[-(d - 0.012) / 2, 0, 0]} material={[m.edge, m.edge, m.edge, m.edge, k === 1 ? m.left : m.edge, m.edge]}>
                  <boxGeometry args={[d - 0.012, h - 0.01, 0.0008]} />
                </mesh>
              </group>
            ))}
            {/* front cover on its hinge */}
            <group ref={(g) => (covers.current[i] = g)} position={[d / 2, 0, hingeZ]}>
              <mesh position={[-d / 2, 0, 0]} material={[m.cloth, m.cloth, m.cloth, m.cloth, m.end, m.cover]}>
                <boxGeometry args={[d, h, 0.0032]} />
              </mesh>
            </group>
          </group>
        )
      })}
    </>
  )
}

/* ------------------------------------------------------------ past work
   One larger book at the end of the project row. Opened, the visitor turns
   its pages: a leaf curls over from the right (or back from the left) and
   the spread underneath is the next project. */
const ABOOK = { d: 0.225, h: 0.32, t: 0.074 }
const FLIP = 0.8 // seconds per page

function useArchivePages(fonts) {
  const [pages, setPages] = useState(null)
  useEffect(() => {
    if (!fonts) return
    let live = true
    const load = (src) => new Promise((res) => {
      if (!src) return res(null)
      const im = new Image()
      im.onload = () => res(im)
      im.onerror = () => res(null)
      im.src = src
    })
    Promise.all(archive.map((a) => load(a.shot?.src))).then((imgs) => {
      if (!live) return
      const opt = { flip: true, aniso: 8 }
      setPages({
        L: archive.map((a, i) => toTexture(drawArchiveLeft(a, i, archive.length), opt)),
        R: archive.map((a, i) => toTexture(drawArchiveRight(a, i, imgs[i]), opt)),
        spine: toTexture(drawArchiveSpine(), opt),
        cover: toTexture(drawArchiveCover(), opt),
      })
    })
    return () => { live = false }
  }, [fonts])
  return pages
}

function bendLeaf(geo, base, w, amount) {
  const pos = geo.attributes.position
  for (let k = 0; k < pos.count; k++) {
    const x = base[k * 3]
    const u = Math.min(1, Math.max(0, -x / w))
    pos.setZ(k, base[k * 3 + 2] - Math.sin(Math.PI * u) * amount * (0.6 + 0.4 * u))
  }
  pos.needsUpdate = true
  geo.computeVertexNormals()
}

function ArchiveBook({ anchors }) {
  const fonts = useFontsReady()
  const pages = useArchivePages(fonts)
  const spread = useStore((st) => st.archive)
  const [hover, setHover] = useState(false)
  const g = useRef()
  const cover = useRef()
  const leaves = useRef([])
  const flipPivot = useRef()
  const st = useRef({ p: 0, hov: 0, shown: 0, flip: null })
  const a = anchors.SHELF_2_start
  const b = anchors.SHELF_2_end
  const { d, h, t } = ABOOK
  const home = useMemo(() => {
    if (!a || !b) return null
    const dir = new THREE.Vector3().subVectors(b, a).normalize()
    const p = a.clone().addScaledVector(dir, 0.14 + projects.length * (BOOK.t + 0.012) + 0.05 + t / 2)
    p.x = -1.962 - d / 2
    p.y = a.y + h / 2 + 0.001
    return p
  }, [a, b, d, h, t])
  const pose = useMemo(() => {
    const cam = new THREE.Vector3(...STOPS.projects.cam)
    const look = new THREE.Vector3(...STOPS.projects.look)
    const P = cam.clone().lerp(look, 0.34)
    P.y = 1.28
    const m = new THREE.Matrix4().lookAt(P, cam, new THREE.Vector3(0, 1, 0))
    return { P, Q: new THREE.Quaternion().setFromRotationMatrix(m) }
  }, [])
  const mats = useMemo(() => {
    if (!pages) return null
    const paperMat = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.92, side: THREE.FrontSide })
    return {
      cloth: new THREE.MeshStandardMaterial({ color: '#2a333e', roughness: 0.8 }),
      spine: new THREE.MeshStandardMaterial({ map: pages.spine, roughness: 0.62 }),
      cover: new THREE.MeshStandardMaterial({ map: pages.cover, roughness: 0.66 }),
      end: new THREE.MeshStandardMaterial({ color: '#d4cdbb', roughness: 0.92 }),
      edge: new THREE.MeshStandardMaterial({ color: '#e9e3d4', roughness: 0.95 }),
      left: paperMat(pages.L[0]),
      right: paperMat(pages.R[0]),
      flipFront: paperMat(pages.R[0]),
      flipBack: paperMat(pages.L[0]),
    }
  }, [pages])
  // the curling leaf: two planes, back to back, bent along their width
  const leaf = useMemo(() => {
    const w = d - 0.012
    const mk = () => {
      const geo = new THREE.PlaneGeometry(w, h - 0.01, 24, 1)
      geo.translate(-w / 2, 0, 0)
      return { geo, base: Float32Array.from(geo.attributes.position.array) }
    }
    return { w, front: mk(), back: mk() }
  }, [d, h])
  const tmp = useMemo(() => ({
    pulled: new THREE.Vector3(), ctrl: new THREE.Vector3(), pos: new THREE.Vector3(),
    tilt: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.2), q: new THREE.Quaternion(), id: new THREE.Quaternion(),
  }), [])

  useFrame((state, dt) => {
    if (!g.current || !home || !mats) return
    const s = st.current
    const on = spread >= 0
    s.p = clamp01(s.p + (on ? dt : -dt * 1.25) / DURATION)
    s.hov += ((hover && !on ? 1 : 0) - s.hov) * Math.min(1, dt * 8)
    const p = s.p
    const pa = phase(p, 0, 0.24)
    tmp.pulled.copy(home)
    tmp.pulled.x += 0.12
    tmp.pos.copy(home).lerp(tmp.pulled, pa)
    tmp.pos.x += 0.028 * s.hov
    tmp.q.copy(tmp.id).slerp(tmp.tilt, pa * (1 - phase(p, 0.24, 0.5)))
    const pb = phase(p, 0.2, 0.72)
    if (pb > 0) {
      tmp.ctrl.copy(tmp.pulled).lerp(pose.P, 0.5)
      tmp.ctrl.y += 0.16
      const u = pb
      const v = 1 - u
      tmp.pos.set(
        v * v * tmp.pulled.x + 2 * v * u * tmp.ctrl.x + u * u * pose.P.x,
        v * v * tmp.pulled.y + 2 * v * u * tmp.ctrl.y + u * u * pose.P.y,
        v * v * tmp.pulled.z + 2 * v * u * tmp.ctrl.z + u * u * pose.P.z,
      )
      tmp.q.slerp(pose.Q, pb)
    }
    const held = phase(p, 0.85, 1)
    tmp.pos.y += Math.sin(state.clock.elapsedTime * 1.1) * 0.004 * held
    g.current.position.copy(tmp.pos)
    g.current.quaternion.copy(tmp.q)
    const pc = phase(p, 0.7, 1)
    if (cover.current) cover.current.rotation.y = -2.78 * pc
    if (leaves.current[0]) leaves.current[0].rotation.y = -2.7 * phase(p, 0.76, 1)
    if (leaves.current[1]) leaves.current[1].rotation.y = -2.62 * phase(p, 0.82, 1)

    // back on the shelf: reset to the first spread
    if (p === 0 && s.shown !== 0) {
      s.shown = 0
      s.flip = null
      mats.left.map = pages.L[0]
      mats.right.map = pages.R[0]
    }
    // turning pages, one at a time, towards the requested spread
    const target = on ? spread : s.shown
    if (!s.flip && held > 0.98 && target !== s.shown) {
      const dir = Math.sign(target - s.shown)
      const to = s.shown + dir
      s.flip = { dir, to, t: 0 }
      if (dir > 0) {
        mats.flipFront.map = pages.R[s.shown]
        mats.flipBack.map = pages.L[to]
        mats.right.map = pages.R[to]
      } else {
        mats.flipFront.map = pages.R[to]
        mats.flipBack.map = pages.L[s.shown]
        mats.left.map = pages.L[to]
      }
      mats.flipFront.needsUpdate = mats.flipBack.needsUpdate = mats.left.needsUpdate = mats.right.needsUpdate = true
    }
    const fp = flipPivot.current
    if (fp) {
      if (s.flip) {
        s.flip.t = Math.min(1, s.flip.t + dt / FLIP)
        const e = ease(s.flip.t)
        const ang = s.flip.dir > 0 ? -2.6 * e : -2.6 * (1 - e)
        fp.visible = true
        fp.rotation.y = ang
        const curl = Math.sin(Math.PI * s.flip.t) * 0.045
        bendLeaf(leaf.front.geo, leaf.front.base, leaf.w, curl)
        bendLeaf(leaf.back.geo, leaf.back.base, leaf.w, curl)
        if (s.flip.t >= 1) {
          if (s.flip.dir > 0) mats.left.map = pages.L[s.flip.to]
          else mats.right.map = pages.R[s.flip.to]
          mats.left.needsUpdate = mats.right.needsUpdate = true
          s.shown = s.flip.to
          s.flip = null
          fp.visible = false
        }
      } else fp.visible = false
    }
  })

  if (!mats || !home) return null
  const hingeZ = -t / 2 + 0.0016
  const blockFront = 0.003 - (t - 0.014) / 2
  return (
    <group
      ref={(o) => { if (o && !g.current) o.position.copy(home); g.current = o }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = '' }}
      onClick={(e) => { e.stopPropagation(); set({ project: null, archive: get().archive >= 0 ? -1 : 0 }) }}
    >
      <mesh position={[-0.003, 0, 0.003]} material={[mats.edge, mats.edge, mats.edge, mats.edge, mats.edge, mats.right]}>
        <boxGeometry args={[d - 0.008, h - 0.008, t - 0.014]} />
      </mesh>
      <mesh position={[0, 0, t / 2 - 0.0016]} material={mats.cloth}>
        <boxGeometry args={[d, h, 0.0032]} />
      </mesh>
      <mesh position={[d / 2 - 0.0016, 0, 0]} material={[mats.spine, mats.cloth, mats.cloth, mats.cloth, mats.cloth, mats.cloth]}>
        <boxGeometry args={[0.0032, h, t]} />
      </mesh>
      {[0, 1].map((k) => (
        <group key={k} ref={(o) => { leaves.current[k] = o }} position={[d / 2 - 0.004, 0, hingeZ + 0.003 + k * 0.0016]}>
          <mesh position={[-(d - 0.012) / 2, 0, 0]} material={[mats.edge, mats.edge, mats.edge, mats.edge, k === 1 ? mats.left : mats.edge, mats.edge]}>
            <boxGeometry args={[d - 0.012, h - 0.01, 0.0008]} />
          </mesh>
        </group>
      ))}
      {/* the leaf being turned; front faces the reader while it lies on the right */}
      <group ref={flipPivot} position={[d / 2 - 0.004, 0, blockFront - 0.0009]} visible={false}>
        <mesh geometry={leaf.front.geo} material={mats.flipFront} rotation={[0, Math.PI, 0]} scale={[-1, 1, 1]} />
        <mesh geometry={leaf.back.geo} material={mats.flipBack} position={[0, 0, 0.0004]} />
      </group>
      <group ref={cover} position={[d / 2, 0, hingeZ]}>
        <mesh position={[-d / 2, 0, 0]} material={[mats.cloth, mats.cloth, mats.cloth, mats.cloth, mats.end, mats.cover]}>
          <boxGeometry args={[d, h, 0.0032]} />
        </mesh>
      </group>
    </group>
  )
}

/* The other two empty shelves: "more work" titles on the top shelf, plain
   books and a short stack on the low one. */
function ShelfDressing({ anchors }) {
  const fonts = useFontsReady()
  const books = useMemo(() => {
    if (!fonts) return []
    const out = []
    const row = (name, items, lettered) => {
      const s = anchors[name + '_start']
      const e = anchors[name + '_end']
      if (!s || !e) return
      const dir = new THREE.Vector3().subVectors(e, s).normalize()
      let along = 0.08
      items.forEach((text, i) => {
        const h = 0.21 + ((i * 37) % 7) * 0.01
        const w = 0.03 + ((i * 13) % 5) * 0.005
        const d = 0.16 + ((i * 7) % 3) * 0.015
        const p = s.clone().addScaledVector(dir, along + w / 2)
        const tex = toTexture(drawSpine(lettered ? text : '', i, name.length), { aniso: 4, flip: true })
        const spine = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 })
        const body = new THREE.MeshStandardMaterial({ color: '#d9cdb0', roughness: 0.9 })
        out.push({ key: name + i, pos: [-1.962 - d / 2, p.y + h / 2, p.z], d, h, w, mats: [spine, body, body, body, body, body] })
        along += w + 0.003
      })
    }
    row('SHELF_3', archive.map((x) => x.name), true)
    row('SHELF_1', Array.from({ length: 9 }, () => ''), false)
    return out
  }, [fonts, anchors])
  return books.map((b) => (
    <mesh key={b.key} position={b.pos} material={b.mats}>
      <boxGeometry args={[b.d, b.h, b.w]} />
    </mesh>
  ))
}

function Certificates({ special }) {
  const fonts = useFontsReady()
  // the two certificates, and the sticky note on the left monitor
  const art = useMemo(() => (fonts ? [
    ...education.slice(0, 2).map((ed, i) => [`FRAME_edu_${i + 1}_art`, toTexture(drawCertificate(ed))]),
    ['STICKY_note', toTexture(drawStickyNote())],
  ] : []), [fonts])
  useEffect(() => () => art.forEach(([, t]) => t.dispose()), [art])
  useFrame(() => {
    for (const [name, t] of art) {
      const u = special.current[name]
      if (u && u.value !== t) u.value = t
    }
  })
  return null
}

/* Lanyard IDs on the top two hooks, one per internship. A woven strap loops
   over the hook down to a metal clasp; the laminated card hangs upright from
   it. Different strap lengths and a slight outward angle put the two cards
   side by side. */
const CARD = { w: 0.054, h: 0.086, r: 0.0032, t: 0.0008 }

function useCardGeometry() {
  return useMemo(() => {
    const { w, h, r } = CARD
    const s = new THREE.Shape()
    const x0 = -w / 2
    const y0 = -h
    s.moveTo(x0 + r, y0)
    s.lineTo(x0 + w - r, y0)
    s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r)
    s.lineTo(x0 + w, y0 + h - r)
    s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h)
    s.lineTo(x0 + r, y0 + h)
    s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r)
    s.lineTo(x0, y0 + r)
    s.quadraticCurveTo(x0, y0, x0 + r, y0)
    const geo = new THREE.ExtrudeGeometry(s, { depth: CARD.t, bevelEnabled: false, curveSegments: 6 })
    // map the face so it reads correctly from the room side (-z)
    const pos = geo.attributes.position
    const uv = geo.attributes.uv
    for (let k = 0; k < pos.count; k++) uv.setXY(k, 1 - (pos.getX(k) - x0) / w, (pos.getY(k) - y0) / h)
    uv.needsUpdate = true
    return geo
  }, [])
}

function Strap({ from, to, mat }) {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  const len = Math.hypot(dx, dy)
  const ang = Math.atan2(dx, -dy)
  return (
    <mesh position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, from[2]]} rotation={[0, 0, ang]} material={mat}>
      <boxGeometry args={[0.013, len, 0.0012]} />
    </mesh>
  )
}

function Badges({ anchors }) {
  const fonts = useFontsReady()
  const geo = useCardGeometry()
  const swings = useRef([])
  const cards = useRef([])
  const layout = [
    { hook: 'HOOK_1_anchor', drop: 0.3, lean: 0.13, z: 0.006 },
    { hook: 'HOOK_2_anchor', drop: 0.115, lean: -0.3, z: 0.0 },
  ]
  const items = useMemo(() => {
    if (!fonts) return []
    return internships.slice(0, 2).map((job, i) => {
      const strapTex = toTexture(drawLanyard(job, i), { flip: true, aniso: 8 })
      strapTex.wrapT = THREE.RepeatWrapping
      strapTex.repeat.set(1, 0.6)
      return {
        job,
        a: anchors[layout[i].hook],
        ...layout[i],
        face: new THREE.MeshPhysicalMaterial({ map: toTexture(drawBadge(job, i, person.name), { flip: true, aniso: 8 }), roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4, color: '#b9b5ad' }),
        edge: new THREE.MeshStandardMaterial({ color: '#a9a59e', roughness: 0.6 }),
        strap: new THREE.MeshStandardMaterial({ map: strapTex, roughness: 0.92, color: '#a4a4a4' }),
      }
    }).filter((x) => x.a)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fonts, anchors])
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8e9196', metalness: 0.9, roughness: 0.4 }), [])
  useFrame((st) => {
    const t = st.clock.elapsedTime
    swings.current.forEach((g, i) => {
      if (!g) return
      const lean = items[i]?.lean || 0
      g.rotation.z = lean + Math.sin(t * 0.8 + i * 2.1) * 0.012
      if (cards.current[i]) cards.current[i].rotation.z = -g.rotation.z + Math.sin(t * 1.3 + i) * 0.02
    })
  })
  return items.map((it, i) => {
    const L = it.drop
    return (
      <group key={it.job.company} position={[it.a.x, it.a.y, it.a.z + it.z]}>
        {/* the strap folded over the hook */}
        <mesh position={[0, 0.002, 0.004]} material={it.strap}>
          <boxGeometry args={[0.013, 0.006, 0.01]} />
        </mesh>
        <group ref={(g) => (swings.current[i] = g)}>
          <Strap from={[-0.0075, 0, 0]} to={[-0.0012, -L + 0.014, 0]} mat={it.strap} />
          <Strap from={[0.0075, 0, -0.0016]} to={[0.0012, -L + 0.014, -0.0016]} mat={it.strap} />
          {/* clasp */}
          <mesh position={[0, -L + 0.009, -0.001]} material={metal}>
            <boxGeometry args={[0.009, 0.012, 0.003]} />
          </mesh>
          <mesh position={[0, -L + 0.002, -0.001]} rotation={[0, 0, 0]} material={metal}>
            <torusGeometry args={[0.0042, 0.001, 8, 20]} />
          </mesh>
          {/* the card, hanging upright from the clasp */}
          <group position={[0, -L - 0.001, -0.0012]}>
            <group ref={(g) => (cards.current[i] = g)}>
              <mesh geometry={geo} material={[it.face, it.edge]} position={[0, 0, -CARD.t]} />
            </group>
          </group>
        </group>
      </group>
    )
  })
}

/* Three trophies on the awards shelf: gold, silver, bronze, each on a wooden
   base with an engraved plate. */
const cupProfile = (s) => [
  [0, 0], [0.012, 0], [0.012, 0.004], [0.005, 0.01], [0.004, 0.05], [0.009, 0.058],
  [0.014, 0.064], [0.03, 0.08], [0.038, 0.1], [0.041, 0.125], [0.04, 0.13], [0.036, 0.128],
].map(([r, y]) => new THREE.Vector2(r * s, y * s))

function Trophies({ anchors }) {
  const fonts = useFontsReady()
  const a = anchors.AWARD_start
  const b = anchors.AWARD_end
  const items = useMemo(() => {
    if (!fonts || !a || !b) return []
    const metals = [
      new THREE.MeshStandardMaterial({ color: '#d8aa4c', metalness: 1, roughness: 0.22 }),
      new THREE.MeshStandardMaterial({ color: '#c9ccd1', metalness: 1, roughness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: '#b6764a', metalness: 1, roughness: 0.3 }),
    ]
    const wood = new THREE.MeshStandardMaterial({ color: '#2b1a10', roughness: 0.5 })
    const order = [1, 0, 2] // tallest in the middle
    return achievements.map((ach, i) => {
      const slot = order.indexOf(i)
      const t = (slot + 1) / (achievements.length + 1)
      const p = new THREE.Vector3().lerpVectors(a, b, t)
      const scale = [1.25, 1.05, 0.95][i] || 1
      const plate = new THREE.MeshStandardMaterial({ map: toTexture(drawTrophyPlate(ach), { flip: true }), metalness: 0.6, roughness: 0.35 })
      return { p, metal: metals[i] || metals[2], wood, plate, scale, geo: new THREE.LatheGeometry(cupProfile(scale), 48) }
    })
  }, [fonts, a, b])
  return items.map((it, i) => (
    <group key={i} position={[it.p.x - 0.03, it.p.y, it.p.z]}>
      <mesh position={[0, 0.02, 0]} material={it.wood}>
        <boxGeometry args={[0.1, 0.04, 0.1]} />
      </mesh>
      <mesh position={[-0.0505, 0.02, 0]} rotation={[0, -Math.PI / 2, 0]} material={it.plate}>
        <planeGeometry args={[0.085, 0.032]} />
      </mesh>
      <mesh position={[0, 0.04, 0]} geometry={it.geo} material={it.metal} />
      {[-1, 1].map((sgn) => (
        <mesh key={sgn} position={[0, 0.04 + 0.1 * it.scale, sgn * 0.043 * it.scale]} rotation={[0, 0, Math.PI / 2]} material={it.metal}>
          <torusGeometry args={[0.018 * it.scale, 0.0035 * it.scale, 10, 24, Math.PI]} />
        </mesh>
      ))}
    </group>
  ))
}

useGLTF.preload('/room/room.glb')
useGLTF.preload('/room/city.glb')
