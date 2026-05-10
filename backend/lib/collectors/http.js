const DEFAULT_TIMEOUT_MS = 15000;

async function fetchJson(url, options = {}) {
  const fetchImpl = options.fetchImpl || fetch;
  const timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: "GET",
      headers: {
        "user-agent": "hot-radar/0.1 (+https://github.com/ntvan8319-ui/hot-radar)",
        accept: "application/json,text/plain,*/*",
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText || ""}`.trim());
    }

    return response.json();
  } finally {
    clearTimeout(timer);
  }
}

function parseNumber(value, fallback = null) {
  if (value === null || value === undefined || value === "") return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round(value, digits = 2) {
  return Number(Number(value || 0).toFixed(digits));
}

function encodeIdPart(value) {
  const encoded = encodeURIComponent(String(value || "").trim())
    .replace(/%/g, "")
    .toLowerCase();
  return encoded.slice(0, 120) || "unknown";
}

module.exports = {
  fetchJson,
  parseNumber,
  clamp,
  round,
  encodeIdPart,
};
