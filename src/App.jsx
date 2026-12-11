import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { person, projects, archive, skills, spoken, education, internships, achievements, leadership, publications, copy } from './content'
import { get, set, useStore } from './store'
import { hasWebGL } from './webgl'
import { useReveal } from './useReveal'
import Writeup from './Writeup'

const Stage = lazy(() => import('./three/Stage'))

const mail = `mailto:${person.email}?subject=${encodeURIComponent('Hello from your site')}`

export default function App() {
  const [webgl] = useState(hasWebGL)
  const ready = useStore((s) => s.ready)
  useReveal()
  useLoop()
  return (
    <>
      <a className="skip" href="#projects">Skip to my work</a>
      {!webgl && (
        <div className="poster" aria-hidden="true">
          <img src="/stills/hero.webp" alt="" width="2400" height="1350" />
        </div>
      )}
      {webgl && (
        <Suspense fallback={null}>
          <Stage />
        </Suspense>
      )}
      {webgl && <p className={`loading ${ready ? 'is-gone' : ''}`} aria-hidden="true">Turning the lamp on</p>}
      <Nav />
      <main>
        <Hero />
        <Projects />
        <Skills />
        <Education />
        <Experience />
        <Achievements />
        <Contact />
        <Hero loop />
        <div className="loop-tail" aria-hidden="true" />
      </main>
      <ProjectDialog />
      <VideoPlayer />
    </>
  )
}

/* The tour loops. The page ends on a copy of the opening scene, where the
   visitor can stop (and scroll back up to the contact card). Scrolling on
   past it moves them to the same spot at the top, so the tour starts again
   without a visible jump. */
function useLoop() {
  useEffect(() => {
    const onScroll = () => {
      const loop = document.querySelector('.hero-loop')
      if (!loop) return
      const top = loop.getBoundingClientRect().top + window.scrollY
      const past = window.scrollY - top
      if (past > window.innerHeight * 0.06) window.scrollTo({ top: past, behavior: 'instant' })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
}

function LampSwitch() {
  const lamp = useStore((s) => s.lamp)
  return (
    <button type="button" className="btn btn-quiet lamp" aria-pressed={lamp} onClick={() => set({ lamp: !lamp })}>
      <span className="lamp-dot" data-on={lamp} aria-hidden="true" />
      {lamp ? 'Lamp on' : 'Lamp off'}
    </button>
  )
}

function Nav() {
  return (
    <header className="nav">
      <a className="wordmark" href="#top">
        <span>{person.name}</span>
        <span className="wordmark-sub">{person.where}</span>
      </a>
      <nav aria-label="Sections">
        <a href="#projects">My work</a>
        <a href="#skills">Skills</a>
        <a href="#education">Background</a>
        <a href="#contact">Contact</a>
        <a href="/about/">About</a>
      </nav>
      <div className="nav-actions">
        <LampSwitch />
        <a className="btn" href={mail}>Work with me</a>
      </div>
    </header>
  )
}

function Hero({ loop = false }) {
  return (
    <section className={`hero ${loop ? 'hero-loop' : ''}`} id={loop ? undefined : 'top'} data-stop="hero" aria-hidden={loop || undefined}>
      {loop ? (
        <p className="title" aria-hidden="true"><span>Neeti</span> <span>Kurulkar</span></p>
      ) : (
        <h1 className="title"><span>Neeti</span> <span>Kurulkar</span></h1>
      )}
      <a className="scroll-cue" href="#projects" tabIndex={loop ? -1 : undefined}>
        <span>Scroll into the room</span>
        <i aria-hidden="true" />
      </a>
      <a className="summary-link" href="/about/" tabIndex={loop ? -1 : undefined}>
        <span>{copy.summaryLine}</span>
        <span className="summary-go">Read the one-page summary</span>
      </a>
    </section>
  )
}

/* Sets a store key while one of a section's items sits in the middle of the
   screen, and clears it once the section is out of view. */
function useActive(rootRef, selector, key, read, empty) {
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const items = [...root.querySelectorAll(selector)]
    const mid = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) set({ [key]: read(e.target) }) })
    }, { rootMargin: '-45% 0px -45% 0px' })
    items.forEach((el) => mid.observe(el))
    const out = new IntersectionObserver(([e]) => { if (!e.isIntersecting) set({ [key]: empty, archive: -1 }) }, { threshold: 0 })
    out.observe(root)
    return () => { mid.disconnect(); out.disconnect() }
  }, [rootRef, selector, key, read, empty])
}

