import * as THREE from 'three'

/* Everything the room shows that comes from content.js is drawn here into
   canvases: the monitors, project books, book spines, certificates, badges and
   trophy plates. One flat language: the page's faces, the room's colours. */

export const C = {
  night: '#0b0d12',
  screen: '#10151d',
  screen2: '#161d27',
  bone: '#e8e6e1',
  muted: '#9aa0aa',
  moon: '#a7bfe8',
  sage: '#8fae8b',
  rose: '#d98b7f',
  ink: '#16181c',
  paper: '#ece7da',
}

const DISPLAY = '"Unbounded", "Arial Black", sans-serif'
const SERIF = '"Newsreader", Georgia, serif'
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

/* ---------------------------------------------------------------- monitors
   Drawn as a real desktop: wallpaper, menu bar, app windows with title bars,
   and a thin black edge where the panel meets the bezel. */

function rr(x, X, Y, W, H, r) {
  x.beginPath()
  x.moveTo(X + r, Y)
  x.arcTo(X + W, Y, X + W, Y + H, r)
  x.arcTo(X + W, Y + H, X, Y + H, r)
  x.arcTo(X, Y + H, X, Y, r)
  x.arcTo(X, Y, X + W, Y, r)
  x.closePath()
}

function desktop(w, h, clock = '23:41') {
  const [c, x] = canvas(w, h)
  const g = x.createLinearGradient(0, 0, w * 0.4, h)
  g.addColorStop(0, '#1b2433')
  g.addColorStop(0.55, '#121823')
  g.addColorStop(1, '#0c1017')
  x.fillStyle = g
  x.fillRect(0, 0, w, h)
  // a soft moon-blue glow in the wallpaper
  const r = x.createRadialGradient(w * 0.78, h * 0.25, 10, w * 0.78, h * 0.25, h * 0.7)
  r.addColorStop(0, 'rgba(120,150,210,0.18)')
  r.addColorStop(1, 'rgba(120,150,210,0)')
  x.fillStyle = r
  x.fillRect(0, 0, w, h)
  // menu bar
  const mb = Math.round(h * 0.036)
  x.fillStyle = 'rgba(8,10,14,0.72)'
  x.fillRect(0, 0, w, mb)
  x.fillStyle = C.bone
  x.font = `500 ${Math.round(mb * 0.52)}px ${TEXT}`
  x.textBaseline = 'middle'
  x.fillText('Neeti', mb * 0.8, mb / 2)
  x.fillStyle = C.muted
  ;['File', 'Edit', 'View', 'Window'].forEach((t, i) => x.fillText(t, mb * 3.4 + i * mb * 2.4, mb / 2))
  x.textAlign = 'right'
  x.fillStyle = C.bone
  x.fillText(clock, w - mb * 0.8, mb / 2)
  x.textAlign = 'left'
  x.textBaseline = 'alphabetic'
  return [c, x, mb]
}

function windowFrame(x, X, Y, W, H, title, { dark = true } = {}) {
  x.save()
  x.shadowColor = 'rgba(0,0,0,0.55)'
  x.shadowBlur = 40
  x.shadowOffsetY = 14
  rr(x, X, Y, W, H, 14)
  x.fillStyle = dark ? '#141922' : '#eceae4'
  x.fill()
  x.restore()
  x.save()
  rr(x, X, Y, W, H, 14)
  x.clip()
  x.fillStyle = dark ? '#1b212c' : '#dcd9d2'
  x.fillRect(X, Y, W, 46)
  ;['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
    x.fillStyle = col
    x.beginPath()
    x.arc(X + 26 + i * 24, Y + 23, 7, 0, Math.PI * 2)
    x.fill()
  })
  x.fillStyle = dark ? C.muted : '#55524b'
  x.font = `500 20px ${TEXT}`
  x.textAlign = 'center'
  x.fillText(title, X + W / 2, Y + 30)
  x.textAlign = 'left'
  x.restore()
  return { X, Y: Y + 46, W, H: H - 46 }
}

function bezelEdge(c, x) {
  x.strokeStyle = '#000'
  x.lineWidth = Math.round(c.width * 0.012)
  x.strokeRect(0, 0, c.width, c.height)
}

function groupsFrom(skills, spoken) {
  return [
    ...skills.map((g) => ({ name: g.group, items: g.items.split(' · ') })),
    { name: 'Spoken', items: spoken.map((l) => `${l.name} (${l.level})`) },
  ]
}

