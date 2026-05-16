const fs = require("node:fs");
const path = require("node:path");

const { loadEnv, readBoolean, readList, readPositiveInt } = require("./lib/env");
const { dedupeCards } = require("./lib/card");
const { pushCardsToDomestic } = require("./lib/ingest");
const { collectSources, DEFAULT_SOURCES, SOURCE_MAP } = require("./sources");

loadEnv(path.join(__dirname, ".env"));
loadEnv(path.join(process.cwd(), ".env"));

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const limit = readPositiveInt(args.limit || process.env.TOKYO_SOURCE_LIMIT, 12);
  const dryRun = readBoolean(args["dry-run"], false);
  const selectedSources = normalizeSources(args.sources, process.env.TOKYO_SOURCES);
  const outputPath = args.out ? path.resolve(args.out) : "";

  const startedAt = new Date();
  const collected = await collectSources(selectedSources, { limit });
  const cards = dedupeCards(collected.cards);

  if (outputPath) {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, `${JSON.stringify(cards, null, 2)}\n`, "utf8");
  }

  const summary = {
    ok: true,
    started_at: startedAt.toISOString(),
    finished_at: new Date().toISOString(),
    selected_sources: selectedSources,
    source_results: collected.source_results,
    collected_count: collected.cards.length,
    deduped_count: cards.length,
    output_file: outputPath || null,
  };

  if (dryRun) {
    printJson({
      ...summary,
      dry_run: true,
      preview: cards.slice(0, 8).map((card) => ({
        id: card.id,
        source: card.source,
        title: card.title,
        hot_score: card.hot_score,
      })),
    });
    return;
  }

  const domesticBaseUrl = String(process.env.DOMESTIC_API_BASE_URL || "").trim();
  const ingestToken = process.env.INGEST_TOKEN || "";
  const ingestResponse = await pushCardsToDomestic(cards, {
    domesticBaseUrl,
    ingestToken,
    timeoutMs: 30_000,
  });

  printJson({
    ...summary,
    dry_run: false,
    domestic_response: ingestResponse,
  });
}

function normalizeSources(argValue, envValue) {
  const fromArg = readList(argValue);
  if (fromArg.length > 0) return fromArg.filter((id) => Boolean(SOURCE_MAP[id]));
  const fromEnv = readList(envValue);
  if (fromEnv.length > 0) return fromEnv.filter((id) => Boolean(SOURCE_MAP[id]));
  return [...DEFAULT_SOURCES];
}

function parseArgs(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];
    if (!current.startsWith("--")) continue;
    const key = current.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      result[key] = "true";
      continue;
    }
    result[key] = next;
    index += 1;
  }
  return result;
}

function printJson(value) {
  console.log(JSON.stringify(value, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  if (error.responseText) console.error(error.responseText);
  process.exitCode = 1;
});
