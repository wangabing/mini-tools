export type JsonIndent = 2 | 4;

const RAW_NUMBER_PREFIX = "\u0000json-number:";

function significantDigits(token: string) {
  return token.split(/[eE]/, 1)[0].replace(/\D/g, "").length;
}

function preserveLargeNumbers(source: string) {
  let output = "";
  let inString = false;
  let escaped = false;
  for (let index = 0; index < source.length;) {
    const character = source[index];
    if (inString) {
      output += character;
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === '"') inString = false;
      index += 1;
      continue;
    }
    if (character === '"') {
      inString = true;
      output += character;
      index += 1;
      continue;
    }
    const token = source.slice(index).match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/)?.[0];
    const previous = source[index - 1];
    if (token && (index === 0 || /[\s:,\[\{]/.test(previous ?? "")) && significantDigits(token) > 15) {
      output += `"\\u0000json-number:${token}"`;
      index += token.length;
    } else {
      output += character;
      index += 1;
    }
  }
  return output;
}

function isRawJsonNumber(value: unknown): value is string {
  return typeof value === "string" && value.startsWith(RAW_NUMBER_PREFIX)
    && /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(value.slice(RAW_NUMBER_PREFIX.length));
}

function stringifyJson(value: unknown, indent = "", level = 0): string {
  if (isRawJsonNumber(value)) return value.slice(RAW_NUMBER_PREFIX.length);
  if (value === null || typeof value === "boolean" || typeof value === "number") return JSON.stringify(value);
  if (typeof value === "string") return JSON.stringify(value);
  if (Array.isArray(value)) {
    if (!value.length) return "[]";
    const nextLevel = level + 1;
    const values = value.map((entry) => `${indent.repeat(nextLevel)}${stringifyJson(entry, indent, nextLevel)}`);
    return indent ? `[\n${values.join(",\n")}\n${indent.repeat(level)}]` : `[${values.join(",")}]`;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value);
    if (!entries.length) return "{}";
    const nextLevel = level + 1;
    const values = entries.map(([key, entry]) => (
      `${indent.repeat(nextLevel)}${JSON.stringify(key)}${indent ? ": " : ":"}${stringifyJson(entry, indent, nextLevel)}`
    ));
    return indent ? `{\n${values.join(",\n")}\n${indent.repeat(level)}}` : `{${values.join(",")}}`;
  }
  throw new Error("JSON 包含无法处理的值");
}

export function parseJson(source: string) {
  if (!source.trim()) throw new Error("请输入 JSON 数据");
  try {
    return JSON.parse(preserveLargeNumbers(source)) as unknown;
  } catch (cause) {
    throw new Error(jsonParseMessage(source, cause));
  }
}

export function formatJson(source: string, indent: JsonIndent = 2) {
  return stringifyJson(parseJson(source), " ".repeat(indent));
}

export function minifyJson(source: string) {
  return stringifyJson(parseJson(source));
}

export function sortJsonKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJsonKeys);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([first], [second]) => first.localeCompare(second, "zh-Hans"))
      .map(([key, entry]) => [key, sortJsonKeys(entry)]),
  );
}

export function sortedJson(source: string, indent: JsonIndent = 2) {
  return stringifyJson(sortJsonKeys(parseJson(source)), " ".repeat(indent));
}

export function jsonParseMessage(source: string, cause: unknown) {
  const message = cause instanceof Error ? cause.message : "JSON 格式无效";
  const position = message.match(/position\s+(\d+)/i)?.[1];
  const fallback = source.match(/:\s*([}\]])/);
  const index = position ? Number(position) : fallback ? fallback.index! + fallback[0].lastIndexOf(fallback[1]) : undefined;
  if (index === undefined) return `JSON 格式无效：${message.replace(/^JSON\.parse:\s*/i, "")}`;
  const before = source.slice(0, index);
  const line = before.split("\n").length;
  const column = index - before.lastIndexOf("\n");
  return `第 ${line} 行第 ${column} 列附近格式无效：${message.replace(/^JSON\.parse:\s*/i, "")}`;
}

export function escapeJsonString(source: string) {
  return JSON.stringify(source).slice(1, -1);
}

export function unescapeJsonString(source: string) {
  const value = JSON.parse(source.startsWith('"') && source.endsWith('"') ? source : `"${source}"`) as unknown;
  if (typeof value !== "string") throw new Error("请输入 JSON 字符串转义内容");
  return value;
}
