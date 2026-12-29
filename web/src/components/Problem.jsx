export default function Problem({ t, onRetry }) {
  return (
    <section className="problem" role="alert">
      <h2>{t.errorTitle}</h2>
      <p>{t.errorText}</p>
      <button type="button" className="button" onClick={onRetry}>{t.retry}</button>
    </section>
  );
}
