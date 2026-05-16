# 前后端数据传输约定

## 核心原则

前端不直接关心各个平台原始字段。后端负责采集、清洗、去重、分类、计算 `hot_score`，并统一转换成热点卡片 `Card`。

前端只根据统一字段渲染页面，并根据 `type` 决定卡片和详情页样式。

## 数据流

```text
采集 raw 原始数据
  -> 清洗成统一 Card
  -> 去重、分类、计算 hot_score
  -> 生成页面接口
  -> 前端按接口渲染
```

## Card 结构

所有文章、快讯、主题、问答、视频/影视、论文、开源项目、模型、社区讨论，都尽量转换成这个结构。

```json
{
  "id": "source:unique-id",
  "type": "article",
  "category": "finance",
  "source": "eastmoney",
  "title": "标题",
  "summary": "摘要",
  "url": "https://example.com/original",
  "published_at": "2026-05-08T10:00:00+08:00",
  "rank": 1,
  "hot_score": 92.4,
  "metrics": {
    "views": null,
    "likes": null,
    "comments": null,
    "shares": null,
    "hot": null
  },
  "tags": ["热搜", "AI"],
  "detail": {
    "what": "这件事是什么",
    "why_hot": "为什么热",
    "main_points": ["主要观点 1", "主要观点 2"],
    "risk": "风险或争议",
    "opportunity": "机会或后续观察"
  },
  "raw": {}
}
```

## 字段说明

| 字段 | 必需 | 说明 |
|---|---:|---|
| `id` | 是 | 全局唯一 id，用于去重、点击详情、前端 key。建议格式：`source:unique-id`。 |
| `type` | 是 | 内容类型，决定卡片样式和详情页布局。 |
| `category` | 是 | 板块：`finance`、`tech`、`society`、`entertainment`、`ai`。 |
| `source` | 是 | 来源平台，例如 `eastmoney`、`weibo`、`bilibili`、`github`。 |
| `title` | 是 | 卡片标题。 |
| `summary` | 是 | 卡片摘要。没有摘要时由后端生成短摘要。 |
| `url` | 是 | 原始链接或平台详情页链接。 |
| `published_at` | 是 | 发布时间或采集时间，ISO 8601 格式。 |
| `hot_score` | 是 | 后端计算出的统一热度分，用于跨平台排序。 |
| `metrics` | 是 | 平台原始热度/互动指标。没有的字段填 `null`。 |
| `detail` | 是 | 详情页和右侧 AI 总结使用的结构化说明。 |
| `rank` | 否 | 来源平台榜单排名。 |
| `tags` | 否 | 展示标签，例如“热搜”“高风险”“AI”“视频”。 |
| `raw` | 否 | 原始数据备份，前端一般不用，主要给后端调试。 |

## type 类型

| type | 用途 | 例子 |
|---|---|---|
| `article` | 新闻/文章 | 新浪财经文章、36氪热榜文章、虎嗅 RSS |
| `brief` | 快讯/短消息 | 东方财富 724 快讯、36氪快讯 |
| `topic` | 热点主题/信号 | 微博热搜、同花顺热股榜 |
| `qa` | 问答型内容 | 知乎热榜问题 |
| `media` | 视频、影视、音频等 | B 站热门视频、豆瓣电影/剧集 |
| `paper` | 论文/预印本 | arXiv AI 论文 |
| `repo` | 开源项目 | GitHub AI 项目 |
| `model` | AI 模型/数据集/Space | Hugging Face 模型 |
| `discussion` | 社区讨论 | Hacker News AI 讨论 |

## category 类型

| category | 说明 |
|---|---|
| `finance` | 财经 |
| `tech` | 科技 |
| `society` | 社会 |
| `entertainment` | 娱乐 |
| `ai` | AI |

## 接口发布顺序

当前国内后端已经按此顺序实现第一版接口。

### 第一阶段：统一卡片数据

```text
GET /api/cards/today
```

或先生成静态文件：

```text
shared/examples/cards_today.json
```

这是最核心的数据。主页、搜索页、详情页都可以先从这批 `Card` 派生。

