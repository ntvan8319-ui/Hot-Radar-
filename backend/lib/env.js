const fs = require("node:fs");
const path = require("node:path");

function loadEnv(filePath = path.resolve(process.cwd(), ".env")) {
  if (!fs.existsSync(filePath)) {
    return { loaded: false, path: filePath, keys: [] };
  }

  const parsed = parseEnv(fs.readFileSync(filePath, "utf8"));
  const keys = [];

  for (const [key, value] of Object.entries(parsed)) {
    if (process.env[key] === undefined) {
      process.env[key] = value;
      keys.push(key);
    }
  }

  return { loaded: true, path: filePath, keys };
}

function parseEnv(raw) {
  const result = {};

  for (const rawLine of String(raw || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const normalized = line.startsWith("export ") ? line.slice("export ".length).trim() : line;
    const index = normalized.indexOf("=");
    if (index <= 0) continue;

    const key = normalized.slice(0, index).trim();
    const value = stripInlineComment(normalized.slice(index + 1).trim());
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;

    result[key] = unwrapValue(value);
  }

  return result;
}

function stripInlineComment(value) {
  if (value.startsWith("\"") || value.startsWith("'")) return value;

  const index = value.indexOf(" #");
  return index >= 0 ? value.slice(0, index).trim() : value;
}

function unwrapValue(value) {
  if (value.length >= 2 && value.startsWith("\"") && value.endsWith("\"")) {
    return value.slice(1, -1).replace(/\\n/g, "\n").replace(/\\"/g, "\"");
  }

  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1);
  }

  return value;
}

module.exports = {
  loadEnv,
  parseEnv,
};
