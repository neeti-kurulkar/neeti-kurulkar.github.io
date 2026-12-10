import * as THREE from 'three'

/* Everything the room shows that comes from content.js is drawn here into
   canvases: the monitors, disk labels, book spines, certificates, badges and
   plaques. One flat language: the page's faces, the room's colours. */

export const C = {
  night: '#0b0d12',
  screen: '#10151d',
  screen2: '#161d27',
  bone: '#ebe5d6',
  muted: '#a79f8d',
  amber: '#e9a64f',
  amberDeep: '#b9772a',
  blue: '#7fa7d9',
  sage: '#8fae8b',
  rose: '#d98b7f',
  ink: '#1b1610',
}

const DISPLAY = '"Unbounded", "Arial Black", sans-serif'
const TEXT = '"Onest", "Segoe UI", system-ui, sans-serif'
const CODE = '"Cascadia Mono", "Consolas", ui-monospace, monospace' // taste-skill-ignore: literal code on the monitors

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

export function toTexture(c, { srgb = true, aniso = 8, flip = false } = {}) {
  const t = new THREE.CanvasTexture(c)
  t.flipY = flip // false for glTF meshes, true for three's own geometry
  t.anisotropy = aniso
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.needsUpdate = true
  return t
}

function wrap(ctx, text, maxW) {
  const words = String(text).split(/\s+/)
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? line + ' ' + w : w
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line)
      line = w
    } else line = test
  }
  if (line) lines.push(line)
  return lines
}

function fit(ctx, text, maxW, size, family, weight = 500) {
  let s = size
  do {
    ctx.font = `${weight} ${s}px ${family}`
    if (ctx.measureText(text).width <= maxW) break
    s -= 2
  } while (s > 10)
  return s
}

/* ---------------------------------------------------------------- monitors */

export function drawLeftScreen(project) {
  const [c, x] = canvas(1600, 900)
  x.fillStyle = C.screen
  x.fillRect(0, 0, 1600, 900)
  if (!project) return drawEditor(c, x)
  // window bar
  x.fillStyle = C.screen2
  x.fillRect(0, 0, 1600, 64)
  x.fillStyle = C.muted
  x.font = `400 26px ${TEXT}`
  x.fillText(`${project.name} · ${project.year}`, 48, 42)
  // title
  x.fillStyle = C.bone
  const ts = fit(x, project.name.toUpperCase(), 1500, 64, DISPLAY, 800)
  x.font = `800 ${ts}px ${DISPLAY}`
  x.fillText(project.name.toUpperCase(), 48, 160)
  // readings, 2 x 2
  const rs = project.readings.slice(0, 4)
  rs.forEach((r, i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const px = 48 + col * 776
    const py = 290 + row * 300
    x.fillStyle = col === 0 && row === 0 ? C.amber : C.bone
    const vs = fit(x, r.v, 700, 104, TEXT, 500)
    x.font = `500 ${vs}px ${TEXT}`
    x.fillText(r.v, px, py + 80)
    x.fillStyle = C.muted
    x.font = `400 32px ${TEXT}`
    wrap(x, r.k, 680).slice(0, 2).forEach((l, j) => x.fillText(l, px, py + 140 + j * 40))
  })
  return c
}

function drawEditor(c, x) {
  x.fillStyle = C.screen2
  x.fillRect(0, 0, 330, 900)
  x.fillStyle = C.muted
  x.font = `400 26px ${TEXT}`
  ;['room', '  src', '    App.jsx', '    Room.jsx', '    content.js', '  public', '    room.glb'].forEach((l, i) =>
    x.fillText(l, 36, 72 + i * 44),
  )
  const lines = [
    ['#c49a6c', 'import'], ['#ebe5d6', ' { projects } '], ['#c49a6c', 'from'], ['#8fae8b', " './content'"], null,
    ['#c49a6c', 'export function'], ['#7fa7d9', ' Monitor'], ['#ebe5d6', '({ disk }) {'], null,
    ['#ebe5d6', '  const p = projects.find(x => x.id === disk)'], null,
    ['#a79f8d', '  // the readings are the point'], null,
    ['#c49a6c', '  return'], ['#ebe5d6', ' <Readings of={p.readings} />'], null,
    ['#ebe5d6', '}'], null, null,
    ['#a79f8d', '// pick a floppy disk from the crate'], null,
  ]
  let lx = 380
  let ly = 80
  let n = 1
  x.font = `400 30px ${CODE}`
  x.fillStyle = '#4b5462'
  x.fillText(String(n), 350 - 30, ly)
  for (const tok of lines) {
    if (tok === null) {
      ly += 46
      lx = 380
      n += 1
      x.fillStyle = '#4b5462'
      x.fillText(String(n).padStart(2, ' '), 350 - 34, ly)
      continue
    }
    x.fillStyle = tok[0]
    x.fillText(tok[1], lx, ly)
    lx += x.measureText(tok[1]).width
  }
  return c
}

