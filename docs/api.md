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

### `GET /api/search?q=关键词`

基于当前 Card 做关键词检索，返回结果卡片和规则版 `ai_summary`。后续接模型时，AI 总结仍只基于检索结果生成。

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

## 前后端边界

| 后端负责 | 前端负责 |
|---|---|
| 采集平台原始数据 | 页面布局和组件样式 |
| 清洗为统一 `Card` | 根据 `type` 渲染不同卡片样式 |
| 去重、分类、计算 `hot_score` | 点击、tab 切换、轻量筛选 |
| 生成 `/api/cards/today` 和 `/api/home` | 调用接口并展示数据 |
| 搜索检索和 AI 摘要生成 | 搜索框输入和结果页展示 |

前端可以做轻量筛选和排序，但跨平台核心排序以后端 `hot_score` 为准。