const readProject = (el) => el.dataset.project || null

function Projects() {
  const ref = useRef(null)
  const project = useStore((s) => s.project)
  useActive(ref, '[data-project], .projects-intro, .archive', 'project', readProject, null)
  // opening a project's book puts the past-work book back
  useEffect(() => { if (project) set({ archive: -1 }) }, [project])
  return (
    <section className="projects" id="projects" data-stop="projects" ref={ref} aria-labelledby="projects-h">
      <div className="projects-intro panel-col">
        <h2 id="projects-h" className="h2" data-reveal>{copy.workHeading}</h2>
        <p className="meta" data-reveal>{copy.workLine}</p>
      </div>
      {projects.map((p) => <ProjectPanel key={p.id} p={p} />)}
      <Archive />
    </section>
  )
}

function ProjectPanel({ p }) {
  const active = useStore((s) => s.project === p.id)
  return (
    <article className={`project ${active ? 'is-active' : ''}`} data-project={p.id} aria-labelledby={`p-${p.id}`}>
      <div className="panel-col label" data-reveal>
        <p className="meta">{p.year} · {p.tags.join(' · ')}</p>
        <h3 id={`p-${p.id}`} className="label-title">
          <button type="button" onClick={() => set({ project: p.id })}>{p.name}</button>
        </h3>
        <p>{p.blurb}</p>
        <dl className="readings">
          {p.readings.map((r) => (
            <div key={r.k}>
              <dt>{r.k}</dt>
              <dd>{r.v}</dd>
            </div>
          ))}
        </dl>
        <div className="links">
          <a className="btn" href={`#write-up-${p.id}`}>Read the write-up</a>
          {p.demo && <a className="link" href={p.demo.href} target="_blank" rel="noreferrer">{p.demo.label}</a>}
          {p.code && <a className="link" href={p.code} target="_blank" rel="noreferrer">Code</a>}
        </div>
        {p.clip ? (
          <ClipPreview clip={p.clip} title={p.name} />
        ) : p.shot && (
          <figure className="shot">
            <img src={p.shot.src} alt={p.shot.alt} width="1200" height="750" loading="lazy" />
          </figure>
        )}
      </div>
    </article>
  )
}

/* Past work is one book. Asked for, it comes off the shelf and opens, and
   the visitor turns its pages one project at a time. */
