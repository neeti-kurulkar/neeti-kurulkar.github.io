/* A project write-up in three short lists: what was built, what was found,
   and its limits. */
export default function Writeup({ w }) {
  return (
    <div className="writeup">
      {[['What I built', w.built], ['What I found', w.found], ['Limits', w.limits]].filter(([, list]) => list?.length).map(([h, list]) => (
        <section key={h}>
          <h3 className="writeup-h">{h}</h3>
          <ul>{list.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
      ))}
    </div>
  )
}
