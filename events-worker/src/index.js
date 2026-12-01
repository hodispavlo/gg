const ALLOWED_ORIGINS = new Set([
  "https://shivaplay.club",
  "https://www.shivaplay.club",
]);

const EVENTS = new Set(["visit", "telegram_click", "page_view", "page_timing"]);
const SESSION_TTL = 60 * 60 * 24 * 7;
const BURST_MS = 20000;
const MAX_VISITS = 6;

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

function formatLoad(ms) {
  if (ms < 1000) return `${ms} мс`;
  return `${(ms / 1000).toFixed(1)} с`;
}

function formatClock(ts) {
  return new Date(ts).toLocaleString("ru-RU", {
    timeZone: "Europe/Kyiv",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizeState(raw, visitor) {
  if (raw && Array.isArray(raw.visits) && raw.visits.length) {
    return {
      visitor: raw.visitor || visitor,
      lang: raw.lang || "",
      message_id: raw.message_id || null,
      visits: raw.visits,
    };
  }
  if (raw && (raw.loadMs != null || raw.clicked || raw.message_id)) {
    return {
      visitor: raw.visitor || visitor,
      lang: raw.lang || "",
      message_id: raw.message_id || null,
      visits: [
        {
          at: Date.now(),
          loadMs: raw.loadMs ?? null,
          clicked: Boolean(raw.clicked),
          clickMs: raw.clickMs ?? null,
        },
      ],
    };
  }
  return { visitor, lang: "", message_id: null, visits: [] };
}

function visitLines(visit) {
  const lines = [];
  if (visit.loadMs != null) lines.push(`загрузка: ${formatLoad(visit.loadMs)}`);
  if (visit.clicked) {
    lines.push(visit.clickMs != null ? `кнопка: нажал · ${formatDelay(visit.clickMs)}` : "кнопка: нажал");
  } else {
    lines.push("кнопка: нет");
  }
  return lines;
}

function formatCard(state) {
  const visits = state.visits || [];
  const first = visits[0] || {};
  const anyClick = visits.some((item) => item.clicked);
  const lines = [
    `<b>${anyClick ? "SHIVA · визит + кнопка" : "SHIVA · визит"}</b>`,
    `id: <code>${escapeHtml(state.visitor || "—")}</code>`,
  ];
  if (state.lang) lines.push(`язык: ${escapeHtml(state.lang)}`);
  lines.push(...visitLines(first));
  visits.slice(1).forEach((item) => {
    lines.push("");
    lines.push(`перезаход ${formatClock(item.at)}`);
    lines.push(...visitLines(item));
  });
  return lines.join("\n");
}

function cacheRequest(visitor) {
  return new Request(`https://shiva.session/v/${visitor}`);
}

async function readState(env, visitor) {
  try {
    const hit = await caches.default.match(cacheRequest(visitor));
    if (hit) {
      const parsed = await hit.json();
      if (parsed && typeof parsed === "object") return normalizeState(parsed, visitor);
    }
  } catch {}
  const stored = (await env.SESSIONS.get(`v:${visitor}`, "json")) || {};
  return normalizeState(stored, visitor);
}

async function writeState(env, visitor, state) {
  const body = JSON.stringify(state);
  await env.SESSIONS.put(`v:${visitor}`, body, { expirationTtl: SESSION_TTL });
  try {
    await caches.default.put(
      cacheRequest(visitor),
      new Response(body, { headers: { "Cache-Control": "max-age=86400", "content-type": "application/json" } })
    );
  } catch {}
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

function applyPatch(state, event, patch, now) {
  const next = {
    visitor: patch.visitor || state.visitor || "",
    lang: patch.lang || state.lang || "",
    message_id: state.message_id || null,
    visits: state.visits.slice(),
  };
  const last = next.visits[next.visits.length - 1];

  if (event === "telegram_click") {
    if (last && now - last.at < 10 * 60 * 1000) {
      last.clicked = true;
      if (patch.clickMs != null) last.clickMs = patch.clickMs;
    } else {
      next.visits.push({
        at: now,
        loadMs: patch.loadMs ?? null,
        clicked: true,
        clickMs: patch.clickMs ?? null,
      });
    }
  } else if (last && now - last.at < BURST_MS) {
    if (patch.loadMs != null) last.loadMs = patch.loadMs;
    if (patch.lang) next.lang = patch.lang;
  } else {
    next.visits.push({
      at: now,
      loadMs: patch.loadMs ?? null,
      clicked: false,
      clickMs: null,
    });
  }

  if (next.visits.length > MAX_VISITS) {
    next.visits = [next.visits[0], ...next.visits.slice(-(MAX_VISITS - 1))];
  }
  return next;
}

function kyivYmd(ms) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Kyiv",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(ms));
}

function startOfKyivDay(ms = Date.now()) {
  const ymd = kyivYmd(ms);
  let lo = ms - 48 * 60 * 60 * 1000;
  let hi = ms + 60 * 1000;
  while (hi - lo > 500) {
    const mid = Math.floor((lo + hi) / 2);
    if (kyivYmd(mid) < ymd) lo = mid;
    else hi = mid;
  }
  return hi;
}

function commandName(text) {
  const raw = String(text || "").trim().split(/\s+/)[0].toLowerCase();
  return raw.split("@")[0];
}

async function writeJournal(env, visitor, event, next, prevCount) {
  if (!env.DB) return;
  const last = next.visits[next.visits.length - 1];
  if (!last) return;
  try {
    if (event === "telegram_click") {
      const result = await env.DB.prepare(
        `UPDATE visits SET clicked = 1, click_ms = COALESCE(?, click_ms)
         WHERE id = (SELECT id FROM visits WHERE visitor = ? ORDER BY ts DESC LIMIT 1)`
      )
        .bind(last.clickMs ?? null, visitor)
        .run();
      if (!result.meta?.changes) {
        await env.DB.prepare(
          `INSERT INTO visits (visitor, ts, lang, load_ms, clicked, click_ms, is_revisit)
           VALUES (?, ?, ?, ?, 1, ?, 0)`
        )
          .bind(visitor, last.at, next.lang || null, last.loadMs ?? null, last.clickMs ?? null)
          .run();
      }
      return;
    }
    if (next.visits.length === prevCount) {
      await env.DB.prepare(
        `UPDATE visits SET load_ms = COALESCE(?, load_ms), lang = COALESCE(?, lang)
         WHERE id = (SELECT id FROM visits WHERE visitor = ? ORDER BY ts DESC LIMIT 1)`
      )
        .bind(last.loadMs ?? null, next.lang || null, visitor)
        .run();
      return;
    }
    await env.DB.prepare(
      `INSERT INTO visits (visitor, ts, lang, load_ms, clicked, click_ms, is_revisit)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        visitor,
        last.at,
        next.lang || null,
        last.loadMs ?? null,
        last.clicked ? 1 : 0,
        last.clickMs ?? null,
        next.visits.length > 1 ? 1 : 0
      )
      .run();
  } catch (err) {
    console.log("journal", String(err));
  }
}

function formatStats(title, row) {
  const uniques = Number(row?.uniques || 0);
  const visits = Number(row?.visits || 0);
  const revisits = Number(row?.revisits || 0);
  const clickers = Number(row?.clickers || 0);
  const avgLoad = Number(row?.avg_load || 0);
  const avgClick = Number(row?.avg_to_click || 0);
  const rate = uniques ? Math.round((clickers / uniques) * 1000) / 10 : 0;
  const loadText = avgLoad ? (avgLoad >= 1000 ? `${(avgLoad / 1000).toFixed(1)} с` : `${Math.round(avgLoad)} мс`) : "—";
  const clickText = avgClick ? formatDelay(avgClick) : "—";
  return [
    `<b>${title}</b>`,
    `уники: ${uniques}`,
    `заходы: ${visits}`,
    `перезаходы: ${revisits}`,
    `нажали кнопку: ${clickers} (${rate}%)`,
    `средняя загрузка: ${loadText}`,
    `среднее до кнопки: ${clickText}`,
  ].join("\n");
}

async function queryStats(env, start, end) {
  return env.DB.prepare(
    `SELECT
        COUNT(DISTINCT visitor) AS uniques,
        COUNT(*) AS visits,
        COALESCE(SUM(is_revisit), 0) AS revisits,
        COUNT(DISTINCT CASE WHEN clicked = 1 THEN visitor END) AS clickers,
        AVG(CASE WHEN load_ms > 0 THEN load_ms END) AS avg_load,
        AVG(CASE WHEN click_ms > 0 THEN click_ms END) AS avg_to_click
      FROM visits
      WHERE ts >= ? AND ts < ?`
  )
    .bind(start, end)
    .first();
}

async function handleTelegram(env, update) {
  const message = update.message || update.channel_post;
  if (!message || !message.chat) return;
  const command = commandName(message.text || message.caption || "");
  if (!command.startsWith("/")) return;

  let text = [
    "<b>Команды ленда</b>",
    "/today — сегодня (Киев)",
    "/week — 7 дней",
    "/stats — как /today",
  ].join("\n");

  if (command === "/today" || command === "/stats") {
    const start = startOfKyivDay();
    const end = startOfKyivDay(start + 36 * 60 * 60 * 1000);
    const row = await queryStats(env, start, end);
    text = formatStats("SHIVA · сегодня", row);
  } else if (command === "/week") {
    const end = startOfKyivDay(Date.now() + 36 * 60 * 60 * 1000);
    const start = startOfKyivDay(end - 7 * 24 * 60 * 60 * 1000);
    const row = await queryStats(env, start, end);
    text = formatStats("SHIVA · 7 дней", row);
  } else if (command !== "/start" && command !== "/help") {
    return;
  }

  await telegram(env, "sendMessage", {
    chat_id: message.chat.id,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  });
}

async function upsertVisitor(env, visitor, event, patch) {
  const prev = await readState(env, visitor);
  const prevCount = prev.visits.length;
  const next = applyPatch(prev, event, patch, Date.now());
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

  await writeState(env, visitor, next);
  await writeJournal(env, visitor, event, next, prevCount);
  return true;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "POST" && url.pathname === "/telegram") {
      const secret = request.headers.get("X-Telegram-Bot-Api-Secret-Token") || "";
      if (env.TELEGRAM_WEBHOOK_SECRET && secret !== env.TELEGRAM_WEBHOOK_SECRET) {
        return new Response("forbidden", { status: 403 });
      }
      try {
        const update = await request.json();
        await handleTelegram(env, update);
      } catch (err) {
        console.log("tg", String(err));
      }
      return new Response("ok");
    }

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
    if (!visitor) {
      return new Response("visitor", { status: 400, headers });
    }

    const lang = clip(body.lang, 8);
    const load = Number(body.load_ms);
    const loadMs = Number.isFinite(load) && load > 0 ? Math.round(load) : null;
    const click = Number(body.click_ms);
    const clickMs = Number.isFinite(click) && click > 0 ? Math.max(0, Math.min(Math.round(click), 86400000)) : null;
    const patch = { visitor, lang };
    if (loadMs != null) patch.loadMs = loadMs;
    if (clickMs != null) patch.clickMs = clickMs;

    const ok = await upsertVisitor(env, visitor, event, patch);
    return new Response(null, { status: ok ? 204 : 502, headers });
  },
};
