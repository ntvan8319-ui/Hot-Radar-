const crypto = require("node:crypto");

const DEFAULT_TIMEOUT_MS = 60000;
const DEFAULT_CACHE_TTL_SECONDS = 3600;
const cache = new Map();

function getAiConfig(env = process.env) {
  const provider = clean(env.AI_PROVIDER) || "openai-compatible";
  const model = clean(env.AI_MODEL);
  const apiKey = clean(env.AI_API_KEY || env.OPENAI_API_KEY);
  const baseUrl = clean(env.AI_API_BASE_URL) || getDefaultBaseUrl(provider);
  const cacheTtlSeconds = positiveNumber(env.AI_SUMMARY_CACHE_TTL_SECONDS, DEFAULT_CACHE_TTL_SECONDS);

  return {
    provider,
    model,
    apiKey,
    baseUrl,
    cacheTtlSeconds,
    enabled: Boolean(apiKey && model && baseUrl),
  };
}

async function generateAiSummary(prompt, options = {}) {
  const config = options.config || getAiConfig(options.env);
  const fetchImpl = options.fetchImpl || globalThis.fetch;

  if (!config.enabled) {
    return {
      summary: null,
      meta: {
        status: "disabled",
        provider: config.provider,
        model: config.model || null,
      },
    };
  }

  if (typeof fetchImpl !== "function") {
    return {
      summary: null,
      meta: {
        status: "error",
        provider: config.provider,
        model: config.model,
        message: "fetch is not available in this Node runtime.",
      },
    };
  }

  const cacheKey = options.cacheKey || hashPrompt(prompt, config);
  const cached = readCache(cacheKey);
  if (cached) {
    return {
      summary: cached,
      meta: {
        status: "cached",
        provider: config.provider,
        model: config.model,
      },
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetchImpl(buildChatCompletionUrl(config.baseUrl), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: "system", content: prompt.system || "" },
          { role: "user", content: buildUserMessage(prompt) },
        ],
        temperature: 0.2,
      }),
      signal: controller.signal,
    });

    const payload = await safeReadJson(response);
    if (!response.ok) {
      return {
        summary: null,
        meta: {
          status: "error",
          provider: config.provider,
          model: config.model,
          message: buildHttpErrorMessage(response.status, payload),
        },
      };
    }

    const content = extractMessageContent(payload);
    const summary = normalizeAiSummary(parseJsonObject(content));
    writeCache(cacheKey, summary, config.cacheTtlSeconds);

    return {
      summary,
      meta: {
        status: "ok",
        provider: config.provider,
        model: config.model,
      },
    };
  } catch (error) {
    return {
      summary: null,
      meta: {
        status: "error",
        provider: config.provider,
        model: config.model,
        message: error.name === "AbortError" ? "AI request timed out." : error.message,
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}

function buildUserMessage(prompt) {
  return [
    prompt.user || "",
    "",
    "Return JSON only. Do not wrap the JSON in Markdown fences.",
    "Expected JSON schema:",
    JSON.stringify(prompt.expected_output_schema || {}, null, 2),
  ].join("\n");
}

function normalizeAiSummary(value) {
  const input = value && typeof value === "object" ? value : {};
  const tldr = stringOrEmpty(input.tldr || input.what || input.summary || input.headline);
  const sentimentFocus = normalizeSentimentFocus(input.sentiment_focus || input.sentiment_analysis || input.sentiment);
  const impactPrediction = normalizeImpactPrediction(input.impact_prediction || input.impact || {
    summary: input.risk || input.risks,
  });
  const actionAdvice = normalizeActionAdvice(input.action_advice || input.advice || {
    summary: input.opportunity || input.opportunities || input.action_hint,
  });

  return {
    tldr,
    sentiment_focus: sentimentFocus,
    impact_prediction: impactPrediction,
    action_advice: actionAdvice,
    what: stringOrEmpty(input.what) || tldr,
    why_hot: stringOrEmpty(input.why_hot || input.reason || input.action_hint),
    sentiment: stringOrEmpty(input.sentiment) || sentimentFocus.primary_emotion,
    main_points: normalizeStringList(input.main_points || input.observations || input.top_items),
    risk: normalizeRisk(input.risk || input.risks) || impactPrediction.summary,
    opportunity: normalizeOpportunity(input.opportunity || input.opportunities) || actionAdvice.summary,
    recommended_card_ids: normalizeStringList(input.recommended_card_ids),
    confidence: stringOrEmpty(input.confidence),
    raw_model_output: input,
  };
}

function normalizeSentimentFocus(value) {
  if (typeof value === "string") {
    return {
      primary_emotion: value.trim(),
      focus: "",
      opposing_views: [],
      data_note: "",
    };
  }

  const input = value && typeof value === "object" ? value : {};
  return {
    primary_emotion: stringOrEmpty(input.primary_emotion || input.primary || input.label || input.emotion),
    focus: stringOrEmpty(input.focus || input.summary || input.dispute || input.why),
    opposing_views: normalizeOpposingViews(input.opposing_views || input.sides || input.viewpoints),
    data_note: stringOrEmpty(input.data_note || input.note || input.missing_info),
    confidence: stringOrEmpty(input.confidence),
  };
}

function normalizeOpposingViews(value) {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (typeof item === "string") {
        return {
          side: "",
          view: item.trim(),
          evidence: "",
          estimated_share: "",
        };
      }

      if (!item || typeof item !== "object") return null;

      return {
        side: stringOrEmpty(item.side || item.name || item.group),
        view: stringOrEmpty(item.view || item.summary || item.point),
        evidence: stringOrEmpty(item.evidence || item.reason || item.source),
        estimated_share: stringOrEmpty(item.estimated_share || item.share || item.ratio),
      };
    })
    .filter((item) => item && (item.side || item.view || item.evidence))
    .slice(0, 4);
}

