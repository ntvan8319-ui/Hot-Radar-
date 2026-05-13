# backend 国内后端

这是 `hot-radar` 的国内后端。它不直接承担外网 AI 数据采集，第一版重点是统一数据、核心排序和页面接口。

## 运行

```bash
npm run dev
```

默认地址：

```text
http://localhost:8000
```

## 环境变量

| 变量 | 说明 |
|---|---|
| `BACKEND_PORT` | 后端端口，默认 `8000`。 |
| `CARDS_DATA_PATH` | Card 数据文件路径。不设置时，优先读 `backend/data/cards_today.json`，不存在则读 `shared/examples/cards_today.json`。 |
| `CORS_ORIGIN` | CORS 来源，默认 `*`。 |
| `INGEST_TOKEN` | 东京采集器推送数据时使用的 token。生产环境必须设置。 |

## 接口

```text
GET /health
GET /api/cards/today
GET /api/home
GET /api/cards/:id
GET /api/search?q=关键词
GET /api/digest
POST /api/ingest/cards
```

## 数据流

```text
采集 raw 原始数据
  -> 清洗成统一 Card
  -> 去重、分类、计算 hot_score
  -> 生成页面接口
  -> 前端按接口渲染
```

第一版可先用 `shared/examples/cards_today.json` 作为数据源。东京采集器跑通后，通过 `POST /api/ingest/cards` 推送最新 Card，后端会保存到 `backend/data/cards_today.json`。

## AI 总结

第一版先返回 `ai_prompt`，后续接入真实模型时由后端调用模型，前端不接触任何 API Key。

当前三种 prompt：

| mode | 用途 |
|---|---|
| `hotspot_detail` | 用户进入单个热点详情页时，解释这个热点是什么、为什么热、风险和机会。 |
| `search_aggregate` | 用户搜索后，基于搜索结果集合做聚合总结。 |
| `scheduled_digest` | 固定推送/日报摘要，挑出最值得关注的热点。 |

原则：AI 是解释层，不是自由聊天入口；AI 只能基于后端提供的卡片数据总结。

## 刷新策略

前端刷新页面时只读取后端缓存数据，不触发全网采集。

建议第一版节奏：

- 国内热点源：每 10 分钟采集一次。
- AI 外网热点：每 30 分钟由东京服务器采集一次。
- 前端：打开页面或手动刷新时读取 `/api/home`、`/api/cards/today`。
- AI 总结：新热点入库后生成或按需生成，并尽量缓存，避免每次点击都重新调用模型。

## 推送示例

开发环境未设置 `INGEST_TOKEN` 时允许本地推送。生产环境必须带 token。

```bash
curl -X POST http://localhost:8000/api/ingest/cards \
  -H "Content-Type: application/json" \
  -H "x-ingest-token: your-token" \
  -d "{\"cards\": []}"
```

## 测试

```bash
npm test
```

## 采集器

当前先接了两个不需要登录的样板源：

| adapter id | 来源 | 输出类型 |
|---|---|---|
| `weibo-hot-search` | 微博热搜 | `topic` |
| `bilibili-popular` | B站热门 | `media` |

查看可用采集器：

```bash
npm run collect -- --list
```

试跑但不保存：

```bash
npm run collect -- --dry-run --limit=10
```

只采某个源：

```bash
npm run collect -- --source=weibo-hot-search --limit=20
```

不带 `--dry-run` 时，采集结果会和现有 Card 按 `id` 合并，并保存到 `backend/data/cards_today.json`。这个目录已经在 `.gitignore` 中，不会上传运行时数据。

也可以通过接口手动触发：

```text
GET /api/sources
POST /api/collect
```

生产环境里 `POST /api/collect` 和 `POST /api/ingest/cards` 一样需要 `INGEST_TOKEN`。

## NewsNow 多平台热榜

新增 `newsnow-hotlists` 采集器，用于快速接入 TrendRadar 同类的公开热榜代理源。默认会抓取：

```text
baidu,toutiao,weibo,zhihu,thepaper,ifeng,tieba,douyin,bilibili-hot-search,cls-hot,wallstreetcn-hot
```

只跑 NewsNow：

```bash
npm run collect -- --source=newsnow-hotlists --dry-run --limit=5
```

只跑其中几个平台：

```bash
npm run collect -- --source=newsnow-hotlists --newsnow-sources=baidu,weibo,cls-hot --dry-run --limit=5
```

分类规则：先按来源给默认板块，再用标题关键词纠偏到 `ai`、`finance`、`tech`、`entertainment`。例如标题里有 DeepSeek、大模型、OpenAI 会归入 `ai`；A股、央行、财报会归入 `finance`。

## AI Key 预留

目前后端先返回 `ai_prompt`，还没有真正调用模型。后续接模型时，密钥只放后端 `.env`，前端不能写 Key。

建议先预留这些变量：

```text
AI_PROVIDER=
AI_MODEL=
AI_API_KEY=
AI_API_BASE_URL=
AI_SUMMARY_CACHE_TTL_SECONDS=3600
```

`AI_API_BASE_URL` 用来兼容 OpenAI-compatible 服务，例如 DeepSeek、通义千问兼容接口、OpenRouter 或你们后续自己的中转服务。

## Backend Auto Collect Scheduler

The backend now includes a built-in scheduler, so the repository itself owns the periodic update behavior.

Default behavior when running `npm run dev`:

```text
AUTO_COLLECT_ENABLED=true
AUTO_COLLECT_INTERVAL_MINUTES=15
AUTO_COLLECT_INITIAL_DELAY_SECONDS=10
AUTO_COLLECT_LIMIT=15
```

Meaning:

- The server waits 10 seconds after startup, then runs one collect job.
- It runs again every 15 minutes.
- Each source is limited to 15 items by default.
- If a previous collect job is still running, the next one is skipped.
- Frontend refreshes only read cached backend data; they do not trigger a full collect.

You can change this in `.env`:

```text
AUTO_COLLECT_ENABLED=true
AUTO_COLLECT_INTERVAL_MINUTES=10
AUTO_COLLECT_LIMIT=15
```

Disable it when you want manual-only updates:

```text
AUTO_COLLECT_ENABLED=false
```

Limit auto collection to selected adapters or NewsNow sources:

```text
AUTO_COLLECT_SOURCES=newsnow-hotlists
AUTO_COLLECT_NEWSNOW_SOURCES=36kr,36kr-quick,ithome,cls,wallstreetcn,xueqiu
```

Check scheduler status through:

```text
GET /health
```

The `auto_collect` field reports whether the scheduler is enabled, whether a job is currently running, and the last collect result.
