import * as THREE from 'three'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useAnchors } from './anchors'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
import { projects, skills, spoken, education, internships, achievements } from '../content'
import { get, set, useStore } from '../store'
import {
  drawLeftScreen, drawRightScreen, drawLaptopScreen, drawDiskLabel, drawSpine,
  drawCertificate, drawBadge, drawPlaque, toTexture, diskColours,
} from './textures'

/* Exposure: the lightmaps were scaled x1.36 before saving (ROOM_root extras
   lightmap_intensity = 0.7353) and the Blender renders used +1 stop. */
const EXPOSURE = 2.0
const LM_INTENSITY = 0.7353 * EXPOSURE

const vert = /* glsl */ `
attribute vec2 uv1;
varying vec2 vUv;
varying vec2 vUv1;
void main() {
  vUv = uv;
  vUv1 = uv1;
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
#ifdef USE_ART
uniform sampler2D uArt;
#endif
varying vec2 vUv;
varying vec2 vUv1;
void main() {
#ifdef USE_CUTOUT
  if (texture2D(uMap, vUv).a < 0.5) discard;
#endif
  vec3 c = mix(texture2D(uOff, vUv1).rgb, texture2D(uOn, vUv1).rgb, uMix) * uInt;
#ifdef USE_ART
  c = texture2D(uArt, vUv).rgb * (dot(c, vec3(0.3333)) * 1.35 + 0.015);
#endif
  gl_FragColor = vec4(c, uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const glassFrag = /* glsl */ `
uniform sampler2D uDrops;
uniform sampler2D uStreaks;
uniform float uTime;
uniform float uLamp;
varying vec3 vW;
void main() {
  vec2 p = vec2(vW.x - vW.z, vW.y) / 1.35;
  vec3 nd = texture2D(uDrops, p).xyz * 2.0 - 1.0;
  vec3 ns = texture2D(uStreaks, p * vec2(1.0, 0.55) + vec2(0.0, uTime * 0.035)).xyz * 2.0 - 1.0;
  float ed = smoothstep(0.15, 0.95, length(nd.xy));
  float es = smoothstep(0.15, 0.95, length(ns.xy));
  vec2 g = nd.xy * ed + ns.xy * es;
  float side = dot(normalize(g + 1e-4), normalize(vec2(-0.55, 0.85))) * 0.5 + 0.5;
  vec3 warm = vec3(1.0, 0.72, 0.42) * (0.3 + 0.7 * uLamp);
  vec3 cool = vec3(0.45, 0.58, 0.78);
  vec3 col = mix(cool, warm, side) * 0.5;
  gl_FragColor = vec4(col, ed * 0.014 + es * 0.045);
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

function srgb(t, repeat = false) {
  t.colorSpace = THREE.SRGBColorSpace
  t.flipY = false
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.needsUpdate = true
  return t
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
  }), [lmOn, lmOff])

  const glass = useMemo(() => {
    for (const t of [drops, streaks]) {
      t.colorSpace = THREE.NoColorSpace
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.flipY = false
      t.needsUpdate = true
    }
    return new THREE.ShaderMaterial({
      uniforms: { uDrops: { value: drops }, uStreaks: { value: streaks }, uTime: { value: 0 }, uLamp: shared.uMix },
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
        o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(1.25) })
        s[name] = o
        return
      }
      if (!o.geometry.attributes.uv1) return
      const defines = {}
      const uniforms = { ...shared, uOpacity: { value: 1 } }
      if (old.alphaTest > 0 && old.map) {
        defines.USE_CUTOUT = ''
        uniforms.uMap = { value: old.map }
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
    })
  }, [scene, city, glass, shared, gl, lmOn, lmOff])

  useFrame((state, dt) => {
    const lamp = get().lamp ? 1 : 0
    const u = shared.uMix
    u.value += (lamp - u.value) * Math.min(1, dt * 5)
    glass.uniforms.uTime.value = state.clock.elapsedTime
    const s = special.current
    if (s.bulb) s.bulb.color.setRGB(1, 0.78, 0.5).multiplyScalar(0.15 + 5.85 * u.value)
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
      <RuntimeLights anchors={anchors} />
      <Screens special={special} />
      <Disks anchors={anchors} />
      <ShelfBooks anchors={anchors} />
      <Certificates special={special} />
      <Badges anchors={anchors} />
      <Plaques anchors={anchors} />
    </>
  )
}

/* Lights only touch the objects added at runtime (disks, books, badges,
   plaques). The baked room ignores them. */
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
    ]).catch(() => {}).finally(() => live && setOk(true))
    return () => { live = false }
  }, [])
  return ok
}