export function drawLeftScreen(state) {
  const [c, x] = desktop(1600, 900)
  if (state?.kind === 'skills') {
    const groups = groupsFrom(state.skills, state.spoken)
    const a = state.index
    const w = windowFrame(x, 90, 74, 1420, 780, 'Skills')
    // sidebar
    x.fillStyle = '#10151d'
    x.fillRect(w.X, w.Y, 330, w.H)
    groups.forEach((g, i) => {
      const y = w.Y + 46 + i * 64
      if (i === a) {
        rr(x, w.X + 16, y - 36, 298, 54, 10)
        x.fillStyle = 'rgba(167,191,232,0.16)'
        x.fill()
      }
      x.fillStyle = i === a ? C.moon : C.bone
      x.font = `500 28px ${TEXT}`
      x.fillText(g.name, w.X + 38, y)
      x.fillStyle = C.muted
      x.font = `400 22px ${TEXT}`
      x.textAlign = 'right'
      x.fillText(String(g.items.length), w.X + 300, y)
      x.textAlign = 'left'
    })
    const g = groups[Math.max(0, a)]
    x.fillStyle = C.bone
    x.font = `800 64px ${DISPLAY}`
    x.fillText(g.name.toUpperCase(), w.X + 390, w.Y + 110)
    const cols = g.items.length > 6 ? 2 : 1
    g.items.forEach((it, i) => {
      const col = Math.floor(i / Math.ceil(g.items.length / cols))
      const row = i % Math.ceil(g.items.length / cols)
      const px = w.X + 392 + col * 480
      const py = w.Y + 200 + row * 72
      x.fillStyle = C.moon
      x.beginPath()
      x.arc(px + 8, py - 11, 6, 0, Math.PI * 2)
      x.fill()
      x.fillStyle = C.bone
      x.font = `400 36px ${TEXT}`
      x.fillText(it, px + 30, py)
    })
  } else {
    const w = windowFrame(x, 90, 74, 1420, 780, 'Room.jsx — night-room')
    editor(x, w)
  }
  bezelEdge(c, x)
  return c
}

function editor(x, w) {
  x.fillStyle = '#10151d'
  x.fillRect(w.X, w.Y, 260, w.H)
  x.fillStyle = C.muted
  x.font = `400 22px ${TEXT}`
  ;['night-room', '  src', '    App.jsx', '    Room.jsx', '    content.js', '  public', '    room.glb'].forEach((l, i) =>
    x.fillText(l, w.X + 24, w.Y + 46 + i * 38),
  )
  const lines = [
    [['#c49a6c', 'import'], ['#e8e6e1', ' { projects } '], ['#c49a6c', 'from'], ['#8fae8b', " './content'"]],
    [],
    [['#c49a6c', 'export function'], ['#a7bfe8', ' Shelf'], ['#e8e6e1', '() {']],
    [['#e8e6e1', '  return projects.map((p) => (']],
    [['#e8e6e1', '    <Book key={p.id} title={p.name} />']],
    [['#e8e6e1', '  ))']],
    [['#e8e6e1', '}']],
    [],
    [['#9aa0aa', '// every number is measured before it is believed']],
  ]
  x.font = `400 26px ${CODE}`
  lines.forEach((toks, i) => {
    const y = w.Y + 52 + i * 44
    x.fillStyle = '#4b5462'
    x.fillText(String(i + 1).padStart(2, ' '), w.X + 284, y)
    let lx = w.X + 340
    toks.forEach(([col, t]) => {
      x.fillStyle = col
      x.fillText(t, lx, y)
      lx += x.measureText(t).width
    })
  })
}

