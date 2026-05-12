const fs = require("node:fs");
const path = require("node:path");

const VALID_TYPES = new Set([
  "article",
  "brief",
  "topic",
  "qa",
  "media",
  "paper",
  "repo",
  "model",
  "discussion",
]);

const VALID_CATEGORIES = new Set([
  "finance",
  "tech",
  "society",
  "entertainment",
  "ai",
]);

const CATEGORY_LABELS = {
  finance: "财经",
  tech: "科技",
  society: "社会",
  entertainment: "娱乐",
  ai: "AI",
};

const TYPE_LABELS = {
  article: "文章",
  brief: "快讯",
  topic: "主题",
  qa: "问答",
  media: "媒体",
  paper: "论文",
  repo: "项目",
  model: "模型",
  discussion: "讨论",
};

function getProjectRoot() {
  return path.resolve(__dirname, "..", "..");
}

function getExampleCardsPath() {
  return path.join(getProjectRoot(), "shared", "examples", "cards_today.json");
}

function getRuntimeCardsPath() {
  return path.join(getProjectRoot(), "backend", "data", "cards_today.json");
}

function getCardsDataPath() {
  if (process.env.CARDS_DATA_PATH) {
    return path.resolve(process.env.CARDS_DATA_PATH);
  }

  const runtimePath = getRuntimeCardsPath();
  return fs.existsSync(runtimePath) ? runtimePath : getExampleCardsPath();
}

function getWritableCardsPath() {
  return process.env.CARDS_DATA_PATH
    ? path.resolve(process.env.CARDS_DATA_PATH)
    : getRuntimeCardsPath();
}

function readJsonFile(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw);
}

