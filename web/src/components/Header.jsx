const LANGUAGES = [['tr', 'Türkçe'], ['en', 'English']];

export default function Header({ t, lang, onLang }) {
  return (
    <header className="top">
      <p className="site">{t.site}</p>
      <div className="langs" role="group" aria-label="Dil / Language">
        {LANGUAGES.map(([code, name]) => (
          <button key={code} type="button" lang={code} aria-pressed={code === lang} onClick={() => onLang(code)}>
            {name}
          </button>
        ))}
      </div>
    </header>
  );
}
