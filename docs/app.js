const copy = {
  ru: {
    eyebrow: "ЗАКРЫТЫЙ ПОКЕРНЫЙ КЛУБ",
    heading: "Играете в покер?",
    invite: "Присоединяйтесь к нам.",
    perk1: "Рейкбек до 40%",
    perk2: "Депозит и вывод от $10 — крипта и карта",
    perk3: "Оплата криптой или картой",
    cta: "Получить ID клуба в Telegram",
    caption: "Бот выдаст ID клуба и ссылку на ClubGG",
    stepsTitle: "Как войти в клуб",
    step1: "Жмёте кнопку — бот открывается и выдаёт ID клуба",
    step2: "Устанавливайте приложение ClubGG",
    step3: "Вступаете в клуб по ID и подтверждаете его в боте",
    trustTitle: "Как это работает",
    trust: "Поддержка 24/7 — в Telegram-боте после Start.",
    faq1q: "Зачем Telegram?",
    faq1a: "Через бота вы получаете ID клуба и закрепление за нами. Без бота игрок в клуб не попадёт и в статистике его не будет. Это один короткий Start, не отдельная регистрация на сайте.",
    faq2q: "Что такое ClubGG?",
    faq2a: "ClubGG — приложение, в котором идёт игра за столами клуба. Само приложение ставите из магазина, ID клуба и вход даёт только бот. Искать клуб вручную и вводить чужой ID не нужно.",
    faq3q: "Как пополнить и вывести?",
    faq3a: "Пополнение и вывод — криптой или картой, от $10. Реквизиты и шаги бот показывает уже после входа в клуб. На ленде оплаты нет.",
    faq4q: "Сколько ждать одобрения?",
    faq4a: "Поддержка работает 24/7. Заявку принимаем сразу, среднее время — до трёх минут. Если что-то зависло, напишите в бота.",
    helpTitle: "Telegram не открылся?",
    retry: "Попробовать ещё раз",
    install: "Установить Telegram",
    hintTitle: "Нажмите ⋯ → Открыть в браузере",
    hintSub: "Так Telegram откроется надёжнее. Код с рекламы не пропадёт.",
    hintAnyway: "Всё равно открыть",
    title: "SHIVA POKER — закрытый покерный клуб",
    descriptionMeta: "Рейкбек до 40%. Депозит и вывод от $10, крипта и карта. SHIVA POKER.",
  },
  uk: {
    eyebrow: "ЗАКРИТИЙ ПОКЕРНИЙ КЛУБ",
    heading: "Граєте в покер?",
    invite: "Приєднуйтеся до нас.",
    perk1: "Рейкбек до 40%",
    perk2: "Депозит і виведення від $10 — крипта і картка",
    perk3: "Оплата криптою або карткою",
    cta: "Отримати ID клубу в Telegram",
    caption: "Бот видасть ID клубу і посилання на ClubGG",
    stepsTitle: "Як увійти в клуб",
    step1: "Тиснете кнопку — бот відкривається і видає ID клубу",
    step2: "Встановлюйте додаток ClubGG",
    step3: "Вступаєте в клуб за ID і підтверджуєте його в боті",
    trustTitle: "Як це працює",
    trust: "Підтримка 24/7 — в Telegram-боті після Start.",
    faq1q: "Навіщо Telegram?",
    faq1a: "Через бота ви отримуєте ID клубу і закріплення за нами. Без бота гравець у клуб не потрапить і в статистиці його не буде. Це один короткий Start, не окрема реєстрація на сайті.",
    faq2q: "Що таке ClubGG?",
    faq2a: "ClubGG — додаток, в якому йде гра за столами клубу. Сам додаток ставите з магазину, ID клубу і вхід дає тільки бот. Шукати клуб вручну і вводити чужий ID не потрібно.",
    faq3q: "Як поповнити і вивести?",
    faq3a: "Поповнення і виведення — криптою або карткою, від $10. Реквізити і кроки бот показує вже після входу в клуб. На ленді оплати немає.",
    faq4q: "Скільки чекати схвалення?",
    faq4a: "Підтримка працює 24/7. Заявку приймаємо одразу, середній час — до трьох хвилин. Якщо щось зависло, напишіть у бота.",
    helpTitle: "Telegram не відкрився?",
    retry: "Спробувати ще раз",
    install: "Встановити Telegram",
    hintTitle: "Натисніть ⋯ → Відкрити в браузері",
    hintSub: "Так Telegram відкриється надійніше. Код з реклами не пропаде.",
    hintAnyway: "Все одно відкрити",
    title: "SHIVA POKER — закритий покерний клуб",
    descriptionMeta: "Рейкбек до 40%. Депозит і виведення від $10, крипта і картка. SHIVA POKER.",
  },
};

