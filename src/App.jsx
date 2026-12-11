import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  person, projects, archive, skills, spoken, education, internships, achievements, credits, copy,
} from './content'
import { set, useStore } from './store'
import { hasWebGL } from './webgl'
import { useReveal } from './useReveal'

const Stage = lazy(() => import('./three/Stage'))

const mail = `mailto:${person.email}?subject=${encodeURIComponent('Hello from your site')}`

export default function App() {
  const [webgl] = useState(hasWebGL)
  const ready = useStore((s) => s.ready)
  useReveal()
  useGlassPointer()
  return (
    <>
      <a className="skip" href="#projects">Skip to the projects</a>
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
      </main>
      <Footer />
      <ProjectDialog />
    </>
  )
}

/* The glass highlight follows the pointer across any .glass control. */
function useGlassPointer() {
  useEffect(() => {
    const move = (e) => {
      const el = e.target.closest?.('.glass')
      if (!el) return
      const r = el.getBoundingClientRect()
      el.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`)
      el.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])
}

function LampSwitch() {
  const lamp = useStore((s) => s.lamp)
  return (
    <button type="button" className="glass glass-quiet lamp" aria-pressed={lamp} onClick={() => set({ lamp: !lamp })}>
      <span className="lamp-dot" data-on={lamp} aria-hidden="true" />
      {lamp ? 'Lamp on' : 'Lamp off'}
    </button>
  )
}

function Nav() {
  return (
    <header className="nav">
      <a className="wordmark" href="#top">Neeti Kurulkar</a>
      <nav aria-label="Sections">
        <a href="#projects">Projects</a>
        <a href="#skills">Skills</a>
        <a href="#education">Background</a>
        <a href="#contact">Contact</a>
      </nav>
      <div className="nav-actions">
        <LampSwitch />
        <a className="glass" href={mail}>Work with me</a>
      </div>
    </header>
  )
}

function Hero() {
  return (
    <section className="hero" id="top" data-stop="hero">
      <h1 className="title">
        <span>Neeti</span> <span>Kurulkar</span>
      </h1>
      <div className="hero-foot">
        <p className="hero-line" data-reveal>{copy.hero}</p>
        <div className="hero-actions" data-reveal>
          <a className="glass glass-big" href={mail}>Work with me</a>
          <a className="link" href="#projects">See the projects</a>
        </div>
      </div>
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
    const out = new IntersectionObserver(([e]) => { if (!e.isIntersecting) set({ [key]: empty }) }, { threshold: 0 })
    out.observe(root)
    return () => { mid.disconnect(); out.disconnect() }
  }, [rootRef, selector, key, read, empty])
}

const readProject = (el) => el.dataset.project || null

function Projects() {
  const ref = useRef(null)
  useActive(ref, '[data-project], .projects-intro, .archive', 'project', readProject, null)
  return (
    <section className="projects" id="projects" data-stop="projects" ref={ref} aria-labelledby="projects-h">
      <div className="projects-intro panel-col">
        <h2 id="projects-h" className="h2" data-reveal>{copy.workHeading}</h2>
        <p className="lead" data-reveal>{copy.workLine}</p>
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
      <div className="panel-col card-dark" data-reveal>
        <p className="meta">{p.year} · {p.tags.join(' · ')}</p>
        <h3 id={`p-${p.id}`} className="project-title">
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
          <button type="button" className="glass" onClick={() => openDialog(p.id)}>Read the write-up</button>
          {p.demo && <a className="link" href={p.demo.href} target="_blank" rel="noreferrer">{p.demo.label}</a>}
          {p.code && <a className="link" href={p.code} target="_blank" rel="noreferrer">Code</a>}
        </div>
        {p.shot && (
          <figure className="shot">
            <img src={p.shot.src} alt={p.shot.alt} width="1200" height="750" loading="lazy" />
          </figure>
        )}
      </div>
    </article>
  )
}

/* Past work stays folded away: one button, and the list only opens when
   asked for, so scrolling moves straight on to skills. */
function Archive() {
  const [open, setOpen] = useState(false)
  return (
    <div className={`archive ${open ? 'is-open' : ''}`}>
      <div className="frame">
        <button type="button" className="archive-toggle" aria-expanded={open} aria-controls="archive-list" onClick={() => setOpen(!open)}>
          <span>{open ? copy.moreClose : copy.moreOpen}</span>
          <span className="archive-count">{archive.length} projects</span>
        </button>
        <div id="archive-list" className="archive-body" hidden={!open}>
          <h3 className="sr-only">{copy.moreHeading}</h3>
          <ul className="archive-list">
            {archive.map((a) => (
              <li key={a.name}>
                <span className="archive-year">{a.year}</span>
                <div className="archive-main">
                  <h4 className="archive-name">{a.name}</h4>
                  <p>{a.note}</p>
                </div>
                <div className="archive-links">
                  {a.demo && <a className="link" href={a.demo} target="_blank" rel="noreferrer">Open</a>}
                  {a.code && <a className="link" href={a.code} target="_blank" rel="noreferrer">Code</a>}
                </div>
                {a.shot && (
                  <figure className="archive-shot">
                    <img src={a.shot.src} alt={a.shot.alt} width="1200" height="750" loading="lazy" />
                  </figure>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

/* Skills: the list stays pinned while the section scrolls, and the scroll
   position picks the group shown on the monitors. Hover or click overrides it
   until the next scroll. */
function Skills() {
  const active = useStore((s) => s.skill)
  const ref = useRef(null)
  const groups = useMemo(() => [
    ...skills.map((g) => ({ name: g.group, items: g.items.split(' · ') })),
    { name: 'Spoken', items: spoken.map((l) => `${l.name} (${l.level})`) },
  ], [])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onScroll = () => {
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      if (r.bottom < vh * 0.3 || r.top > vh * 0.7) { set({ skill: -1 }); return }
      const p = Math.min(0.999, Math.max(0, (vh * 0.5 - r.top) / Math.max(1, r.height - vh * 0.6)))
      set({ skill: Math.floor(p * groups.length) })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [groups.length])
  return (
    <section className="skills" id="skills" data-stop="skills" ref={ref} aria-labelledby="skills-h">
      <div className="skills-list card-dark">
        <h2 id="skills-h" className="h2" data-reveal>{copy.skillsHeading}</h2>
        <p className="note" data-reveal>{copy.skillsLine}</p>
        <ul>
          {groups.map((g, i) => (
            <li key={g.name} className={active === i ? 'is-active' : ''}>
              <button type="button" onMouseEnter={() => set({ skill: i })} onFocus={() => set({ skill: i })} onClick={() => set({ skill: i })} aria-expanded={active === i}>
                <span className="skill-name">{g.name}</span>
                <span className="skill-count">{g.items.length}</span>
              </button>
              <p className="skill-items">{g.items.join(', ')}</p>
            </li>
          ))}
        </ul>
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
          <article key={e.school} className="edu card-dark" data-reveal>
            <p className="meta">{e.period}</p>
            <h3 className="edu-school">{e.school}</h3>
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
          <article key={j.company} className="job card-dark" data-reveal>
            <h3 className="job-role">{j.role}</h3>
            <p className="meta">{j.company} · {j.detail} · {j.period}</p>
            <ul>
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
      <div className="ach-col card-dark">
        <h2 id="awards-h" className="h2" data-reveal>{copy.awardsHeading}</h2>
        <ul className="ach-list">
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
      </div>
    </section>
  )
}

function Contact() {
  return (
    <section className="contact" id="contact" data-stop="window" aria-labelledby="contact-h">
      <div className="card" data-reveal>
        <h2 id="contact-h" className="card-title">{copy.contactHeading}</h2>
        <p>{copy.contactLine}</p>
        <dl className="card-rows">
          <div><dt>Email</dt><dd><a href={`mailto:${person.email}`}>{person.email}</a></dd></div>
          <div><dt>GitHub</dt><dd><a href={person.github} target="_blank" rel="noreferrer">neeti-kurulkar</a></dd></div>
          <div><dt>LinkedIn</dt><dd><a href={person.linkedin} target="_blank" rel="noreferrer">neeti-kurulkar</a></dd></div>
          <div><dt>Studying</dt><dd>{person.where}</dd></div>
        </dl>
        <a className="glass glass-big card-button" href={mail}>Work with me</a>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-photo">
        <img src="/stills/desk.webp" alt="The desk in the 3D room at night: the lamp lit over open notebooks, the Manhattan skyline beyond the glass." width="1200" height="1500" loading="lazy" />
      </div>
      <div className="footer-menu">
        <p className="footer-mark">Neeti Kurulkar</p>
        <nav aria-label="Footer">
          <a href="#projects">Projects</a>
          <a href="#skills">Skills</a>
          <a href="#education">Education</a>
          <a href="#contact">Contact</a>
          <a href={person.github} target="_blank" rel="noreferrer">GitHub</a>
        </nav>
        <div className="footer-blocks">
          <p><a href={`mailto:${person.email}`}>{person.email}</a><br />{person.where}</p>
          <p className="footer-credits">
            The room was built and lit in Blender for this site.{' '}
            {credits.map((c, i) => (
              <span key={c.href}>{i ? ' ' : ''}{c.title}: <a href={c.href} target="_blank" rel="noreferrer">{c.author}</a>, {c.licence}.</span>
            ))}
          </p>
        </div>
        <p className="footer-legal">© {new Date().getFullYear()} Neeti Kurulkar</p>
      </div>
    </footer>
  )
}

/* ---------------------------------------------------------------- dialog */

let openDialogFn = () => {}
function openDialog(id) { openDialogFn(id) }

function ProjectDialog() {
  const ref = useRef(null)
  const [id, setId] = useState(null)
  useEffect(() => {
    openDialogFn = (pid) => {
      setId(pid)
      set({ project: pid })
      ref.current?.showModal()
    }
  }, [])
  const p = projects.find((x) => x.id === id)
  return (
    <dialog ref={ref} className="dialog" aria-labelledby="dlg-h" onClick={(e) => { if (e.target === ref.current) ref.current.close() }}>
      {p && (
        <div className="dialog-inner">
          <div className="dialog-head">
            <h2 id="dlg-h" className="dialog-title">{p.name}</h2>
            <button type="button" className="link" onClick={() => ref.current.close()}>Close</button>
          </div>
          <table className="dialog-readings">
            <tbody>
              {p.readings.map((r) => (
                <tr key={r.k}><th scope="row">{r.k}</th><td>{r.v}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="dialog-blurb">{p.blurb}</p>
          <p>{p.detail}</p>
          <p className="dialog-stack">Built with {p.stack.join(', ')}.</p>
          <div className="links">
            {p.demo && <a className="glass" href={p.demo.href} target="_blank" rel="noreferrer">{p.demo.label}</a>}
            {p.code && <a className="link" href={p.code} target="_blank" rel="noreferrer">Code on GitHub</a>}
          </div>
        </div>
      )}
    </dialog>
  )
}