function Screens({ special }) {
  const id = useStore((s) => s.project)
  const fonts = useFontsReady()
  useEffect(() => {
    if (!fonts) return
    const p = projects.find((x) => x.id === id) || null
    const s = special.current
    const pairs = [['SCREEN_left', drawLeftScreen(p)], ['SCREEN_right', drawRightScreen(p)], ['SCREEN_laptop', drawLaptopScreen(p)]]
    for (const [name, c] of pairs) {
      const mesh = s[name]
      if (!mesh) continue
      const old = mesh.material.map
      mesh.material.map = toTexture(c)
      mesh.material.needsUpdate = true
      old?.dispose()
    }
  }, [id, fonts, special])
  return null
}

/* One floppy disk per featured project, standing in the crate between
   CRATE_start and CRATE_end. Click one and it rises and opens on the monitors. */
function Disks({ anchors }) {
  const fonts = useFontsReady()
  const active = useStore((s) => s.project)
  const [hover, setHover] = useState(null)
  const refs = useRef([])
  const mats = useMemo(() => {
    if (!fonts) return null
    return projects.map((p, i) => {
      const label = new THREE.MeshStandardMaterial({ map: toTexture(drawDiskLabel(p, i), { flip: true }), roughness: 0.55 })
      const body = new THREE.MeshStandardMaterial({ color: diskColours[i % diskColours.length], roughness: 0.5 })
      return [body, body, body, body, label, body]
    })
  }, [fonts])
  const geo = useMemo(() => new THREE.BoxGeometry(0.09, 0.09, 0.0034), [])
  const a = anchors.CRATE_start
  const b = anchors.CRATE_end
  useFrame((_, dt) => {
    refs.current.forEach((m, i) => {
      if (!m) return
      const p = projects[i]
      const lift = active === p.id ? 0.055 : hover === i ? 0.025 : 0
      m.position.y += (m.userData.y0 + lift - m.position.y) * Math.min(1, dt * 10)
    })
  })
  if (!a || !b || !mats) return null
  const n = projects.length
  return projects.map((p, i) => {
    const t = (i + 0.5) / n
    const pos = new THREE.Vector3().lerpVectors(a, b, t)
    const y0 = pos.y + 0.045 - 0.004
    return (
      <mesh
        key={p.id}
        ref={(m) => { refs.current[i] = m; if (m) m.userData.y0 = y0 }}
        geometry={geo}
        material={mats[i]}
        position={[pos.x, y0, pos.z]}
        rotation={[-0.08, 0, 0]}
        onPointerOver={(e) => { e.stopPropagation(); setHover(i); document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { setHover(null); document.body.style.cursor = '' }}
        onClick={(e) => { e.stopPropagation(); set({ project: get().project === p.id ? null : p.id }) }}
      />
    )
  })
}

/* Skill books on the three empty shelves of the left bookcase. The active
   skill group's books slide out towards the room. */
const shelfGroups = () => {
  const groups = skills.map((g) => ({ name: g.group, items: g.items.split(' · ') }))
  groups.push({ name: 'Spoken', items: spoken.map((l) => `${l.name} ${l.level}`) })
  return groups
}

function ShelfBooks({ anchors }) {
  const fonts = useFontsReady()
  const activeSkill = useStore((s) => s.skill)
  const refs = useRef([])
  const groups = useMemo(shelfGroups, [])
  // shelves: 3 (top) languages + spoken, 2 frameworks, 1 data + platforms
  const layout = useMemo(() => [
    { shelf: 'SHELF_3', groups: [0, 4] },
    { shelf: 'SHELF_2', groups: [1] },
    { shelf: 'SHELF_1', groups: [2, 3] },
  ], [])
  const books = useMemo(() => {
    if (!fonts) return []
    const out = []
    for (const row of layout) {
      const s = anchors[row.shelf + '_start']
      const e = anchors[row.shelf + '_end']
      if (!s || !e) continue
      const dir = new THREE.Vector3().subVectors(e, s)
      const len = dir.length()
      dir.normalize()
      let along = 0.03
      row.groups.forEach((gi, k) => {
        if (k > 0) along += 0.07
        groups[gi].items.forEach((item, i) => {
          const h = 0.2 + ((i * 37 + gi * 11) % 7) * 0.012
          const w = 0.028 + ((i * 13 + gi * 5) % 5) * 0.006
          const d = 0.15 + ((i * 7) % 3) * 0.015
          if (along + w > len - 0.02) return
          const p = s.clone().addScaledVector(dir, along + w / 2)
          const tex = toTexture(drawSpine(item, i, gi), { aniso: 4, flip: true })
          const spine = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })
          const body = new THREE.MeshStandardMaterial({ color: '#d9cdb0', roughness: 0.9 })
          out.push({ key: `${gi}-${i}`, group: gi, pos: p, w, h, d, mats: [spine, body, body, body, body, body], lean: i === groups[gi].items.length - 1 ? 0.06 : 0 })
          along += w + 0.002
        })
      })
    }
    return out
  }, [fonts, anchors, groups, layout])
  useFrame((_, dt) => {
    refs.current.forEach((m, i) => {
      const b = books[i]
      if (!m || !b) return
      const out = activeSkill === b.group ? 0.09 + (i % 3) * 0.008 : 0
      const x = b.pos.x + 0.03 + out
      m.position.x += (x - m.position.x) * Math.min(1, dt * 7)
    })
  })
  return books.map((b, i) => (
    <mesh
      key={b.key}
      ref={(m) => (refs.current[i] = m)}
      position={[b.pos.x + 0.03, b.pos.y + b.h / 2, b.pos.z]}
      rotation={[b.lean, 0, 0]}
      material={b.mats}
    >
      <boxGeometry args={[b.d, b.h, b.w]} />
    </mesh>
  ))
}

