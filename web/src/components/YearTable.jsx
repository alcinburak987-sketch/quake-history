export default function YearTable({ t, format, years }) {
  return (
    <details>
      <summary>{t.yearsTable}</summary>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">{t.colYear}</th><th scope="col">{t.colCount}</th></tr></thead>
          <tbody>
            {years.map((v) => <tr key={v.year}><td>{v.year}</td><td>{format.whole(v.n)}</td></tr>)}
          </tbody>
        </table>
      </div>
    </details>
  );
}