function Archive() {
  const spread = useStore((s) => s.archive)
  const open = spread >= 0
  const item = open ? archive[spread] : null
  useEffect(() => {
    if (!open) return
    const key = (e) => {
      if (e.key === 'ArrowRight') turn(1)
      if (e.key === 'ArrowLeft') turn(-1)
      if (e.key === 'Escape') set({ archive: -1 })
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open])
  return (
    <div className={`archive ${open ? 'is-open' : ''}`}>
      {!open ? (
        <button type="button" className="archive-toggle" onClick={() => set({ project: null, archive: 0 })}>
          <span>{copy.moreOpen}</span>
          <span className="archive-count">{archive.length} projects in one book</span>
        </button>
      ) : (
        <div className="panel-col label archive-panel" aria-live="polite">
          <p className="meta">{copy.moreHeading} · page {spread + 1} of {archive.length}</p>
          <h3 className="label-title">{item.name}</h3>
          <p className="meta">{item.year}</p>
          <p>{item.note}</p>
          <div className="links">
            {item.demo && <a className="link" href={item.demo} target="_blank" rel="noreferrer">Open it</a>}
            {item.code && <a className="link" href={item.code} target="_blank" rel="noreferrer">Code</a>}
          </div>
          <div className="pager">
            <button type="button" className="btn btn-quiet" onClick={() => turn(-1)} disabled={spread === 0}>Previous page</button>
            <button type="button" className="btn" onClick={() => turn(1)} disabled={spread === archive.length - 1}>Next page</button>
            <button type="button" className="link" onClick={() => set({ archive: -1 })}>Close the book</button>
          </div>
        </div>
      )}
    </div>
  )
}

function turn(d) {
  const s = get().archive
  if (s < 0) return
  set({ archive: Math.min(archive.length - 1, Math.max(0, s + d)) })
}

/* Skills: a list of groups. A group opens only when clicked. While the
   section is on screen the monitors show the open group, or the first one. */
function Skills() {
  const [open, setOpen] = useState(-1)
  const ref = useRef(null)
  const inView = useRef(false)
  const groups = useMemo(() => [
    ...skills.map((g) => ({ name: g.group, items: g.items.split(' · ') })),
    { name: 'Spoken', items: spoken.map((l) => `${l.name} (${l.level})`) },
  ], [])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      inView.current = e.isIntersecting
      set({ skill: e.isIntersecting ? Math.max(0, open) : -1 })
    }, { rootMargin: '-30% 0px -30% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [open])
  const toggle = (i) => {
    const next = open === i ? -1 : i
    setOpen(next)
    if (inView.current) set({ skill: Math.max(0, next === -1 ? i : next) })
  }
  return (
    <section className="skills" id="skills" data-stop="skills" ref={ref} aria-labelledby="skills-h">
      <div className="skills-col">
        <h2 id="skills-h" className="h2" data-reveal>{copy.skillsHeading}</h2>
        <p className="meta" data-reveal>{copy.skillsLine}</p>
        <div className="skills-list label">
        <ul>
          {groups.map((g, i) => (
            <li key={g.name} className={open === i ? 'is-open' : ''}>
              <button type="button" onClick={() => toggle(i)} aria-expanded={open === i} aria-controls={`skill-${i}`}>
                <span className="skill-name">{g.name}</span>
                <span className="skill-count">{g.items.length}</span>
              </button>
              <p className="skill-items" id={`skill-${i}`}>{g.items.join(', ')}</p>
            </li>
          ))}
        </ul>
        </div>
      </div>
    </section>
  )
}

function Education() {
  return (
    <section className="education" id="education" data-stop="education" aria-labelledby="edu-h">
      <div className="edu-col">
        <h2 id="edu-h" className="h2" data-reveal>{copy.educationHeading}</h2>
        {education.map((e) => (
          <article key={e.school} className="label" data-reveal>
            <p className="meta">{e.period}</p>
            <h3 className="label-title">{e.school}</h3>
            <p>{e.degree}{e.detail ? `, ${e.detail}` : ''}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

function Experience() {
  return (
    <section className="experience" data-stop="experience" aria-labelledby="exp-h">
      <div className="exp-col">
        <h2 id="exp-h" className="h2" data-reveal>{copy.experienceHeading}</h2>
        {internships.map((j) => (
          <article key={j.company} className="label" data-reveal>
            <h3 className="label-title">{j.role}</h3>
            <p className="meta">{j.company} · {j.detail} · {j.period}</p>
            <ul className="points">
              {j.points.map((pt) => <li key={pt}>{pt}</li>)}
            </ul>
          </article>
        ))}
      </div>
    </section>
  )
}

function Achievements() {
  return (
    <section className="achievements" data-stop="awards" aria-labelledby="awards-h">
      <div className="ach-col">
        <h2 id="awards-h" className="h2" data-reveal>{copy.awardsHeading}</h2>
        <ul className="ach-list label">
          {achievements.map((a) => (
            <li key={a.name} data-reveal>
              <span className="ach-place">{a.place}</span>
              <span>
                <strong>{a.name}</strong>
                <span className="meta"> {a.of}</span>
              </span>
            </li>
          ))}
        </ul>
        <h2 id="lead-h" className="h2 ach-sub" data-reveal>{copy.leadershipHeading}</h2>
        {leadership.map((l) => (
          <article key={l.org} className="label" data-reveal aria-labelledby="lead-h">
            <h3 className="label-title">{l.role}</h3>
            <p className="meta">{l.org} · {l.period}</p>
            <p>{l.note}</p>
          </article>
        ))}
        <h2 id="research-h" className="h2 ach-sub" data-reveal>{copy.researchHeading}</h2>
        {publications.map((pub) => (
          <article key={pub.title} className="label" data-reveal aria-labelledby="research-h">
            <p className="meta">{pub.status} · {pub.venue}</p>
            <h3 className="label-title">{pub.title}</h3>
            <p>{pub.role}. {pub.note}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

function Contact() {
  return (
    <section className="contact" id="contact" data-stop="window" aria-labelledby="contact-h">
      <div className="contact-col">
        <h2 id="contact-h" className="h2" data-reveal>{copy.contactHeading}</h2>
        <p className="meta" data-reveal>{copy.contactLine}</p>
        <div className="label" data-reveal>
          <dl className="card-rows">
            <div><dt>Email</dt><dd><a href={`mailto:${person.email}`}>{person.email}</a></dd></div>
            <div><dt>GitHub</dt><dd><a href={person.github} target="_blank" rel="noreferrer">neeti-kurulkar</a></dd></div>
            <div><dt>LinkedIn</dt><dd><a href={person.linkedin} target="_blank" rel="noreferrer">neeti-kurulkar</a></dd></div>
            <div><dt>Studying</dt><dd>{person.where}</dd></div>
          </dl>
          <div className="links">
            <a className="btn" href={mail}>Work with me</a>
            <a className="link" href="/about/">Everything on one page</a>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- demo clips
   A short silent loop on the card, playing only while it is on screen.
   Clicking it plays the full demo full screen. */

let openPlayerFn = () => {}

function ClipPreview({ clip, title }) {
  const ref = useRef(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {})
      else v.pause()
    }, { threshold: 0.25 })
    io.observe(v)
    return () => io.disconnect()
  }, [])
  return (
    <figure className="shot clip">
      <button type="button" className="clip-button" onClick={() => openPlayerFn({ ...clip, title })} aria-label={`Play the ${title} demo full screen`}>
        <video ref={ref} src={clip.preview} poster={clip.poster} muted loop playsInline preload="metadata" aria-hidden="true" />
        <span className="clip-label">
          <span className="clip-play" aria-hidden="true" />
          Watch the demo <span className="clip-length">{clip.length}</span>
        </span>
      </button>
      <figcaption className="meta">{clip.alt}</figcaption>
    </figure>
  )
}

function VideoPlayer() {
  const [clip, setClip] = useState(null)
  const box = useRef(null)
  const vid = useRef(null)
  useEffect(() => {
    openPlayerFn = (c) => setClip(c)
  }, [])
  useEffect(() => {
    if (!clip) return
    const el = box.current
    el?.requestFullscreen?.().catch(() => {})
    vid.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') close() }
    const onFs = () => { if (!document.fullscreenElement) setClip(null) }
    window.addEventListener('keydown', onKey)
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onFs)
    }
  }, [clip])
  const close = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    setClip(null)
  }
  if (!clip) return null
  return (
    <div className="player" ref={box} role="dialog" aria-modal="true" aria-label={`${clip.title} demo`}>
      <video ref={vid} src={clip.full} poster={clip.poster} controls autoPlay playsInline />
      <div className="player-bar">
        <p>{clip.title}</p>
        <button type="button" className="btn" onClick={close}>Close</button>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- write-up
   Each write-up has its own address (#write-up-<id>), so the button leads
   somewhere real: it can be linked to, and Back closes it. */

function ProjectDialog() {
  const ref = useRef(null)
  const [id, setId] = useState(null)
  useEffect(() => {
    const sync = () => {
      const m = location.hash.match(/^#write-up-(.+)$/)
      const d = ref.current
      if (m && projects.some((p) => p.id === m[1])) {
        setId(m[1])
        set({ project: m[1] })
        if (d && !d.open) d.showModal()
      } else if (d?.open) d.close()
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const close = () => {
    if (location.hash.startsWith('#write-up-')) history.back()
    else ref.current?.close()
  }
  const p = projects.find((x) => x.id === id)
  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="dlg-h"
      onCancel={(e) => { e.preventDefault(); close() }}
      onClick={(e) => { if (e.target === ref.current) close() }}
    >
      {p && (
        <div className="dialog-inner">
          <div className="dialog-head">
            <div>
              <p className="meta">{p.year} · {p.tags.join(' · ')}</p>
              <h2 id="dlg-h" className="dialog-title">{p.name}</h2>
            </div>
            <button type="button" className="link" onClick={close}>Close</button>
          </div>
          <dl className="readings">
            {p.readings.map((r) => (
              <div key={r.k}><dt>{r.k}</dt><dd>{r.v}</dd></div>
            ))}
          </dl>
          <p className="dialog-blurb">{p.blurb}</p>
          <Writeup w={p.writeup} />
          <p className="meta">Built with {p.stack.join(', ')}.</p>
          <div className="links">
            {p.demo && <a className="btn" href={p.demo.href} target="_blank" rel="noreferrer">{p.demo.label}</a>}
            {p.code && <a className="link" href={p.code} target="_blank" rel="noreferrer">Code on GitHub</a>}
          </div>
        </div>
      )}
    </dialog>
  )
}
