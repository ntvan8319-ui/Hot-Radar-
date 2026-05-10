# 前端交接说明

这份文档给前端同学和前端 Codex 使用。目标是今晚先把页面做成“接口数据驱动”，不要先做假死页面。

## 当前项目状态

后端已经完成第一版：

- 能启动本地 API 服务。
- 能读取 mock Card 数据。
- 能采集微博热搜和 B站热门。
- 能把不同来源统一成 `Card`。
- 能输出首页、列表、详情、搜索、固定摘要接口。
- 已预留 AI 总结 prompt，但真实模型调用还没接。

前端还没正式实现。请在 `frontend/` 目录里创建前端项目。

## 推荐技术栈

建议使用：

```text
React + Vite + JavaScript
```

在仓库根目录执行：

```bash
cd frontend
npm create vite@latest . -- --template react
npm install
npm run dev
```

如果提示当前目录不为空，是因为已有 `README.md`。可以覆盖或保留后再整理。

## 本地联调方式

先启动后端：

```bash
npm run dev
```

后端默认地址：

```text
http://localhost:8000
```

前端建议配置：

```text
VITE_API_BASE_URL=http://localhost:8000
```

不要把后端地址散落写在多个组件里。建议封装一个 API client，例如：

```text
frontend/src/api/client.js
```

## 主要接口

首页：

```text
GET /api/home
```

返回重点字段：

```text
metrics
top_cards
category_rankings
source_distribution
trend
```

今日热卡：

```text
GET /api/cards/today
GET /api/cards/today?category=society
GET /api/cards/today?source=weibo
GET /api/cards/today?limit=10
```

卡片详情：

```text
GET /api/cards/:id
```

注意 `id` 需要 URL encode：

```js
fetch(`${API_BASE}/api/cards/${encodeURIComponent(card.id)}`);
```

搜索：

```text
GET /api/search?q=关键词
```

固定摘要/日报：

```text
GET /api/digest
GET /api/digest?category=ai&limit=10
```

采集源列表：

```text
GET /api/sources
```

## 不要在前端调用

这些是管理员/后端接口，不要放进普通用户页面：

```text
POST /api/collect
POST /api/ingest/cards
```

也不要把这些放到前端：

```text
API Key
AI Key
INGEST_TOKEN
Cookie
密码
```

## Card 字段

每条热点尽量都按这个结构展示：

```json
{
  "id": "weibo:xxx",
  "type": "topic",
  "category": "society",
  "source": "weibo",
  "title": "标题",
  "summary": "摘要",
  "url": "原始链接",
  "published_at": "发布时间",
  "rank": 1,
  "hot_score": 92.4,
  "metrics": {},
  "tags": [],
  "detail": {}
}
```

前端默认按 `hot_score` 从高到低展示。不要在前端重新计算跨平台热度。

`metrics` 里字段可能是 `null`，不要因此报错。

## 标签映射

`type` 映射：

| type | 展示 |
|---|---|
| `article` | 文章 |
| `brief` | 快讯 |
| `topic` | 主题 |
| `qa` | 问答 |
| `media` | 视频/媒体 |
| `paper` | 论文 |
| `repo` | 开源项目 |
| `model` | AI 模型 |
| `discussion` | 讨论 |

`category` 映射：

| category | 展示 |
|---|---|
| `finance` | 财经 |
| `tech` | 科技 |
| `society` | 社会 |
| `entertainment` | 娱乐 |
| `ai` | AI |

## 今晚建议优先做

1. 基础布局：左侧导航、顶部搜索、主内容、右侧 AI 面板。
2. 首页接 `GET /api/home`。
3. 今日热卡接 `top_cards` 或 `GET /api/cards/today`。
4. 卡片点击后接 `GET /api/cards/:id`。
5. 搜索框接 `GET /api/search?q=关键词`。
6. 详情页右侧先展示 `card.detail` 或搜索接口里的 `ai_summary`。
7. `ai_prompt` 暂时可以不展示，它是后端后面接真实 AI 模型用的。

## 搜索框定位

搜索框是“热点搜索”，不是聊天框。

按钮建议写：

```text
搜索
```

不要写：

```text
发送
```

搜索后展示搜索结果卡片和 AI 摘要区，AI 摘要只解释当前搜索结果。

## 分支建议

不要直接在 `main` 上做前端。建议：

```bash
git checkout -b frontend-ui
```

完成一个阶段后推分支：

```bash
git push origin frontend-ui
```

再开 Pull Request 合并。
