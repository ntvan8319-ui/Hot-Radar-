# frontend

This folder is reserved for the web frontend.

Recommended stack:

```text
React + Vite + JavaScript
```

Create the app in this folder:

```bash
cd frontend
npm create vite@latest . -- --template react
npm install
npm run dev
```

Use one API base variable:

```text
VITE_API_BASE_URL=http://localhost:8000
```

The backend should be started from the repository root:

```bash
npm run dev
```

Frontend should call:

```text
GET /api/home
GET /api/cards/today
GET /api/cards/:id
GET /api/search?q=关键词
GET /api/digest
GET /api/sources
```

Do not call these from normal user pages:

```text
POST /api/collect
POST /api/ingest/cards
```

First milestone:

1. Dashboard layout.
2. Home metrics and top cards from `/api/home`.
3. Today cards list from `/api/cards/today`.
4. Detail view from `/api/cards/:id`.
5. Search from `/api/search?q=关键词`.
6. AI panel placeholder from `ai_summary` or `card.detail`.

Read more:

- `../AGENTS.md`
- `../docs/frontend-handoff.md`
- `../docs/api.md`
