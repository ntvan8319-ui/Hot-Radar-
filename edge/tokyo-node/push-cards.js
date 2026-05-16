const fs = require("node:fs");
const path = require("node:path");
const { loadEnv } = require("./lib/env");
const { pushCardsToDomestic } = require("./lib/ingest");

loadEnv(path.join(__dirname, ".env"));
loadEnv(path.join(process.cwd(), ".env"));

const domesticBaseUrl = String(process.env.DOMESTIC_API_BASE_URL || "").replace(/\/+$/, "");
const ingestToken = process.env.INGEST_TOKEN || "";
const cardsFile = path.resolve(process.env.TOKYO_CARDS_FILE || path.join(__dirname, "sample-foreign-cards.json"));

async function main() {
  if (!domesticBaseUrl) {
    throw new Error("DOMESTIC_API_BASE_URL is required.");
  }

  if (!ingestToken) {
    throw new Error("INGEST_TOKEN is required.");
  }

  const cards = readCards(cardsFile);
  const payload = await pushCardsToDomestic(cards, {
    domesticBaseUrl,
    ingestToken,
  });

  console.log(JSON.stringify({
    ok: true,
    pushed_count: cards.length,
    domestic_response: payload,
  }, null, 2));
}

function readCards(filePath) {
  const payload = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const cards = Array.isArray(payload) ? payload : payload.cards;
  if (!Array.isArray(cards)) {
    throw new Error("Expected an array of cards or an object with a cards array.");
  }
  return cards.map(markAsOverseasCard);
}

function markAsOverseasCard(card) {
  return {
    ...card,
    raw: {
      ...(card.raw || {}),
      origin_region: card.raw?.origin_region || "global",
      language: card.raw?.language || "en",
      hide_original_url: card.raw?.hide_original_url !== false,
      source_url: card.raw?.source_url || card.url,
    },
  };
}

main().catch((error) => {
  console.error(error.message);
  if (error.responseText) console.error(error.responseText);
  process.exitCode = 1;
});
