const assert = require("node:assert/strict");
const test = require("node:test");

const { mergeCards, normalizeCards } = require("./lib/cards");
const { collectSources } = require("./lib/collectors");
const { mapBilibiliPopularItem } = require("./lib/collectors/bilibili");
const {
  collectNewsNowHotlists,
  inferCategory,
  mapNewsNowItem,
  parseHotValue,
} = require("./lib/collectors/newsnow");
const { mapWeiboHotSearchItem } = require("./lib/collectors/weibo");

const fixedNow = new Date("2026-05-10T10:00:00+08:00");

test("weibo adapter maps hot search items to topic cards", () => {
  const card = mapWeiboHotSearchItem({
    word: "国产大模型发布",
    num: 1234567,
    icon_desc: "热",
  }, 0, fixedNow);

  const { cards, errors } = normalizeCards([card]);
  assert.equal(errors.length, 0);
  assert.equal(cards[0].type, "topic");
  assert.equal(cards[0].category, "society");
  assert.equal(cards[0].source, "weibo");
  assert.equal(cards[0].rank, 1);
  assert.ok(cards[0].hot_score > 0);
  assert.ok(cards[0].url.includes(encodeURIComponent("国产大模型发布")));
});

test("bilibili adapter maps popular items to media cards", () => {
  const card = mapBilibiliPopularItem({
    bvid: "BV123",
    title: "热门视频标题",
    desc: "视频简介",
    pubdate: 1778397600,
    tname: "科技",
    owner: { name: "测试UP" },
    stat: {
      view: 100000,
      like: 5000,
      reply: 300,
      share: 200,
      coin: 800,
      favorite: 1200,
      danmaku: 600,
    },
  }, 2, fixedNow);

  const { cards, errors } = normalizeCards([card]);
  assert.equal(errors.length, 0);
  assert.equal(cards[0].id, "bilibili:BV123");
  assert.equal(cards[0].type, "media");
  assert.equal(cards[0].category, "entertainment");
  assert.equal(cards[0].rank, 3);
  assert.equal(cards[0].metrics.views, 100000);
});

test("newsnow adapter maps hotlist items and infers category", () => {
  const card = mapNewsNowItem({
    id: "deepseek-model",
    title: "DeepSeek 大模型发布新能力",
    url: "https://example.com/deepseek",
    extra: {
      info: "6558 万热度",
      hover: "国产大模型相关话题进入热榜。",
    },
  }, {
    id: "zhihu",
    name: "知乎",
    defaultCategory: "society",
    defaultType: "qa",
  }, 0, fixedNow.toISOString(), "success");

  const { cards, errors } = normalizeCards([card]);
  assert.equal(errors.length, 0);
  assert.equal(cards[0].source, "zhihu");
  assert.equal(cards[0].category, "ai");
  assert.equal(cards[0].type, "qa");
  assert.equal(cards[0].metrics.hot, 65580000);
  assert.ok(cards[0].summary.includes("DeepSeek"));
});

test("newsnow collector supports multiple platform ids", async () => {
  const requestedUrls = [];
  const fetchImpl = async (url) => {
    requestedUrls.push(String(url));
    return {
      ok: true,
      status: 200,
      statusText: "OK",
      async json() {
        return {
          status: "success",
          id: String(url).includes("cls-hot") ? "cls-hot" : "baidu",
          updatedTime: fixedNow.getTime(),
          items: [
            {
              id: "sample",
              title: String(url).includes("cls-hot") ? "A股市场午后拉升" : "高考志愿填报热度上升",
              url: "https://example.com/item",
              extra: { info: "1.2 万", hover: "测试热榜数据" },
            },
          ],
        };
      },
    };
  };

  const cards = await collectNewsNowHotlists({
    fetchImpl,
    newsnowSourceIds: ["baidu", "cls-hot"],
    now: fixedNow,
  });

  assert.equal(cards.length, 2);
  assert.equal(requestedUrls.length, 2);
  assert.equal(cards[0].source, "baidu");
  assert.equal(cards[1].source, "cls-hot");
  assert.equal(cards[1].category, "finance");
});

test("newsnow category and heat parsers handle common values", () => {
  assert.equal(inferCategory("苹果发布新芯片", "society"), "tech");
  assert.equal(inferCategory("央行降息影响A股", "society"), "finance");
  assert.equal(inferCategory("电影票房破纪录", "society"), "entertainment");
  assert.equal(parseHotValue("1.5 亿"), 150000000);
  assert.equal(parseHotValue("2.3 万热度"), 23000);
});

test("collectSources keeps source failures isolated", async () => {
  const fetchImpl = async (url) => {
    if (String(url).includes("weibo.com")) {
      throw new Error("network unavailable");
    }

    return {
      ok: true,
      status: 200,
      statusText: "OK",
      async json() {
        return {
          data: {
            list: [
              {
                bvid: "BV999",
                title: "B站热门样例",
                pubdate: 1778397600,
                owner: { name: "测试UP" },
                stat: { view: 1000, like: 30 },
              },
            ],
          },
        };
      },
    };
  };

  const result = await collectSources({
    sourceIds: ["weibo-hot-search", "bilibili-popular"],
    fetchImpl,
    now: fixedNow,
  });

  assert.equal(result.cards.length, 1);
  assert.equal(result.cards[0].source, "bilibili");
  assert.equal(result.source_results.length, 2);
  assert.equal(result.source_results.find((item) => item.id === "weibo-hot-search").ok, false);
  assert.equal(result.source_results.find((item) => item.id === "bilibili-popular").ok, true);
});

test("mergeCards upserts by id and preserves sorted output", () => {
  const existing = [
    {
      id: "weibo:old",
      type: "topic",
      category: "society",
      source: "weibo",
      title: "旧热点",
      summary: "旧摘要",
      url: "https://example.com/old",
      published_at: "2026-05-10T08:00:00+08:00",
      hot_score: 10,
      metrics: {},
      detail: {},
    },
  ];
  const incoming = [
    {
      ...existing[0],
      title: "更新后的热点",
      hot_score: 99,
    },
    {
      id: "bilibili:new",
      type: "media",
      category: "entertainment",
      source: "bilibili",
      title: "新热点",
      summary: "新摘要",
      url: "https://example.com/new",
      published_at: "2026-05-10T09:00:00+08:00",
      hot_score: 80,
      metrics: {},
      detail: {},
    },
  ];

  const merged = mergeCards(existing, incoming);
  assert.equal(merged.stats.inserted, 1);
  assert.equal(merged.stats.updated, 1);
  assert.equal(merged.cards.length, 2);
  assert.equal(merged.cards[0].title, "更新后的热点");
});
