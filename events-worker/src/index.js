const ALLOWED_ORIGINS = new Set([
  "https://shivaplay.club",
  "https://www.shivaplay.club",
]);

const EVENTS = new Set(["visit", "telegram_click", "page_view", "page_timing"]);
const SESSION_TTL = 60 * 60 * 24;

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : "https://shivaplay.club";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Max-Age": "86400",
  };
}

function clip(value, max) {
  return String(value || "").slice(0, max);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatDelay(ms) {
  if (ms < 10000) return `${(ms / 1000).toFixed(1)} с`;
  return `${Math.round(ms / 1000)} с`;
}

function formatCard(state) {
  const title = state.clicked ? "SHIVA · визит + кнопка" : "SHIVA · визит";
  const lines = [`<b>${title}</b>`, `id: <code>${escapeHtml(state.visitor || "—")}</code>`];
  if (state.lang) lines.push(`язык: ${escapeHtml(state.lang)}`);
  if (state.loadMs != null) lines.push(`загрузка: ${state.loadMs} мс`);
  lines.push(state.clicked ? "кнопка: нажал" : "кнопка: нет");
  if (state.clickMs != null) lines.push(`до кнопки: ${formatDelay(state.clickMs)}`);
  return lines.join("\n");
}

async function telegram(env, method, payload) {
  const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok && data.ok, data };
}

async function upsertSession(env, key, patch) {
  const prev = (await env.SESSIONS.get(key, "json")) || {};
  const next = {
    visitor: patch.visitor || prev.visitor || "",
    lang: patch.lang || prev.lang || "",
    loadMs: patch.loadMs != null ? patch.loadMs : prev.loadMs ?? null,
    clicked: Boolean(prev.clicked || patch.clicked),
    clickMs: patch.clickMs != null ? patch.clickMs : prev.clickMs ?? null,
    message_id: prev.message_id || null,
  };
  const text = formatCard(next);

  if (next.message_id) {
    const edited = await telegram(env, "editMessageText", {
      chat_id: env.TELEGRAM_CHAT_ID,
      message_id: next.message_id,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    });
    if (!edited.ok) {
      const description = String(edited.data?.description || "");
      if (!description.includes("message is not modified")) {
        const sent = await telegram(env, "sendMessage", {
          chat_id: env.TELEGRAM_CHAT_ID,
          text,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        });
        if (!sent.ok) return false;
        next.message_id = sent.data.result.message_id;
      }
    }
  } else {
    const sent = await telegram(env, "sendMessage", {
      chat_id: env.TELEGRAM_CHAT_ID,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    });
    if (!sent.ok) return false;
    next.message_id = sent.data.result.message_id;
  }

  await env.SESSIONS.put(key, JSON.stringify(next), { expirationTtl: SESSION_TTL });
  return true;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "POST") {
      return new Response("method", { status: 405, headers });
    }
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return new Response("origin", { status: 403, headers });
    }

    let body;
    try {
      body = JSON.parse(await request.text());
    } catch {
      return new Response("json", { status: 400, headers });
    }

    const event = clip(body.event, 40);
    if (!EVENTS.has(event)) {
      return new Response("event", { status: 400, headers });
    }

    const visitor = clip(body.visitor_id, 64);
    const session = clip(body.session_id, 64) || visitor;
    if (!session) {
      return new Response("session", { status: 400, headers });
    }

    const lang = clip(body.lang, 8);
    const load = Number(body.load_ms);
    const loadMs = Number.isFinite(load) ? Math.max(0, Math.round(load)) : null;
    const click = Number(body.click_ms);
    const clickMs = Number.isFinite(click) ? Math.max(0, Math.min(Math.round(click), 86400000)) : null;
    const patch = { visitor, lang };

    if (event === "visit" || event === "page_timing" || event === "page_view") {
      if (loadMs != null) patch.loadMs = loadMs;
    }
    if (event === "telegram_click") {
      patch.clicked = true;
      if (clickMs != null) patch.clickMs = clickMs;
    }

    const ok = await upsertSession(env, `s:${session}`, patch);
    return new Response(null, { status: ok ? 204 : 502, headers });
  },
};
