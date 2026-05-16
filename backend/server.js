const http = require("node:http");
const { URL } = require("node:url");

const { loadEnv } = require("./lib/env");
loadEnv();

const {
  buildHome,
  CATEGORY_LABELS,
  filterCards,
  limitCards,
  loadCards,
  mergeCards,
  saveCards,
  searchCards,
} = require("./lib/cards");
const {
  buildDigestPrompt,
  buildHotspotDetailPrompt,
  buildSearchAggregatePrompt,
} = require("./lib/prompts");
const {
  collectSources,
  listSourceAdapters,
} = require("./lib/collectors");
const { generateAiSummary } = require("./lib/ai");

const PORT = Number(process.env.BACKEND_PORT || process.env.PORT || 8000);
const CORS_ORIGIN = process.env.CORS_ORIGIN || "*";
const INGEST_TOKEN = process.env.INGEST_TOKEN || "";
const AUTO_COLLECT_ENABLED = parseBoolean(process.env.AUTO_COLLECT_ENABLED, true);
const AUTO_COLLECT_INTERVAL_MINUTES = parsePositiveNumber(process.env.AUTO_COLLECT_INTERVAL_MINUTES, 15);
const AUTO_COLLECT_INITIAL_DELAY_SECONDS = parsePositiveNumber(process.env.AUTO_COLLECT_INITIAL_DELAY_SECONDS, 10);
const AUTO_COLLECT_LIMIT = parsePositiveNumber(process.env.AUTO_COLLECT_LIMIT, 15);

const collectState = {
  enabled: AUTO_COLLECT_ENABLED,
  running: false,
  last_started_at: null,
  last_finished_at: null,
  last_error: null,
  last_result: null,
};