const STORAGE_KEY = "shiva.locale";
const LEGACY_KEY = "shiva-language";
const CLICK_KEY = "shiva.clickHref";
const CLICK_TTL_MS = 30 * 24 * 60 * 60 * 1000;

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

function currentTrackerHref() {
  const dest = new URL(BOT_TRACK_URL);
  const src = new URLSearchParams(window.location.search);
  TRACK_PARAMS.forEach((key) => {
    const value = src.get(key);
    if (value) dest.searchParams.set(key, value);
  });
  return dest.toString();
}

function isTrackerHref(href) {
  try {
    const url = new URL(href, window.location.origin);
    const track = new URL(BOT_TRACK_URL);
    return url.origin === track.origin && url.pathname === track.pathname;
  } catch {
    return false;
  }
}

function applyBotTrackingLink() {
  const href = currentTrackerHref();
  document.querySelectorAll("a.js-bot-link").forEach((link) => {
    link.setAttribute("href", href);
  });
}

function rememberClickHref(href) {
  if (!isTrackerHref(href)) return;
  try {
    localStorage.setItem(CLICK_KEY, JSON.stringify({ href, exp: Date.now() + CLICK_TTL_MS }));
  } catch {}
}

function readRememberedHref() {
  try {
    const saved = JSON.parse(localStorage.getItem(CLICK_KEY) || "");
    if (saved && saved.exp > Date.now() && isTrackerHref(saved.href)) return saved.href;
  } catch {}
  return "";
}

function telegramStoreUrl() {
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua)) return "https://apps.apple.com/app/telegram-messenger/id686449807";
  if (/Android/i.test(ua)) return "https://play.google.com/store/apps/details?id=org.telegram.messenger";
  return "https://telegram.org/dl";
}

function clubggStoreUrl() {
  const ua = navigator.userAgent || "";
  if (/Android/i.test(ua)) return "https://play.google.com/store/apps/details?id=com.nsus.clubgg";
  return "https://apps.apple.com/app/clubgg-poker/id1529839330";
}

function isInAppBrowser() {
  return /FBAN|FBAV|FB_IAB|Instagram/i.test(navigator.userAgent || "");
}

applyLanguage(readStoredLanguage());
applyBotTrackingLink();

const storeLink = document.querySelector(".js-store-link");
if (storeLink) storeLink.setAttribute("href", telegramStoreUrl());
document.querySelectorAll("a.js-clubgg-link").forEach((link) => {
  link.setAttribute("href", clubggStoreUrl());
});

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
    if (navigator.sendBeacon && navigator.sendBeacon(EVENTS_URL, payload)) return;
  } catch {}
  fetch(EVENTS_URL, { method: "POST", body: payload, keepalive: true, mode: "cors" }).catch(() => {});
}

let ctaClickReported = false;
function reportCtaClick() {
  if (ctaClickReported) return;
  ctaClickReported = true;
  reportEvent("telegram_click", { click_ms: Math.max(0, Math.round(performance.now())) });
}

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

const hint = document.getElementById("inapp-hint");
const help = document.getElementById("telegram-help");
const retryLink = document.querySelector("a.js-retry-link");
let helpTimer = 0;

function showHelp() {
  if (!help) return;
  if (retryLink) retryLink.setAttribute("href", readRememberedHref() || currentTrackerHref());
  help.hidden = false;
}

function armHelpTimer() {
  window.clearTimeout(helpTimer);
  helpTimer = window.setTimeout(() => {
    if (document.visibilityState === "visible") showHelp();
  }, 2000);
}

function showHint() {
  if (hint) hint.hidden = false;
}

function hideHint() {
  if (hint) hint.hidden = true;
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("a.js-bot-link, a.js-retry-link");
  if (!link) return;
  const href = link.getAttribute("href") || "";
  if (!isTrackerHref(href)) {
    event.preventDefault();
    return;
  }
  rememberClickHref(href);
  reportCtaClick();
  armHelpTimer();
  if (link.classList.contains("js-retry-link")) return;
  if (link.getAttribute("data-bypass-hint") === "1") {
    hideHint();
    return;
  }
  if (isInAppBrowser()) {
    event.preventDefault();
    showHint();
  }
});

if (hint) {
  hint.addEventListener("click", (event) => {
    if (event.target === hint) hideHint();
  });
}

document.querySelectorAll(".faq details").forEach((item) => {
  const summary = item.querySelector("summary");
  if (!summary) return;
  summary.addEventListener("click", () => {
    const before = item.getBoundingClientRect().top;
    requestAnimationFrame(() => {
      const after = item.getBoundingClientRect().top;
      if (after !== before) window.scrollBy(0, after - before);
    });
  });
});
