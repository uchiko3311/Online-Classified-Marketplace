import React, { useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import SwapIcon from "./SwapIcons.jsx";
import SwapLogo from "./SwapLogo.jsx";
import "./Swap.css";

const COPY = {
  ka: {
    search: "ძებნა", placeholder: "რას ეძებ?", all: "ყველაფერი", photos: "ფოტოები", videos: "ვიდეოები", news: "სიახლეები",
    settings: "პარამეტრები", language: "ენა", theme: "თემა", darkOn: "მუქი თემა: ჩართულია", darkOff: "მუქი თემა: გამორთულია",
    noResults: "ამ ძიებით შედეგები ვერ მოიძებნა.", loading: "იტვირთება…", more: "მეტი შედეგი", back: "მთავარ გვერდზე დაბრუნება",
    menu: "მენიუ", account: "ანგარიში", voice: "ხმოვანი ძიება", photosHint: "ფოტოების ძიება", source: "ძიება powered by Tavily",
  },
  en: {
    search: "Search", placeholder: "რას ეძებ?", all: "Everything", photos: "Photos", videos: "Videos", news: "News",
    settings: "Settings", language: "Language", theme: "Theme", darkOn: "Dark theme: on", darkOff: "Dark theme: off",
    noResults: "No results were found for this search.", loading: "Searching…", more: "Load more results", back: "Back to home",
    menu: "Menu", account: "Account", voice: "Voice search", photosHint: "Search photos", source: "Search powered by Tavily",
  },
};

const TABS = ["all", "photos", "videos", "news"];

function readPreference(key, fallback) {
  try {
    return window.localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

function locationState() {
  const params = new URLSearchParams(window.location.search);
  const tab = TABS.includes(params.get("tab")) ? params.get("tab") : "all";
  return { query: params.get("q") || "", tab };
}

function makeSearchUrl(query, tab) {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (tab !== "all") params.set("tab", tab);
  const suffix = params.toString();
  return `/swap${suffix ? `?${suffix}` : ""}`;
}

async function searchFetcher([, query, tab, expanded]) {
  const response = await fetch("/api/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, tab, expanded }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.message || "Search could not be completed.");
    error.code = payload.code || "provider_error";
    error.status = response.status;
    throw error;
  }
  return payload;
}

function Header({ compact, query, setQuery, tab, onSearch, language, onLanguage, onMenu, onAccount, onPhotos, onVoice, voiceState, t }) {
  const form = (
    <form className={`swap-search ${compact ? "swap-search--compact" : ""}`} onSubmit={onSearch} role="search">
      <button className="swap-search__submit" type="submit" aria-label={t.search}><SwapIcon name="search" size={19} /></button>
      <input
        aria-label={t.placeholder}
        autoComplete="off"
        maxLength={300}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault();
        }}
        placeholder={t.placeholder}
        value={query}
      />
      {query && <button type="button" className="swap-search__clear" aria-label={language === "ka" ? "გასუფთავება" : "Clear search"} onClick={() => setQuery("")}><SwapIcon name="close" size={17} /></button>}
      <span className="swap-search__divider" aria-hidden="true" />
      <button className={`swap-search__tool ${voiceState === "listening" ? "is-listening" : ""}`} type="button" onClick={onVoice} aria-label={t.voice} title={voiceState === "unsupported" ? (language === "ka" ? "ხმოვანი ძიება ამ ბრაუზერში მიუწვდომელია" : "Voice search is unavailable in this browser") : t.voice}>
        <SwapIcon name="mic" size={18} />
      </button>
      <button className={`swap-search__tool ${tab === "photos" ? "is-selected" : ""}`} type="button" onClick={onPhotos} aria-label={t.photosHint} title={t.photosHint}><SwapIcon name="camera" size={19} /></button>
    </form>
  );

  return (
    <header className={`swap-header ${compact ? "swap-header--compact" : "swap-header--home"}`}>
      <div className="swap-header__side">
        <button className="swap-icon-button" type="button" onClick={onMenu} aria-label={t.menu}><SwapIcon name="menu" size={21} /></button>
        {compact && <SwapLogo compact />}
      </div>
      {compact ? <div className="swap-header__search">{form}</div> : <div className="swap-header__home-brand"><SwapLogo /></div>}
      <div className="swap-header__side swap-header__side--end">
        {!compact && <div className="swap-header__languages"><button type="button" className={language === "ka" ? "is-current" : ""} onClick={() => onLanguage("ka")}>ქართული</button><span aria-hidden="true">|</span><button type="button" className={language === "en" ? "is-current" : ""} onClick={() => onLanguage("en")}>English</button></div>}
        <button className="swap-icon-button" type="button" onClick={onAccount} aria-label={t.account} title={t.account}><SwapIcon name="account" size={21} /></button>
      </div>
      {!compact && <div className="swap-home-search">{form}</div>}
    </header>
  );
}

function Footer({ dark, onToggleTheme, t }) {
  return (
    <footer className="swap-footer">
      <div className="swap-footer__country">საქართველო</div>
      <div className="swap-footer__links">
        <button className="swap-footer__theme" onClick={onToggleTheme} type="button" aria-pressed={dark}><SwapIcon name={dark ? "sun" : "moon"} size={15} />{dark ? t.darkOn : t.darkOff}</button>
        <a href="/swap/settings">პარამეტრები</a>
        <a href="/swap/privacy">კონფიდენციალურობა</a>
        <a href="/swap/terms">წესები</a>
      </div>
    </footer>
  );
}

function SearchResults({ query, tab, data, error, isLoading, onMore, expanded, language, t }) {
  if (tab === "videos") {
    return <section className="swap-notice" aria-live="polite"><h2>{language === "ka" ? "ვიდეოების ძიება მიუწვდომელია" : "Video search is unavailable"}</h2><p>{language === "ka" ? "Tavily-ის არჩეული საძიებო API ვიდეოების კატეგორიას არ გვთავაზობს. ამ ჩანართში ვიდეო შედეგები არ გამოიგონება." : "The selected Tavily search API does not provide a dedicated video category. No video results are fabricated here."}</p></section>;
  }
  if (isLoading) return <div className="swap-state" role="status"><span className="swap-spinner" />{t.loading}</div>;
  if (error) {
    const isQuota = error.code === "quota_exhausted";
    const isKey = error.code === "missing_key";
    return <section className={`swap-notice ${isQuota ? "swap-notice--limit" : ""}`} role="alert"><h2>{isKey ? (language === "ka" ? "ძიება ჯერ არ არის დაკავშირებული" : "Search is not connected yet") : isQuota ? (language === "ka" ? "უფასო ლიმიტი ამოიწურა" : "Free quota reached") : (language === "ka" ? "ძიება ვერ შესრულდა" : "Search could not be completed")}</h2><p>{error.message}</p>{isKey && <p className="swap-notice__setup">{language === "ka" ? "Tavily-ზე დარეგისტრირდი, შექმენი API გასაღები და დაამატე Vercel Project Settings → Vars-ში სახელით TAVILY_API_KEY." : "Register at Tavily, create an API key, and add it to Vercel Project Settings → Vars as TAVILY_API_KEY."}</p>}</section>;
  }
  const results = data?.results || [];
  if (tab === "photos") {
    if (!results.length) return <div className="swap-state swap-state--empty" role="status">{t.noResults}</div>;
    return <>
      <div className="swap-photo-grid" aria-label={language === "ka" ? "ფოტოების შედეგები" : "Photo results"}>
        {results.map((image, index) => <a className="swap-photo-result" href={image.url} key={`${image.url}-${index}`} target="_blank" rel="noreferrer" aria-label={`${image.title} — ${image.url}`}><img src={image.url} alt={image.title} loading="lazy" /><span>{image.title}</span></a>)}
      </div>
      {results.length >= 20 && expanded && <p className="swap-end-note">{language === "ka" ? "20-მდე ფოტო შედეგია ნაჩვენები. დააზუსტე საძიებო ფრაზა მეტი შესაბამისი შედეგისთვის." : "Up to 20 photo results are shown. Refine your search for more relevant results."}</p>}
      {!expanded && data?.hasMore && <button className="swap-more" type="button" onClick={onMore}>{t.more}<SwapIcon name="arrow" size={16} /></button>}
    </>;
  }
  if (!results.length) return <div className="swap-state swap-state--empty" role="status">{t.noResults}</div>;
  return <>
    <div className="swap-result-list">
      {results.map((result) => <article className="swap-result" key={result.url}>
        <div className="swap-result__source">
          {result.favicon && <img className="swap-result__favicon" src={result.favicon} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }} />}
          <span>{new URL(result.url).hostname.replace(/^www\./, "")}</span>
        </div>
        <a className="swap-result__title" href={result.url} target="_blank" rel="noreferrer">{result.title}</a>
        {result.publishedDate && tab === "news" && <time className="swap-result__date">{result.publishedDate}</time>}
        <p className="swap-result__description">{result.description}</p>
        {result.image && <a href={result.url} target="_blank" rel="noreferrer" className="swap-result__thumb-link" aria-label={language === "ka" ? `სურათის ნახვა: ${result.title}` : `View image for ${result.title}`}><img className="swap-result__thumb" src={result.image} alt="" loading="lazy" /></a>}
      </article>)}
    </div>
    {!expanded && data?.hasMore && <button className="swap-more" type="button" onClick={onMore}>{t.more}<SwapIcon name="arrow" size={16} /></button>}
    {expanded && results.length >= 20 && <p className="swap-end-note">{language === "ka" ? "20-მდე შედეგია ნაჩვენები. დააზუსტე საძიებო ფრაზა მეტი შესაბამისი შედეგისთვის." : "Up to 20 results are shown. Refine your search for more relevant results."}</p>}
  </>;
}