function createServer() {
  return http.createServer(async (req, res) => {
    try {
      setCorsHeaders(res);

      if (req.method === "OPTIONS") {
        sendJson(res, 204, null);
        return;
      }

      const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
      const route = `${req.method} ${url.pathname}`;

      if (route === "GET /health") {
        sendJson(res, 200, {
          ok: true,
          service: "hot-radar-backend",
          time: new Date().toISOString(),
          auto_collect: getAutoCollectStatus(),
        });
        return;
      }

      if (route === "GET /api/cards/today") {
        const { cards, errors, filePath } = loadCards();
        const filtered = filterCards(cards, {
          category: url.searchParams.get("category"),
          type: url.searchParams.get("type"),
          source: url.searchParams.get("source"),
        });

        sendJson(res, 200, {
          count: filtered.length,
          cards: limitCards(filtered, url.searchParams.get("limit")),
          data_file: filePath,
          validation_errors: errors,
        });
        return;
      }

      if (route === "GET /api/home") {
        const { cards, errors, filePath } = loadCards();
        sendJson(res, 200, {
          ...buildHome(cards),
          data_file: filePath,
          validation_errors: errors,
        });
        return;
      }

      if (route === "GET /api/sources") {
        sendJson(res, 200, {
          sources: listSourceAdapters(),
        });
        return;
      }

      if (req.method === "GET" && url.pathname.startsWith("/api/cards/")) {
        const id = decodeURIComponent(url.pathname.replace("/api/cards/", ""));
        const { cards } = loadCards();
        const card = cards.find((item) => item.id === id);

        if (!card) {
          sendJson(res, 404, {
            error: "CARD_NOT_FOUND",
            message: `Card not found: ${id}`,
          });
          return;
        }

        const related_cards = cards
          .filter((item) => item.id !== card.id)
          .filter((item) => item.category === card.category || item.source === card.source)
          .slice(0, 8);

        const ai_prompt = buildHotspotDetailPrompt(card, related_cards);
        const includeAi = shouldIncludeAi(url.searchParams.get("ai"));
        if (!includeAi) {
          sendJson(res, 200, {
            card,
            related_cards,
            ai_prompt,
          });
          return;
        }

        const ai = await generateAiSummary(ai_prompt, {
          cacheKey: `card-detail:${ai_prompt.version}:${card.id}:${card.published_at || ""}:${card.hot_score}`,
        });

        sendJson(res, 200, {
          card,
          related_cards,
          ai_summary: ai.summary || undefined,
          ai_meta: ai.meta,
          ai_prompt,
        });
        return;
      }

      if (route === "GET /api/search") {
        const query = url.searchParams.get("q") || "";
        const limit = Number(url.searchParams.get("limit") || 20);
        const { cards } = loadCards();
        const result = searchCards(cards, query, Number.isFinite(limit) ? limit : 20);
        sendJson(res, 200, {
          query,
          ...result,
          ai_prompt: buildSearchAggregatePrompt(query, result.cards),
        });
        return;
      }

      if (route === "GET /api/digest") {
        const { cards } = loadCards();
        const category = url.searchParams.get("category");
        const limit = url.searchParams.get("limit") || 10;
        const audience = url.searchParams.get("audience") || "项目成员";
        const filtered = filterCards(cards, {
          category,
          type: url.searchParams.get("type"),
          source: url.searchParams.get("source"),
        });
        const digestCards = limitCards(filtered, limit);
        const ai_prompt = buildDigestPrompt(digestCards, {
          scope: category ? CATEGORY_LABELS[category] || category : "全站",
          audience,
        });
        const ai = await generateAiSummary(ai_prompt, {
          cacheKey: `digest:${ai_prompt.version}:${category || "all"}:${limit}:${digestCards.map((card) => card.id).join("|")}`,
        });

        sendJson(res, 200, {
          scope: category || "all",
          cards: digestCards,
          ai_summary: ai.summary || undefined,
          ai_meta: ai.meta,
          ai_prompt,
          category_digests: category ? undefined : buildCategoryDigests(cards, limit, audience),
        });
        return;
      }

      if (route === "POST /api/collect") {
        if (!isIngestAuthorized(req)) {
          sendJson(res, 401, {
            error: "UNAUTHORIZED",
            message: "Missing or invalid ingest token.",
          });
          return;
        }

        const body = await readJsonBody(req);
        const result = await runCollectJob({
          sourceIds: parseSourceIds(body.sources || body.source),
          newsnowSourceIds: parseSourceIds(body.newsnow_sources || body.newsnowSourceIds || body.newsnow_source),
          limit: body.limit,
          dryRun: Boolean(body.dry_run),
          reason: "manual-api",
        });

        sendJson(res, result.skipped ? 202 : 200, result);
        return;
      }

      if (route === "POST /api/ingest/cards") {
        if (!isIngestAuthorized(req)) {
          sendJson(res, 401, {
            error: "UNAUTHORIZED",
            message: "Missing or invalid ingest token.",
          });
          return;
        }

        const body = await readJsonBody(req);
        const payload = Array.isArray(body) ? body : body.cards;

        if (!Array.isArray(payload)) {
          sendJson(res, 400, {
            error: "INVALID_PAYLOAD",
            message: "Expected an array of cards or an object with a cards array.",
          });
          return;
        }

        const replaceMode = shouldReplaceIngest(body);
        const existing = replaceMode ? null : loadCards();
        const merged = replaceMode ? null : mergeCards(existing.cards, payload);
        const nextCards = replaceMode ? payload : merged.cards;
        const { cards, filePath } = saveCards(nextCards);

        sendJson(res, 200, {
          ok: true,
          mode: replaceMode ? "replace" : "merge",
          incoming_count: payload.length,
          count: cards.length,
          merge: replaceMode ? undefined : merged.stats,
          data_file: filePath,
        });
        return;
      }

      sendJson(res, 404, {
        error: "NOT_FOUND",
        message: `No route for ${route}`,
      });
    } catch (error) {
      const status = error.validationErrors ? 400 : 500;
      sendJson(res, status, {
        error: error.validationErrors ? "VALIDATION_ERROR" : "INTERNAL_ERROR",
        message: error.message,
        validation_errors: error.validationErrors || undefined,
      });
    }
  });
}

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", CORS_ORIGIN);
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization,x-ingest-token");
}

function sendJson(res, statusCode, value) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (statusCode === 204) {
    res.end();
    return;
  }
  res.end(JSON.stringify(value, null, 2));
}

function isIngestAuthorized(req) {
  if (!INGEST_TOKEN && process.env.NODE_ENV !== "production") return true;

  const auth = req.headers.authorization || "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice("Bearer ".length) : "";
  const headerToken = req.headers["x-ingest-token"] || "";

  return Boolean(INGEST_TOKEN) && (bearer === INGEST_TOKEN || headerToken === INGEST_TOKEN);
}

