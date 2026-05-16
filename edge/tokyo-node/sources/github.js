const { fetchJson } = require("../lib/http");
const { createCard } = require("../lib/card");

async function collectGitHub(options = {}) {
  const limit = Number(options.limit || 20);
  const token = process.env.GITHUB_TOKEN || "";
  const fromDate = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const query = encodeURIComponent(`(ai OR llm OR agent) pushed:>=${fromDate} stars:>=20`);
  const perPage = Math.min(Math.max(limit, 10), 50);
  const url = `https://api.github.com/search/repositories?q=${query}&sort=stars&order=desc&per_page=${perPage}`;

  const headers = {
    accept: "application/vnd.github+json",
    "user-agent": "hot-radar-tokyo-node",
  };
  if (token) headers.authorization = `Bearer ${token}`;

  const payload = await fetchJson(url, { headers });
  const items = Array.isArray(payload.items) ? payload.items : [];

  const cards = items.slice(0, limit).map((repo, index) => {
    const stars = Number(repo.stargazers_count || 0);
    const forks = Number(repo.forks_count || 0);
    const watchers = Number(repo.watchers_count || 0);
    const rank = index + 1;
    const hotScore = Math.min(100, 40 + stars * 0.02 + forks * 0.06 + watchers * 0.02 + Math.max(0, 12 - rank));

    return createCard({
      id: `github:${repo.id}`,
      type: "repo",
      source: "github",
      title: repo.full_name,
      summary: repo.description || "GitHub AI 项目热度上升。",
      url: repo.html_url,
      published_at: repo.updated_at || repo.pushed_at || new Date().toISOString(),
      rank,
      hot_score: hotScore,
      metrics: {
        stars,
        forks,
        views: watchers,
      },
      tags: ["AI", "GitHub", "repo"],
      detail: {
        what: repo.description || repo.full_name,
        why_hot: `GitHub 排名第 ${rank}，Star ${stars}，Fork ${forks}。`,
      },
      raw: {
        language: "en",
        github_id: repo.id,
        default_branch: repo.default_branch,
      },
    });
  });

  return { cards };
}

module.exports = {
  collectGitHub,
};
