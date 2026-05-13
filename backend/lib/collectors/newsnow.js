const {
  clamp,
  encodeIdPart,
  fetchJson,
  parseNumber,
  round,
} = require("./http");

const NEWSNOW_API_BASE_URL = process.env.NEWSNOW_API_BASE_URL || "https://newsnow.busiyi.world/api/s";

const NEWSNOW_SOURCES = [
  { id: "baidu", name: "百度热搜", defaultCategory: "society", defaultType: "topic" },
  { id: "toutiao", name: "今日头条", defaultCategory: "society", defaultType: "topic" },
  { id: "weibo", name: "微博", defaultCategory: "society", defaultType: "topic" },
  { id: "zhihu", name: "知乎", defaultCategory: "society", defaultType: "qa" },
  { id: "thepaper", name: "澎湃新闻", defaultCategory: "society", defaultType: "article" },
  { id: "ifeng", name: "凤凰网", defaultCategory: "society", defaultType: "article" },
  { id: "tieba", name: "贴吧", defaultCategory: "society", defaultType: "topic" },
  { id: "douyin", name: "抖音", defaultCategory: "entertainment", defaultType: "media" },
  { id: "bilibili-hot-search", name: "B站热搜", defaultCategory: "entertainment", defaultType: "topic" },
  { id: "cls-hot", name: "财联社热门", defaultCategory: "finance", defaultType: "brief" },
  { id: "wallstreetcn-hot", name: "华尔街见闻", defaultCategory: "finance", defaultType: "article" },
  { id: "36kr", name: "36氪", defaultCategory: "tech", defaultType: "article" },
  { id: "36kr-quick", name: "36氪快讯", defaultCategory: "tech", defaultType: "brief" },
  { id: "ithome", name: "IT之家", defaultCategory: "tech", defaultType: "article" },
  { id: "juejin", name: "掘金", defaultCategory: "tech", defaultType: "discussion" },
  { id: "v2ex", name: "V2EX", defaultCategory: "tech", defaultType: "discussion" },
  { id: "cls", name: "财联社电报", defaultCategory: "finance", defaultType: "brief" },
  { id: "wallstreetcn", name: "华尔街见闻", defaultCategory: "finance", defaultType: "article" },
  { id: "xueqiu", name: "雪球", defaultCategory: "finance", defaultType: "topic" },
  { id: "gelonghui", name: "格隆汇", defaultCategory: "finance", defaultType: "brief" },
];

const AI_KEYWORDS = [
  "ai",
  "人工智能",
  "大模型",
  "deepseek",
  "openai",
  "chatgpt",
  "gpt",
  "claude",
  "gemini",
  "智能体",
  "agent",
  "机器人",
  "算力",
  "推理模型",
];

const TECH_KEYWORDS = [
  "科技",
  "芯片",
  "半导体",
  "手机",
  "华为",
  "小米",
  "苹果",
  "英伟达",
  "nvidia",
  "互联网",
  "软件",
  "算法",
  "卫星",
  "新能源车",
  "特斯拉",
];

const FINANCE_KEYWORDS = [
  "a股",
  "港股",
  "美股",
  "股市",
  "股票",
  "证券",
  "基金",
  "债券",
  "央行",
  "利率",
  "汇率",
  "财报",
  "上市",
  "涨停",
  "黄金",
  "原油",
  "楼市",
  "房贷",
  "经济",
  "关税",
];

const ENTERTAINMENT_KEYWORDS = [
  "电影",
  "电视剧",
  "综艺",
  "明星",
  "演员",
  "歌手",
  "演唱会",
  "票房",
  "游戏",
  "电竞",
  "番剧",
  "动漫",
];

function getNewsNowUrl(sourceId, baseUrl = NEWSNOW_API_BASE_URL) {
  const url = new URL(baseUrl);
  url.searchParams.set("id", sourceId);
  url.searchParams.set("latest", "");
  return url.toString().replace("latest=", "latest");
}

async function collectNewsNowHotlists(options = {}) {
  const now = options.now || new Date();
  const sourceIds = options.newsnowSourceIds && options.newsnowSourceIds.length > 0
    ? options.newsnowSourceIds
    : NEWSNOW_SOURCES.map((source) => source.id);
  const sourceConfigById = new Map(NEWSNOW_SOURCES.map((source) => [source.id, source]));
  const allCards = [];
  const failures = [];

  for (const sourceId of sourceIds) {
    const sourceConfig = sourceConfigById.get(sourceId) || {
      id: sourceId,
      name: sourceId,
      defaultCategory: "society",
      defaultType: "topic",
    };

    try {
      const json = await fetchJson(getNewsNowUrl(sourceId, options.apiBaseUrl), {
        ...options,
        headers: {
          "user-agent": "Mozilla/5.0 hot-radar/0.1",
          referer: "https://newsnow.busiyi.world/",
          ...(options.headers || {}),
        },
      });
      const cards = mapNewsNowResponse(json, sourceConfig, {
        now,
        limit: options.limit,
      });
      allCards.push(...cards);
    } catch (error) {
      failures.push({
        source_id: sourceId,
        error: error.message,
      });
    }
  }

  if (allCards.length === 0 && failures.length > 0) {
    throw new Error(`NewsNow collection failed for all sources: ${failures.map((item) => item.source_id).join(", ")}`);
  }

  return allCards.map((card) => ({
    ...card,
    raw: {
      ...card.raw,
      newsnow_failures: failures.length > 0 ? failures : undefined,
    },
  }));
}