function parseSourceIds(value) {
  if (Array.isArray(value)) return value.map(String).map((item) => item.trim()).filter(Boolean);
  if (!value) return [];
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function shouldIncludeAi(value) {
  if (value === null || value === undefined) return true;
  return !["0", "false", "no", "off"].includes(String(value).trim().toLowerCase());
}

function shouldReplaceIngest(body) {
  if (!body || Array.isArray(body)) return false;
  return body.replace === true || String(body.mode || "").trim().toLowerCase() === "replace";
}

async function runCollectJob(options = {}) {
  if (collectState.running) {
    return {
      ok: false,
      skipped: true,
      reason: options.reason || "unknown",
      message: "A collect job is already running.",
      auto_collect: getAutoCollectStatus(),
    };
  }

  const startedAt = new Date();
  collectState.running = true;
  collectState.last_started_at = startedAt.toISOString();
  collectState.last_error = null;

  const sourceIds = options.sourceIds && options.sourceIds.length > 0
    ? options.sourceIds
    : parseSourceIds(process.env.AUTO_COLLECT_SOURCES);
  const newsnowSourceIds = options.newsnowSourceIds && options.newsnowSourceIds.length > 0
    ? options.newsnowSourceIds
    : parseSourceIds(process.env.AUTO_COLLECT_NEWSNOW_SOURCES);
  const limit = parsePositiveNumber(options.limit, AUTO_COLLECT_LIMIT);
  const dryRun = Boolean(options.dryRun);

  try {
    const collection = await collectSources({
      sourceIds,
      newsnowSourceIds,
      limit,
    });
    const existing = loadCards();
    const merged = mergeCards(existing.cards, collection.cards);
    const saved = dryRun ? null : saveCards(merged.cards);
    const finishedAt = new Date();
    const result = {
      ok: collection.source_results.some((item) => item.ok),
      skipped: false,
      reason: options.reason || "manual",
      dry_run: dryRun,
      data_file: saved ? saved.filePath : existing.filePath,
      collected_count: collection.cards.length,
      merge: merged.stats,
      source_results: collection.source_results,
      started_at: startedAt.toISOString(),
      finished_at: finishedAt.toISOString(),
      duration_ms: finishedAt.getTime() - startedAt.getTime(),
    };

    collectState.last_finished_at = finishedAt.toISOString();
    collectState.last_result = {
      ok: result.ok,
      reason: result.reason,
      collected_count: result.collected_count,
      total: result.merge.total,
      duration_ms: result.duration_ms,
    };

    return result;
  } catch (error) {
    const finishedAt = new Date();
    collectState.last_finished_at = finishedAt.toISOString();
    collectState.last_error = error.message;
    throw error;
  } finally {
    collectState.running = false;
  }
}

function startAutoCollector() {
  if (!AUTO_COLLECT_ENABLED) {
    console.log("hot-radar auto collect disabled");
    return { stop() {} };
  }

  const intervalMs = Math.max(60_000, AUTO_COLLECT_INTERVAL_MINUTES * 60 * 1000);
  const run = (reason) => {
    runCollectJob({ reason })
      .then((result) => {
        if (result.skipped) {
          console.log(`hot-radar auto collect skipped: ${result.message}`);
          return;
        }
        console.log(`hot-radar auto collect finished: ${result.collected_count} cards, total ${result.merge.total}`);
      })
      .catch((error) => {
        console.error(`hot-radar auto collect failed: ${error.message}`);
      });
  };

  const initialTimer = setTimeout(() => run("startup-auto"), AUTO_COLLECT_INITIAL_DELAY_SECONDS * 1000);
  const intervalTimer = setInterval(() => run("interval-auto"), intervalMs);

  initialTimer.unref?.();
  intervalTimer.unref?.();

  console.log(`hot-radar auto collect enabled: every ${AUTO_COLLECT_INTERVAL_MINUTES} minutes, limit ${AUTO_COLLECT_LIMIT}`);

  return {
    stop() {
      clearTimeout(initialTimer);
      clearInterval(intervalTimer);
    },
  };
}

function getAutoCollectStatus() {
  return {
    enabled: AUTO_COLLECT_ENABLED,
    running: collectState.running,
    interval_minutes: AUTO_COLLECT_INTERVAL_MINUTES,
    initial_delay_seconds: AUTO_COLLECT_INITIAL_DELAY_SECONDS,
    limit: AUTO_COLLECT_LIMIT,
    last_started_at: collectState.last_started_at,
    last_finished_at: collectState.last_finished_at,
    last_error: collectState.last_error,
    last_result: collectState.last_result,
  };
}

function parseBoolean(value, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  return ["1", "true", "yes", "on"].includes(String(value).trim().toLowerCase());
}

function parsePositiveNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function buildCategoryDigests(cards, limit, audience) {
  return Object.keys(CATEGORY_LABELS)
    .map((category) => {
      const categoryCards = limitCards(filterCards(cards, { category }), limit);
      if (categoryCards.length === 0) return null;

      return {
        category,
        label: CATEGORY_LABELS[category],
        cards: categoryCards,
        ai_prompt: buildDigestPrompt(categoryCards, {
          scope: CATEGORY_LABELS[category],
          audience,
        }),
      };
    })
    .filter(Boolean);
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  const maxBytes = 2 * 1024 * 1024;

  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      throw new Error("Request body is too large.");
    }
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, () => {
    console.log(`hot-radar backend listening on http://localhost:${PORT}`);
    startAutoCollector();
  });
}

module.exports = { createServer, getAutoCollectStatus, runCollectJob, startAutoCollector };