function SettingsContent({ language, onLanguage, dark, onToggleTheme }) {
  return <section className="swap-document swap-settings">
    <a className="swap-back-link" href="/swap">← {language === "ka" ? "მთავარ გვერდზე დაბრუნება" : "Back to home"}</a>
    <h1>{language === "ka" ? "პარამეტრები" : "Settings"}</h1>
    <div className="swap-setting-row"><div><h2>{language === "ka" ? "ენა" : "Language"}</h2><p>{language === "ka" ? "აირჩიე ინტერფეისის ენა." : "Choose your interface language."}</p></div><div className="swap-setting-actions"><button type="button" aria-pressed={language === "ka"} className={language === "ka" ? "is-active" : ""} onClick={() => onLanguage("ka")}>ქართული</button><button type="button" aria-pressed={language === "en"} className={language === "en" ? "is-active" : ""} onClick={() => onLanguage("en")}>English</button></div></div>
    <div className="swap-setting-row"><div><h2>{language === "ka" ? "თემა" : "Theme"}</h2><p>{language === "ka" ? "მუქი თემის არჩევანი ამ ბრაუზერში ინახება." : "Your theme preference is saved in this browser."}</p></div><button className="swap-setting-theme" type="button" aria-pressed={dark} onClick={onToggleTheme}><SwapIcon name={dark ? "sun" : "moon"} size={16} />{dark ? (language === "ka" ? "მუქი თემა: ჩართულია" : "Dark theme: on") : (language === "ka" ? "მუქი თემა: გამორთულია" : "Dark theme: off")}</button></div>
  </section>;
}