### 第二阶段：主页聚合接口

```text
GET /api/home
```

建议返回：

```json
{
  "top_cards": [],
  "category_rankings": [],
  "source_distribution": [],
  "trend": [],
  "metrics": {}
}
```

### 第三阶段：详情和搜索接口

```text
GET /api/cards/:id
GET /api/search?q=关键词
GET /api/digest
GET /api/sources
POST /api/collect
```

搜索接口建议返回：

```json
{
  "query": "DeepSeek",
  "cards": [],
  "ai_summary": {
    "what": "",
    "why_hot": "",
    "main_points": [],
    "risk": "",
    "recommended_card_ids": []
  }
}
```

AI 总结只基于检索到的卡片生成，不作为自由聊天入口。

## 国内后端接口说明

### `GET /health`

健康检查。

### `GET /api/cards/today`

返回当天所有标准 `Card`。支持轻量过滤：

```text
GET /api/cards/today?category=ai&type=repo&source=github&limit=10
```

### `GET /api/home`

返回主页聚合数据：

- `metrics`
- `top_cards`
- `category_rankings`
- `source_distribution`
- `trend`

### `GET /api/cards/:id`

返回单条卡片详情和相关卡片。`id` 需要 URL encode，例如：

```text
GET /api/cards/weibo%3Ataobao-free-order
```

默认会尝试返回模型生成的 `ai_summary`。如果前端只需要快速渲染左侧详情，可以加 `ai=0` 跳过模型调用：

```text
GET /api/cards/weibo%3Ataobao-free-order?ai=0
```

前端推荐流程：

1. 先请求 `?ai=0`，立刻渲染左侧详情和相关热点。
2. 再请求默认详情接口，异步把 `ai_summary` 填到右侧 AI 分析面板。

### `GET /api/search?q=关键词`

基于当前 Card 做关键词检索，返回结果卡片和规则版 `ai_summary`。后续接模型时，AI 总结仍只基于检索结果生成。

返回中同时包含 `ai_prompt`，用于后端后续调用真实模型生成搜索聚合总结。

### `GET /api/digest`

固定推送/日报摘要接口。返回按热度排序的候选卡片和 `scheduled_digest` prompt。

支持轻量过滤：

```text
GET /api/digest?category=ai&limit=10
```

该接口用于固定推送，不是前端聊天入口。

### `POST /api/ingest/cards`

东京采集器推送 Card 数据到国内后端。

请求体可以是数组：

```json
[]
```

也可以是：

```json
{
  "cards": []
}
```

生产环境必须设置并校验 `INGEST_TOKEN`。开发环境未设置 token 时允许本地调试。

### `GET /api/sources`

返回当前后端内置的采集器列表，例如：

```json
{
  "sources": [
    {
      "id": "weibo-hot-search",
      "name": "微博热搜",
      "category": "society",
      "source": "weibo",
      "defaultEnabled": true
    }
  ]
}
```

### `POST /api/collect`

手动触发国内后端采集器。生产环境必须设置并校验 `INGEST_TOKEN`。

请求体示例：

```json
{
  "sources": ["weibo-hot-search", "bilibili-popular"],
  "limit": 20,
  "dry_run": true
}
```

说明：

- `dry_run: true` 只返回采集和合并结果，不写入 `backend/data/cards_today.json`。
- `sources` 不传时使用默认启用的采集器。
- 单个源失败不会导致整个采集失败，失败信息放在 `source_results`。

## AI 接入约定

AI Key 只放后端，不进入前端。建议环境变量：

```text
AI_PROVIDER=
AI_MODEL=
AI_API_KEY=
AI_SUMMARY_CACHE_TTL_SECONDS=3600
```

如果后续接多个模型，可再扩展为：

```text
OPENAI_API_KEY=
DEEPSEEK_API_KEY=
QWEN_API_KEY=
AI_DEFAULT_PROVIDER=
AI_DEFAULT_MODEL=
```

### Prompt 模式

