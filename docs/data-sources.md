# 数据源草案

## 第一版候选来源

| 板块 | 来源 | 第一版目标 |
|---|---|---|
| 财经 | 新浪财经、东方财富、同花顺 | 新闻、快讯、热股、行情、热榜 |
| 科技 | 36氪、虎嗅、少数派 | 热门文章、快讯、科技讨论 |
| 社会 | 微博热搜、知乎热榜 | 热搜信号、问答解释内容 |
| 娱乐 | 豆瓣、B 站热门 | 影视条目、视频内容、播放互动 |
| AI | GitHub、Hugging Face、Hacker News、arXiv、官方博客 | 项目、模型、讨论、论文、官方发布 |

## 已确认的映射

| 来源 | 可获取信息 | 建议类型 |
|---|---|---|
| 新浪财经文章/热榜 | 标题、摘要、来源、时间、链接、榜单字段 | `article` |
| 东方财富新闻 | 标题、摘要、来源、时间、链接 | `article` |
| 东方财富 724 快讯 | 快讯标题、正文、关联股票、分享/评论 | `brief` |
| 同花顺热股榜 | 股票名、热度、排名、涨跌幅、概念标签 | `topic` |
| 36氪热榜 | 标题、作者、阅读、收藏、评论、点赞 | `article` |
| 36氪快讯 | 快讯标题、正文、发布时间 | `brief` |
| 虎嗅 RSS | 标题、链接、摘要、发布时间、正文片段 | `article` |
| 虎嗅 moment | 短讯、点赞、是否热门、发布时间 | `brief` 或 `topic` |
| 少数派热门文章 | 标题、摘要、封面、点赞、评论 | `article` |
| 微博热搜 | 热搜词、热度、排名、标签、搜索链接 | `topic` |
| 知乎热榜 | 问题标题、摘要、热度、回答数、关注数 | `qa` |
| 豆瓣热门电影/剧集 | 标题、简介、封面、评分、导演演员 | `media` |
| B 站热门/排行 | 标题、UP 主、播放、弹幕、评论、点赞、分享 | `media` |
| GitHub Search | repo、简介、stars、forks、更新时间 | `repo` |
| Hugging Face Hub | 模型名、downloads、likes、任务标签 | `model` |
| Hacker News | 标题、points、comments、链接 | `discussion` |
| arXiv | 论文标题、作者、摘要、分类、链接 | `paper` |

## AI 板块架构

AI 板块不建议让国内服务器直接抓外网信息。推荐：

```text
外网 AI 数据源
  -> 东京服务器定时采集、清洗、去重、计算 hot_score
  -> POST 推送统一 Card JSON
  -> 国内服务器存库/保存静态 JSON
  -> 前端展示
```

第一版优先接 GitHub、Hugging Face、Hacker News，再补 arXiv 和官方博客/RSS。

## 当前已落地的采集器

| adapter id | 来源 | 板块 | 类型 | 说明 |
|---|---|---|---|---|
| `weibo-hot-search` | 微博热搜 | 社会 | `topic` | 榜单信号，不是文章；详情页应作为主题信号解释，再关联其他内容。 |
| `bilibili-popular` | B站热门 | 娱乐 | `media` | 视频热度内容，指标包括播放、点赞、评论、分享等。 |

采集器运行命令：

```bash
npm run collect -- --dry-run --limit=10
```

后续新增财经、科技源时，优先照 `backend/lib/collectors` 的 adapter 结构扩展：抓取原始数据 -> 映射成统一 Card -> 由后端合并保存。

## NewsNow 快速接入源

为了今天能尽快上台演示，后端已接入 `newsnow-hotlists`。它不是原始平台官方 API，而是公开热榜聚合代理，适合做第一版“能跑起来”的多平台热点补充。

| NewsNow id | 来源 | 默认板块 | 默认类型 | 备注 |
|---|---|---|---|---|
| `baidu` | 百度热搜 | `society` | `topic` | 泛社会热榜，后端会按关键词纠偏到 AI/财经/科技/娱乐 |
| `toutiao` | 今日头条 | `society` | `topic` | 泛内容热榜 |
| `weibo` | 微博 | `society` | `topic` | 热搜信号 |
| `zhihu` | 知乎 | `society` | `qa` | 问答/讨论型热点 |
| `thepaper` | 澎湃新闻 | `society` | `article` | 新闻文章 |
| `ifeng` | 凤凰网 | `society` | `article` | 新闻文章 |
| `tieba` | 贴吧 | `society` | `topic` | 社区话题信号 |
| `douyin` | 抖音 | `entertainment` | `media` | 短视频/娱乐热点偏多 |
| `bilibili-hot-search` | B站热搜 | `entertainment` | `topic` | 站内热搜信号 |
| `cls-hot` | 财联社热门 | `finance` | `brief` | 财经快讯/市场热点 |
| `wallstreetcn-hot` | 华尔街见闻 | `finance` | `article` | 财经文章/市场解读 |

分类策略：

- 先用来源默认分类保证数据能稳定落到一个板块。
- 再用标题关键词纠偏：DeepSeek/OpenAI/大模型等归 `ai`；A股/央行/财报等归 `finance`；芯片/手机/软件等归 `tech`；电影/综艺/明星/游戏等归 `entertainment`。
- NewsNow 榜单项不一定是文章。非文章项仍按“信号”处理，进入统一详情页，由 `detail` 解释排名、来源和相关风险。

演示建议优先跑：

```bash
npm run collect -- --source=newsnow-hotlists --newsnow-sources=baidu,weibo,zhihu,cls-hot,wallstreetcn-hot,bilibili-hot-search,douyin --dry-run --limit=5
```
