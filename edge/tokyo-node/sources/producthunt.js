const { fetchJson } = require("../lib/http");
const { createCard } = require("../lib/card");

async function collectProductHunt(options = {}) {
  const token = process.env.PRODUCT_HUNT_TOKEN || "";
  if (!token) return { cards: [] };

  const limit = Math.min(Math.max(Number(options.limit || 20), 5), 30);
  const query = `
    query TokyoHotRadar($first: Int!) {
      posts(first: $first, postedAfter: "${new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()}") {
        edges {
          node {
            id
            name
            tagline
            votesCount
            commentsCount
            createdAt
            url
            topics { edges { node { name } } }
          }
        }
      }
    }
  `;

  const payload = await fetchJson("https://api.producthunt.com/v2/api/graphql", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      query,
      variables: { first: limit * 2 },
    }),
  });

  const edges = payload?.data?.posts?.edges || [];
  const posts = edges.map((edge) => edge?.node).filter(Boolean).filter(isAiPost).slice(0, limit);

  const cards = posts.map((post, index) => {
    const votes = Number(post.votesCount || 0);
    const comments = Number(post.commentsCount || 0);
    const rank = index + 1;
    const hotScore = Math.min(100, 40 + votes * 0.6 + comments * 0.4 + Math.max(0, 12 - rank));
    const topics = (post.topics?.edges || []).map((edge) => edge?.node?.name).filter(Boolean);

    return createCard({
      id: `producthunt:${post.id}`,
      type: "article",
      source: "producthunt",
      title: post.name,
      summary: post.tagline || "Product Hunt AI 产品热度上升。",
      url: post.url,
      published_at: post.createdAt,
      rank,
      hot_score: hotScore,
      metrics: {
        likes: votes,
        comments,
      },
      tags: ["AI", "Product Hunt", ...topics.slice(0, 4)],
      detail: {
        what: post.tagline || post.name,
        why_hot: `Product Hunt 排名第 ${rank}，投票 ${votes}，评论 ${comments}。`,
      },
      raw: {
        language: "en",
      },
    });
  });

  return { cards };
}

function isAiPost(post) {
  const topics = (post?.topics?.edges || []).map((edge) => String(edge?.node?.name || "").toLowerCase());
  const text = `${post?.name || ""} ${post?.tagline || ""} ${topics.join(" ")}`.toLowerCase();
  return ["ai", "artificial intelligence", "llm", "agent", "model"].some((keyword) => text.includes(keyword));
}

module.exports = {
  collectProductHunt,
};
