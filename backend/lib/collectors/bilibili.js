const {
  clamp,
  fetchJson,
  parseNumber,
  round,
} = require("./http");

const BILIBILI_POPULAR_URL = "https://api.bilibili.com/x/web-interface/popular?ps=30&pn=1";

function mapBilibiliPopularItem(item, index, now = new Date()) {
  const stat = item.stat || {};
  const rank = index + 1;
  const bvid = item.bvid || item.aid || item.id || item.title;
  const views = parseNumber(stat.view, 0);
  const likes = parseNumber(stat.like, 0);
  const comments = parseNumber(stat.reply, 0);
  const shares = parseNumber(stat.share, 0);
  const coins = parseNumber(stat.coin, 0);
  const favorites = parseNumber(stat.favorite, 0);
  const danmaku = parseNumber(stat.danmaku, 0);
  const engagement = views + likes * 8 + comments * 12 + shares * 15 + coins * 10 + favorites * 4 + danmaku * 8;
  const hotScore = clamp(35 + Math.log10(engagement + 10) * 9 - rank * 0.35, 1, 100);

  return {
    id: `bilibili:${bvid}`,
    type: "media",
    category: "entertainment",
    source: "bilibili",
    title: String(item.title || "").trim(),
    summary: buildSummary(item, rank, views, likes, comments, shares),
    url: item.short_link_v2 || item.short_link || `https://www.bilibili.com/video/${bvid}`,
    published_at: toIsoTime(item.pubdate, now),
    rank,
    hot_score: round(hotScore),
    metrics: {
      views,
      likes,
      comments,
      shares,
      hot: null,
      coins,
      favorites,
      danmaku,
    },
    tags: ["视频", "B站热门"].concat(item.tname ? [String(item.tname)] : []),
    detail: {
      what: String(item.desc || item.title || "").trim(),
      why_hot: `B站热门第 ${rank} 位，播放、点赞、评论和分享等互动指标较高。`,
      main_points: [
        item.owner && item.owner.name ? `UP主：${item.owner.name}` : "来源：B站热门",
        item.tname ? `分区：${item.tname}` : "分区信息暂缺",
      ],
      risk: "仅代表B站站内热度，不能直接等同全网舆情。",
      opportunity: "适合观察娱乐、游戏、影视和社区内容传播趋势。",
    },
    raw: item,
  };
}

async function collectBilibiliPopular(options = {}) {
  const now = options.now || new Date();
  const json = await fetchJson(BILIBILI_POPULAR_URL, {
    ...options,
    headers: {
      referer: "https://www.bilibili.com/",
      "user-agent": "Mozilla/5.0 hot-radar/0.1",
      ...(options.headers || {}),
    },
  });
  const list = json && json.data && Array.isArray(json.data.list) ? json.data.list : null;

  if (!list) {
    throw new Error("Unexpected Bilibili popular response shape.");
  }
  if (list.length === 0) {
    throw new Error("Bilibili popular list is empty.");
  }

  const limit = options.limit || list.length;

  return list
    .slice(0, limit)
    .map((item, index) => mapBilibiliPopularItem(item, index, now))
    .filter((card) => card.title);
}

function buildSummary(item, rank, views, likes, comments, shares) {
  const author = item.owner && item.owner.name ? `UP主 ${item.owner.name}` : "B站";
  return `${author} 视频进入B站热门第 ${rank} 位，播放 ${views}，点赞 ${likes}，评论 ${comments}，分享 ${shares}。`;
}

function toIsoTime(value, fallbackDate) {
  if (!value) return fallbackDate.toISOString();
  const timestamp = Number(value);
  const date = new Date(timestamp > 10_000_000_000 ? timestamp : timestamp * 1000);
  return Number.isNaN(date.getTime()) ? fallbackDate.toISOString() : date.toISOString();
}

module.exports = {
  BILIBILI_POPULAR_URL,
  collectBilibiliPopular,
  mapBilibiliPopularItem,
};
