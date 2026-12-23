import { access, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const poetryFile = path.join(projectRoot, "src/data/tang-poetry.ts");
const historyFile = path.join(projectRoot, "src/data/tang-history.ts");
const licenseFile = path.join(projectRoot, "public/licenses/chinese-poetry.txt");

const poetry = await readFile(poetryFile, "utf8");
const history = await readFile(historyFile, "utf8");
const problems = [];
const count = (source, pattern) => source.match(pattern)?.length ?? 0;

if (count(poetry, /\n\s+slug:\s*"/g) !== 32) problems.push("唐诗条目数量应为 32");
if (count(history, /\n\s+year:\s*\d{3,4}/g) !== 24) problems.push("唐代事件数量应为 24");
if (!poetry.includes("寄书长不达")) problems.push("《月夜忆舍弟》应包含“寄书长不达”通行文本");
if (poetry.includes("寄书长不避")) problems.push("发现《月夜忆舍弟》的错误文本“寄书长不避”");
if (!poetry.includes("POETRY_SOURCE") || !poetry.includes("b8594f81a89752241442f2ce267d6f66f96704ee")) {
  problems.push("唐诗数据必须保留固定版本来源");
}
if (!history.includes("189d18780e98894276ed686d538da6e36691175c")) {
  problems.push("唐代历史数据必须保留固定版本来源");
}
try {
  await access(licenseFile);
} catch {
  problems.push("缺少 chinese-poetry 许可证文件");
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("Learning content counts, source pins, license, and known editorial checks passed");
