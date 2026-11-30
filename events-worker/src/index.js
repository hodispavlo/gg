const ALLOWED_ORIGINS = new Set([
  "https://shivaplay.club",
  "https://www.shivaplay.club",
]);

const EVENTS = new Set(["page_view", "telegram_click", "page_timing"]);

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
    const lang = clip(body.lang, 8);
    const load = Number(body.load_ms);
    const loadMs = Number.isFinite(load) ? Math.max(0, Math.round(load)) : null;

    const lines = [event, `id ${visitor || "—"}`];
    if (lang) lines.push(`lang ${lang}`);
    if (event === "page_timing" && loadMs != null) lines.push(`load ${loadMs} ms`);

    const tg = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text: lines.join("\n"),
        disable_web_page_preview: true,
      }),
    });

    if (!tg.ok) {
      return new Response("tg", { status: 502, headers });
    }
    return new Response(null, { status: 204, headers });
  },
};
