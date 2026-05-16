const { fetchText } = require("./http");

async function pushCardsToDomestic(cards, options = {}) {
  const domesticBaseUrl = String(options.domesticBaseUrl || "").replace(/\/+$/, "");
  const ingestToken = options.ingestToken || "";
  if (!domesticBaseUrl) throw new Error("DOMESTIC_API_BASE_URL is required.");
  if (!ingestToken) throw new Error("INGEST_TOKEN is required.");

  const text = await fetchText(`${domesticBaseUrl}/api/ingest/cards`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-ingest-token": ingestToken,
    },
    body: JSON.stringify({ cards }),
    timeoutMs: Number(options.timeoutMs || 30_000),
  });

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { raw: text };
  }
}

module.exports = {
  pushCardsToDomestic,
};
