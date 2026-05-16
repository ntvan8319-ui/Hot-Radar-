const DEFAULT_TIMEOUT_MS = 20_000;

async function fetchJson(url, options = {}) {
  const text = await fetchText(url, options);
  try {
    return JSON.parse(text);
  } catch {
    const error = new Error(`Invalid JSON response: ${url}`);
    error.responseText = text.slice(0, 300);
    throw error;
  }
}

async function fetchText(url, options = {}) {
  const timeoutMs = Number(options.timeoutMs || DEFAULT_TIMEOUT_MS);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const requestOptions = {
    method: options.method || "GET",
    headers: options.headers || {},
    body: options.body,
    signal: controller.signal,
  };

  try {
    const response = await fetch(url, requestOptions);
    const text = await response.text();
    if (!response.ok) {
      const error = new Error(`HTTP ${response.status} for ${url}`);
      error.status = response.status;
      error.responseText = text.slice(0, 500);
      throw error;
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = {
  fetchJson,
  fetchText,
};
