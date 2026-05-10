const { collectBilibiliPopular } = require("./bilibili");
const { collectWeiboHotSearch } = require("./weibo");
const { normalizeCards, sortCards } = require("../cards");

const SOURCE_ADAPTERS = [
  {
    id: "weibo-hot-search",
    name: "微博热搜",
    category: "society",
    source: "weibo",
    defaultEnabled: true,
    collect: collectWeiboHotSearch,
  },
  {
    id: "bilibili-popular",
    name: "B站热门",
    category: "entertainment",
    source: "bilibili",
    defaultEnabled: true,
    collect: collectBilibiliPopular,
  },
];

function listSourceAdapters() {
  return SOURCE_ADAPTERS.map(({ collect, ...adapter }) => adapter);
}

async function collectSources(options = {}) {
  const selected = selectAdapters(options.sourceIds);
  const sourceResults = [];
  const collected = [];

  for (const adapter of selected) {
    const startedAt = new Date();
    try {
      const cards = await adapter.collect({
        fetchImpl: options.fetchImpl,
        timeoutMs: options.timeoutMs,
        limit: options.limit,
        now: options.now,
      });
      const normalized = normalizeCards(cards);
      collected.push(...normalized.cards);
      sourceResults.push({
        id: adapter.id,
        ok: true,
        count: normalized.cards.length,
        validation_errors: normalized.errors,
        duration_ms: Date.now() - startedAt.getTime(),
      });
    } catch (error) {
      sourceResults.push({
        id: adapter.id,
        ok: false,
        count: 0,
        error: error.message,
        duration_ms: Date.now() - startedAt.getTime(),
      });
    }
  }

  return {
    generated_at: (options.now || new Date()).toISOString(),
    source_results: sourceResults,
    cards: sortCards(collected),
  };
}

function selectAdapters(sourceIds) {
  if (!sourceIds || sourceIds.length === 0) {
    return SOURCE_ADAPTERS.filter((adapter) => adapter.defaultEnabled);
  }

  const wanted = new Set(sourceIds);
  const selected = SOURCE_ADAPTERS.filter((adapter) => wanted.has(adapter.id));
  const missing = [...wanted].filter((id) => !SOURCE_ADAPTERS.some((adapter) => adapter.id === id));

  if (missing.length > 0) {
    throw new Error(`Unknown source adapter: ${missing.join(", ")}`);
  }

  return selected;
}

module.exports = {
  collectSources,
  listSourceAdapters,
  selectAdapters,
};
