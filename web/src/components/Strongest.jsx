export default function Strongest({ t, format, result, picked, onPick }) {
  const button = (q) => (
    <button type="button" aria-pressed={picked?.id === q.id} onClick={() => onPick(q)}>
      <span className="mag">{format.mag(q.mag)}</span>
      <span className="when">{format.long(q.date)}</span>
      <span className="far">{t.kmAway(format.km(q.km))}</span>
    </button>
  );
  return (
    <section className="strongest" aria-labelledby="strongest-title">
      <h2 id="strongest-title">{t.strongest}</h2>
      {result.near.length > 0 && (
        <ol>{result.strongest.map((q) => <li key={q.id}>{button(q)}</li>)}</ol>
      )}
      <p className="note">{result.near.length ? t.agencies : t.listEmpty}</p>
      <div className="beyond">
        <p>{t.beyondIntro}{result.beyond && ` ${t.beyondItem}`}</p>
        {result.beyond && button(result.beyond)}
      </div>
    </section>
  );
}
