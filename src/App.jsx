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
  return (
    <>
      <a className="skip" href="#work">Skip to the work</a>
      <div className={`poster ${ready && webgl ? 'is-gone' : ''}`} aria-hidden="true">
        <img src="/stills/hero.webp" alt="" width="2400" height="1350" />
      </div>
      {webgl && (
        <Suspense fallback={null}>
          <Stage />
        </Suspense>
      )}
      <Nav />
      <main>
        <Hero />
        <Method />
        <Work />
        <Archive />
        <Skills />
        <Education />
        <Experience />
        <Awards />
        <Contact />
      </main>
      <Footer />
      <ProjectDialog />
    </>
  )
}

function LampSwitch({ className = '' }) {
  const lamp = useStore((s) => s.lamp)
  return (
    <button type="button" className={`lamp ${className}`} aria-pressed={lamp} onClick={() => set({ lamp: !lamp })}>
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
        <a href="#work">Work</a>
        <a href="#skills">Skills</a>
        <a href="#education">Background</a>
        <a href="#contact">Contact</a>
      </nav>
      <div className="nav-actions">
        <LampSwitch />
        <a className="button" href={mail}>Email me</a>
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
          <a className="button button-big" href={mail}>Email me</a>
          <a className="link" href="#work">See the work</a>
        </div>
      </div>
    </section>
  )
}

function Method() {
  return (
    <section className="method" data-stop="desk" aria-labelledby="method-h">
      <div className="method-pin">
        <h2 id="method-h" className="h2" data-reveal>{copy.methodHeading}</h2>
        <p className="statement" data-reveal>{copy.method}</p>
      </div>
      <ul className="readings">
        {copy.readings.map((r) => (
          <li key={r.v} className="reading" data-reveal>
            <span className="reading-v">{r.v}</span>
            <span className="reading-n">{r.note}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function useInView(ref, cb) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && cb()), { rootMargin: '-45% 0px -45% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, cb])
}

function Work() {
  return (
    <section className="work" id="work" data-stop="projects" aria-labelledby="work-h">
      <div className="work-intro">
        <h2 id="work-h" className="h2" data-reveal>{copy.workHeading}</h2>
        <p className="lead" data-reveal>{copy.workLine}</p>
      </div>
      {projects.map((p) => <Panel key={p.id} p={p} />)}
    </section>
  )
}

function Panel({ p }) {
  const ref = useRef(null)
  const active = useStore((s) => s.project === p.id)
  useInView(ref, () => set({ project: p.id }))
  return (
    <article className={`panel ${active ? 'is-active' : ''}`} ref={ref} aria-labelledby={`p-${p.id}`}>
      <div className="panel-row">
        <span className="panel-year">{p.year}</span>
        <h3 id={`p-${p.id}`} className="panel-title">
          <button type="button" onClick={() => set({ project: p.id })}>{p.name}</button>
        </h3>
        <span className="panel-fact">
          <strong>{p.readings[0].v}</strong> {p.readings[0].k}
        </span>
      </div>
      <div className="panel-lower">
        <div className="panel-body" data-reveal>
          <p>{p.blurb}</p>
          <div className="panel-links">
            <button type="button" className="button" onClick={() => openDialog(p.id)}>Read the write-up</button>
            {p.demo && <a className="link" href={p.demo.href} target="_blank" rel="noreferrer">{p.demo.label}</a>}
            {p.code && <a className="link" href={p.code} target="_blank" rel="noreferrer">Code</a>}
          </div>
        </div>
        <dl className="panel-readings" data-reveal>
          {p.readings.map((r) => (
            <div key={r.k}>
              <dt>{r.k}</dt>
              <dd>{r.v}</dd>
            </div>
          ))}
        </dl>
        {p.shot ? (
          <figure className="panel-shot" data-reveal>
            <img src={p.shot.src} alt={p.shot.alt} width="1200" height="750" loading="lazy" />
          </figure>
        ) : (
          <p className="panel-stack" data-reveal>Built with {p.stack.join(', ')}.</p>
        )}
      </div>
    </article>
  )
}

function Archive() {
  return (
    <section className="archive" data-stop="projects" aria-labelledby="more-h">
      <div className="frame">
        <h2 id="more-h" className="h2" data-reveal>{copy.moreHeading}</h2>
        <ul className="archive-list">
          {archive.map((a) => (
            <li key={a.name} data-reveal>
              <span className="archive-year">{a.year}</span>
              <div className="archive-main">
                <h3 className="archive-name">{a.name}</h3>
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
    </section>
  )
}

function Skills() {
  const active = useStore((s) => s.skill)
  const groups = useMemo(() => [
    ...skills.map((g) => ({ name: g.group, items: g.items.split(' · ') })),
    { name: 'Spoken', items: spoken.map((l) => `${l.name} (${l.level})`) },
  ], [])
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const rows = [...el.querySelectorAll('li')]
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) set({ skill: Number(e.target.dataset.i) }) })
    }, { rootMargin: '-42% 0px -42% 0px' })
    rows.forEach((r) => io.observe(r))
    return () => io.disconnect()
  }, [])
  return (
    <section className="skills" id="skills" data-stop="skills" aria-labelledby="skills-h">
      <div className="skills-list" ref={ref}>
        <h2 id="skills-h" className="h2" data-reveal>{copy.skillsHeading}</h2>
        <ul>
          {groups.map((g, i) => (
            <li key={g.name} data-i={i} className={active === i ? 'is-active' : ''}>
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
      <h2 id="edu-h" className="h2 pin-h" data-reveal>{copy.educationHeading}</h2>
      <div className="edu-list">
        {education.map((e) => (
          <article key={e.school} className="edu" data-reveal>
            <p className="edu-period">{e.period}</p>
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
          <article key={j.company} className="job" data-reveal>
            <h3 className="job-role">{j.role}</h3>
            <p className="job-meta">{j.company} · {j.detail} · {j.period}</p>
            <ul>
              {j.points.map((pt) => <li key={pt}>{pt}</li>)}
            </ul>
          </article>
        ))}
      </div>
    </section>
  )
}

function Awards() {
  const names = achievements.map((a) => `${a.name} ${a.place}`)
  const track = [...names, ...names]
  return (
    <section className="awards" data-stop="awards" aria-labelledby="awards-h">
      <div className="awards-head">
        <h2 id="awards-h" className="h2" data-reveal>{copy.awardsHeading}</h2>
      </div>
      <div className="awards-band" aria-hidden="true">
        <div className="awards-track">
          {track.map((n, i) => (
            <span key={i}>{n}<i className="dot" /></span>
          ))}
        </div>
      </div>
      <div className="frame awards-foot">
        <p className="lead" data-reveal>{copy.awardsLine}</p>
        <div>
          <ul className="awards-list" data-reveal>
            {achievements.map((a) => (
              <li key={a.name}><strong>{a.place}</strong> {a.name}, {a.of}</li>
            ))}
          </ul>
        </div>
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
        <a className="button card-button" href={mail}>Email Neeti</a>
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
          <a href="#work">Work</a>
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
          <div className="panel-links">
            {p.demo && <a className="button" href={p.demo.href} target="_blank" rel="noreferrer">{p.demo.label}</a>}
            {p.code && <a className="link" href={p.code} target="_blank" rel="noreferrer">Code on GitHub</a>}
          </div>
        </div>
      )}
    </dialog>
  )
}
