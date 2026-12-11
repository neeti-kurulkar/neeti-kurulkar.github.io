import { person, projects, archive, skills, spoken, education, internships, achievements, leadership, publications, credits } from './content'
import Writeup from './Writeup'

const sections = [
  ['education', 'Education'],
  ['experience', 'Experience'],
  ['projects', 'My work'],
  ['research', 'Research'],
  ['skills', 'Skills'],
  ['achievements', 'Achievements'],
  ['leadership', 'Leadership'],
]

/* Everything on one page, read like a resume: a pinned column with the name,
   contact and an index, and the record beside it. */
export default function AboutPage() {
  return (
    <div className="a-shell">
      <aside className="a-side">
        <a className="a-back" href="/">Back to the room</a>
        <h1>{person.name}</h1>
        <p className="a-where">{person.where}</p>
        <ul className="a-contact">
          <li><a href={`mailto:${person.email}`}>{person.email}</a></li>
          <li><a href={person.github} target="_blank" rel="noreferrer">GitHub</a></li>
          <li><a href={person.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
        </ul>
        <nav className="a-index" aria-label="On this page">
          {sections.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
      </aside>

      <main className="a-main">
        <section id="education" aria-labelledby="h-edu">
          <h2 id="h-edu">Education</h2>
          <ol className="a-timeline">
            {education.map((e) => (
              <li key={e.school}>
                <span className="a-when">{e.period}</span>
                <div className="a-card">
                  <h3>{e.school}</h3>
                  <p>{e.degree}{e.detail ? `, ${e.detail}` : ''}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="experience" aria-labelledby="h-exp">
          <h2 id="h-exp">Experience</h2>
          <ol className="a-timeline">
            {internships.map((j) => (
              <li key={j.company}>
                <span className="a-when">{j.period}</span>
                <div className="a-card">
                  <h3>{j.role}</h3>
                  <p className="a-sub">{j.company} · {j.detail}</p>
                  <ul className="a-bullets">{j.points.map((pt) => <li key={pt}>{pt}</li>)}</ul>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="projects" aria-labelledby="h-proj">
          <h2 id="h-proj">My work</h2>
          <div className="a-projects">
            {projects.map((p) => (
              <article key={p.id} className="a-card a-project">
                <p className="a-sub">{p.year} · {p.tags.join(' · ')}</p>
                <h3>{p.name}</h3>
                <p>{p.blurb}</p>
                <dl className="a-figures">
                  {p.readings.map((r) => (
                    <div key={r.k}><dd>{r.v}</dd><dt>{r.k}</dt></div>
                  ))}
                </dl>
                <details className="a-more">
                  <summary>Read the full write-up</summary>
                  <Writeup w={p.writeup} />
                  <p className="a-sub">Built with {p.stack.join(', ')}.</p>
                </details>
                <p className="a-links">
                  {p.demo && <a href={p.demo.href} target="_blank" rel="noreferrer">{p.demo.label}</a>}
                  {p.code && <a href={p.code} target="_blank" rel="noreferrer">Code</a>}
                </p>
              </article>
            ))}
          </div>
          <div className="a-card a-archive">
            <h3 className="a-archive-h">More work <span className="a-sub">· {archive.length} projects</span></h3>
            <ul className="a-archive-list">
              {archive.map((a) => (
                <li key={a.name}>
                  <div className="a-row-head">
                    <h4>{a.name}</h4>
                    <span className="a-when">{a.year}</span>
                  </div>
                  <details className="a-more">
                    <summary>What it is</summary>
                    <p>{a.note}</p>
                  </details>
                  <p className="a-links">
                    {a.demo && <a href={a.demo} target="_blank" rel="noreferrer">Open</a>}
                    {a.code && <a href={a.code} target="_blank" rel="noreferrer">Code</a>}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="research" aria-labelledby="h-research">
          <h2 id="h-research">Research</h2>
          {publications.map((pub) => (
            <article key={pub.title} className="a-card">
              <p className="a-sub">{pub.status} · {pub.venue}</p>
              <h3>{pub.title}</h3>
              <p>{pub.role}. {pub.note}</p>
            </article>
          ))}
        </section>

        <section id="skills" aria-labelledby="h-skills">
          <h2 id="h-skills">Skills</h2>
          <div className="a-card a-skills">
            {[...skills.map((g) => [g.group, g.items.split(' · ')]), ['Spoken languages', spoken.map((l) => `${l.name} · ${l.level}`)]].map(([group, items]) => (
              <div key={group} className="a-skill-row">
                <h3>{group}</h3>
                <ul className="a-tags">{items.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>

        <section id="achievements" aria-labelledby="h-ach">
          <h2 id="h-ach">Achievements</h2>
          <ul className="a-card a-ach">
            {achievements.map((a) => (
              <li key={a.name}>
                <span className="a-place">{a.place}</span>
                <div>
                  <h3>{a.name}</h3>
                  <p className="a-sub">{a.of}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="leadership" aria-labelledby="h-lead">
          <h2 id="h-lead">Leadership</h2>
          <ol className="a-timeline">
            {leadership.map((l) => (
              <li key={l.org}>
                <span className="a-when">{l.period}</span>
                <div className="a-card">
                  <h3>{l.role}</h3>
                  <p className="a-sub">{l.org}</p>
                  <p>{l.note}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <footer className="a-foot">
          <p>The 3D room on the main page was modelled, lit and baked in Blender for this site.</p>
          <ul>
            {credits.map((c) => (
              <li key={c.href}>{c.title}: <a href={c.href} target="_blank" rel="noreferrer">{c.author}</a>, {c.licence}.</li>
            ))}
            <li>Book spines in the room carry made-up titles. Typefaces: Unbounded, Onest and Newsreader (SIL Open Font Licence).</li>
          </ul>
          <p>© {new Date().getFullYear()} {person.name}</p>
        </footer>
      </main>
    </div>
  )
}