export function drawRightScreen(project) {
  const [c, x] = canvas(1600, 900)
  x.fillStyle = project ? '#121820' : C.screen
  x.fillRect(0, 0, 1600, 900)
  if (!project) {
    x.fillStyle = C.bone
    x.font = `800 120px ${DISPLAY}`
    x.fillText('NK', 72, 230)
    x.font = `400 40px ${TEXT}`
    x.fillStyle = C.muted
    ;['MSc AI · Plaksha University', 'AI evaluation and safety'].forEach((l, i) => x.fillText(l, 76, 320 + i * 56))
    x.fillStyle = C.amber
    x.fillRect(76, 520, 520, 92)
    x.fillStyle = C.ink
    x.font = `500 36px ${TEXT}`
    x.fillText('Pick a disk to open it', 108, 578)
    return c
  }
  x.fillStyle = C.muted
  x.font = `400 30px ${TEXT}`
  x.fillText(project.tags.join(' · '), 72, 96)
  x.fillStyle = C.bone
  x.font = `400 40px ${TEXT}`
  const lines = wrap(x, project.blurb, 1440)
  lines.slice(0, 8).forEach((l, i) => x.fillText(l, 72, 190 + i * 58))
  const y0 = 190 + Math.min(lines.length, 8) * 58 + 60
  x.fillStyle = C.amber
  x.font = `500 34px ${TEXT}`
  x.fillText('Stack', 72, y0)
  x.fillStyle = C.bone
  x.font = `400 34px ${TEXT}`
  wrap(x, project.stack.join(', '), 1300).slice(0, 2).forEach((l, i) => x.fillText(l, 200, y0 + i * 48))
  return c
}

export function drawLaptopScreen(project) {
  const [c, x] = canvas(1280, 800)
  x.fillStyle = '#0d1116'
  x.fillRect(0, 0, 1280, 800)
  x.font = `400 30px ${CODE}`
  const out = project
    ? [
        ['#8fae8b', `$ python report.py --project ${project.id}`],
        ['#a79f8d', `loading results … done`],
        ...project.readings.map((r) => ['#ebe5d6', `${r.k.padEnd(24, ' ').slice(0, 30)}  ${r.v}`]),
        ['#a79f8d', ''],
        ['#e9a64f', `limits printed: yes`],
        ['#8fae8b', '$ _'],
      ]
    : [
        ['#8fae8b', '$ npm run dev'],
        ['#a79f8d', '  VITE ready in 412 ms'],
        ['#a79f8d', '  Local:   http://localhost:5173/'],
        ['#a79f8d', ''],
        ['#8fae8b', '$ _'],
      ]
  out.forEach(([col, t], i) => {
    x.fillStyle = col
    x.fillText(t, 48, 80 + i * 54)
  })
  return c
}

/* ---------------------------------------------------------------- objects */

export const diskColours = ['#c9873a', '#36506f', '#5f7a4a', '#8e3f35', '#2f3136', '#a68b5b', '#4e5d6c']

export function drawDiskLabel(project, i) {
  const [c, x] = canvas(512, 512)
  x.fillStyle = diskColours[i % diskColours.length]
  x.fillRect(0, 0, 512, 512)
  // standing in the crate, the label end is the end that shows: label at the top
  x.fillStyle = '#ece6d4'
  x.fillRect(46, 14, 420, 260)
  x.fillStyle = '#c94f3a'
  x.fillRect(46, 256, 420, 18)
  x.fillStyle = '#1b1610'
  const t = project.name.split(':')[0]
  const s = fit(x, t, 380, 44, TEXT, 500)
  x.font = `500 ${s}px ${TEXT}`
  wrap(x, t, 380).slice(0, 3).forEach((l, j) => x.fillText(l, 66, 70 + j * (s + 8)))
  x.font = `400 26px ${TEXT}`
  x.fillStyle = '#5a5248'
  x.fillText(project.year, 66, 238)
  // metal shutter
  x.fillStyle = '#b8b9b6'
  x.fillRect(130, 362, 250, 150)
  x.fillStyle = '#8d8e8b'
  x.fillRect(300, 384, 48, 106)
  return c
}

