const assert = require("node:assert/strict");
const test = require("node:test");

const {
  buildHome,
  normalizeCards,
  searchCards,
} = require("./lib/cards");
const {
  buildDigestPrompt,
  buildHotspotDetailPrompt,
  buildSearchAggregatePrompt,
} = require("./lib/prompts");

const sampleCards = [
  {
    id: "weibo:sample",
    type: "topic",
    category: "society",
    source: "weibo",
    title: "淘宝免单",
    summary: "电商活动热搜",
    url: "https://example.com/weibo",
    published_at: "2026-05-08T10:00:00+08:00",
    hot_score: 90,
    metrics: { hot: 1000 },
    detail: {},
  },
  {
    id: "github:sample",
    type: "repo",
    category: "ai",
    source: "github",
    title: "DeepSeek Agent Repo",
    summary: "AI agent project",
    url: "https://example.com/github",
    published_at: "2026-05-08T09:00:00+08:00",
    hot_score: 80,
    metrics: { stars: 1200 },
    detail: {},
  },
];

test("normalizeCards validates and sorts cards", () => {
  const { cards, errors } = normalizeCards(sampleCards);

  assert.equal(errors.length, 0);
  assert.equal(cards.length, 2);
  assert.equal(cards[0].id, "weibo:sample");
});

test("buildHome returns top cards and category rankings", () => {
  const { cards } = normalizeCards(sampleCards);
  const home = buildHome(cards, new Date("2026-05-08T12:00:00+08:00"));

  assert.equal(home.top_cards.length, 2);
  assert.equal(home.category_rankings.length, 2);
  assert.equal(home.metrics.total_cards, 2);
  assert.equal(home.trend.length, 24);
});

test("buildHome includes category top 10 cards", () => {
  const generatedCards = Array.from({ length: 12 }, (_, index) => ({
    id: `finance:${index}`,
    type: "article",
    category: "finance",
    source: "sample",
    title: `Finance ${index}`,
    summary: "sample",
    url: "https://example.com",
    published_at: "2026-05-08T10:00:00+08:00",
    hot_score: 100 - index,
    metrics: {},
    detail: {},
  }));
  const { cards } = normalizeCards(generatedCards);
  const home = buildHome(cards, new Date("2026-05-08T12:00:00+08:00"));
  const finance = home.category_rankings.find((item) => item.category === "finance");

  assert.equal(home.top_cards.length, 10);
  assert.equal(finance.top_cards.length, 10);
  assert.equal(finance.top_card_ids.length, 10);
});


test("searchCards finds related cards and builds a summary", () => {
  const { cards } = normalizeCards(sampleCards);
  const result = searchCards(cards, "DeepSeek", 10);

  assert.equal(result.cards.length, 1);
  assert.equal(result.total, 1);
  assert.equal(result.cards[0].id, "github:sample");
  assert.equal(result.top_cards[0].id, "github:sample");
  assert.equal(result.source_coverage[0].source, "github");
  assert.equal(result.category_coverage[0].category, "ai");
  assert.equal(result.ranking.scope, "collected_cards");
  assert.ok(result.ai_summary.what.includes("DeepSeek"));
});

test("AI prompt builders return separate modes", () => {
  const { cards } = normalizeCards(sampleCards);
  const detailPrompt = buildHotspotDetailPrompt(cards[0], cards.slice(1));
  const searchPrompt = buildSearchAggregatePrompt("DeepSeek", cards);
  const digestPrompt = buildDigestPrompt(cards, { scope: "AI" });

  assert.equal(detailPrompt.mode, "hotspot_detail");
  assert.equal(searchPrompt.mode, "search_aggregate");
  assert.equal(digestPrompt.mode, "scheduled_digest");
  assert.ok(detailPrompt.user.includes(cards[0].id));
  assert.ok(detailPrompt.expected_output_schema.tldr);
  assert.ok(detailPrompt.expected_output_schema.sentiment_focus);
  assert.ok(detailPrompt.expected_output_schema.impact_prediction);
  assert.ok(detailPrompt.expected_output_schema.action_advice);
  assert.ok(searchPrompt.user.includes("DeepSeek"));
  assert.ok(digestPrompt.expected_output_schema.headline);
});