function Certificates({ special }) {
  const fonts = useFontsReady()
  useEffect(() => {
    if (!fonts) return
    education.slice(0, 2).forEach((ed, i) => {
      const u = special.current[`FRAME_edu_${i + 1}_art`]
      if (u) u.value = toTexture(drawCertificate(ed))
    })
  }, [fonts, special])
  return null
}

/* Lanyard badges on the hooks, one per internship. */
function Badges({ anchors }) {
  const fonts = useFontsReady()
  const refs = useRef([])
  const items = useMemo(() => {
    if (!fonts) return []
    return internships.slice(0, 4).map((job, i) => ({
      job,
      a: anchors[`HOOK_${i + 1}_anchor`],
      mat: new THREE.MeshStandardMaterial({ map: toTexture(drawBadge(job, i), { flip: true }), roughness: 0.45 }),
    })).filter((x) => x.a)
  }, [fonts, anchors])
  useFrame((st) => {
    refs.current.forEach((g, i) => {
      if (g) g.rotation.z = Math.sin(st.clock.elapsedTime * 0.9 + i * 1.7) * 0.025
    })
  })
  const strap = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a3a5a', roughness: 0.8 }), [])
  return items.map((it, i) => (
    <group key={i} ref={(g) => (refs.current[i] = g)} position={[it.a.x, it.a.y, it.a.z - 0.004]}>
      <mesh position={[-0.019, -0.068, 0.0015]} rotation={[0, 0, 0.27]} material={strap}>
        <boxGeometry args={[0.012, 0.14, 0.002]} />
      </mesh>
      <mesh position={[0.019, -0.068, 0.0015]} rotation={[0, 0, -0.27]} material={strap}>
        <boxGeometry args={[0.012, 0.14, 0.002]} />
      </mesh>
      <mesh position={[0, -0.142, 0.001]} material={strap}>
        <boxGeometry args={[0.03, 0.012, 0.003]} />
      </mesh>
      <mesh position={[0, -0.2, 0]} rotation={[0, Math.PI, 0]} material={it.mat}>
        <planeGeometry args={[0.064, 0.1]} />
      </mesh>
    </group>
  ))
}

/* Small brass plaques for the hackathon results on the awards shelf. */
function Plaques({ anchors }) {
  const fonts = useFontsReady()
  const a = anchors.AWARD_start
  const b = anchors.AWARD_end
  const items = useMemo(() => {
    if (!fonts || !a || !b) return []
    const wood = new THREE.MeshStandardMaterial({ color: '#3b2618', roughness: 0.55 })
    return achievements.map((ach, i) => {
      const t = (i + 1) / (achievements.length + 1)
      const p = new THREE.Vector3().lerpVectors(a, b, t)
      const face = new THREE.MeshStandardMaterial({ map: toTexture(drawPlaque(ach), { flip: true }), roughness: 0.32, metalness: 0.55 })
      return { p, wood, face, h: 0.16 - i * 0.015 }
    })
  }, [fonts, a, b])
  return items.map((it, i) => (
    <group key={i} position={[it.p.x - 0.02, it.p.y, it.p.z]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, it.h / 2 + 0.012, 0]} rotation={[-0.12, 0, 0]} material={it.wood}>
        <boxGeometry args={[it.h * 1.33, it.h, 0.018]} />
      </mesh>
      <mesh position={[0, it.h / 2 + 0.012 + 0.001, 0.0102]} rotation={[-0.12, 0, 0]} material={it.face}>
        <planeGeometry args={[it.h * 1.2, it.h * 0.88]} />
      </mesh>
      <mesh position={[0, 0.006, 0.01]} material={it.wood}>
        <boxGeometry args={[it.h * 1.4, 0.012, 0.07]} />
      </mesh>
    </group>
  ))
}

useGLTF.preload('/room/room.glb')
useGLTF.preload('/room/city.glb')
