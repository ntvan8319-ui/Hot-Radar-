# Codex Project Notes

This repository is `hot-radar`, a public opinion and hot topic analysis prototype.

Use this file as the first orientation document for any coding agent working in this repo.

## Project Goal

Build a data-driven hotspot dashboard:

- Collect hot topics from fixed sources.
- Normalize every item into a shared `Card` shape.
- Rank cards with backend `hot_score`.
- Let the frontend render home, card list, detail, search, and AI summary panels from backend APIs.

The product is not a general chatbot. AI is an explanation layer for retrieved cards and search results.

## Current Status

Implemented backend:

- Zero-dependency Node.js HTTP API.
- Standard Card loading, validation, sorting, filtering, and merging.
- Home aggregation API.
- Detail API with related cards, AI prompt, and model-backed `ai_summary` when configured.
- Search API with rule-based summary and AI prompt.
- Digest API with scheduled summary prompt and model-backed `ai_summary` when configured.
- Collector pipeline.
- Real collector adapters:
  - `weibo-hot-search`
  - `bilibili-popular`
  - `newsnow-hotlists` (NewsNow proxy: Baidu, Toutiao, Weibo, Zhihu, The Paper, Ifeng, Tieba, Douyin, Bilibili hot search, CLS, WallstreetCN)
- OpenAI-compatible AI client for hotspot detail and digest summaries.
- Tests for backend card logic, prompt modes, collectors, and AI client behavior.

Implemented frontend:

- React/Vite dashboard in `frontend/`.
- API client reads `VITE_API_BASE_URL`, defaulting to `http://localhost:8000`.
- Home dashboard reads `/api/home`.
- Card detail reads `/api/cards/:id`.
- Ranking table supports global TOP 10 and category TOP 10 tabs.
- Right-side AI panel uses `selectedDetail.ai_summary` first, then falls back to existing card detail/rule content.
- Source ids are displayed with Chinese labels.

Current AI boundary:

- AI keys live only in local/server `.env`; never commit them.
- Frontend must not read or store AI keys.
- The same backend AI provider can serve hotspot detail and scheduled digest summaries; prompt modes keep the tasks separate.
- Search aggregation is currently being worked on separately by the frontend side, so avoid changing its interaction flow unless coordinated.

See `docs/collaboration-log.md` for the latest handoff notes.

## Directory Ownership

- `backend/`: backend API, collector adapters, AI prompt builders, tests.
- `frontend/`: frontend app. Put React/Vite code here.
- `docs/`: product, API contract, data source notes, handoff docs.
- `shared/examples/`: shared mock/example data.
- `backend/data/`: runtime data written by collectors. It is gitignored.

Do not put frontend code in the repository root.

## Backend Commands

From repo root:

```bash
npm test
npm run collect -- --dry-run --limit=3
npm run collect -- --source=newsnow-hotlists --newsnow-sources=baidu,weibo,cls-hot --dry-run --limit=3
npm run dev
```

Default backend URL:

```text
http://localhost:8000
```

If port 8000 is already in use on Windows:

```powershell
Get-NetTCPConnection -LocalPort 8000 -State Listen
```

Then stop the old Node process if needed.

## Backend APIs For Frontend

Use these first:

```text
GET /health
GET /api/home
GET /api/cards/today
GET /api/cards/:id
GET /api/search?q=keyword
GET /api/digest
GET /api/sources
```

Admin/backend-only endpoints:

```text
POST /api/collect
POST /api/ingest/cards
```

Frontend must not call admin endpoints from normal user pages.

## Card Contract

Frontend should treat this as the core item shape:

```js
{
  id,
  type,
  category,
  source,
  title,
  summary,
  url,
  published_at,
  rank,
  hot_score,
  metrics,
  tags,
  detail,
  raw
}
```

Sort display lists by backend `hot_score` unless the API already returns a ranked list.

`metrics` fields may be `null`, because every platform exposes different metrics.

## Frontend Implementation Guidance

Recommended stack:

```text
React + Vite + JavaScript
```

Recommended setup:

```bash
cd frontend
npm create vite@latest . -- --template react
npm install
npm run dev
```

Use a single API base config:

```text
VITE_API_BASE_URL=http://localhost:8000
```

Do not put API keys, AI keys, ingest tokens, cookies, or passwords in frontend code.

First frontend milestones:

1. Dashboard shell connected to `GET /api/home`.
2. Today hot cards from `top_cards` or `GET /api/cards/today`.
3. Card detail page/panel from `GET /api/cards/:id`.
4. Search page from `GET /api/search?q=keyword`.
5. Category filters using `category`.
6. AI panel placeholder using `ai_summary` where available.

Search is hotspot search, not chat. Button copy should be "搜索", not "发送".

## Frontend Labels

`type` labels:

- `article`: 文章
- `brief`: 快讯
- `topic`: 主题
- `qa`: 问答
- `media`: 视频/媒体
- `paper`: 论文
- `repo`: 开源项目
- `model`: AI 模型
- `discussion`: 讨论

`category` labels:

- `finance`: 财经
- `tech`: 科技
- `society`: 社会
- `entertainment`: 娱乐
- `ai`: AI

## Collaboration Rules

- Prefer feature branches for frontend work, for example `frontend-ui`.
- Keep backend and frontend changes scoped when possible.
- Do not commit `.env`, tokens, API keys, cookies, generated runtime data, or `node_modules`.
- If changing the API shape, update `docs/api.md` and `shared/examples/cards_today.json`.
- If changing collector behavior, run `npm test` and a dry run collector command.

## Useful Docs

- `docs/api.md`: frontend/backend data contract.
- `docs/data-sources.md`: source mapping and collector status.
- `docs/frontend-handoff.md`: human-readable frontend handoff.
- `docs/collaboration-log.md`: dated implementation and collaboration notes.
- `backend/README.md`: backend usage.
- `frontend/README.md`: frontend setup plan.
