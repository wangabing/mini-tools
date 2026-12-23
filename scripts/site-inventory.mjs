import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "..");
const output = path.join(projectRoot, "doc/site-inventory.md");

async function read(relativePath) {
  return readFile(path.join(projectRoot, relativePath), "utf8");
}

function countMatches(source, pattern) {
  return source.match(pattern)?.length ?? 0;
}

const betool = await read("src/data/betool.ts");
const learningTools = await read("src/data/learning-tools.ts");
const poetry = await read("src/data/tang-poetry.ts");
const history = await read("src/data/tang-history.ts");
const hrefs = [...betool.matchAll(/href:\s*"([^"]+)"/g)].map((match) => match[1]);
const paths = new Set(hrefs.map((href) => href.split("?")[0]));
const unitPresets = hrefs.filter((href) => href.startsWith("/unit/?active=")).length;
const poemCount = countMatches(poetry, /\n\s+slug:\s*"/g);
const historyCount = countMatches(history, /\n\s+year:\s*\d{3,4}/g);
const learningToolCount = countMatches(learningTools, /\n\s+title:\s*"/g);

const document = `# 站点清单

本文件由 scripts/site-inventory.mjs 根据源码数据生成。运行 npm run check:inventory 可以检查它是否需要更新。

| 项目 | 数量 |
| --- | ---: |
| 工具目录入口 | ${hrefs.length} |
| 唯一工具路径 | ${paths.size} |
| 单位换算预设 | ${unitPresets} |
| 学习入口 | ${learningToolCount} |
| 唐诗详情 | ${poemCount} |
| 唐代事件 | ${historyCount} |

## 当前定位

小站工具面向中文用户，采用本地优先的静态站点架构。用户打开页面即可使用工具，不需要登录，输入文件和结果留在当前设备，首页优先呈现高频小任务。

## 数据来源

- 工具目录来自 src/data/betool.ts
- 学习入口来自 src/data/learning-tools.ts
- 唐诗来自 src/data/tang-poetry.ts
- 唐代事件来自 src/data/tang-history.ts
`;

if (process.argv.includes("--check")) {
  let current = "";
  try {
    current = await readFile(output, "utf8");
  } catch {
    console.error(`Missing generated inventory: ${path.relative(projectRoot, output)}`);
    process.exitCode = 1;
  }
  if (current && current !== document) {
    console.error(`Out-of-date generated inventory: ${path.relative(projectRoot, output)}`);
    process.exitCode = 1;
  }
} else {
  await writeFile(output, document);
  console.log(`Wrote ${path.relative(projectRoot, output)}`);
}

console.log(`${hrefs.length} entries, ${paths.size} paths, ${poemCount} poems, ${historyCount} historical events`);
