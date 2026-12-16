/* A project write-up: an optional plain explanation of what it is, then
   three short lists: what was built, what was found, and its limits. */
export default function Writeup({ w }) {
  return (
    <div className="writeup">
      {w.what && (
        <section>
          <h3 className="writeup-h">What it is</h3>
          <p>{w.what}</p>
        </section>
      )}
      {[['What I built', w.built], ['What I found', w.found], ['Limits', w.limits]].filter(([, list]) => list?.length).map(([h, list]) => (
        <section key={h}>
          <h3 className="writeup-h">{h}</h3>
          <ul>{list.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
      ))}
    </div>
  )
}
