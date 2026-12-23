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
