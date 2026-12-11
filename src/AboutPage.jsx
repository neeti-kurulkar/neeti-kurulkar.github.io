import { person, projects, archive, skills, spoken, education, internships, achievements, credits } from './content'

/* Everything on one plain page, read like a resume. The room is the tour;
   this is the record. */
export default function AboutPage() {
  return (
    <>
      <header className="a-top">
        <a className="a-back" href="/">Back to the room</a>
      </header>
      <main className="a-page">
        <section className="a-intro">
          <h1>{person.name}</h1>
          <p className="a-where">{person.where}</p>
          <p className="a-contact">
            <a href={`mailto:${person.email}`}>{person.email}</a>
            <a href={person.github} target="_blank" rel="noreferrer">GitHub</a>
            <a href={person.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          </p>
        </section>

        <section aria-labelledby="a-projects">
          <h2 id="a-projects">Projects</h2>
          {projects.map((p) => (
            <article key={p.id} className="a-item">
              <div className="a-head">
                <h3>{p.name}</h3>
                <span className="a-date">{p.year}</span>
              </div>
              <p className="a-sub">{p.tags.join(' · ')}</p>
              <p>{p.blurb}</p>
              <ul className="a-figures">
                {p.readings.map((r) => <li key={r.k}><strong>{r.v}</strong> {r.k}</li>)}
              </ul>
              <p className="a-sub">Built with {p.stack.join(', ')}.</p>
              <p className="a-links">
                {p.demo && <a href={p.demo.href} target="_blank" rel="noreferrer">{p.demo.label}</a>}
                {p.code && <a href={p.code} target="_blank" rel="noreferrer">Code</a>}
              </p>
            </article>
          ))}
        </section>

        <section aria-labelledby="a-more">
          <h2 id="a-more">More work</h2>
          {archive.map((a) => (
            <article key={a.name} className="a-item">
              <div className="a-head">
                <h3>{a.name}</h3>
                <span className="a-date">{a.year}</span>
              </div>
              <p>{a.note}</p>
              <p className="a-links">
                {a.demo && <a href={a.demo} target="_blank" rel="noreferrer">Open</a>}
                {a.code && <a href={a.code} target="_blank" rel="noreferrer">Code</a>}
              </p>
            </article>
          ))}
        </section>

        <section aria-labelledby="a-exp">
          <h2 id="a-exp">Experience</h2>
          {internships.map((j) => (
            <article key={j.company} className="a-item">
              <div className="a-head">
                <h3>{j.role}, {j.company}</h3>
                <span className="a-date">{j.period}</span>
              </div>
              <p className="a-sub">{j.detail}</p>
              <ul>{j.points.map((pt) => <li key={pt}>{pt}</li>)}</ul>
            </article>
          ))}
        </section>

        <section aria-labelledby="a-edu">
          <h2 id="a-edu">Education</h2>
          {education.map((e) => (
            <article key={e.school} className="a-item">
              <div className="a-head">
                <h3>{e.school}</h3>
                <span className="a-date">{e.period}</span>
              </div>
              <p>{e.degree}{e.detail ? `, ${e.detail}` : ''}</p>
            </article>
          ))}
        </section>

        <section aria-labelledby="a-skills">
          <h2 id="a-skills">Skills</h2>
          <dl className="a-skills">
            {skills.map((g) => (
              <div key={g.group}><dt>{g.group}</dt><dd>{g.items.split(' · ').join(', ')}</dd></div>
            ))}
            <div><dt>Languages</dt><dd>{spoken.map((l) => `${l.name} (${l.level})`).join(', ')}</dd></div>
          </dl>
        </section>

        <section aria-labelledby="a-ach">
          <h2 id="a-ach">Achievements</h2>
          <ul className="a-ach">
            {achievements.map((a) => <li key={a.name}><strong>{a.place}</strong>, {a.name}, {a.of}</li>)}
          </ul>
        </section>
      </main>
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
    </>
  )
}
