const copy = {
  ru: {
    eyebrow: "ЗАКРЫТЫЙ ПОКЕРНЫЙ КЛУБ",
    heading: "Играете в покер?",
    invite: "Присоединяйтесь к нам.",
    perk1: "Оплата так, как удобно — криптовалюта или карта",
    perk2: "Мгновенное пополнение и вывод средств",
    perk3: "Турниры, джекпоты и розыгрыши для участников",
    cta: "Присоединиться к клубу",
    caption: "Откроется Telegram-бот",
    title: "SHIVA POKER — закрытый покерный клуб",
    descriptionMeta: "Оплата криптовалютой или картой, мгновенные выплаты, турниры и джекпоты. SHIVA POKER.",
  },
  uk: {
    eyebrow: "ЗАКРИТИЙ ПОКЕРНИЙ КЛУБ",
    heading: "Граєте в покер?",
    invite: "Приєднуйтеся до нас.",
    perk1: "Оплата так, як зручно — криптовалюта або картка",
    perk2: "Миттєве поповнення та виведення коштів",
    perk3: "Турніри, джекпоти та розіграші для учасників",
    cta: "Приєднатися до клубу",
    caption: "Відкриється Telegram-бот",
    title: "SHIVA POKER — закритий покерний клуб",
    descriptionMeta: "Оплата криптовалютою або карткою, миттєві виплати, турніри та джекпоти. SHIVA POKER.",
  },
};

const STORAGE_KEY = "shiva.locale";
const LEGACY_KEY = "shiva-language";

function readStoredLanguage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
    if (stored === "uk" || stored === "ua") return "uk";
    if (stored === "ru") return "ru";
  } catch {}
  return (navigator.language || "").toLowerCase().startsWith("uk") ? "uk" : "ru";
}

function persistLanguage(language) {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {}
}

function applyLanguage(language) {
  const selected = language === "uk" || language === "ua" ? "uk" : "ru";
  const strings = copy[selected];
  document.documentElement.lang = selected;
  document.title = strings.title;
  const descriptionTag = document.querySelector('meta[name="description"]');
  if (descriptionTag) descriptionTag.setAttribute("content", strings.descriptionMeta);
  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) ogDescription.setAttribute("content", strings.descriptionMeta);
  document.querySelectorAll("[data-copy]").forEach((element) => {
    element.textContent = strings[element.dataset.copy];
  });
  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.lang === selected));
  });
}

const BOT_TRACK_URL = "https://shiva-poker.com/meta/bot/83E609711D68";
const TRACK_PARAMS = [
  "fbclid",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "utm_id",
  "gclid",
  "ttclid",
];

function applyBotTrackingLink() {
  const cta = document.querySelector("a.cta");
  if (!cta) return;
  try {
    const dest = new URL(BOT_TRACK_URL);
    const src = new URLSearchParams(window.location.search);
    TRACK_PARAMS.forEach((key) => {
      const value = src.get(key);
      if (value) dest.searchParams.set(key, value);
    });
    cta.setAttribute("href", dest.toString());
  } catch {
    cta.setAttribute("href", BOT_TRACK_URL);
  }
}

applyLanguage(readStoredLanguage());
applyBotTrackingLink();

const EVENTS_URL = "https://shiva-events.shivapoker.workers.dev";
const VISITOR_KEY = "shiva.vid";
const SESSION_KEY = "shiva.sid";

function visitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (id) return id;
    id = crypto.randomUUID();
    localStorage.setItem(VISITOR_KEY, id);
    return id;
  } catch {
    return "";
  }
}

function sessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (id) return id;
    id = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return visitorId();
  }
}

function reportEvent(event, extra) {
  const payload = JSON.stringify({
    event,
    visitor_id: visitorId(),
    session_id: sessionId(),
    lang: document.documentElement.lang || "",
    ...(extra || {}),
  });
  try {
    navigator.sendBeacon(EVENTS_URL, payload);
  } catch {
    fetch(EVENTS_URL, { method: "POST", body: payload, keepalive: true, mode: "cors" }).catch(() => {});
  }
}

document.querySelector("a.cta")?.addEventListener("click", () => {
  reportEvent("telegram_click", { click_ms: Math.max(0, Math.round(performance.now())) });
});

function reportVisit() {
  const nav = performance.getEntriesByType("navigation")[0];
  const loadMs = nav ? nav.duration : performance.now();
  reportEvent("visit", { load_ms: Math.round(loadMs) });
}

if (document.readyState === "complete") reportVisit();
else window.addEventListener("load", reportVisit);

document.querySelectorAll("[data-lang]").forEach((button) => {
  button.addEventListener("click", () => {
    applyLanguage(button.dataset.lang);
    persistLanguage(button.dataset.lang === "ua" ? "uk" : button.dataset.lang);
  });
});