export function drawRightScreen(state) {
  const [c, x] = desktop(1600, 900, '23:42')
  if (state?.kind === 'skills') {
    const groups = groupsFrom(state.skills, state.spoken)
    const g = groups[Math.max(0, state.index)]
    const w = windowFrame(x, 120, 90, 1360, 740, 'zsh — neeti')
    x.fillStyle = '#0d1116'
    x.fillRect(w.X, w.Y, w.W, w.H)
    x.font = `400 30px ${CODE}`
    const out = [
      ['#8fae8b', `$ neeti skills --group ${g.name.toLowerCase()}`],
      ...g.items.map((it) => ['#e8e6e1', `  ${it}`]),
      ['#9aa0aa', ''],
      ['#a7bfe8', `${g.items.length} listed, all used in a project above`],
      ['#8fae8b', '$ _'],
    ]
    out.slice(0, 15).forEach(([col, t], i) => {
      x.fillStyle = col
      x.fillText(t, w.X + 40, w.Y + 58 + i * 44)
    })
  } else {
    const w = windowFrame(x, 160, 110, 1280, 700, 'neeti-kurulkar.github.io')
    x.fillStyle = '#0b0d12'
    x.fillRect(w.X, w.Y, w.W, w.H)
    x.fillStyle = C.bone
    x.font = `800 96px ${DISPLAY}`
    x.fillText('NEETI KURULKAR', w.X + 70, w.Y + 250)
    x.fillStyle = C.muted
    x.font = `400 32px ${TEXT}`
    x.fillText('I measure how AI systems fail, then build the part that stops them.', w.X + 74, w.Y + 330)
    rr(x, w.X + 74, w.Y + 400, 260, 64, 32)
    x.fillStyle = 'rgba(167,191,232,0.2)'
    x.fill()
    x.fillStyle = C.bone
    x.font = `500 26px ${TEXT}`
    x.fillText('Work with me', w.X + 124, w.Y + 442)
  }
  bezelEdge(c, x)
  return c
}

export function drawLaptopScreen(state) {
  const [c, x] = desktop(1280, 800, '23:42')
  const w = windowFrame(x, 70, 70, 1140, 660, 'notes')
  x.fillStyle = '#0d1116'
  x.fillRect(w.X, w.Y, w.W, w.H)
  x.font = `400 30px ${CODE}`
  const out = state?.kind === 'skills'
    ? [['#a7bfe8', 'spoken'], ...state.spoken.map((l) => ['#e8e6e1', `  ${l.name.padEnd(10, ' ')} ${l.level}`])]
    : [['#8fae8b', '$ npm run dev'], ['#9aa0aa', '  VITE ready in 412 ms'], ['#9aa0aa', '  Local:   http://localhost:5173/'], ['#8fae8b', '$ _']]
  out.forEach(([col, t], i) => {
    x.fillStyle = col
    x.fillText(t, w.X + 40, w.Y + 64 + i * 50)
  })
  bezelEdge(c, x)
  return c
}

/* ---------------------------------------------------------------- project books
   One cloth-bound book per featured project. Spine and cover carry the title
   in foil; opened, the first page is the project's own page. */

export const clothColours = ['#23364f', '#5a2a28', '#2f4535', '#3a3150', '#4a3a26', '#26414a']
const FOIL = '#d8c38e'

export function drawBookSpine(p, i) {
  const [c, x] = canvas(256, 1400)
  x.fillStyle = clothColours[i % clothColours.length]
  x.fillRect(0, 0, 256, 1400)
  // cloth grain
  for (let k = 0; k < 2200; k++) {
    x.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`
    x.fillRect(Math.random() * 256, Math.random() * 1400, 2, 2)
  }
  x.fillStyle = FOIL
  x.fillRect(0, 110, 256, 5)
  x.fillRect(0, 124, 256, 2)
  x.fillRect(0, 1276, 256, 2)
  x.fillRect(0, 1285, 256, 5)
  x.save()
  x.translate(128, 700)
  x.rotate(Math.PI / 2)
  const t = p.name.split(':')[0].toUpperCase()
  const s = fit(x, t, 1000, 84, DISPLAY, 800)
  x.font = `800 ${s}px ${DISPLAY}`
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText(t, 0, 4)
  x.restore()
  x.fillStyle = FOIL
  x.font = `500 40px ${TEXT}`
  x.textAlign = 'center'
  x.fillText(p.year, 128, 1360)
  x.fillText('NK', 128, 74)
  return c
}

export function drawBookCover(p, i) {
  const [c, x] = canvas(768, 1100)
  x.fillStyle = clothColours[i % clothColours.length]
  x.fillRect(0, 0, 768, 1100)
  for (let k = 0; k < 5000; k++) {
    x.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`
    x.fillRect(Math.random() * 768, Math.random() * 1100, 2, 2)
  }
  x.strokeStyle = FOIL
  x.lineWidth = 3
  x.strokeRect(44, 44, 680, 1012)
  x.fillStyle = FOIL
  const t = p.name.split(':')[0].toUpperCase()
  const s = fit(x, t, 600, 64, DISPLAY, 800)
  x.font = `800 ${s}px ${DISPLAY}`
  wrap(x, t, 600).slice(0, 4).forEach((l, j) => x.fillText(l, 84, 330 + j * (s + 12)))
  x.font = `400 32px ${TEXT}`
  x.fillText(p.tags.join(' · '), 86, 900)
  x.fillText('Neeti Kurulkar · ' + p.year, 86, 960)
  return c
}

