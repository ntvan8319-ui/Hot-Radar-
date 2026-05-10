# hot-radar 热点智搜中枢

`hot-radar` 是一个舆情热点分析原型项目。第一版目标是把多个固定来源的热点数据采集进来，统一清洗成标准卡片，再提供给前端做首页、搜索、详情页和 AI 总结展示。

## 当前分工

- 后端：采集数据、清洗成统一 `Card`、去重、分类、计算 `hot_score`、提供接口。
- 前端：页面框架、组件交互、展示样式、轻量筛选。

前后端协作以 [docs/api.md](docs/api.md) 的 `Card` 数据合同为准。

## 协作仓库

计划使用 GitHub 私有仓库协作。远程仓库创建后，把本地 `main` 分支推送到 GitHub。

## 目录结构

```text
hot-radar/
├─ README.md
├─ .gitignore
├─ .env.example
├─ docs/
│  ├─ product.md
│  ├─ api.md
│  └─ data-sources.md
├─ shared/
│  └─ examples/
│     └─ cards_today.json
├─ frontend/
└─ backend/
```

## 第一阶段目标

1. 后端先生成或读取 `shared/examples/cards_today.json`。
2. 前端先读取 mock JSON，把页面做成数据驱动。
3. 后端提供 `/api/cards/today` 和 `/api/home`。
4. 最后补 `/api/cards/:id`、`/api/search?q=关键词` 和 AI 总结。

## 本地运行后端

```bash
npm run dev
```

默认地址：

```text
http://localhost:8000
```

## 手动运行采集器

```bash
npm run collect -- --dry-run --limit=10
```

去掉 `--dry-run` 后会把采集到的 Card 合并保存到 `backend/data/cards_today.json`。

## 核心接口顺序

```text
GET /health
GET /api/cards/today
GET /api/home
GET /api/cards/:id
GET /api/search?q=关键词
GET /api/digest
GET /api/sources
POST /api/collect
POST /api/ingest/cards
```

## 安全约定

- 不提交真实 `.env`。
- 不提交 API Key、Token、Cookie、密码、私钥。
- `.env.example` 只放变量名和说明。
