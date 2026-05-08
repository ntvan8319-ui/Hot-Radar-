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

