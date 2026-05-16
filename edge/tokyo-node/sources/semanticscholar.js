const { fetchJson } = require("../lib/http");
const { createCard } = require("../lib/card");

async function collectSemanticScholar(options = {}) {
  const limit = Math.min(Math.max(Number(options.limit || 20), 5), 50);
  const query = encodeURIComponent("large language model OR AI agent");
  const fields = encodeURIComponent("title,url,abstract,year,citationCount,publicationDate");
  const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${query}&limit=${limit}&fields=${fields}`;

  const headers = {};
  if (process.env.SEMANTIC_SCHOLAR_API_KEY) {
    headers["x-api-key"] = process.env.SEMANTIC_SCHOLAR_API_KEY;
  }

  const payload = await fetchJson(url, { headers });
  const data = Array.isArray(payload.data) ? payload.data : [];

  const cards = data.map((paper, index) => {
    const citationCount = Number(paper.citationCount || 0);
    const rank = index + 1;
    const hotScore = Math.min(100, 34 + citationCount * 0.15 + Math.max(0, 15 - rank));
    const summary = String(paper.abstract || "").slice(0, 180) || "Semantic Scholar AI 论文趋势信号。";

    return createCard({
      id: `semantic-scholar:${paper.paperId || rank}`,
      type: "paper",
      source: "semantic-scholar",
      title: paper.title || "AI paper",
      summary,
      url: paper.url || "",
      published_at: paper.publicationDate || (paper.year ? `${paper.year}-01-01` : new Date().toISOString()),
      rank,
      hot_score: hotScore,
      metrics: {
        views: citationCount,
      },
      tags: ["AI", "paper", "semantic-scholar"],
      detail: {
        what: paper.title || "AI paper",
        why_hot: `Semantic Scholar 排名第 ${rank}，引用 ${citationCount}。`,
      },
      raw: {
        language: "en",
      },
    });
  }).filter((card) => card.url);

  return { cards };
}

module.exports = {
  collectSemanticScholar,
};