当前后端会在配置 AI 环境变量后调用 OpenAI-compatible 模型，并返回 `ai_summary`。如果没有配置或模型调用失败，前端应使用 `card.detail` / 规则摘要兜底。

| mode | 触发场景 | 目标 |
|---|---|---|
| `hotspot_detail` | 用户进入热点详情页 | 分析单个热点：核心事实、情绪争议、影响预判、行动建议、相关卡片。 |
| `search_aggregate` | 用户提交搜索 | 聚合多个搜索结果：共同主题、主要发现、风险、推荐继续看的卡片。 |
| `scheduled_digest` | 固定推送/日报 | 生成推送标题、摘要、重点热点、风险、机会和行动建议。 |

### 热点详情总结结构

详情页右侧 AI 总结建议输出：

```json
{
  "tldr": "一句话核心事件提炼",
  "sentiment_focus": {
    "primary_emotion": "焦虑 / 质疑 / 愤怒 / 支持 / 吃瓜 / unknown",
    "focus": "争议焦点",
    "opposing_views": [
      {
        "side": "支持方",
        "view": "核心观点",
        "evidence": "当前 Card 或相关 Card 中的依据",
        "estimated_share": "unknown"
      }
    ],
    "data_note": "没有评论区或正文数据时说明置信度限制"
  },
  "impact_prediction": {
    "summary": "次生风险或影响面预判",
    "affected_areas": [],
    "secondary_risks": [],
    "uncertainty": "需要补充的数据"
  },
  "action_advice": {
    "summary": "总体行动建议",
    "items": [],
    "urgency": "low / medium / high"
  },
  "what": "这件事是什么",
  "why_hot": "为什么热",
  "sentiment": "positive / neutral / negative / mixed / unknown",
  "main_points": [],
  "risk": "",
  "opportunity": "",
  "recommended_card_ids": [],
  "confidence": "low / medium / high"
}
```

### 搜索聚合总结结构

搜索页右侧 AI 总结建议输出：

```json
{
  "what": "这个关键词相关的热点整体在讲什么",
  "why_hot": "共同驱动因素",
  "topic_clusters": [
    {
      "name": "聚类名称",
      "summary": "共同主题",
      "card_ids": []
    }
  ],
  "main_points": [],
  "risk": "",
  "recommended_card_ids": [],
  "missing_info": "",
  "confidence": "low / medium / high"
}
```

### 固定推送总结结构

固定推送/日报建议输出：

```json
{
  "headline": "一句话推送标题",
  "summary": "本轮推送摘要",
  "top_items": [
    {
      "card_id": "卡片 id",
      "reason": "为什么值得推送"
    }
  ],
  "risks": [],
  "opportunities": [],
  "action_hint": "",
  "confidence": "low / medium / high"
}
```

## 刷新与缓存约定

前端刷新页面时只读取后端缓存好的结果，不触发平台采集。

推荐节奏：

| 数据 | 建议频率 |
|---|---|
| 微博热搜、知乎热榜 | 5-10 分钟 |
| 东方财富快讯、36氪快讯 | 5-15 分钟 |
| 财经/科技文章 | 15-30 分钟 |
| B 站热门、豆瓣热门 | 30-60 分钟 |
| GitHub、Hugging Face、Hacker News | 30-60 分钟 |
| arXiv、官方博客 | 2-6 小时 |

第一版可以简化为：

```text
每 10 分钟刷新国内热点
每 30 分钟由东京服务器刷新 AI 外网热点
前端每次打开只读最新结果
```

AI 总结也应缓存：新热点入库后生成一次，详情页读取已生成结果；搜索总结可以按 query + card ids 做短期缓存。

## NewsNow 采集参数

`POST /api/collect` 现在支持细分 NewsNow 平台：

```json
{
  "sources": ["newsnow-hotlists"],
  "newsnow_sources": ["baidu", "weibo", "cls-hot"],
  "limit": 5,
  "dry_run": true
}
```

CLI 等价命令：

```bash
npm run collect -- --source=newsnow-hotlists --newsnow-sources=baidu,weibo,cls-hot --dry-run --limit=5
```