const spinePalette = ['#6f2f2a', '#2c3c55', '#3e5236', '#b48a45', '#d8cfb8', '#4a3a2c', '#7a5a3a', '#2b2d31', '#5d6b74', '#8a3f2f']

export function drawSpine(text, i, group) {
  const [c, x] = canvas(160, 1024)
  const bg = spinePalette[(i * 3 + group * 5) % spinePalette.length]
  x.fillStyle = bg
  x.fillRect(0, 0, 160, 1024)
  const light = ['#d8cfb8', '#b48a45'].includes(bg)
  const ink = light ? '#2a2118' : '#e3cf9a'
  x.fillStyle = ink
  x.fillRect(0, 70, 160, 6)
  x.fillRect(0, 948, 160, 6)
  x.save()
  x.translate(80, 512)
  x.rotate(Math.PI / 2)
  const s = fit(x, text, 760, 64, TEXT, 500)
  x.font = `500 ${s}px ${TEXT}`
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText(text, 0, 2)
  x.restore()
  return c
}

export function drawCertificate(ed) {
  const [c, x] = canvas(1024, 688)
  x.fillStyle = '#ece5d3'
  x.fillRect(0, 0, 1024, 688)
  x.strokeStyle = '#b9a77f'
  x.lineWidth = 10
  x.strokeRect(34, 34, 956, 620)
  x.fillStyle = '#2a2118'
  x.textAlign = 'center'
  const s = fit(x, ed.school.toUpperCase(), 860, 58, DISPLAY, 800)
  x.font = `800 ${s}px ${DISPLAY}`
  x.fillText(ed.school.toUpperCase(), 512, 230)
  x.font = `400 46px ${TEXT}`
  x.fillText(ed.degree, 512, 340)
  x.fillStyle = '#6b5d48'
  x.font = `400 36px ${TEXT}`
  x.fillText([ed.period, ed.detail].filter(Boolean).join('  ·  '), 512, 430)
  x.fillStyle = '#b9772a'
  x.beginPath()
  x.arc(512, 540, 46, 0, Math.PI * 2)
  x.fill()
  return c
}

export function drawBadge(job, i) {
  const [c, x] = canvas(512, 800)
  x.fillStyle = '#f1ece0'
  x.fillRect(0, 0, 512, 800)
  x.fillStyle = i % 2 ? '#2c3c55' : '#6f2f2a'
  x.fillRect(0, 0, 512, 210)
  x.fillStyle = '#0b0d12'
  x.fillRect(206, 40, 100, 22)
  x.fillStyle = '#f1ece0'
  x.font = `800 44px ${DISPLAY}`
  wrap(x, job.company.replace(/,? (Inc\.|Pvt\. Ltd\.)/, ''), 440).slice(0, 2).forEach((l, j) => x.fillText(l, 36, 130 + j * 52))
  x.fillStyle = '#1b1610'
  x.font = `500 44px ${TEXT}`
  wrap(x, job.role, 440).slice(0, 3).forEach((l, j) => x.fillText(l, 36, 300 + j * 56))
  x.fillStyle = '#6b5d48'
  x.font = `400 36px ${TEXT}`
  x.fillText(job.period, 36, 520)
  x.fillText(job.detail, 36, 570)
  // barcode-ish strip
  x.fillStyle = '#1b1610'
  for (let k = 0; k < 40; k++) if ((k * 7 + i) % 3) x.fillRect(36 + k * 11, 680, 6, 70)
  return c
}

export function drawPlaque(a) {
  const [c, x] = canvas(512, 384)
  x.fillStyle = '#c8a25a'
  x.fillRect(0, 0, 512, 384)
  x.fillStyle = '#e2c27f'
  x.fillRect(18, 18, 476, 348)
  x.fillStyle = '#2a2118'
  x.textAlign = 'center'
  x.font = `800 92px ${DISPLAY}`
  x.fillText(a.place.toUpperCase(), 256, 140)
  const s = fit(x, a.name, 440, 34, TEXT, 500)
  x.font = `500 ${s}px ${TEXT}`
  x.fillText(a.name, 256, 220)
  x.font = `400 26px ${TEXT}`
  x.fillStyle = '#5a4a32'
  wrap(x, a.of, 440).slice(0, 2).forEach((l, j) => x.fillText(l, 256, 272 + j * 34))
  return c
}
