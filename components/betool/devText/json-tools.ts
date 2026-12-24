export type JsonIndent = 2 | 4;

const RAW_NUMBER_PREFIX = "\u0000json-number:";

export interface JsonDuplicateKey {
  key: string;
  path: string;
}

function significantDigits(token: string) {
  return token.split(/[eE]/, 1)[0].replace(/\D/g, "").length;
}

function shouldPreserveNumber(token: string) {
  if (significantDigits(token) > 15) return true;
  const numeric = Number(token);
  if (!Number.isFinite(numeric)) return true;
  if (Number.isInteger(numeric) && !Number.isSafeInteger(numeric)) return true;
  return /[eE]/.test(token) && String(numeric).toLowerCase() !== token.toLowerCase();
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
    if (token && (index === 0 || /[\s:,\[\{]/.test(previous ?? "")) && shouldPreserveNumber(token)) {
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

class JsonKeyScanner {
  private index = 0;
  private readonly duplicates: JsonDuplicateKey[] = [];

  constructor(private readonly source: string) {}

  scan() {
    this.skipWhitespace();
    this.parseValue("$");
    this.skipWhitespace();
    if (this.index !== this.source.length) throw new Error("JSON 结尾有多余内容");
    return this.duplicates;
  }

  private skipWhitespace() {
    while (/\s/.test(this.source[this.index] ?? "")) this.index += 1;
  }

  private parseValue(path: string) {
    this.skipWhitespace();
    const character = this.source[this.index];
    if (character === '"') {
      this.parseString();
      return;
    }
    if (character === "{") {
      this.parseObject(path);
      return;
    }
    if (character === "[") {
      this.parseArray(path);
      return;
    }
    if (character === "-" || /\d/.test(character ?? "")) {
      const match = this.source.slice(this.index).match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/);
      if (!match) throw new Error("JSON 数字无效");
      this.index += match[0].length;
      return;
    }
    for (const literal of ["true", "false", "null"]) {
      if (this.source.startsWith(literal, this.index)) {
        this.index += literal.length;
        return;
      }
    }
    throw new Error("JSON 值无效");
  }

  private parseObject(path: string) {
    this.index += 1;
    this.skipWhitespace();
    const keys = new Set<string>();
    if (this.source[this.index] === "}") {
      this.index += 1;
      return;
    }
    while (this.index < this.source.length) {
      this.skipWhitespace();
      const key = this.parseString();
      const keyPath = `${path}.${key}`;
      if (keys.has(key)) this.duplicates.push({ key, path: keyPath });
      keys.add(key);
      this.skipWhitespace();
      if (this.source[this.index] !== ":") throw new Error("JSON 对象缺少冒号");
      this.index += 1;
      this.parseValue(keyPath);
      this.skipWhitespace();
      const separator = this.source[this.index];
      if (separator === "}") {
        this.index += 1;
        return;
      }
      if (separator !== ",") throw new Error("JSON 对象缺少逗号");
      this.index += 1;
    }
    throw new Error("JSON 对象没有闭合");
  }

  private parseArray(path: string) {
    this.index += 1;
    this.skipWhitespace();
    if (this.source[this.index] === "]") {
      this.index += 1;
      return;
    }
    let item = 0;
    while (this.index < this.source.length) {
      this.parseValue(`${path}[${item}]`);
      item += 1;
      this.skipWhitespace();
      const separator = this.source[this.index];
      if (separator === "]") {
        this.index += 1;
        return;
      }
      if (separator !== ",") throw new Error("JSON 数组缺少逗号");
      this.index += 1;
    }
    throw new Error("JSON 数组没有闭合");
  }

  private parseString() {
    const start = this.index;
    if (this.source[this.index] !== '"') throw new Error("JSON 键必须是字符串");
    this.index += 1;
    while (this.index < this.source.length) {
      const character = this.source[this.index];
      if (character === "\\") {
        this.index += 2;
        continue;
      }
      this.index += 1;
      if (character === '"') return JSON.parse(this.source.slice(start, this.index)) as string;
    }
    throw new Error("JSON 字符串没有闭合");
  }
}

export function findDuplicateJsonKeys(source: string): JsonDuplicateKey[] {
  if (!source.trim()) return [];
  try {
    return new JsonKeyScanner(source).scan();
  } catch {
    return [];
  }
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
  try {
    const value = JSON.parse(source.startsWith('"') && source.endsWith('"') ? source : `"${source}"`) as unknown;
    if (typeof value !== "string") throw new Error("请输入 JSON 字符串转义内容");
    return value;
  } catch {
    throw new Error("请输入合法的 JSON 转义字符串");
  }
}
