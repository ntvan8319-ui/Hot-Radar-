const assert = require("node:assert/strict");
const test = require("node:test");

const {
  buildChatCompletionUrl,
  clearAiSummaryCache,
  generateAiSummary,
  getAiConfig,
  parseJsonObject,
} = require("./lib/ai");

const prompt = {
  mode: "hotspot_detail",
  system: "You are a test assistant.",
  user: "Summarize the card.",
  expected_output_schema: {
    what: "string",
    why_hot: "string",
    main_points: ["string"],
    risk: "string",
    opportunity: "string",
  },
};

test("AI config reads OpenAI-compatible env values", () => {
  const config = getAiConfig({
    AI_PROVIDER: "openai-compatible",
    AI_MODEL: "MiMo-V2.5-Pro",
    AI_API_KEY: "test-key",
    AI_API_BASE_URL: "https://token-plan-cn.xiaomimimo.com/v1",
  });

  assert.equal(config.enabled, true);
  assert.equal(config.model, "MiMo-V2.5-Pro");
  assert.equal(config.baseUrl, "https://token-plan-cn.xiaomimimo.com/v1");
});

test("AI summary generation calls chat completions and normalizes JSON", async () => {
  clearAiSummaryCache();

  const calls = [];
  const result = await generateAiSummary(prompt, {
    cacheKey: "ai-test-detail",
    env: {
      AI_PROVIDER: "openai-compatible",
      AI_MODEL: "MiMo-V2.5-Pro",
      AI_API_KEY: "test-key",
      AI_API_BASE_URL: "https://token-plan-cn.xiaomimimo.com/v1",
    },
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  what: "模型生成的热点解释",
                  why_hot: "排名靠前，平台热度高。",
                  main_points: ["观察一", "观察二"],
                  risk: "需要交叉验证来源。",
                  opportunity: "适合进入今日热卡。",
                  recommended_card_ids: ["card-1"],
                  confidence: "medium",
                }),
              },
            },
          ],
        }),
      };
    },
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://token-plan-cn.xiaomimimo.com/v1/chat/completions");
  assert.equal(calls[0].options.method, "POST");
  assert.equal(calls[0].options.headers.authorization, "Bearer test-key");
  assert.equal(result.meta.status, "ok");
  assert.equal(result.summary.what, "模型生成的热点解释");
  assert.deepEqual(result.summary.main_points, ["观察一", "观察二"]);
  assert.equal(result.summary.opportunity, "适合进入今日热卡。");
});

test("AI summary generation stays disabled without key or model", async () => {
  const result = await generateAiSummary(prompt, {
    env: {
      AI_PROVIDER: "openai-compatible",
      AI_MODEL: "MiMo-V2.5-Pro",
      AI_API_BASE_URL: "https://token-plan-cn.xiaomimimo.com/v1",
    },
    fetchImpl: async () => {
      throw new Error("fetch should not be called");
    },
  });

  assert.equal(result.summary, null);
  assert.equal(result.meta.status, "disabled");
});

test("AI parser accepts fenced JSON", () => {
  const parsed = parseJsonObject('```json\n{"what":"ok"}\n```');
  assert.equal(parsed.what, "ok");
});

test("chat completion URL is built once", () => {
  assert.equal(buildChatCompletionUrl("https://example.com/v1"), "https://example.com/v1/chat/completions");
  assert.equal(
    buildChatCompletionUrl("https://example.com/v1/chat/completions"),
    "https://example.com/v1/chat/completions",
  );
});
