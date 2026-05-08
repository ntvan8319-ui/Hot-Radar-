# frontend

前端先读取 `../shared/examples/cards_today.json` 做 mock 数据渲染。

建议第一阶段目标：

- 根据 `Card.type` 渲染不同标签。
- 根据 `hot_score` 展示今日热卡。
- 点击卡片切换详情和右侧 AI 总结。
- 搜索框先做本地过滤，后续再接 `/api/search`。

