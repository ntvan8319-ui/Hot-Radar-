# Edge nodes

This folder is for small services that run outside the main domestic backend.

Current plan:

- `tokyo-node/`: runs on the Tokyo server. It collects overseas AI/tech signals and pushes normalized cards to the domestic backend.
- Domestic backend remains the only service used by the frontend. It stores cards, calls the China-side AI model, translates/summarizes overseas cards, ranks everything, and serves APIs.

Main entry in Tokyo node:

```text
edge/tokyo-node/collect-and-push.js
```

First-version data flow:

```text
Tokyo node
  -> collect overseas AI signals
  -> normalize to Card-compatible JSON
  -> POST to domestic /api/ingest/cards

Domestic backend
  -> merge incoming cards
  -> translate/summarize with China-side AI provider
  -> rank by hot_score
  -> serve frontend APIs
```

Do not put AI keys, cookies, or tokens in this folder. Runtime secrets stay in server `.env` files only.
