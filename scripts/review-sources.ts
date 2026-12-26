import { readFile } from "node:fs/promises";
import { TANG_EVENTS, chapterLink } from "../src/data/tang-history";
import { TANG_POEMS, POETRY_SOURCE } from "../src/data/tang-poetry";

const rows = [
  ...TANG_POEMS.map((poem) =>
    `| ${poem.slug} | ${poem.author}《${poem.title}》 | ${poem.originalAuthor}《${poem.originalTitle}》 |`),
  ...TANG_EVENTS.map((event) =>
    `| ${event.id} | ${event.year} 年 ${event.title} | [卷 ${event.chapter}](${chapterLink(event.chapter)}) |`),
];

if (process.argv.includes("--check")) {
  const ledger = await readFile(new URL("../doc/learning-review.md", import.meta.url), "utf8");
  const entries = ledger.split("\n").filter((line) => /^\| [a-z0-9-]+ \|/.test(line) && !line.startsWith("| ---"));
  if (!ledger.includes(POETRY_SOURCE.url) || entries.length !== rows.length) {
    throw new Error("学习来源台账的底本或条目数量与数据不一致");
  }
  for (const row of rows) {
    const matches = entries.filter((entry) => entry.startsWith(row));
    if (matches.length !== 1) throw new Error(`来源记录缺失或重复 ${row}`);
  }
  console.log(`来源台账已匹配 ${rows.length} 条，人工校对与复核仍需另行确认`);
} else {
  // Print candidate rows only. Never overwrite manual review notes or signatures.
  for (const row of rows) console.log(row + " 待签 | 待签 | 待核对 |");
}