function normalizeImpactPrediction(value) {
  if (typeof value === "string") {
    return {
      summary: value.trim(),
      affected_areas: [],
      secondary_risks: [],
      uncertainty: "",
    };
  }

  const input = value && typeof value === "object" ? value : {};
  return {
    summary: stringOrEmpty(input.summary || input.overview || input.risk),
    affected_areas: normalizeStringList(input.affected_areas || input.affected || input.industries || input.targets),
    secondary_risks: normalizeStringList(input.secondary_risks || input.risks || input.followups),
    uncertainty: stringOrEmpty(input.uncertainty || input.data_note || input.note),
  };
}

function normalizeActionAdvice(value) {
  if (typeof value === "string") {
    return {
      summary: value.trim(),
      items: value.trim() ? [value.trim()] : [],
      urgency: "",
    };
  }

  const input = value && typeof value === "object" ? value : {};
  const summary = stringOrEmpty(input.summary || input.overview || input.action_hint);
  return {
    summary,
    items: normalizeStringList(input.items || input.actions || input.next_actions || input.advice),
    urgency: stringOrEmpty(input.urgency || input.priority),
  };
}

function normalizeStringList(value) {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object") {
        return stringOrEmpty(item.reason || item.summary || item.name || item.card_id || item.id);
      }
      return "";
    })
    .filter(Boolean)
    .slice(0, 8);
}

function normalizeRisk(value) {
  if (Array.isArray(value)) return normalizeStringList(value).join("; ");
  return stringOrEmpty(value);
}

function normalizeOpportunity(value) {
  if (Array.isArray(value)) return normalizeStringList(value).join("; ");
  return stringOrEmpty(value);
}

function parseJsonObject(content) {
  const text = String(content || "").trim();
  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch (_) {
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      try {
        return JSON.parse(fenced[1].trim());
      } catch (_) {
        return {};
      }
    }

    const first = text.indexOf("{");
    const last = text.lastIndexOf("}");
    if (first >= 0 && last > first) {
      try {
        return JSON.parse(text.slice(first, last + 1));
      } catch (_) {
        return {};
      }
    }

    return { what: text };
  }
}

function extractMessageContent(payload) {
  return (
    payload?.choices?.[0]?.message?.content ||
    payload?.choices?.[0]?.text ||
    payload?.output_text ||
    payload?.content ||
    ""
  );
}

async function safeReadJson(response) {
  try {
    return await response.json();
  } catch (_) {
    return {};
  }
}

function buildHttpErrorMessage(status, payload) {
  const upstreamMessage = payload?.error?.message || payload?.message || "";
  return upstreamMessage ? `AI request failed with HTTP ${status}: ${upstreamMessage}` : `AI request failed with HTTP ${status}.`;
}

function buildChatCompletionUrl(baseUrl) {
  const trimmed = String(baseUrl || "").replace(/\/+$/, "");
  if (trimmed.endsWith("/chat/completions")) return trimmed;
  return `${trimmed}/chat/completions`;
}

function getDefaultBaseUrl(provider) {
  switch (provider) {
    case "openai":
      return "https://api.openai.com/v1";
    case "deepseek":
      return "https://api.deepseek.com";
    case "qwen":
      return "https://dashscope.aliyuncs.com/compatible-mode/v1";
    case "openrouter":
      return "https://openrouter.ai/api/v1";
    default:
      return "";
  }
}

function hashPrompt(prompt, config) {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify({ prompt, provider: config.provider, model: config.model }))
    .digest("hex");
}

function readCache(key) {
  const item = cache.get(key);
  if (!item) return null;
  if (item.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return item.summary;
}

function writeCache(key, summary, ttlSeconds) {
  cache.set(key, {
    summary,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

function clearAiSummaryCache() {
  cache.clear();
}

function clean(value) {
  const text = String(value || "").trim();
  return text && !text.includes("把你的真实钥匙填在这里") ? text : "";
}

function positiveNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function stringOrEmpty(value) {
  return typeof value === "string" ? value.trim() : "";
}

module.exports = {
  buildChatCompletionUrl,
  clearAiSummaryCache,
  generateAiSummary,
  getAiConfig,
  normalizeAiSummary,
  parseJsonObject,
};
