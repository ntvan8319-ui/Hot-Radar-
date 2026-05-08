# backend

后端第一阶段目标：

1. 采集各来源 raw 数据。
2. 清洗为统一 `Card`。
3. 计算 `hot_score`。
4. 生成 `shared/examples/cards_today.json` 或提供 `GET /api/cards/today`。

后续接口顺序：

```text
GET /api/cards/today
GET /api/home
GET /api/cards/:id
GET /api/search?q=关键词
```

