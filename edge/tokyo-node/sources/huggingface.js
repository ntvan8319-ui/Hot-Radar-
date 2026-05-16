const { fetchJson } = require("../lib/http");
const { createCard } = require("../lib/card");

async function collectHuggingFace(options = {}) {
  const limit = Number(options.limit || 20);
  const perSource = Math.min(Math.max(limit, 10), 50);

  const [trending, topDownloads] = await Promise.all([
    fetchJson(`https://huggingface.co/api/models?sort=lastModified&direction=-1&limit=${perSource}&filter=text-generation`),
    fetchJson(`https://huggingface.co/api/models?sort=downloads&direction=-1&limit=${perSource}&filter=text-generation`),
  ]);

  const merged = dedupeById([...(Array.isArray(trending) ? trending : []), ...(Array.isArray(topDownloads) ? topDownloads : [])]);
  const cards = merged.slice(0, limit).map((model, index) => {
    const downloads = Number(model.downloads || 0);
    const likes = Number(model.likes || 0);
    const rank = index + 1;
    const hotScore = Math.min(100, 38 + downloads * 0.0005 + likes * 0.2 + Math.max(0, 15 - rank));

    return createCard({
      id: `huggingface:${model.id}`,
      type: "model",
      source: "huggingface",
      title: model.id,
      summary: `${model.pipeline_tag || "AI model"}，Downloads ${downloads.toLocaleString("en-US")}，Likes ${likes}。`,
      url: `https://huggingface.co/${model.id}`,
      published_at: model.lastModified || new Date().toISOString(),
      rank,
      hot_score: hotScore,
      metrics: {
        views: downloads,
        likes,
      },
      tags: ["AI", "Hugging Face", model.pipeline_tag || "model"],
      detail: {
        what: `${model.id} 模型热度上升。`,
        why_hot: `Hugging Face 排名第 ${rank}，下载量和点赞较高。`,
      },
      raw: {
        language: "en",
        pipeline_tag: model.pipeline_tag || null,
      },
    });
  });

  return { cards };
}

function dedupeById(items) {
  const map = new Map();
  for (const item of items) {
    if (!item || !item.id) continue;
    const current = map.get(item.id);
    if (!current) {
      map.set(item.id, item);
      continue;
    }
    const currentDownloads = Number(current.downloads || 0);
    const nextDownloads = Number(item.downloads || 0);
    if (nextDownloads > currentDownloads) map.set(item.id, item);
  }
  return [...map.values()];
}

module.exports = {
  collectHuggingFace,
};
