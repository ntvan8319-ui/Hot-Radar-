const { fetchText } = require("../lib/http");
const { createCard } = require("../lib/card");

const FEEDS = {
  "openai-news": {
    source: "openai-blog",
    urls: [
      "https://openai.com/news/rss.xml",
      "https://openai.com/index.xml",
    ],
  },
  "anthropic-news": {
    source: "anthropic-blog",
    urls: [
      "https://www.anthropic.com/news/rss.xml",
      "https://www.anthropic.com/news",
    ],
  },
  "google-ai-news": {
    source: "google-ai-blog",
    urls: [
      "https://blog.google/technology/ai/rss/",
      "https://blog.google/feed/",
    ],
  },
};

async function collectRssFeeds(options = {}) {
  const feedId = options.feed;
  const config = FEEDS[feedId];
  if (!config) throw new Error(`Unknown RSS feed: ${feedId}`);

  const limit = Number(options.limit || 20);
  let text = "";

  for (const url of config.urls) {
    try {
      text = await fetchText(url);
      if (text) break;
    } catch (error) {
      if (url === config.urls[config.urls.length - 1]) throw error;
    }
  }

  const entries = parseFeedEntries(text).filter((entry) => isAiText(`${entry.title} ${entry.summary}`));
  const cards = entries.slice(0, limit).map((entry, index) => {
    const rank = index + 1;
    const hotScore = Math.min(100, 62 - rank * 1.8);

    return createCard({
      id: `${config.source}:${stableId(entry.link || entry.title)}`,
      type: "article",
      source: config.source,
      title: entry.title,
      summary: entry.summary || `${entry.title}（官方更新）`,
      url: entry.link,
      published_at: entry.publishedAt || new Date().toISOString(),
      rank,
      hot_score: hotScore,
      metrics: { hot: Math.max(1, 100 - rank * 3) },
      tags: ["AI", "official-news"],
      detail: {
        what: entry.title,
        why_hot: "来自官方新闻源更新。",
      },
      raw: {
        language: "en",
      },
    });
  });

  return { cards };
}

function parseFeedEntries(xmlText) {
  if (!xmlText) return [];
  const itemBlocks = matchBlocks(xmlText, /<item\b[\s\S]*?<\/item>/gi);
  const entryBlocks = matchBlocks(xmlText, /<entry\b[\s\S]*?<\/entry>/gi);
  const blocks = itemBlocks.length > 0 ? itemBlocks : entryBlocks;

  return blocks.map((block) => ({
    title: decodeHtml(getTagText(block, "title")),
    summary: decodeHtml(getTagText(block, "description") || getTagText(block, "summary") || getTagText(block, "content")),
    link: decodeHtml(getTagText(block, "link") || getLinkHref(block)),
    publishedAt: getTagText(block, "pubDate") || getTagText(block, "updated") || getTagText(block, "published"),
  })).filter((entry) => entry.title && entry.link);
}

function matchBlocks(text, regex) {
  const matches = text.match(regex);
  return Array.isArray(matches) ? matches : [];
}

function getTagText(block, tagName) {
  const match = block.match(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i"));
  if (!match) return "";
  return stripHtml(match[1]).trim();
}

function getLinkHref(block) {
  const match = block.match(/<link[^>]*href="([^"]+)"/i);
  return match ? match[1] : "";
}

function stripHtml(value) {
  return String(value || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, " ");
}

function decodeHtml(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function stableId(input) {
  return Buffer.from(String(input || "").slice(0, 80)).toString("base64url");
}

function isAiText(text) {
  const normalized = String(text || "").toLowerCase();
  return ["ai", "model", "llm", "agent", "gpt", "claude", "gemini"].some((keyword) => normalized.includes(keyword));
}

module.exports = {
  collectRssFeeds,
};
