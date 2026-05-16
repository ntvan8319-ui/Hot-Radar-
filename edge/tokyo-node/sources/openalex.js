const { fetchJson } = require("../lib/http");
const { createCard } = require("../lib/card");

async function collectOpenAlex(options = {}) {
  const limit = Math.min(Math.max(Number(options.limit || 20), 5), 50);
  const fromDate = new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const url = `https://api.openalex.org/works?search=artificial%20intelligence&filter=from_publication_date:${fromDate}&sort=cited_by_count:desc&per-page=${limit}`;
  const payload = await fetchJson(url);
  const results = Array.isArray(payload.results) ? payload.results : [];

  const cards = results.slice(0, limit).map((work, index) => {
    const cited = Number(work.cited_by_count || 0);
    const rank = index + 1;
    const hotScore = Math.min(100, 36 + cited * 0.12 + Math.max(0, 14 - rank));

    return createCard({
      id: `openalex:${work.id?.split("/").pop() || index}`,
      type: "paper",
      source: "openalex",
      title: work.display_name || "AI paper",
      summary: `论文信号，引用 ${cited}，来源 ${work.primary_location?.source?.display_name || "Unknown"}`,
      url: work.primary_location?.landing_page_url || work.id,
      published_at: work.publication_date || new Date().toISOString(),
      rank,
      hot_score: hotScore,
      metrics: {
        views: cited,
      },
      tags: ["AI", "paper", "openalex"],
      detail: {
        what: work.display_name || "AI paper",
        why_hot: `OpenAlex 排名第 ${rank}，引用数 ${cited}。`,
      },
      raw: {
        language: "en",
      },
    });
  });

  return { cards };
}

module.exports = {
  collectOpenAlex,
};