function LegalContent({ page, language }) {
  const privacy = page === "privacy";
  const title = privacy ? (language === "ka" ? "კონფიდენციალურობა" : "Privacy") : (language === "ka" ? "წესები" : "Terms");
  return <section className="swap-document swap-legal">
    <a className="swap-back-link" href="/swap">← {language === "ka" ? "მთავარ გვერდზე დაბრუნება" : "Back to home"}</a>
    <p className="swap-draft-label">{language === "ka" ? "სამუშაო ვერსია — გამოქვეყნებამდე იურიდიულად გადასახედია" : "DRAFT — review before publication"}</p>
    <h1>{title}</h1>
    {privacy ? <>
      <h2>{language === "ka" ? "რა მონაცემები მუშავდება" : "Information this prototype processes"}</h2>
      <p>{language === "ka" ? "ძიების ფრაზა მოთავსებულია გვერდის მისამართში, რათა ძიება განახლდეს და ბმულის გაზიარება იყოს შესაძლებელი. ძიების ჩართვის შემდეგ ფრაზა სერვერის API-დან იგზავნება Tavily-ში შედეგების მისაღებად. ეს კოდი ძიების ისტორიას საკუთარ მონაცემთა ბაზაში არ ინახავს." : "A search phrase appears in the page URL so searches can be refreshed and shared. When search is connected, the phrase is sent from the server API to Tavily to retrieve results. This implementation does not save search history to its own database."}</p>
      <h2>{language === "ka" ? "ბრაუზერის პარამეტრები" : "Browser preferences"}</h2>
      <p>{language === "ka" ? "მუქი თემა და არჩეული ენა ინახება ამ ბრაუზერის localStorage-ში. ანგარიშის ინფორმაცია ამ საძიებო გვერდზე არ გროვდება." : "Dark-theme and language preferences are stored in this browser's localStorage. This search interface does not collect account information."}</p>
      <h2>{language === "ka" ? "მესამე მხარეები" : "Third parties"}</h2>
      <p>{language === "ka" ? "Tavily და ჰოსტინგის პროვაიდერი შეიძლება ამუშავებდნენ მოთხოვნებსა და ტექნიკურ მონაცემებს საკუთარი პირობების შესაბამისად. შედეგებზე გადასვლისას მოქმედებს შესაბამისი გარე საიტის წესები. ამ გვერდზე მოცემული ტექსტი სამუშაო ვერსიაა და წარმოებაში გამოყენებამდე გადახედვას საჭიროებს." : "Tavily and the hosting provider may process requests and technical information under their own terms. Opening a result is subject to that external site’s policies. This text is a draft and needs review before production use."}</p>
    </> : <>
      <h2>{language === "ka" ? "ძიების შედეგები" : "Search results"}</h2>
      <p>{language === "ka" ? "Swap.ge ძიებას ამჟამად Tavily-ის საძიებო სერვისის საშუალებით აგზავნის. თითოეული შედეგის ბმული თავდაპირველ გარე საიტზე გადაგიყვანთ." : "Swap.ge currently submits searches through Tavily. Each result link opens its original external website."}</p>
      <h2>{language === "ka" ? "მომსახურების ხელმისაწვდომობა" : "Availability"}</h2>
      <p>{language === "ka" ? "შედეგები, ხელმისაწვდომობა და უფასო ლიმიტები დამოკიდებულია საძიებო პროვაიდერზე. ვიდეო ძიება ამ პროვაიდერში მიუწვდომელია. ეს გვერდი არის სამუშაო ვერსია; წესები და პირობები გამოქვეყნებამდე უნდა გადაიხედოს." : "Results, availability, and free quotas depend on the search provider. Video search is not available with this provider. This page is a working draft; terms need review before publication."}</p>
    </>}
  </section>;
}

