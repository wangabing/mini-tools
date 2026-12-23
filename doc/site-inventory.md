# 站点清单

本文件由 scripts/site-inventory.mjs 根据源码数据生成。运行 npm run check:inventory 可以检查它是否需要更新。

| 项目 | 数量 |
| --- | ---: |
| 工具目录入口 | 79 |
| 唯一工具路径 | 71 |
| 单位换算预设 | 8 |
| 学习入口 | 2 |
| 唐诗详情 | 32 |
| 唐代事件 | 24 |

## 当前定位

小站工具面向中文用户，采用本地优先的静态站点架构。用户打开页面即可使用工具，不需要登录，输入文件和结果留在当前设备，首页优先呈现高频小任务。

## 数据来源

- 工具目录来自 src/data/betool.ts
- 学习入口来自 src/data/learning-tools.ts
- 唐诗来自 src/data/tang-poetry.ts
- 唐代事件来自 src/data/tang-history.ts