`newsnow_sources` 不传时，默认采集当前内置的所有 NewsNow 平台。可用平台见 `GET /api/sources` 返回的 `newsnow-hotlists.sources`。

## 板块榜单与固定推送

`GET /api/home` 的 `top_cards` 是全站综合 TOP 10。`category_rankings` 中每个板块也会返回自己的 `top_cards`，最多 10 条，前端可用它做“综合 / 财经 / 科技 / 社会 / 娱乐 / AI”榜单切换。

`GET /api/digest` 不传 `category` 时，返回全站固定推送候选，并额外包含 `category_digests`：

```json
{
  "scope": "all",
  "cards": [],
  "category_digests": [
    {
      "category": "finance",
      "label": "财经",
      "cards": [],
      "ai_prompt": {}
    }
  ],
  "ai_prompt": {}
}
```

如果只要某个板块的固定推送：

```text
GET /api/digest?category=finance&limit=10
```

前端展示原则：没有真实数值的平台指标不要硬展示为 `0`。例如点赞、评论、分享都为空或为 0 时，只展示综合热度、核心指标、来源排名，并提示“当前来源暂未提供互动指标”。

## AI Key 环境变量

当前版本已经支持后端调用 OpenAI-compatible 模型。模型 Key 只放本地或服务器 `.env`，前端不能接触 Key。后端优先使用：

```text
AI_PROVIDER=
AI_MODEL=
AI_API_KEY=
AI_API_BASE_URL=
AI_SUMMARY_CACHE_TTL_SECONDS=3600
```

建议含义：

| 变量 | 用途 |
|---|---|
| `AI_PROVIDER` | 供应商标识，例如 `openai`、`deepseek`、`qwen`、`openrouter`、`openai-compatible` |
| `AI_MODEL` | 使用的模型名 |
| `AI_API_KEY` | 后端调用模型的密钥 |
| `AI_API_BASE_URL` | OpenAI-compatible 基础地址，不填时可用供应商默认地址 |
| `AI_SUMMARY_CACHE_TTL_SECONDS` | AI 总结缓存时间 |

前端只读后端返回的总结内容，不能保存或传输模型 Key。

## 前后端边界

| 后端负责 | 前端负责 |
|---|---|
| 采集平台原始数据 | 页面布局和组件样式 |
| 清洗为统一 `Card` | 根据 `type` 渲染不同卡片样式 |
| 去重、分类、计算 `hot_score` | 点击、tab 切换、轻量筛选 |
| 生成 `/api/cards/today` 和 `/api/home` | 调用接口并展示数据 |
| 搜索检索和 AI 摘要生成 | 搜索框输入和结果页展示 |

前端可以做轻量筛选和排序，但跨平台核心排序以后端 `hot_score` 为准。

## 2026-05-15 搜索框聚合第一版约定

第一版搜索框不是聊天框，也不是全网实时搜索。它只检索后端已经采集入库的 `Card` 数据，然后按以下信号重新排序：

- 关键词相关度：标题、摘要、标签、详情、来源、分类、类型。
- 热度：`hot_score`。
- 新鲜度：`published_at`。

`GET /api/search?q=关键词` 返回结构扩展为：

```json
{
  "query": "小米",
  "total": 18,
  "cards": [],
  "top_cards": [],
  "source_coverage": [],
  "category_coverage": [],
  "type_coverage": [],
  "related_queries": [],
  "ranking": {
    "scope": "collected_cards",
    "strategy": "keyword_relevance + hot_score + recency",
    "signals": ["title", "summary", "tags", "detail", "source", "category", "type", "hot_score", "published_at"]
  },
  "ai_summary": {},
  "ai_prompt": {}
}
```

前端展示原则：

- 搜索结果页仍然使用统一 `Card` 卡片，不新增另一套数据结构。
- 页面文案要说明“结果来自已采集热点池”，避免用户误解为全网搜索。
- 右侧 AI 面板只基于当前搜索结果做聚合总结，不自由回答用户问题。
- 搜索命中为空时，提示“当前采集池暂无直接结果”，不要说全网没有。
