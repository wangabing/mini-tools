import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputRoot = path.join(projectRoot, "out");
const failures = [];

function stripBasePath(urlPath) {
  if (process.env.GITHUB_PAGES !== "true" || !process.env.NEXT_PUBLIC_SITE_URL) return urlPath;
  try {
    const prefix = new URL(process.env.NEXT_PUBLIC_SITE_URL).pathname.replace(/\/+$/, "");
    return prefix && urlPath.startsWith(`${prefix}/`) ? urlPath.slice(prefix.length) : urlPath;
  } catch {
    return urlPath;
  }
}

async function exists(relativePath) {
  try {
    await stat(path.join(projectRoot, relativePath));
    return true;
  } catch {
    return false;
  }
}

async function collectTextFiles(relativePath) {
  const absolutePath = path.join(projectRoot, relativePath);
  const entry = await stat(absolutePath);
  if (entry.isFile()) return [relativePath];
  const files = [];
  for (const child of await readdir(absolutePath, { withFileTypes: true })) {
    const childPath = path.join(relativePath, child.name);
    if (child.isDirectory()) files.push(...await collectTextFiles(childPath));
    else if (/\.(md|tsx?|css|json|ya?ml|mjs|txt)$/.test(child.name)) files.push(childPath);
  }
  return files;
}

const requiredFiles = [
  "components/betool/DirectoryShell.tsx",
  "components/betool/DirectorySidebar.tsx",
  "doc/verification-matrix.md",
  "doc/learning-editorial.md",
  "doc/decision-log.md",
  "doc/research-json-tool.md",
  "doc/near-term-plan.md",
  "doc/execution-plan.md",
  "doc/priority-tool-contract.md",
  "handoff.md",
  "playwright.config.ts",
  "tests/browser-smoke.spec.ts",
];
for (const file of requiredFiles) {
  if (!await exists(file)) failures.push(`缺少质量门禁要求的文件 ${file}`);
}

const scanRoots = ["app", "components", "src", "doc", "public", "openspec", "README.md"];
const oldProjectTerms = /利衡|电商利润计算器|ecommerce-profit-calculator|profit-calculator|_liheng/i;
for (const root of scanRoots) {
  if (!await exists(root)) continue;
  for (const file of await collectTextFiles(root)) {
    const contents = await readFile(path.join(projectRoot, file), "utf8");
    if (oldProjectTerms.test(contents)) failures.push(`发现已删除项目残留 ${file}`);
  }
}

const directorySource = await readFile(path.join(projectRoot, "components/betool/BeToolDirectory.tsx"), "utf8");
if (directorySource.includes('"use client"')) failures.push("目录内容不能回到客户端模块，首屏目录应保持服务端渲染");

const searchSource = await readFile(path.join(projectRoot, "components/betool/BeToolSearch.tsx"), "utf8");
if (!searchSource.includes('import("@/src/data/tool-search")')) {
  failures.push("搜索索引必须在首次聚焦或输入时动态加载");
}

async function checkFirstScreenScripts() {
  const html = await readFile(path.join(outputRoot, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map((match) => match[1]);
  let modernBytes = 0;
  let fallbackBytes = 0;
  for (const attributes of scripts) {
    const source = attributes.match(/\bsrc="([^"]*\/_next\/static\/chunks\/[^"?]+\.js)"/)?.[1];
    if (!source) continue;
    const file = path.join(outputRoot, stripBasePath(source).replace(/^\/+/, ""));
    const bytes = (await stat(file)).size;
    if (/\bnoModule(?:\s|=|$)/.test(attributes)) fallbackBytes += bytes;
    else modernBytes += bytes;
  }
  const modernLimit = 520 * 1024;
  const fallbackLimit = 130 * 1024;
  console.log(`首屏现代脚本 ${Math.ceil(modernBytes / 1024)} KiB，兼容脚本 ${Math.ceil(fallbackBytes / 1024)} KiB`);
  if (modernBytes > modernLimit) failures.push(`首页现代脚本超过 ${modernLimit / 1024} KiB 预算`);
  if (fallbackBytes > fallbackLimit) failures.push(`首页兼容脚本超过 ${fallbackLimit / 1024} KiB 预算`);
}

if (await exists("out/index.html")) await checkFirstScreenScripts();
else failures.push("缺少 out/index.html，请先运行 npm run build");

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("质量门禁通过：历史功能无残留，首屏拆分和资源预算有效");
