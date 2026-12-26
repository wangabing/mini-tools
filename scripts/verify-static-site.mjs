import { readFile, readdir, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputRoot = path.join(projectRoot, "out");

function basePath() {
  if (process.env.GITHUB_PAGES !== "true" || !process.env.NEXT_PUBLIC_SITE_URL) return "";
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL).pathname.replace(/\/+$/, "");
  } catch {
    return "";
  }
}

function routeFromHref(href) {
  return href.split("?")[0].replace(/^\/+|\/+$/g, "");
}

async function exists(file) {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

const catalog = await readFile(path.join(projectRoot, "src/data/betool.ts"), "utf8");
const toolHrefs = [...catalog.matchAll(/href:\s*"([^"]+)"/g)].map((match) => match[1]);
const requiredRoutes = [...new Set(toolHrefs.map(routeFromHref)), "learn", "learn/poetry", "learn/tang-history", "donate", "privacy"];
const missingRoutes = [];
for (const route of requiredRoutes) {
  if (!await exists(path.join(outputRoot, route, "index.html"))) missingRoutes.push(`/${route}/`);
}
if (missingRoutes.length) {
  console.error(`Missing generated routes\n${missingRoutes.join("\n")}`);
  process.exitCode = 1;
}

const htmlFiles = [];
async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await collect(file);
    else if (entry.name.endsWith(".html")) htmlFiles.push(file);
  }
}
if (!await exists(outputRoot)) {
  console.error("Missing out/. Run npm run build first.");
  process.exitCode = 1;
} else {
  await collect(outputRoot);
  const prefix = basePath();
  const missingReferences = [];
  for (const file of htmlFiles) {
    const html = await readFile(file, "utf8");
    for (const [, rawUrl] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (!rawUrl.startsWith("/") || rawUrl.startsWith("//")) continue;
      let urlPath = rawUrl.split(/[?#]/)[0];
      if (prefix && urlPath.startsWith(`${prefix}/`)) urlPath = urlPath.slice(prefix.length);
      const target = path.join(outputRoot, urlPath.replace(/^\/+/, ""));
      const routeTarget = path.join(outputRoot, urlPath.replace(/^\/+|\/+$/g, ""), "index.html");
      if (!await exists(target) && !await exists(routeTarget)) {
        missingReferences.push(`${path.relative(projectRoot, file)} -> ${rawUrl}`);
      }
    }
  }
  if (missingReferences.length) {
    console.error(`Missing local static references\n${missingReferences.slice(0, 40).join("\n")}`);
    if (missingReferences.length > 40) console.error(`... and ${missingReferences.length - 40} more`);
    process.exitCode = 1;
  }
  console.log(`${requiredRoutes.length} required routes and ${htmlFiles.length} HTML files checked`);
}

if (process.exitCode) process.exit(process.exitCode);

const { JSDOM } = await import("jsdom");
const sitemap = await readFile(path.join(outputRoot, "sitemap.xml"), "utf8");
const locations = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]));
const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://tool.xiaozhan.info").replace(/\/+$/, "");
const tools = new Set(toolHrefs.map(routeFromHref));
const priority = new Set(["json", "mergepdf", "imagecompress", "base64", "urlencode", "qrcode", "hashcalculator", "unit"]);
for (const slug of tools) {
  const url = base + "/" + slug + "/";
  const html = await readFile(path.join(outputRoot, slug, "index.html"), "utf8");
  const { window } = new JSDOM(html);
  const doc = window.document;
  const get = (selector, field = "content") => doc.querySelector(selector)?.getAttribute(field);
  const title = get('meta[property="og:title"]');
  const description = get('meta[name="description"]');
  if (!locations.has(url) || get('link[rel="canonical"]', "href") !== url ||
      get('meta[property="og:url"]') !== url || !title || !doc.title.includes(title) ||
      !description || get('meta[property="og:description"]') !== description) {
    throw new Error("站点地图或页面元数据不一致 " + url);
  }
  if (priority.has(slug)) {
    const links = [...doc.querySelectorAll('nav[aria-label="相关工具"] a')];
    const targets = links.map((link) => link.getAttribute("href"));
    if (!doc.querySelector('section[aria-label="使用说明"] details summary') ||
        new Set(targets).size < 2 || targets.some((href) => ![...tools].some((id) =>
          id !== slug && href === basePath() + "/" + id + "/"))) {
      throw new Error("重点工具缺少常见问题或有效相关链接 " + slug);
    }
  }
  window.close();
}
console.log(`已检查 ${tools.size} 个工具的元数据与站点地图，以及 ${priority.size} 个重点工具的相关链接和常见问题`);
