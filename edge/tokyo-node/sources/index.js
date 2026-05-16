const { collectHackerNews } = require("./hackernews");
const { collectGitHub } = require("./github");
const { collectHuggingFace } = require("./huggingface");
const { collectProductHunt } = require("./producthunt");
const { collectRssFeeds } = require("./rss");
const { collectOpenAlex } = require("./openalex");
const { collectSemanticScholar } = require("./semanticscholar");

const SOURCE_MAP = {
  "hacker-news": collectHackerNews,
  github: collectGitHub,
  huggingface: collectHuggingFace,
  producthunt: collectProductHunt,
  "openai-news": (options) => collectRssFeeds({ ...options, feed: "openai-news" }),
  "anthropic-news": (options) => collectRssFeeds({ ...options, feed: "anthropic-news" }),
  "google-ai-news": (options) => collectRssFeeds({ ...options, feed: "google-ai-news" }),
  openalex: collectOpenAlex,
  "semantic-scholar": collectSemanticScholar,
};

const DEFAULT_SOURCES = [
  "hacker-news",
  "github",
  "huggingface",
  "openai-news",
  "anthropic-news",
  "google-ai-news",
  "openalex",
  "semantic-scholar",
];

async function collectSources(sourceIds, options) {
  const selected = sourceIds.length > 0 ? sourceIds : DEFAULT_SOURCES;
  const results = [];
  const cards = [];

  for (const sourceId of selected) {
    const collector = SOURCE_MAP[sourceId];
    if (!collector) {
      results.push({
        id: sourceId,
        ok: false,
        count: 0,
        error: "Unknown source id.",
      });
      continue;
    }

    const started = Date.now();
    try {
      const output = await collector(options);
      cards.push(...output.cards);
      results.push({
        id: sourceId,
        ok: true,
        count: output.cards.length,
        duration_ms: Date.now() - started,
      });
    } catch (error) {
      results.push({
        id: sourceId,
        ok: false,
        count: 0,
        duration_ms: Date.now() - started,
        error: error.message,
      });
    }
  }

  return { cards, source_results: results };
}

module.exports = {
  SOURCE_MAP,
  DEFAULT_SOURCES,
  collectSources,
};
