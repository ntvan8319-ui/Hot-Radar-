# hot-radar frontend

React + Vite frontend for the `hot-radar` backend.

## Local development

Start the backend from the repository root:

```bash
npm run dev
```

Start the frontend from this directory:

```bash
npm install
npm run dev -- --host 127.0.0.1 --port 8080
```

If port `8080` is occupied locally, use `8081`:

```bash
npm run dev -- --host 127.0.0.1 --port 8081
```

## Environment

```text
VITE_API_BASE_URL=http://localhost:8000
```

The frontend reads public API data only. Do not place API keys, `INGEST_TOKEN`, cookies, or passwords in frontend files.
