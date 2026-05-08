const PROMPT_VERSION = "2026-05-08.v1";

const OUTPUT_LANGUAGE = "zh-CN";

function compactCard(card) {
  return {
    id: card.id,
    type: card.type,
    category: card.category,
    source: card.source,
    title: card.title,
    summary: card.summary,
    url: card.url,
    published_at: card.published_at,
    rank: card.rank,
    hot_score: card.hot_score,
    metrics: card.metrics,
    tags: card.tags,
    detail: card.detail,
  };
}

function compactCards(cards, limit = 12) {
  return cards.slice(0, limit).map(compactCard);
}

function baseSystemPrompt(modeName) {
  return [
    "你是 hot-radar 的舆情分析助手。",
    `当前任务模式：${modeName}。`,
    "你只能基于后端提供的热点卡片、摘要、指标、标签和相关内容进行分析。",
    "不要编造未提供的事实、数字、来源、链接或结论。",
    "如果数据不足，请明确说明“不足以判断”，并给出需要补充的数据。",
    "输出要短、清晰、结构化，适合展示在网页右侧 AI 总结面板。",
    `输出语言：${OUTPUT_LANGUAGE}。`,
  ].join("\n");
}

function buildHotspotDetailPrompt(card, relatedCards = []) {
  return {
    mode: "hotspot_detail",
    version: PROMPT_VERSION,
    system: baseSystemPrompt("单个热点详情总结"),
    user: [
      "请分析当前用户打开的单个热点详情页。",
      "目标：解释这个热点是什么、为什么热、有哪些观点/风险/机会，并推荐相关卡片。",
      "",
      "当前热点卡片：",
      JSON.stringify(compactCard(card), null, 2),
      "",
      "相关卡片：",
      JSON.stringify(compactCards(relatedCards, 8), null, 2),
      "",
      "请严格按 expected_output_schema 的 JSON 结构输出。",
    ].join("\n"),
    expected_output_schema: {
      what: "这件事是什么，用 1-2 句话说明。",
      why_hot: "为什么热，结合 hot_score、metrics、rank、source、tags 解释。",
      sentiment: "舆情倾向，可选：positive / neutral / negative / mixed / unknown。",
      main_points: ["主要观点或信息点 1", "主要观点或信息点 2", "主要观点或信息点 3"],
      risk: "风险、争议或不确定性；没有就写 unknown。",
      opportunity: "可观察机会、内容切入点或后续行动建议。",
      recommended_card_ids: ["相关卡片 id，最多 5 个"],
      confidence: "low / medium / high",
    },
  };
}

function buildSearchAggregatePrompt(query, cards = []) {
  return {
    mode: "search_aggregate",
    version: PROMPT_VERSION,
    system: baseSystemPrompt("搜索结果聚合总结"),
    user: [
      "请分析一次热点搜索的结果集合。",
      "目标：不是回答开放问题，而是基于检索结果概括这个关键词相关热点的整体情况。",
      "",
      `搜索关键词：${query || "(空关键词)"}`,
      "",
      "搜索结果卡片，已按相关性和 hot_score 排序：",
      JSON.stringify(compactCards(cards, 20), null, 2),
      "",
      "请严格按 expected_output_schema 的 JSON 结构输出。",
    ].join("\n"),
    expected_output_schema: {
      what: "这个关键词相关的热点整体在讲什么。",
      why_hot: "为什么这些结果会热，指出共同驱动因素。",
      topic_clusters: [
        {
          name: "聚类名称",
          summary: "这组结果的共同主题",
          card_ids: ["属于该聚类的卡片 id"],
        },
      ],
      main_points: ["主要发现 1", "主要发现 2", "主要发现 3"],
      risk: "搜索结果中体现的风险、争议或不确定性。",
      recommended_card_ids: ["最值得继续看的卡片 id，最多 8 个"],
      missing_info: "如果结果不足，说明缺少哪些信息；否则写空字符串。",
      confidence: "low / medium / high",
    },
  };
}

function buildDigestPrompt(cards = [], options = {}) {
  const scope = options.scope || "全站";
  const audience = options.audience || "项目成员";

  return {
    mode: "scheduled_digest",
    version: PROMPT_VERSION,
    system: baseSystemPrompt("固定推送摘要"),
    user: [
      "请生成一段固定推送用的热点摘要。",
      "目标：帮助用户快速知道当前最值得关注的热点、风险和机会。",
      "",
      `推送范围：${scope}`,
      `目标读者：${audience}`,
      "",
      "候选热点卡片，已按 hot_score 排序：",
      JSON.stringify(compactCards(cards, 15), null, 2),
      "",
      "请严格按 expected_output_schema 的 JSON 结构输出。",
    ].join("\n"),
    expected_output_schema: {
      headline: "一句话推送标题，30 字以内。",
      summary: "本轮推送摘要，80-150 字。",
      top_items: [
        {
          card_id: "卡片 id",
          reason: "为什么值得推送",
        },
      ],
      risks: ["需要注意的风险或争议"],
      opportunities: ["可以跟进的机会或内容切入点"],
      action_hint: "给用户的下一步建议。",
      confidence: "low / medium / high",
    },
  };
}

module.exports = {
  PROMPT_VERSION,
  buildHotspotDetailPrompt,
  buildSearchAggregatePrompt,
  buildDigestPrompt,
  compactCard,
  compactCards,
};

