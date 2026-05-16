# Tokyo node

Purpose: deploy this folder on the Tokyo server when overseas AI sources are added.

The Tokyo node should only do three jobs:

1. Fetch overseas AI/tech hot signals.
2. Convert them into the shared `Card` shape.
3. Push them to the domestic backend with `POST /api/ingest/cards`.

It should not call the China-side AI model by default. Translation and AI summary are handled by the domestic backend, because the domestic server is expected to reach the Xiaomi/MiMo API more reliably.

## Environment

Create a local `.env` on the Tokyo server:

```text
DOMESTIC_API_BASE_URL=https://your-domestic-backend.example.com
INGEST_TOKEN=your-shared-ingest-token
TOKYO_CARDS_FILE=./sample-foreign-cards.json
TOKYO_SOURCES=hacker-news,github,huggingface,openai-news,anthropic-news,google-ai-news,openalex,semantic-scholar
TOKYO_SOURCE_LIMIT=12

GITHUB_TOKEN=
PRODUCT_HUNT_TOKEN=
SEMANTIC_SCHOLAR_API_KEY=
```

`INGEST_TOKEN` must match the domestic backend `.env`.

## Source IDs

- `hacker-news`
- `github`
- `huggingface`
- `producthunt` (needs `PRODUCT_HUNT_TOKEN`)
- `openai-news`
- `anthropic-news`
- `google-ai-news`
- `openalex`
- `semantic-scholar`

## Collect and push

```bash
node collect-and-push.js
```

Common options:

```bash
node collect-and-push.js --dry-run --limit 8
node collect-and-push.js --sources hacker-news,github,huggingface --limit 10
node collect-and-push.js --dry-run --out ./tmp/foreign-cards.json
```

Default behavior:

- collect selected sources
- normalize and dedupe cards
- push to domestic backend:

```text
POST {DOMESTIC_API_BASE_URL}/api/ingest/cards
```

## File-only push

If you already have a prepared cards file, you can still use:

```bash
node push-cards.js
```

It reads `TOKYO_CARDS_FILE` and pushes that file directly.

## Overseas card convention

Overseas cards should keep source attribution but hide direct original links in the frontend:

```json
{
  "source": "hacker-news",
  "title": "Chinese translated title",
  "summary": "Chinese translated summary",
  "url": "https://news.ycombinator.com/item?id=...",
  "raw": {
    "origin_region": "global",
    "language": "en",
    "hide_original_url": true,
    "source_url": "https://news.ycombinator.com/item?id=..."
  }
}
```

The frontend will show `来源：Hacker News` instead of an `原文` button for these cards.