function paper(w, h) {
  const [c, x] = canvas(w, h)
  x.fillStyle = C.paper
  x.fillRect(0, 0, w, h)
  // faint fibre and a soft shade towards the gutter
  for (let k = 0; k < 9000; k++) {
    x.fillStyle = `rgba(90,80,60,${Math.random() * 0.035})`
    x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5)
  }
  return [c, x]
}

function gutter(x, w, h, side) {
  const g = side === 'left' ? x.createLinearGradient(w, 0, w - 90, 0) : x.createLinearGradient(0, 0, 90, 0)
  g.addColorStop(0, 'rgba(60,50,35,0.22)')
  g.addColorStop(1, 'rgba(60,50,35,0)')
  x.fillStyle = g
  x.fillRect(0, 0, w, h)
}

const INK = '#1b1a17'
const SOFT = '#706957'
const BLUE = '#2f4f86'

/* Right-hand page: the project's title, its readings and what it was built with. */
export function drawProjectPage(p, i = 0) {
  const [c, x] = paper(768, 1100)
  gutter(x, 768, 1100, 'right')
  const L = 78
  const R = 690
  x.fillStyle = SOFT
  x.font = `500 20px ${TEXT}`
  x.fillText('NEETI KURULKAR', L, 74)
  x.textAlign = 'right'
  x.fillText(p.year, R, 74)
  x.textAlign = 'left'
  x.fillStyle = INK
  const t = p.name.toUpperCase()
  const s = fit(x, t.split(' ').sort((m, n) => n.length - m.length)[0], R - L, 46, DISPLAY, 800)
  x.font = `800 ${s}px ${DISPLAY}`
  const tl = wrap(x, t, R - L).slice(0, 3)
  tl.forEach((l, j) => x.fillText(l, L, 170 + j * (s + 10)))
  let y = 170 + tl.length * (s + 10) + 4
  x.fillStyle = SOFT
  x.font = `400 24px ${TEXT}`
  x.fillText(p.tags.join('  ·  '), L, y)
  y += 52
  p.readings.slice(0, 4).forEach((r, j) => {
    x.fillStyle = 'rgba(27,26,23,0.18)'
    x.fillRect(L, y, R - L, 2)
    x.fillStyle = j === 0 ? BLUE : INK
    const vs = fit(x, r.v, R - L, 58, TEXT, 500)
    x.font = `500 ${vs}px ${TEXT}`
    x.fillText(r.v, L, y + 70)
    x.fillStyle = SOFT
    x.font = `400 23px ${TEXT}`
    x.fillText(r.k, L, y + 106)
    y += 138
  })
  x.fillStyle = 'rgba(27,26,23,0.18)'
  x.fillRect(L, y, R - L, 2)
  x.fillStyle = SOFT
  x.font = `400 22px ${TEXT}`
  wrap(x, 'Built with ' + p.stack.join(', ') + '.', R - L).slice(0, 2).forEach((l, j) => x.fillText(l, L, y + 44 + j * 30))
  x.textAlign = 'center'
  x.font = `400 20px ${TEXT}`
  x.fillText(String(2 * i + 3), 384, 1052)
  return c
}

/* Left-hand page: the project in one paragraph, under a drop cap. */
export function drawLeftPage(p, i = 0) {
  const [c, x] = paper(768, 1100)
  gutter(x, 768, 1100, 'left')
  const L = 78
  const R = 690
  x.fillStyle = SOFT
  x.font = `500 20px ${TEXT}`
  x.fillText(`NO. ${String(i + 1).padStart(2, '0')}`, L, 74)
  x.textAlign = 'right'
  x.fillText(p.tags[0].toUpperCase(), R, 74)
  x.textAlign = 'left'
  const text = p.blurb
  const first = text[0]
  x.fillStyle = BLUE
  x.font = `800 150px ${DISPLAY}`
  x.fillText(first, L - 6, 300)
  const capW = x.measureText(first).width + 18
  x.fillStyle = INK
  x.font = `400 31px ${TEXT}`
  const words = text.slice(1).split(/\s+/)
  let line = ''
  let y = 202
  let n = 0
  const width = (k) => (k < 3 ? R - L - capW : R - L)
  for (const w of words) {
    const test = line ? line + ' ' + w : w
    if (x.measureText(test).width > width(n) && line) {
      x.fillText(line, n < 3 ? L + capW : L, y)
      line = w
      y += 47
      n += 1
      if (y > 960) break
    } else line = test
  }
  if (y <= 960) x.fillText(line, n < 3 ? L + capW : L, y)
  x.fillStyle = SOFT
  x.textAlign = 'center'
  x.font = `400 20px ${TEXT}`
  x.fillText(String(2 * i + 2), 384, 1052)
  return c
}