export default function SwapApp() {
  const [route, setRoute] = useState(() => ({ ...locationState(), page: window.location.pathname.split("/")[2] || "home" }));
  const [draft, setDraft] = useState(() => locationState().query);
  const [language, setLanguage] = useState(() => readPreference("swap-language", "ka"));
  const [dark, setDark] = useState(() => readPreference("swap-theme", "light") === "dark");
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [voiceState, setVoiceState] = useState("idle");
  const recognitionRef = useRef(null);
  const t = COPY[language] || COPY.ka;
  const isResults = Boolean(route.query);
  const page = ["settings", "privacy", "terms"].includes(route.page) ? route.page : "home";
  const resultKey = useMemo(() => route.query && page === "home" && route.tab !== "videos" ? ["/api/search", route.query, route.tab, expanded] : null, [route.query, route.tab, page, expanded]);
  const { data, error, isLoading } = useSWR(resultKey, searchFetcher, { revalidateOnFocus: false, shouldRetryOnError: false });

  useEffect(() => {
    const sync = () => {
      const next = locationState();
      setRoute({ ...next, page: window.location.pathname.split("/")[2] || "home" });
      setDraft(next.query);
      setExpanded(false);
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("swap-dark", dark);
    document.body.classList.toggle("swap-body", true);
    document.title = page === "home" ? (isResults ? `${route.query} — Swap.ge` : "Swap.ge — ძებნა") : `${page === "privacy" ? "კონფიდენციალურობა" : page === "terms" ? "წესები" : "პარამეტრები"} — Swap.ge`;
    let description = document.querySelector('meta[name="description"]');
    if (!description) {
      description = document.createElement("meta");
      description.name = "description";
      document.head.appendChild(description);
    }
    description.content = "Swap.ge — ქართული ძიება ვებსაიტებზე, ფოტოებსა და სიახლეებზე.";
    let favicon = document.querySelector('link[rel="icon"]');
    if (!favicon) {
      favicon = document.createElement("link");
      favicon.rel = "icon";
      document.head.appendChild(favicon);
    }
    favicon.href = "/swap-favicon.svg";
    return () => document.body.classList.remove("swap-body");
  }, [dark, isResults, page, route.query]);

  useEffect(() => {
    try { window.localStorage.setItem("swap-theme", dark ? "dark" : "light"); } catch { /* Storage can be unavailable in private contexts. */ }
  }, [dark]);

  useEffect(() => {
    try { window.localStorage.setItem("swap-language", language); } catch { /* Storage can be unavailable in private contexts. */ }
  }, [language]);

  useEffect(() => () => {
    if (recognitionRef.current) recognitionRef.current.abort();
  }, []);

  const toggleTheme = () => setDark((value) => !value);
  const go = (query, tab) => {
    const trimmed = query.trim();
    const target = makeSearchUrl(trimmed, tab);
    window.history.pushState({}, "", target);
    setRoute({ query: trimmed, tab, page: "home" });
    setDraft(trimmed);
    setExpanded(false);
    setMenuOpen(false);
  };
  const handleSearch = (event) => {
    event.preventDefault();
    go(draft, route.tab || "all");
  };
  const handlePhotos = () => {
    if (route.query) go(draft || route.query, "photos");
    else setRoute((current) => ({ ...current, tab: "photos" }));
  };
  const handleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceState("unsupported");
      window.setTimeout(() => setVoiceState("idle"), 3000);
      return;
    }
    if (recognitionRef.current) recognitionRef.current.abort();
    const recognition = new SpeechRecognition();
    recognition.lang = language === "ka" ? "ka-GE" : "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript?.trim();
      if (spoken) {
        setDraft(spoken);
        go(spoken, route.tab || "all");
      }
    };
    recognition.onerror = () => setVoiceState("idle");
    recognition.onend = () => setVoiceState((current) => current === "listening" ? "idle" : current);
    recognitionRef.current = recognition;
    setVoiceState("listening");
    try { recognition.start(); } catch { setVoiceState("unsupported"); }
  };

  const home = page === "home" && !isResults;
  return (
    <div className="swap-site" lang={language}>
      <div className={`swap-shell ${home ? "swap-shell--home" : "swap-shell--content"}`}>
        <Header compact={!home} query={draft} setQuery={setDraft} tab={route.tab} onSearch={handleSearch} language={language} onLanguage={setLanguage} onMenu={() => setMenuOpen(true)} onAccount={() => setAccountOpen((value) => !value)} onPhotos={handlePhotos} onVoice={handleVoice} voiceState={voiceState} t={t} />
        {home ? <>
          <main className="swap-home-main">
            <div className="swap-home-logo"><SwapLogo /></div>
            <p className="swap-home-hint">{language === "ka" ? "მოძებნე ვებზე" : "Search the web"}</p>
            <div className="swap-home-languages"><button type="button" onClick={() => setLanguage("ka")} className={language === "ka" ? "is-current" : ""}>ქართული</button><span>|</span><button type="button" onClick={() => setLanguage("en")} className={language === "en" ? "is-current" : ""}>English</button></div>
          </main>
        </> : page !== "home" ? <main className="swap-content-main">{page === "settings" ? <SettingsContent language={language} onLanguage={setLanguage} dark={dark} onToggleTheme={toggleTheme} /> : <LegalContent page={page} language={language} />}</main> : <main className="swap-content-main swap-results-main">
          <nav className="swap-tabs" aria-label={language === "ka" ? "ძიების კატეგორიები" : "Search categories"} role="tablist">
            {TABS.map((tab) => <a key={tab} role="tab" aria-selected={route.tab === tab} className={`swap-tab ${route.tab === tab ? "is-active" : ""}`} href={makeSearchUrl(route.query, tab)} onClick={(event) => { event.preventDefault(); go(route.query, tab); }}>{t[tab]}</a>)}
          </nav>
          <div className="swap-result-tools"><p>{t.source}</p>{route.tab === "photos" && <p>{language === "ka" ? "ფოტოს ატვირთვა არ არის ხელმისაწვდომი; ნაჩვენებია პროვაიდერის სურათის ძიების შედეგები." : "Image upload is unavailable; showing provider-supplied image search results."}</p>}</div>
          <SearchResults query={route.query} tab={route.tab} data={data} error={error} isLoading={isLoading} onMore={() => setExpanded(true)} expanded={expanded} language={language} t={t} />
        </main>}
        <Footer dark={dark} onToggleTheme={toggleTheme} t={t} />
      </div>
      {menuOpen && <div className="swap-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setMenuOpen(false); }}><nav className="swap-drawer" aria-label={t.menu}><div className="swap-drawer__top"><SwapLogo compact /><button type="button" className="swap-icon-button" aria-label={language === "ka" ? "დახურვა" : "Close menu"} onClick={() => setMenuOpen(false)}><SwapIcon name="close" /></button></div><a href="/swap" onClick={() => setMenuOpen(false)}>{language === "ka" ? "მთავარი" : "Home"}<SwapIcon name="chevron" size={17} /></a><a href="/swap/settings">{t.settings}<SwapIcon name="chevron" size={17} /></a><a href="/swap/privacy">კონფიდენციალურობა<SwapIcon name="chevron" size={17} /></a><a href="/swap/terms">წესები<SwapIcon name="chevron" size={17} /></a></nav></div>}
      {accountOpen && <div className="swap-account-popover" role="status"><strong>{language === "ka" ? "ანგარიშის გარეშე ძიება" : "Search without an account"}</strong><p>{language === "ka" ? "Swap.ge ძიება ანგარიშს არ საჭიროებს. ანგარიშის მოქმედი სერვისი ამ პროექტში კონფიგურირებული არ არის." : "Swap.ge search does not require an account. An active account service is not configured in this project."}</p><button type="button" onClick={() => setAccountOpen(false)}>{language === "ka" ? "დახურვა" : "Close"}</button></div>}
      {voiceState === "listening" && <div className="swap-voice-status" role="status"><span className="swap-voice-pulse" />{language === "ka" ? "მოსმენა… თქვი საძიებო ფრაზა" : "Listening… speak your search"}<button type="button" onClick={() => { recognitionRef.current?.abort(); setVoiceState("idle"); }}>{language === "ka" ? "გაუქმება" : "Cancel"}</button></div>}
    </div>
  );
}
