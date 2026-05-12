const { loadEnv } = require("./lib/env");
loadEnv();

const {
  loadCards,
  mergeCards,
  saveCards,
} = require("./lib/cards");
const {
  collectSources,
  listSourceAdapters,
} = require("./lib/collectors");

async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);

  if (args.list) {
    printJson({ sources: listSourceAdapters() });
    return;
  }

  const collection = await collectSources({
    sourceIds: args.sources,
    newsnowSourceIds: args.newsnowSources,
    limit: args.limit,
  });
  const existing = loadCards();
  const merged = mergeCards(existing.cards, collection.cards);
  const saved = args.dryRun ? null : saveCards(merged.cards);

  printJson({
    ok: collection.source_results.some((item) => item.ok),
    dry_run: args.dryRun,
    data_file: saved ? saved.filePath : existing.filePath,
    collected_count: collection.cards.length,
    merge: merged.stats,
    source_results: collection.source_results,
  });
}

function parseArgs(argv) {
  const args = {
    dryRun: false,
    list: false,
    limit: undefined,
    sources: [],
    newsnowSources: [],
  };

  for (const arg of argv) {
    if (arg === "--dry-run") {
      args.dryRun = true;
    } else if (arg === "--list") {
      args.list = true;
    } else if (arg.startsWith("--limit=")) {
      const parsed = Number(arg.slice("--limit=".length));
      if (Number.isFinite(parsed) && parsed > 0) args.limit = parsed;
    } else if (arg.startsWith("--source=")) {
      args.sources.push(...splitList(arg.slice("--source=".length)));
    } else if (arg.startsWith("--sources=")) {
      args.sources.push(...splitList(arg.slice("--sources=".length)));
    } else if (arg.startsWith("--newsnow-source=")) {
      args.newsnowSources.push(...splitList(arg.slice("--newsnow-source=".length)));
    } else if (arg.startsWith("--newsnow-sources=")) {
      args.newsnowSources.push(...splitList(arg.slice("--newsnow-sources=".length)));
    }
  }

  return {
    ...args,
    sources: [...new Set(args.sources)],
    newsnowSources: [...new Set(args.newsnowSources)],
  };
}

function splitList(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function printJson(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = {
  main,
  parseArgs,
};
