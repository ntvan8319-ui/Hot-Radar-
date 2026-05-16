# hot-radar 部署说明（国内主服务 + 东京采集节点）

## 1. 目标

- 国内云端：面向用户访问（前端 + 主后端）
- 东京云端：采集海外热点并推送到国内后端

## 2. 国内云端部署

### 2.1 准备

```bash
git clone https://github.com/ntvan8319-ui/hot-radar.git
cd hot-radar
npm install
```

### 2.2 配置 `.env`

复制根目录 `.env.example` 为 `.env`，至少配置：

```env
BACKEND_PORT=8000
INGEST_TOKEN=your_ingest_token
AUTO_COLLECT_ENABLED=true
AUTO_COLLECT_INTERVAL_MINUTES=15
```

AI 可选：

```env
AI_MODEL=mimo-v2.5-pro
AI_API_BASE_URL=https://token-plan-cn.xiaomimimo.com/v1
AI_API_KEY=your_key
```

### 2.3 启动

```bash
npm run dev
```

生产环境建议用 `pm2` 或 `systemd` 守护。

## 3. 东京云端部署

### 3.1 准备

```bash
git clone https://github.com/ntvan8319-ui/hot-radar.git
cd hot-radar
```

### 3.2 配置 `edge/tokyo-node/.env`

参考 `edge/tokyo-node/.env.example`：

```env
DOMESTIC_API_BASE_URL=http://domestic-host:8000
INGEST_TOKEN=your_ingest_token
TOKYO_SOURCES=hacker-news,github,huggingface,openai-news,anthropic-news,google-ai-news,openalex,semantic-scholar
TOKYO_SOURCE_LIMIT=12
```

可选 token：

```env
GITHUB_TOKEN=
PRODUCT_HUNT_TOKEN=
SEMANTIC_SCHOLAR_API_KEY=
```

### 3.3 手动执行

```bash
node edge/tokyo-node/collect-and-push.js --limit 12
```

### 3.4 定时执行（建议）

每 15~30 分钟跑一次，例如 `crontab`：

```cron
*/20 * * * * /usr/bin/node /path/to/hot-radar/edge/tokyo-node/collect-and-push.js --limit 12 >> /path/to/logs/tokyo-node.log 2>&1
```

## 4. 前端连接

前端只连国内后端：

```env
VITE_API_BASE_URL=http://domestic-host:8000
```

## 5. 验收清单

1. 国内后端 `GET /health` 正常  
2. 国内后端 `GET /api/home` 有数据  
3. 东京节点执行后，国内后端数据出现 `AI/GitHub 开源` 等海外来源  
4. 无 AI Key 时主流程仍可用（AI面板降级）  
5. 有 AI Key 时右侧分析内容可生成

## 6. 安全与协作

- 不提交 `.env`、Key、Token
- 仅提交 `.env.example`
- 变更先本地验证再推送
- 记录同步到 `docs/collaboration-log.md`

