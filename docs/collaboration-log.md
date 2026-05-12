# Collaboration Log

This file records implementation changes that matter for handoff between Xiaofei, the frontend teammate, and coding agents.

## 2026-05-12

### Backend

- Added NewsNow hotlist collection through `newsnow-hotlists`.
- Current NewsNow source coverage includes Baidu, Toutiao, Weibo, Zhihu, The Paper, Ifeng, Tieba, Douyin, Bilibili hot search, CLS, and WallstreetCN.
- Normalized those feeds into the shared `Card` shape and kept backend-owned `hot_score` ranking.
- Added per-category top cards in `/api/home` so the frontend can render global TOP 10 plus category TOP 10 tabs.
- Added zero-dependency `.env` loading for backend scripts and server startup.
- Added OpenAI-compatible AI summary client in `backend/lib/ai.js`.
- `GET /api/cards/:id` now returns:
  - `card`
  - `related_cards`
  - `ai_summary` when model generation succeeds
  - `ai_meta` for status/debugging
  - `ai_prompt` for traceability
- `GET /api/digest` also attempts model generation for scheduled digest summaries.
- Search aggregation is intentionally not changed in this pass because frontend search work is being handled separately.

### Frontend

- React/Vite frontend is now implemented under `frontend/`.
- The dashboard reads backend APIs instead of only static mock data.
- The right-side AI panel now prioritizes `selectedDetail.ai_summary`, then falls back to the existing rule/card detail content.
- The right-side AI panel is being shaped around four product modules: TL;DR core event, sentiment/focus, impact prediction, and actionable advice.
- Card detail supports `GET /api/cards/:id?ai=0` for fast non-AI rendering. The frontend uses this for the left detail pane, then loads AI analysis asynchronously for the right panel.
- The actionable advice block is hidden unless the model returns useful advice; generic hotlist fallback text should not be shown as advice.
- Added global TOP 10 and per-category ranking tabs.
- Hid empty interaction metrics such as likes/comments/shares when platforms do not provide them.
- Replaced raw source ids such as `weibo` and `zhihu` with Chinese display labels.
- Removed internal helper copy from the home dashboard.
- Simplified the hotspot detail body and moved risk, opportunity, metrics, and related hotspots into the AI side panel.
- The AI side panel can be collapsed into a floating button and expanded again.

### AI Configuration

- AI keys must stay in a local/server `.env`; never commit them.
- Frontend must not read or store AI keys.
- The current local configuration is OpenAI-compatible Xiaomi MiMo.
- Use the compatible base URL in `.env`:

```env
AI_API_BASE_URL=https://token-plan-cn.xiaomimimo.com/v1
```

- Use the model id, not the display name:

```env
AI_MODEL=mimo-v2.5-pro
```

- Real API key value is intentionally not recorded.
- The same model can serve hotspot detail summaries and scheduled digest summaries; different prompt modes separate the tasks.
- Hotspot detail AI output should prefer structured fields: `tldr`, `sentiment_focus`, `impact_prediction`, and `action_advice`, while keeping legacy `what/why_hot/main_points/risk/opportunity` as fallback compatibility.

### Verification

Latest checked commands:

```bash
npm test
cd frontend
npm run lint
npm run build
```

All passed after AI summary wiring.

### Known Notes

- First model generation for a hotspot can take around 20-30 seconds with the current MiMo endpoint.
- Backend AI timeout is 60 seconds.
- A better future UX is async AI generation: show rule-based content first, then refresh the AI panel when the model result arrives.
- There is an unrelated untracked root `package-lock.json` from an earlier mistaken root `npm install`; leave it alone unless intentionally cleaning the workspace.
