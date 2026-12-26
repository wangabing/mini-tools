# 小站工具

日常小事，轻松搞定。

小站工具是面向中文用户的本地优先高频工具站。核心价值是打开即用、无需登录、数据留在设备内、常用任务完成得快。站点覆盖开发运维、图片、PDF、文本、教育、图表、随机选择和日常工具。工具数量和构建路由由 [站点清单](doc/site-inventory.md) 记录。

首页可查看最近打开的 6 个工具和收藏。当前浏览器会记住 JSON 缩进和图片压缩质量，可在隐私说明页清除这些记录。

文件和文本在浏览器内处理。M3U8 播放器提供站内示例，播放自填地址时浏览器会连接对应的流源。

`/learn/` 提供古诗词查询和唐代大事查询。首批收录 32 首唐诗和 24 条历史事件，支持在浏览器内检索并查看出处。

## 本地运行

需要 Node.js 20.19 或更高版本。

```bash
npm ci
npm run dev
```

默认地址为 <http://localhost:3000>。

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run verify
```

浏览器冒烟测试需要先安装 Chromium。CI 会自动安装并执行 `npm run test:browser`，本地需要复现时运行 `npx playwright install chromium` 后再执行该命令。

生产构建输出到 `out/`，可用普通静态文件服务器预览。部署流程和自定义域名配置见 [部署与运维](doc/deployment.md)。

## 维护入口

| 需要了解 | 从这里开始 |
| --- | --- |
| 哪些功能已验证，和参考站有哪些差异 | [实现与验收基线](doc/betool-reference.md) |
| 线上兼容性与 PDF 下载实测 | [线上兼容性验收](doc/online-compatibility.md) |
| 国内外工具站有哪些可借鉴的设计 | [工具站对比](doc/tool-site-comparison.md) |
| JSON 工具调研与改造依据 | [JSON 工具研究](doc/research-json-tool.md) |
| 下一轮做什么，怎么验收 | [迭代清单](doc/betool-roadmap.md) |
| 如何验证工具、浏览器和设备 | [验证矩阵](doc/verification-matrix.md) |
| 设备实测记录 | [设备验收表](doc/device-review.md) |
| 学习内容逐条复核 | [来源台账](doc/learning-review.md) |
| 学习内容如何校对和发布 | [学习内容编辑规范](doc/learning-editorial.md) |
| 产品定位、架构和任务拆解 | [实施路线与架构](doc/implementation-plan.md) |
| 关键结论、进度和下一步 | [项目决策记录](doc/decision-log.md) |
| 未来 8 周执行计划 | [近期工作计划](doc/near-term-plan.md) |
| 每次重启后的当前任务和验收证据 | [八周执行台账](doc/execution-plan.md) |
| 发布前结论、提交和待验事项 | [发布前复盘](doc/release-review.md) |
| 退出前的交接记录 | [handoff.md](handoff.md) |
| 8 个重点工具的统一验收合同 | [高频工具统一契约](doc/priority-tool-contract.md) |
| 新增或调整工具 | [目录数据](src/data/betool.ts)、[工具路由](app/(betool-tools)/)、[工具组件](components/betool/) |
| 修改站名、口号或标志 | [品牌配置](src/config/brand.ts)、[站点图标](app/icon.png) |
| 发布、检查域名或回滚 | [部署与运维](doc/deployment.md) |
