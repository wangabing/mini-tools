import { readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputRoot = path.join(projectRoot, "out");

const limits = new Map([
  ["index.html", 700 * 1024],
  ["mergepdf/index.html", 780 * 1024],
  ["json/index.html", 780 * 1024],
  ["bar/index.html", 780 * 1024],
  ["learn/poetry/index.html", 700 * 1024],
]);

function stripBasePath(urlPath) {
  if (process.env.GITHUB_PAGES !== "true" || !process.env.NEXT_PUBLIC_SITE_URL) return urlPath;
  try {
    const prefix = new URL(process.env.NEXT_PUBLIC_SITE_URL).pathname.replace(/\/+$/, "");
    return prefix && urlPath.startsWith(`${prefix}/`) ? urlPath.slice(prefix.length) : urlPath;
  } catch {
    return urlPath;
  }
}

for (const slug of ["imagecompress", "base64", "urlencode", "qrcode", "hashcalculator", "unit"]) {
  limits.set(slug + "/index.html", 780 * 1024);
}
const failures = [];
for (const route of limits.keys()) {
  const file = path.join(outputRoot, route);
  let html;
  try {
    html = await readFile(file, "utf8");
  } catch {
    failures.push(`${route} is missing. Run npm run build first.`);
    continue;
  }
  const refs = new Set([...html.matchAll(/(?:src|href)="([^"]*\/_next\/static\/[^"?]+)"/g)].map((match) => stripBasePath(match[1])));
  let bytes = 0;
  for (const reference of refs) {
    try {
      bytes += (await stat(path.join(outputRoot, reference.replace(/^\/+/, "")))).size;
    } catch {
      failures.push(`${route} references missing asset ${reference}`);
    }
  }
  const limit = limits.get(route);
  console.log(`${route} ${Math.round(bytes / 1024)} KiB referenced assets, budget ${Math.round(limit / 1024)} KiB`);
  if (bytes > limit) failures.push(`${route} exceeds bundle budget by ${Math.ceil((bytes - limit) / 1024)} KiB`);
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