function writeJsonFile(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function numberOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toIsoTime(value, fallback = new Date().toISOString()) {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
}

function normalizeCard(input) {
  const now = new Date().toISOString();
  const metrics = input.metrics && typeof input.metrics === "object"
    ? input.metrics
    : {};

  return {
    id: String(input.id || "").trim(),
    type: String(input.type || "topic").trim(),
    category: String(input.category || "society").trim(),
    source: String(input.source || "unknown").trim(),
    title: String(input.title || "").trim(),
    summary: String(input.summary || "").trim(),
    url: String(input.url || "").trim(),
    published_at: toIsoTime(input.published_at, now),
    rank: numberOrNull(input.rank),
    hot_score: numberOrNull(input.hot_score) ?? 0,
    metrics: { ...metrics },
    tags: Array.isArray(input.tags) ? input.tags.map(String) : [],
    detail: input.detail && typeof input.detail === "object" ? input.detail : {},
    raw: input.raw && typeof input.raw === "object" ? input.raw : {},
  };
}

function validateCard(card) {
  const errors = [];

  if (!card.id) errors.push("id is required");
  if (!VALID_TYPES.has(card.type)) errors.push(`type is invalid: ${card.type}`);
  if (!VALID_CATEGORIES.has(card.category)) {
    errors.push(`category is invalid: ${card.category}`);
  }
  if (!card.source) errors.push("source is required");
  if (!card.title) errors.push("title is required");
  if (!Number.isFinite(card.hot_score)) errors.push("hot_score must be a number");

  return errors;
}

function normalizeCards(inputs) {
  const seen = new Set();
  const cards = [];
  const errors = [];

  for (const item of Array.isArray(inputs) ? inputs : []) {
    const card = normalizeCard(item);
    const cardErrors = validateCard(card);

    if (cardErrors.length > 0) {
      errors.push({ id: card.id || null, errors: cardErrors });
      continue;
    }

    if (seen.has(card.id)) continue;
    seen.add(card.id);
    cards.push(card);
  }

  return {
    cards: sortCards(cards),
    errors,
  };
}

function sortCards(cards) {
  return [...cards].sort((a, b) => {
    const hotDiff = b.hot_score - a.hot_score;
    if (hotDiff !== 0) return hotDiff;
    return new Date(b.published_at).getTime() - new Date(a.published_at).getTime();
  });
}

function loadCards() {
  const filePath = getCardsDataPath();
  const input = readJsonFile(filePath);
  const { cards, errors } = normalizeCards(input);
  return { cards, errors, filePath };
}

function saveCards(cards) {
  const { cards: normalizedCards, errors } = normalizeCards(cards);
  if (errors.length > 0) {
    const message = `Invalid card payload: ${JSON.stringify(errors.slice(0, 5))}`;
    const error = new Error(message);
    error.validationErrors = errors;
    throw error;
  }

  const filePath = getWritableCardsPath();
  writeJsonFile(filePath, normalizedCards);
  return { cards: normalizedCards, filePath };
}

function mergeCards(existingInputs, incomingInputs) {
  const existing = normalizeCards(existingInputs);
  const incoming = normalizeCards(incomingInputs);
  const byId = new Map(existing.cards.map((card) => [card.id, card]));
  let inserted = 0;
  let updated = 0;

  for (const card of incoming.cards) {
    if (byId.has(card.id)) {
      updated += 1;
    } else {
      inserted += 1;
    }
    byId.set(card.id, card);
  }

  const cards = sortCards([...byId.values()]);

  return {
    cards,
    errors: [...existing.errors, ...incoming.errors],
    stats: {
      existing: existing.cards.length,
      incoming: incoming.cards.length,
      inserted,
      updated,
      total: cards.length,
    },
  };
}

function filterCards(cards, filters = {}) {
  return cards.filter((card) => {
    if (filters.category && card.category !== filters.category) return false;
    if (filters.type && card.type !== filters.type) return false;
    if (filters.source && card.source !== filters.source) return false;
    return true;
  });
}

function limitCards(cards, limit) {
  const parsed = Number(limit);
  if (!Number.isFinite(parsed) || parsed <= 0) return cards;
  return cards.slice(0, Math.min(parsed, 100));
}

function buildHome(cards, now = new Date()) {
  const sorted = sortCards(cards);
  const topCards = sorted.slice(0, 10);
  const categoryRankings = buildCategoryRankings(cards);
  const sourceDistribution = buildSourceDistribution(cards);
  const trend = buildTrend(cards, now);
  const metrics = buildMetrics(cards, now);

  return {
    generated_at: now.toISOString(),
    metrics,
    top_cards: topCards,
    category_rankings: categoryRankings,
    source_distribution: sourceDistribution,
    trend,
  };
}

function buildMetrics(cards, now = new Date()) {
  const hotScores = cards.map((card) => card.hot_score);
  const totalHotScore = hotScores.reduce((sum, score) => sum + score, 0);
  const maxHotScore = hotScores.length > 0 ? Math.max(...hotScores) : 0;

  return {
    total_cards: cards.length,
    total_hot_score: round(totalHotScore),
    average_hot_score: cards.length > 0 ? round(totalHotScore / cards.length) : 0,
    max_hot_score: round(maxHotScore),
    categories: new Set(cards.map((card) => card.category)).size,
    sources: new Set(cards.map((card) => card.source)).size,
    updated_at: now.toISOString(),
  };
}

function buildCategoryRankings(cards) {
  const groups = groupBy(cards, (card) => card.category);

  return Object.entries(groups)
    .map(([category, group]) => {
      const sorted = sortCards(group);
      const totalHotScore = group.reduce((sum, card) => sum + card.hot_score, 0);
      return {
        category,
        label: CATEGORY_LABELS[category] || category,
        count: group.length,
        hot_score: round(totalHotScore),
        average_hot_score: round(totalHotScore / group.length),
        top_card_ids: sorted.slice(0, 10).map((card) => card.id),
        top_cards: sorted.slice(0, 10),
      };
    })
    .sort((a, b) => b.hot_score - a.hot_score)
    .map((item, index) => ({ ...item, rank: index + 1 }));
}

function buildSourceDistribution(cards) {
  const groups = groupBy(cards, (card) => card.source);
  const totalHotScore = cards.reduce((sum, card) => sum + card.hot_score, 0);

  return Object.entries(groups)
    .map(([source, group]) => {
      const hotScore = group.reduce((sum, card) => sum + card.hot_score, 0);
      return {
        source,
        count: group.length,
        hot_score: round(hotScore),
        percentage: totalHotScore > 0 ? round((hotScore / totalHotScore) * 100) : 0,
      };
    })
    .sort((a, b) => b.hot_score - a.hot_score);
}

function buildTrend(cards, now = new Date()) {
  const buckets = new Map();

  for (let hourOffset = 23; hourOffset >= 0; hourOffset -= 1) {
    const date = new Date(now.getTime() - hourOffset * 60 * 60 * 1000);
    const key = hourKey(date);
    buckets.set(key, {
      time: key,
      count: 0,
      hot_score: 0,
    });
  }

  for (const card of cards) {
    const date = new Date(card.published_at);
    if (Number.isNaN(date.getTime())) continue;
    const key = hourKey(date);
    if (!buckets.has(key)) continue;
    const bucket = buckets.get(key);
    bucket.count += 1;
    bucket.hot_score = round(bucket.hot_score + card.hot_score);
  }

  return [...buckets.values()];
}

function searchCards(cards, query, limit = 20) {
  const trimmed = String(query || "").trim();
  const sorted = sortCards(cards);

  if (!trimmed) {
    return {
      cards: sorted.slice(0, limit),
      ai_summary: buildSearchSummary("", sorted.slice(0, limit)),
    };
  }

  const terms = tokenize(trimmed);
  const scored = [];

  for (const card of cards) {
    const score = relevanceScore(card, terms, trimmed);
    if (score > 0) {
      scored.push({ card, score });
    }
  }

  const results = scored
    .sort((a, b) => {
      const diff = b.score - a.score;
      if (diff !== 0) return diff;
      return b.card.hot_score - a.card.hot_score;
    })
    .slice(0, limit)
    .map((item) => item.card);

  return {
    cards: results,
    ai_summary: buildSearchSummary(trimmed, results),
  };
}

function buildSearchSummary(query, cards) {
  if (cards.length === 0) {
    return {
      what: query ? `没有找到与“${query}”直接相关的热点卡片。` : "暂无热点卡片。",
      why_hot: "",
      main_points: [],
      risk: "",
      recommended_card_ids: [],
    };
  }

  const categoryLabels = [...new Set(cards.map((card) => CATEGORY_LABELS[card.category] || card.category))];
  const typeLabels = [...new Set(cards.map((card) => TYPE_LABELS[card.type] || card.type))];
  const top = cards[0];

  return {
    what: query
      ? `围绕“${query}”共找到 ${cards.length} 条相关热点，覆盖 ${categoryLabels.join("、")}。`
      : `当前返回 ${cards.length} 条热度最高的热点卡片。`,
    why_hot: `最高热度结果是“${top.title}”，来源 ${top.source}，hot_score 为 ${round(top.hot_score)}。`,
    main_points: [
      `内容类型包括：${typeLabels.join("、")}。`,
      `相关来源包括：${[...new Set(cards.map((card) => card.source))].join("、")}。`,
      "右侧 AI 总结后续可接入模型基于这些卡片生成更细分析。",
    ],
    risk: "当前总结由规则生成，只适合原型展示；接入模型后需要限制 AI 只基于检索结果回答。",
    recommended_card_ids: cards.slice(0, 5).map((card) => card.id),
  };
}

function tokenize(input) {
  return String(input)
    .toLowerCase()
    .split(/[\s,，。；;、|/\\]+/)
    .map((term) => term.trim())
    .filter(Boolean);
}

function relevanceScore(card, terms, rawQuery) {
  const fields = {
    title: card.title,
    summary: card.summary,
    source: card.source,
    category: card.category,
    type: card.type,
    tags: card.tags.join(" "),
    detail: JSON.stringify(card.detail || {}),
  };

  const weights = {
    title: 12,
    summary: 6,
    tags: 5,
    detail: 3,
    source: 2,
    category: 2,
    type: 2,
  };

  let score = 0;
  const query = String(rawQuery || "").toLowerCase();

  for (const [field, value] of Object.entries(fields)) {
    const normalized = String(value || "").toLowerCase();
    if (!normalized) continue;
    if (query && normalized.includes(query)) score += weights[field] * 2;
    for (const term of terms) {
      if (normalized.includes(term)) score += weights[field];
    }
  }

  return score > 0 ? score + card.hot_score / 100 : 0;
}

function groupBy(items, keyFn) {
  return items.reduce((groups, item) => {
    const key = keyFn(item);
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
    return groups;
  }, {});
}

function hourKey(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${hh}:00:00`;
}

function round(value, digits = 2) {
  return Number(Number(value || 0).toFixed(digits));
}

module.exports = {
  VALID_TYPES,
  VALID_CATEGORIES,
  CATEGORY_LABELS,
  TYPE_LABELS,
  normalizeCard,
  validateCard,
  normalizeCards,
  loadCards,
  saveCards,
  mergeCards,
  filterCards,
  limitCards,
  sortCards,
  buildHome,
  searchCards,
  getCardsDataPath,
  getWritableCardsPath,
};
