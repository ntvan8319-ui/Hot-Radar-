# hot-radar 热雷达

`hot-radar` 是一个舆情热点分析原型项目。  
核心目标：多源采集 -> 统一成 `Card` -> 后端排序 -> 前端展示 -> AI增强解读。

## 1. 双云架构（当前方案）

- 国内云端（主服务）
  - 承载前端页面和主后端 API
  - 负责国内热点采集、统一排序、搜索、详情
  - 负责 AI 总结/翻译（可选）
- 海外云端（东京节点）
  - 只负责采集海外 AI/开源热点
  - 清洗成标准 `Card` 后推送到国内后端 `POST /api/ingest/cards`

数据流：

1. 国内后端采集国内源  
2. 东京节点采集海外源并推送到国内后端  
3. 前端只访问国内后端 API

## 2. AI 有/无模式

AI 是增强层，不是运行前提。

| 功能 | 无 AI Key | 有 AI Key |
| --- | --- | --- |
| 采集、排序、榜单、分类、搜索、详情 | 可用 | 可用 |
| 右侧 AI 分析面板 | 降级为规则文案/占位文案 | 生成真实分析 |
| 翻译/高级总结（如已启用） | 不可用或降级 | 可用 |

结论：不填 AI Key 也能正常演示主流程。

## 3. 目录结构

```text
hot-radar/
├─ README.md
├─ .env.example
├─ docs/
│  ├─ api.md
│  ├─ data-sources.md
│  ├─ frontend-handoff.md
│  ├─ collaboration-log.md
│  └─ deployment.md
├─ shared/
│  └─ examples/
├─ backend/
├─ frontend/
└─ edge/
   └─ tokyo-node/
```

## 4. 本地运行

### 4.1 启动后端（国内主后端）

```bash
npm install
npm run dev
```

默认地址：`http://localhost:8000`

### 4.2 启动前端

```bash
cd frontend
npm install
npm run dev
```

### 4.3 手动采集

```bash
npm run collect -- --dry-run --limit=10
```

### 4.4 东京节点本地模拟采集并推送

```bash
node edge/tokyo-node/collect-and-push.js --dry-run --limit 8
node edge/tokyo-node/collect-and-push.js --limit 8
```

## 5. 环境变量

### 5.1 国内后端模板

见项目根目录：`.env.example`

关键项：

- `INGEST_TOKEN`：东京节点推送到国内后端的校验 token
- `AI_API_KEY` / `AI_MODEL` / `AI_API_BASE_URL`：AI增强功能（可留空）
- `AUTO_COLLECT_*`：后端自动采集调度

### 5.2 东京节点模板

见：`edge/tokyo-node/.env.example`

关键项：

- `DOMESTIC_API_BASE_URL`：国内后端地址（如 `http://your-domestic-host:8000`）
- `INGEST_TOKEN`：与国内后端一致
- `TOKYO_SOURCES`：海外源列表

## 6. 对外上架（GitHub）建议

1. 不提交任何真实 `.env`、Key、Token  
2. 仅提交 `.env.example`  
3. README 明确“无 AI 可运行、AI 为增强层”  
4. 协作文档统一更新到 `docs/collaboration-log.md`

### 快速推送命令

```bash
git add .
git commit -m "chore: prepare release docs and deployment guide"
git push origin main
```

## 7. 会不会影响你自己的使用？

只要做到环境隔离，就不会互相影响：

- 国内/海外服务器各自使用独立 `.env`
- `INGEST_TOKEN` 独立管理
- 前端固定只连国内后端
- 改动先本地验证再推送

## 8. 参考文档

- API 合同：`docs/api.md`
- 数据源说明：`docs/data-sources.md`
- 协作记录：`docs/collaboration-log.md`
- 部署说明：`docs/deployment.md`