function mapNewsNowResponse(json, sourceConfig, options = {}) {
  if (!json || !Array.isArray(json.items)) {
    throw new Error(`Unexpected NewsNow response shape for ${sourceConfig.id}.`);
  }
  if (json.items.length === 0) {
    throw new Error(`NewsNow source ${sourceConfig.id} returned an empty list.`);
  }

  const updatedAt = toIsoTime(json.updatedTime, options.now || new Date());
  const limit = options.limit || json.items.length;

  return json.items
    .slice(0, limit)
    .map((item, index) => mapNewsNowItem(item, sourceConfig, index, updatedAt, json.status))
    .filter((card) => card.title);
}

function mapNewsNowItem(item, sourceConfig, index, updatedAt, status = "unknown") {
  const rank = index + 1;
  const title = cleanText(item.title || item.id || "");
  const extra = item.extra && typeof item.extra === "object" ? item.extra : {};
  const hover = cleanText(extra.hover || "");
  const info = cleanText(extra.info || "");
  const hot = parseHotValue(info);
  const category = inferCategory(title, sourceConfig.defaultCategory);
  const type = inferType(title, sourceConfig.defaultType, category);
  const url = decodeHtmlEntities(item.url || item.mobileUrl || "");
  const mobileUrl = decodeHtmlEntities(item.mobileUrl || item.url || "");
  const hotScore = calculateNewsNowHotScore(rank, hot);

  return {
    id: `newsnow:${sourceConfig.id}:${encodeIdPart(item.id || title)}`,
    type,
    category,
    source: sourceConfig.id,
    title,
    summary: buildSummary(sourceConfig.name, rank, title, hover || info, hot),
    url: url || mobileUrl || `https://newsnow.busiyi.world/?id=${encodeURIComponent(sourceConfig.id)}`,
    published_at: updatedAt,
    rank,
    hot_score: hotScore,
    metrics: {
      views: null,
      likes: null,
      comments: null,
      shares: null,
      hot,
    },
    tags: buildTags(sourceConfig.name, category, type, status),
    detail: {
      what: hover || `${title} 出现在 ${sourceConfig.name} 榜单。`,
      why_hot: `${sourceConfig.name} 第 ${rank} 位${hot ? `，平台热度约 ${hot}` : ""}。`,
      main_points: [
        "这是榜单/热搜信号，不一定对应单篇文章。",
        `来源：${sourceConfig.name}`,
        `后端分类：${category}`,
      ],
      risk: "第三方聚合源可能受缓存、限流或平台接口波动影响，重要结论需要结合原始链接复核。",
      opportunity: "适合快速补足多平台热点覆盖，并进入今日热卡或对应板块页。",
    },
    raw: {
      provider: "newsnow",
      provider_status: status,
      newsnow_source_id: sourceConfig.id,
      newsnow_source_name: sourceConfig.name,
      item,
    },
  };
}

function calculateNewsNowHotScore(rank, hot) {
  const rankScore = Math.max(0, 100 - rank * 2.4);
  const heatBoost = hot ? Math.min(12, Math.log10(hot + 10) * 2) : 0;
  return round(clamp(rankScore + heatBoost, 1, 100));
}

function inferCategory(title, defaultCategory) {
  const text = String(title || "").toLowerCase();
  if (containsAny(text, AI_KEYWORDS)) return "ai";
  if (containsAny(text, FINANCE_KEYWORDS)) return "finance";
  if (containsAny(text, ENTERTAINMENT_KEYWORDS)) return "entertainment";
  if (containsAny(text, TECH_KEYWORDS)) return "tech";
  return defaultCategory;
}

function inferType(title, defaultType, category) {
  if (category === "ai" && defaultType === "topic") return "topic";
  return defaultType;
}

function containsAny(text, keywords) {
  return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}

function parseHotValue(value) {
  const text = String(value || "").replace(/,/g, "").trim();
  if (!text) return null;
  const match = text.match(/([\d.]+)\s*(亿|万)?/);
  if (!match) return null;
  const base = parseNumber(match[1], null);
  if (base === null) return null;
  if (match[2] === "亿") return round(base * 100000000, 0);
  if (match[2] === "万") return round(base * 10000, 0);
  return round(base, 0);
}

function buildSummary(sourceName, rank, title, text, hot) {
  const parts = [`${sourceName} 第 ${rank} 位：${title}`];
  if (hot) parts.push(`热度 ${hot}`);
  if (text && text !== title) parts.push(text);
  return `${parts.join("，")}。`;
}

function buildTags(sourceName, category, type, status) {
  const tags = ["NewsNow", sourceName];
  if (status === "cache") tags.push("缓存");
  if (type === "topic") tags.push("榜单");
  if (category === "finance") tags.push("财经");
  if (category === "tech") tags.push("科技");
  if (category === "entertainment") tags.push("娱乐");
  if (category === "ai") tags.push("AI");
  return [...new Set(tags)];
}

function cleanText(value) {
  return decodeHtmlEntities(String(value || "").replace(/\s+/g, " ").trim());
}

function decodeHtmlEntities(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'");
}

function toIsoTime(value, fallbackDate) {
  if (!value) return fallbackDate.toISOString();
  const timestamp = Number(value);
  const date = new Date(timestamp > 10_000_000_000 ? timestamp : timestamp * 1000);
  return Number.isNaN(date.getTime()) ? fallbackDate.toISOString() : date.toISOString();
}

module.exports = {
  NEWSNOW_API_BASE_URL,
  NEWSNOW_SOURCES,
  collectNewsNowHotlists,
  mapNewsNowItem,
  mapNewsNowResponse,
  inferCategory,
  parseHotValue,
};
