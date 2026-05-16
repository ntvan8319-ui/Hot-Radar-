const { fetchJson } = require("../lib/http");
const { createCard } = require("../lib/card");

const BASE_URL = "https://hacker-news.firebaseio.com/v0";
const KEYWORDS = ["llm", "gpt", "agent", "model", "openai", "anthropic", "gemini", "claude", "deepseek", "artificial intelligence"];

async function collectHackerNews(options = {}) {
  const limit = Number(options.limit || 20);
  const ids = await fetchJson(`${BASE_URL}/topstories.json`);
  const targetIds = ids.slice(0, Math.max(limit * 4, 80));
  const cards = [];

  for (let index = 0; index < targetIds.length && cards.length < limit; index += 1) {
    const id = targetIds[index];
    const item = await fetchJson(`${BASE_URL}/item/${id}.json`);
    if (!item || item.type !== "story" || !item.title || !item.url) continue;
    if (!isAiRelated(item.title, item.url)) continue;

    const score = Number(item.score || 0);
    const comments = Number(item.descendants || 0);
    const rank = index + 1;
    const hotScore = Math.min(100, 45 + score * 0.6 + comments * 0.35 + Math.max(0, 20 - rank));

    cards.push(createCard({
      id: `hacker-news:${item.id}`,
      type: "discussion",
      source: "hacker-news",
      title: item.title,
      summary: `Hacker News 热门讨论，得分 ${score}，评论 ${comments}。`,
      url: item.url,
      published_at: new Date(Number(item.time || 0) * 1000).toISOString(),
      rank,
      hot_score: hotScore,
      metrics: {
        hot: score,
        comments,
      },
      tags: ["AI", "Hacker News", "discussion"],
      detail: {
        what: item.title,
        why_hot: `HN 排名第 ${rank}，互动较高。`,
      },
      raw: {
        source_url: `https://news.ycombinator.com/item?id=${item.id}`,
        hn_id: item.id,
      },
    }));
  }

  return { cards };
}

function isAiRelated(title, url) {
  const text = `${title || ""} ${url || ""}`.toLowerCase();
  if (/\bai\b/.test(text)) return true;
  return KEYWORDS.some((keyword) => text.includes(keyword));
}

module.exports = {
  collectHackerNews,
};