export function drawEndpaper(p, i) {
  // the inside of the cover: plain laid paper, a shade darker than the pages
  const [c, x] = canvas(768, 1100)
  x.fillStyle = '#ddd6c4'
  x.fillRect(0, 0, 768, 1100)
  for (let k = 0; k < 6000; k++) {
    x.fillStyle = `rgba(90,80,60,${Math.random() * 0.04})`
    x.fillRect(Math.random() * 768, Math.random() * 1100, 1.5, 1.5)
  }
  x.fillStyle = clothColours[i % clothColours.length]
  x.globalAlpha = 0.9
  x.fillRect(0, 0, 768, 22)
  x.fillRect(0, 1078, 768, 22)
  x.globalAlpha = 1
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

/* The keyboard layout in key units (1u = one letter key), x to the right,
   y from the back row towards the typist. */
function keyboardLayout() {
  const keys = []
  const row = (y, h, list, x0 = 0) => {
    let x = x0
    for (const [l, w = 1] of list) {
      if (l !== null) keys.push({ l, x, y, w, h })
      x += w
    }
  }
  const F = 0.6
  row(0, F, [['esc', 1.5], ...Array.from({ length: 12 }, (_, i) => [`F${i + 1}`]), ['', 1.5]])
  row(0.85, 1, [['`'], ['1'], ['2'], ['3'], ['4'], ['5'], ['6'], ['7'], ['8'], ['9'], ['0'], ['-'], ['='], ['delete', 2]])
  row(1.85, 1, [['tab', 1.5], ['Q'], ['W'], ['E'], ['R'], ['T'], ['Y'], ['U'], ['I'], ['O'], ['P'], ['['], [']'], ['\\', 1.5]])
  row(2.85, 1, [['caps', 1.75], ['A'], ['S'], ['D'], ['F'], ['G'], ['H'], ['J'], ['K'], ['L'], [';'], ["'"], ['return', 2.25]])
  row(3.85, 1, [['shift', 2.25], ['Z'], ['X'], ['C'], ['V'], ['B'], ['N'], ['M'], [','], ['.'], ['/'], ['shift', 2.75]])
  row(4.85, 1, [['fn'], ['ctrl'], ['opt'], ['cmd', 1.25], ['', 5.5], ['cmd', 1.25], ['opt'], [null, 3]])
  // inverted T: half-height left/right, up and down stacked
  keys.push({ l: '\u25C0', x: 12, y: 5.35, w: 1, h: 0.5 })
  keys.push({ l: '\u25B2', x: 13, y: 4.85, w: 1, h: 0.5 })
  keys.push({ l: '\u25BC', x: 13, y: 5.35, w: 1, h: 0.5 })
  keys.push({ l: '\u25B6', x: 14, y: 5.35, w: 1, h: 0.5 })
  // numpad
  const n = 15.5
  row(0, F, [[''], [''], [''], ['']], n)
  row(0.85, 1, [['clear'], ['='], ['/'], ['*']], n)
  row(1.85, 1, [['7'], ['8'], ['9'], ['-']], n)
  row(2.85, 1, [['4'], ['5'], ['6'], ['+']], n)
  row(3.85, 1, [['1'], ['2'], ['3']], n)
  keys.push({ l: 'enter', x: n + 3, y: 3.85, w: 1, h: 2 })
  row(4.85, 1, [['0', 2], ['.']], n)
  return keys
}

export const KEYBOARD_KEYS = keyboardLayout()
export const KEYBOARD_SIZE = { W: 19.5, H: 5.85 }

// legends printed on the keys, on a transparent sheet laid over the keytops
export function drawKeyLegends() {
  const px = 110
  const [c, x] = canvas(Math.round(KEYBOARD_SIZE.W * px), Math.round(KEYBOARD_SIZE.H * px))
  x.clearRect(0, 0, c.width, c.height)
  x.fillStyle = '#fff'
  x.textBaseline = 'middle'
  for (const k of KEYBOARD_KEYS) {
    if (!k.l) continue
    const word = k.l.length > 2 && !/^F\d/.test(k.l)
    const cx = (k.x + k.w / 2) * px
    const cy = (k.y + k.h / 2) * px
    if (word) {
      // modifiers are labelled small, in the lower corner, as printed
      x.font = `500 ${px * 0.17}px ${TEXT}`
      const left = k.x < 7
      x.textAlign = left ? 'left' : 'right'
      x.fillText(k.l, left ? k.x * px + px * 0.16 : (k.x + k.w) * px - px * 0.16, (k.y + k.h) * px - px * 0.24)
    } else {
      x.textAlign = 'center'
      const small = k.h < 1 || /^F\d/.test(k.l)
      x.font = `500 ${px * (small ? 0.2 : 0.3)}px ${TEXT}`
      x.fillText(k.l, cx, cy)
    }
  }
  return c
}

/* The sticky note on the left monitor, in ballpoint. The canvas is white
   where the paper is: the room's own lighting gives it its yellow. */
export function drawStickyNote() {
  const [c, x] = canvas(512, 512)
  x.fillStyle = '#fff'
  x.fillRect(0, 0, 512, 512)
  x.fillStyle = x.strokeStyle = '#1f2d5c'
  x.lineCap = x.lineJoin = 'round'
  x.save()
  x.translate(36, 0)
  x.rotate(-0.04)
  x.font = `600 96px "Caveat", cursive`
  const tick = (cx, cy, s = 1) => {
    x.lineWidth = 9 * s
    x.beginPath()
    x.moveTo(cx - 20 * s, cy - 4 * s)
    x.lineTo(cx - 4 * s, cy + 16 * s)
    x.lineTo(cx + 26 * s, cy - 26 * s)
    x.stroke()
  }
  const cross = (cx, cy) => {
    x.lineWidth = 9
    x.beginPath()
    x.moveTo(cx - 20, cy - 20)
    x.lineTo(cx + 20, cy + 20)
    x.moveTo(cx + 20, cy - 20)
    x.lineTo(cx - 20, cy + 20)
    x.stroke()
  }
  // demo: done
  x.fillText('demo', 20, 140)
  tick(330, 110)
  // sleep: not done, and crossed through for good measure
  x.fillText('sleep', 20, 280)
  x.lineWidth = 6
  x.beginPath()
  x.moveTo(14, 252)
  x.bezierCurveTo(90, 244, 170, 258, 222, 248)
  x.stroke()
  cross(330, 250)
  // coffee: very done
  x.fillText('coffee', 20, 420)
  tick(300, 390, 0.75)
  tick(350, 390, 0.75)
  tick(400, 390, 0.75)
  x.restore()
  return c
}

/* An employee ID as it would be printed: a company colour band with the
   punched slot, the name and role, an intern tag, dates and a barcode, on a
   laminated white card (CR80, portrait). */
export const badgeColours = ['#22395a', '#5a2a28', '#2f4535', '#3a3150']

function companyName(job) {
  return job.company.replace(/,? (Inc\.|Pvt\. Ltd\.)$/, '')
}

export function drawBadge(job, i, person) {
  const W = 540
  const H = 860
  const [c, x] = canvas(W, H)
  const col = badgeColours[i % badgeColours.length]
  // card stock
  x.fillStyle = '#f3f1ec'
  x.fillRect(0, 0, W, H)
  for (let k = 0; k < 4000; k++) {
    x.fillStyle = `rgba(0,0,0,${Math.random() * 0.02})`
    x.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5)
  }
  // colour band
  x.fillStyle = col
  x.fillRect(0, 0, W, 250)
  // punched slot
  x.fillStyle = '#0d0f12'
  rr(x, W / 2 - 62, 34, 124, 24, 12)
  x.fill()
  // company mark and name
  x.fillStyle = 'rgba(255,255,255,0.92)'
  x.beginPath()
  x.arc(64, 150, 22, 0, Math.PI * 2)
  x.fill()
  x.fillStyle = col
  x.beginPath()
  x.arc(72, 142, 12, 0, Math.PI * 2)
  x.fill()
  x.fillStyle = '#ffffff'
  const cn = companyName(job)
  const s = fit(x, cn, W - 140, 40, TEXT, 500)
  x.font = `500 ${s}px ${TEXT}`
  x.textBaseline = 'middle'
  x.fillText(cn, 102, 150)
  x.textBaseline = 'alphabetic'
  x.font = `400 20px ${TEXT}`
  x.fillStyle = 'rgba(255,255,255,0.75)'
  x.fillText(job.detail, 102, 196)
  // photo square with initials
  x.fillStyle = '#dcd8d0'
  rr(x, 44, 290, 170, 210, 10)
  x.fill()
  x.fillStyle = '#a49e93'
  x.font = `500 64px ${SERIF}`
  x.textAlign = 'center'
  x.fillText('NK', 44 + 85, 290 + 128)
  x.textAlign = 'left'
  // name, role
  x.fillStyle = '#16181c'
  x.font = `500 36px ${TEXT}`
  wrap(x, person, 270).slice(0, 2).forEach((l, j) => x.fillText(l, 236, 330 + j * 42))
  x.fillStyle = '#4c4f55'
  x.font = `400 23px ${TEXT}`
  wrap(x, job.role, 270).slice(0, 3).forEach((l, j) => x.fillText(l, 236, 430 + j * 30))
  // intern tag
  x.fillStyle = col
  rr(x, 44, 538, 132, 40, 6)
  x.fill()
  x.fillStyle = '#ffffff'
  x.font = `500 21px ${TEXT}`
  x.fillText('INTERN', 66, 566)
  x.fillStyle = '#4c4f55'
  x.font = `400 22px ${TEXT}`
  x.fillText(job.period, 196, 566)
  // barcode
  x.fillStyle = '#16181c'
  let bx = 44
  let seed = 7 + i * 13
  while (bx < W - 150) {
    seed = (seed * 9301 + 49297) % 233280
    const w = 2 + (seed % 5)
    if (seed % 3) x.fillRect(bx, 640, w, 120)
    bx += w + 2
  }
  // foil security patch
  const g = x.createLinearGradient(W - 120, 640, W - 44, 760)
  g.addColorStop(0, '#c9d6e8')
  g.addColorStop(0.35, '#e8d9c9')
  g.addColorStop(0.65, '#cfe3d6')
  g.addColorStop(1, '#d9cfe6')
  x.fillStyle = g
  rr(x, W - 120, 640, 76, 120, 8)
  x.fill()
  x.fillStyle = '#7d8087'
  x.font = `400 17px ${TEXT}`
  x.fillText('If found, please return to reception.', 44, 812)
  return c
}

