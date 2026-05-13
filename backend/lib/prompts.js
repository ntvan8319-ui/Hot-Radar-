const PROMPT_VERSION = "2026-05-12.v3";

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
    system: baseSystemPrompt("单个热点舆情分析"),
    user: [
      "请分析当前用户打开的单个热点详情页。",
      "目标：把右侧 AI 面板做成舆情分析工具，而不是普通摘要。",
      "请按四个模块输出：拨开迷雾、探针、关联追踪、落地建议。",
      "不要把榜单信号强行改写成文章。没有评论区或正文数据时，必须说明情绪与比例只能低置信推断，不能编造占比。",
      "tldr/热点总结必须是 60 字以内的客观改写，不要直接复制长正文或整段摘要。",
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
      tldr: "拨开迷雾：一句话核心事件。按“谁/何时/做了什么/导致什么客观结果”写，避免情绪化修辞。",
      sentiment_focus: {
        primary_emotion: "探针：主要情绪，例如愤怒/焦虑/质疑/支持/吃瓜/unknown。",
        focus: "大家主要在争什么，或最可能的争议点。没有评论/正文数据时说明不足以判断。",
        opposing_views: [
          {
            side: "观点方名称，例如支持方/反对方/投资者/消费者",
            view: "这一方的核心观点",
            evidence: "只能引用当前卡片、摘要、标签、相关卡片里的依据",
            estimated_share: "可选。没有真实评论数据时写 unknown，不要编造比例。",
          },
        ],
        data_note: "情绪判断的数据充分性说明。",
      },
      impact_prediction: {
        summary: "关联追踪：可能造成的次生风险或影响面预判。",
        affected_areas: ["可能受影响的行业/公司/群体/话题板块，最多 5 个"],
        secondary_risks: ["可能继续发酵的风险或衍生词条，最多 5 个"],
        uncertainty: "不确定性和需要补充的数据。",
      },
      action_advice: {
        summary: "落地：给分析员的总体行动建议。",
        items: ["具体行动建议 1", "具体行动建议 2", "具体行动建议 3"],
        urgency: "low / medium / high",
      },
      what: "兼容旧前端：等同 tldr。",
      why_hot: "兼容旧前端：为什么值得关注，结合 hot_score、metrics、rank、source、tags。",
      sentiment: "兼容旧前端：positive / neutral / negative / mixed / unknown。",
      main_points: ["兼容旧前端：2-4 个观察点"],
      risk: "兼容旧前端：风险、争议或不确定性。",
      opportunity: "兼容旧前端：机会或后续行动建议。",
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
      tldr: "拨开迷雾：本轮推送最核心的一句话事实判断。",
      sentiment_focus: {
        primary_emotion: "整体情绪，例如焦虑/兴奋/质疑/观望/unknown。",
        focus: "本轮热点共同的争议焦点或关注焦点。",
        data_note: "如果缺少评论区/正文数据，说明情绪判断置信度有限。",
      },
      impact_prediction: {
        summary: "本轮热点可能影响的板块、行业、公司或社会认知。",
        affected_areas: ["可能受影响对象，最多 5 个"],
        secondary_risks: ["可能继续发酵的风险，最多 5 个"],
      },
      action_advice: {
        summary: "给分析员的下一步行动建议。",
        items: ["行动建议 1", "行动建议 2", "行动建议 3"],
        urgency: "low / medium / high",
      },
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
