import { BETOOL_CATEGORIES, BETOOL_TOOLS } from "./betool";
import { LEARNING_TOOLS } from "./learning-tools";

const aliasesBySlug: Record<string, string[]> = {
  mergepdf: ["PDF合并", "合并文件", "拼接PDF", "pdf merge"],
  splitpdf: ["PDF拆分", "分割PDF", "pdf split"],
  compresspdf: ["PDF压缩", "缩小PDF", "pdf compress"],
  managepdf: ["PDF整理", "PDF提取页面", "PDF排序"],
  pdftoimage: ["PDF转JPG", "PDF转PNG"],
  imagetopdf: ["JPG转PDF", "PNG转PDF"],
  json: ["JSON美化", "JSON格式化", "JSON校验", "JSON编辑器", "JSON排序", "JSON压缩", "json format"],
  imagecompress: ["压缩图片", "图片瘦身", "image compress"],
  urlencode: ["网址编码", "URL解码"],
  timetran: ["Unix时间", "Unix timestamp"],
  wordCount: ["字数", "字符数", "word count"],
};

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase();
}

function compact(value: string) {
  return normalize(value).replace(/[\s\p{P}\p{S}]+/gu, "");
}

const categories = new Map(BETOOL_CATEGORIES.map(({ id, name }) => [id, name]));
const entries = [
  ...BETOOL_TOOLS.map((tool) => ({
    ...tool,
    aliases: aliasesBySlug[tool.slug] ?? [],
    category: categories.get(tool.category) ?? "",
  })),
  ...LEARNING_TOOLS.map((tool) => ({ ...tool, slug: "", category: "学习查询" })),
];

const searchable = entries.map((tool) => ({
  tool,
  title: compact(tool.title),
  aliases: tool.aliases.map(compact),
  fields: [tool.title, tool.description, tool.category, tool.slug, ...tool.aliases].map(compact),
}));

export function searchTools(query: string) {
  const tokens = normalize(query).trim().split(/\s+/).map(compact).filter(Boolean);
  if (!query.trim()) return entries;
  if (!tokens.length) return [];
  const joined = tokens.join("");

  return searchable
    .filter(({ fields }) => tokens.every((token) => fields.some((field) => field.includes(token))))
    .map(({ tool, title, aliases }) => {
      const score = title === joined ? 4
        : aliases.includes(joined) ? 3
        : title.includes(joined) ? 2
        : aliases.some((alias) => alias.includes(joined)) ? 1 : 0;
      return { tool, score };
    })
    .sort((first, second) => second.score - first.score)
    .map(({ tool }) => tool);
}
