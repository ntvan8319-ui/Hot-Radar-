const {
  clamp,
  encodeIdPart,
  fetchJson,
  parseNumber,
  round,
} = require("./http");

const WEIBO_HOT_SEARCH_URL = "https://weibo.com/ajax/side/hotSearch";

function mapWeiboHotSearchItem(item, index, now = new Date()) {
  const rank = index + 1;
  const title = String(item.word || item.note || item.word_scheme || "").trim();
  const hot = parseNumber(item.num || item.raw_hot || item.realpos, null);
  const label = item.icon_desc || item.label_name || item.category || "";
  const rankScore = Math.max(0, 100 - rank * 2.8);
  const heatScore = hot ? Math.log10(hot + 10) * 8 : 0;
  const hotScore = clamp(rankScore + heatScore, 1, 100);

  return {
    id: `weibo:${encodeIdPart(title)}`,
    type: "topic",
    category: "society",
    source: "weibo",
    title,
    summary: `微博热搜第 ${rank} 位：${title}${hot ? `，热度 ${hot}` : ""}${label ? `，标签 ${label}` : ""}。`,
    url: `https://s.weibo.com/weibo?q=${encodeURIComponent(title)}`,
    published_at: now.toISOString(),
    rank,
    hot_score: round(hotScore),
    metrics: {
      views: null,
      likes: null,
      comments: null,
      shares: null,
      hot,
    },
    tags: ["热搜", "微博"].concat(label ? [String(label)] : []),
    detail: {
      what: `${title} 登上微博热搜。`,
      why_hot: `微博热搜排名第 ${rank}，平台热度指标为 ${hot ?? "未知"}。`,
      main_points: [
        "这是平台榜单信号，不一定对应单篇文章。",
        "详情页应把它作为主题信号，再关联相关文章、快讯或讨论。",
      ],
      risk: "微博热搜波动较快，需结合其他来源验证热度是否外溢。",
      opportunity: "适合进入今日热卡和社会板块主题页。",
    },
    raw: item,
  };
}

async function collectWeiboHotSearch(options = {}) {
  const now = options.now || new Date();
  const json = await fetchJson(WEIBO_HOT_SEARCH_URL, {
    ...options,
    headers: {
      referer: "https://weibo.com/",
      ...(options.headers || {}),
    },
  });
  const realtime = json && json.data && Array.isArray(json.data.realtime)
    ? json.data.realtime
    : null;

  if (!realtime) {
    throw new Error("Unexpected Weibo hot search response shape.");
  }
  if (realtime.length === 0) {
    throw new Error("Weibo hot search list is empty.");
  }

  const limit = options.limit || realtime.length;

  return realtime
    .slice(0, limit)
    .map((item, index) => mapWeiboHotSearchItem(item, index, now))
    .filter((card) => card.title);
}

module.exports = {
  WEIBO_HOT_SEARCH_URL,
  collectWeiboHotSearch,
  mapWeiboHotSearchItem,
};
