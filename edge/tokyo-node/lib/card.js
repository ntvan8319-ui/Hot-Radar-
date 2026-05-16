function clampScore(value, min = 1, max = 100) {
  const score = Number(value);
  if (!Number.isFinite(score)) return min;
  return Math.max(min, Math.min(max, Number(score.toFixed(2))));
}

function isoTime(value, fallback = new Date().toISOString()) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
}

function buildOverseasRaw(raw, url) {
  return {
    ...(raw || {}),
    origin_region: raw?.origin_region || "global",
    language: raw?.language || "en",
    hide_original_url: raw?.hide_original_url !== false,
    source_url: raw?.source_url || url || "",
  };
}

function createCard(input) {
  return {
    id: String(input.id || "").trim(),
    type: String(input.type || "article").trim(),
    category: "ai",
    source: String(input.source || "").trim(),
    title: String(input.title || "").trim(),
    summary: String(input.summary || "").trim(),
    url: String(input.url || "").trim(),
    published_at: isoTime(input.published_at),
    rank: Number.isFinite(input.rank) ? Number(input.rank) : null,
    hot_score: clampScore(input.hot_score, 1, 100),
    metrics: input.metrics && typeof input.metrics === "object" ? input.metrics : {},
    tags: Array.isArray(input.tags) ? input.tags.map(String) : ["AI", "overseas"],
    detail: input.detail && typeof input.detail === "object" ? input.detail : {},
    raw: buildOverseasRaw(input.raw, input.url),
  };
}

function dedupeCards(cards) {
  const byId = new Map();
  for (const card of cards) {
    if (!card?.id) continue;
    const existing = byId.get(card.id);
    if (!existing || Number(card.hot_score || 0) > Number(existing.hot_score || 0)) {
      byId.set(card.id, card);
    }
  }
  return [...byId.values()].sort((a, b) => b.hot_score - a.hot_score);
}

module.exports = {
  createCard,
  dedupeCards,
};
