export default function About({ t, format, lastDate }) {
  return (
    <aside className="about" aria-labelledby="about-title">
      <h2 id="about-title">{t.aboutTitle}</h2>
      <p>{t.source(format.long(lastDate))}</p>
      <p>
        {t.centresBefore}
        <a href="https://www.geonames.org/">GeoNames</a>
        {' ('}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        {')'}{t.centresAfter}
      </p>
      <p>{t.aboutDistance}</p>
      <p>{t.aboutDepth}</p>
    </aside>
  );
}