/* A woven lanyard strap with the company name repeated along it. */
export function drawLanyard(job, i) {
  const [c, x] = canvas(64, 1024)
  const col = badgeColours[i % badgeColours.length]
  x.fillStyle = col
  x.fillRect(0, 0, 64, 1024)
  // weave
  for (let y = 0; y < 1024; y += 3) {
    x.fillStyle = `rgba(255,255,255,${y % 6 ? 0.035 : 0.07})`
    x.fillRect(0, y, 64, 1)
  }
  x.fillStyle = 'rgba(0,0,0,0.25)'
  x.fillRect(0, 0, 4, 1024)
  x.fillRect(60, 0, 4, 1024)
  x.fillStyle = 'rgba(255,255,255,0.8)'
  x.font = `500 26px ${TEXT}`
  const name = companyName(job).toUpperCase()
  for (let y = 40; y < 1024; y += 300) {
    x.save()
    x.translate(32, y)
    x.rotate(Math.PI / 2)
    x.textBaseline = 'middle'
    x.fillText(name, 0, 0)
    x.restore()
  }
  return c
}

export function drawTrophyPlate(a) {
  const [c, x] = canvas(512, 200)
  x.fillStyle = '#b89350'
  x.fillRect(0, 0, 512, 200)
  x.fillStyle = '#d9b874'
  x.fillRect(8, 8, 496, 184)
  x.fillStyle = '#2a2118'
  x.textAlign = 'center'
  x.font = `800 54px ${DISPLAY}`
  x.fillText(a.place.toUpperCase(), 256, 82)
  const s = fit(x, a.name, 460, 30, TEXT, 500)
  x.font = `500 ${s}px ${TEXT}`
  x.fillText(a.name, 256, 132)
  x.font = `400 22px ${TEXT}`
  x.fillStyle = '#5a4a32'
  x.fillText(a.of, 256, 170)
  return c
}

/* ---------------------------------------------------------------- past work
   One book, one spread per project: the left page names it, the right page
   shows it (its screenshot when there is one, else its links). */

export function drawArchiveSpine() {
  const [c, x] = canvas(256, 1400)
  x.fillStyle = '#2a333e'
  x.fillRect(0, 0, 256, 1400)
  for (let k = 0; k < 2200; k++) {
    x.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`
    x.fillRect(Math.random() * 256, Math.random() * 1400, 2, 2)
  }
  x.fillStyle = '#c9d2dc'
  x.fillRect(0, 110, 256, 4)
  x.fillRect(0, 1286, 256, 4)
  x.save()
  x.translate(128, 700)
  x.rotate(Math.PI / 2)
  x.font = `500 96px ${SERIF}`
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText('Past work', 0, 4)
  x.restore()
  x.font = `500 38px ${TEXT}`
  x.textAlign = 'center'
  x.fillText('NK', 128, 74)
  return c
}

export function drawArchiveCover() {
  const [c, x] = canvas(768, 1100)
  x.fillStyle = '#2a333e'
  x.fillRect(0, 0, 768, 1100)
  for (let k = 0; k < 5000; k++) {
    x.fillStyle = `rgba(255,255,255,${Math.random() * 0.028})`
    x.fillRect(Math.random() * 768, Math.random() * 1100, 2, 2)
  }
  x.strokeStyle = '#c9d2dc'
  x.lineWidth = 3
  x.strokeRect(44, 44, 680, 1012)
  x.fillStyle = '#dde3ea'
  x.font = `500 96px ${SERIF}`
  x.fillText('Past work', 84, 360)
  x.font = `400 32px ${TEXT}`
  x.fillText('Neeti Kurulkar · 2024 to 2026', 86, 960)
  return c
}

export function drawArchiveLeft(a, i, n) {
  const [c, x] = paper(640, 916)
  gutter(x, 640, 916, 'left')
  const L = 64
  const R = 576
  x.fillStyle = SOFT
  x.font = `500 17px ${TEXT}`
  x.fillText('PAST WORK', L, 62)
  x.textAlign = 'right'
  x.fillText(`NO. ${String(i + 1).padStart(2, '0')} OF ${String(n).padStart(2, '0')}`, R, 62)
  x.textAlign = 'left'
  x.fillStyle = SOFT
  x.font = `400 22px ${TEXT}`
  x.fillText(a.year, L, 150)
  x.fillStyle = INK
  const s = fit(x, a.name.split(' ').sort((m, k) => k.length - m.length)[0], R - L, 54, SERIF, 500)
  x.font = `500 ${s}px ${SERIF}`
  const tl = wrap(x, a.name, R - L).slice(0, 3)
  tl.forEach((l, j) => x.fillText(l, L, 210 + j * (s + 6)))
  let y = 210 + tl.length * (s + 6) + 30
  x.fillStyle = INK
  x.font = `400 23px ${TEXT}`
  wrap(x, a.note, R - L).slice(0, 15).forEach((l) => { x.fillText(l, L, y); y += 35 })
  x.fillStyle = SOFT
  x.textAlign = 'center'
  x.font = `400 17px ${TEXT}`
  x.fillText(String(2 * i + 2), 320, 878)
  return c
}

export function drawArchiveRight(a, i, img) {
  const [c, x] = paper(640, 916)
  gutter(x, 640, 916, 'right')
  const L = 64
  const R = 576
  if (img) {
    const w = R - L
    const h = Math.round(w / 1.6)
    x.fillStyle = '#d8d1c0'
    x.fillRect(L - 8, 150 - 8, w + 16, h + 16)
    x.drawImage(img, L, 150, w, h)
    x.fillStyle = SOFT
    x.font = `400 19px ${TEXT}`
    x.fillText(`${a.name}, ${a.year}`, L, 150 + h + 44)
  } else {
    x.fillStyle = 'rgba(27,26,23,0.12)'
    x.font = `500 220px ${SERIF}`
    x.fillText(a.year, L - 6, 380)
  }
  let y = img ? 640 : 520
  const host = (u) => u.replace(/^https?:\/\//, '').replace(/\/$/, '')
  ;[['Open it', a.demo], ['Code', a.code]].filter(([, u]) => u).forEach(([k, u]) => {
    x.fillStyle = SOFT
    x.font = `500 17px ${TEXT}`
    x.fillText(k.toUpperCase(), L, y)
    x.fillStyle = BLUE
    x.font = `400 21px ${TEXT}`
    wrap(x, host(u), R - L).slice(0, 2).forEach((l, j) => x.fillText(l, L, y + 30 + j * 28))
    y += 100
  })
  x.fillStyle = SOFT
  x.textAlign = 'center'
  x.font = `400 17px ${TEXT}`
  x.fillText(String(2 * i + 3), 320, 878)
  return c
}
