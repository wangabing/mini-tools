export function encodeBase64(value: string) {
  if (!value) throw new Error("请输入要处理的文本");
  const bytes = new TextEncoder().encode(value);
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
}

export function decodeBase64(value: string) {
  const normalized = value.replace(/\s+/g, "");
  if (!normalized || !/^[A-Za-z0-9+/]*={0,2}$/.test(normalized) || normalized.length % 4 === 1) {
    throw new Error("请输入有效的 UTF-8 Base64 字符串");
  }
  try {
    const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
    const bytes = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch (cause) {
    throw new Error("请输入有效的 UTF-8 Base64 字符串", { cause });
  }
}

export function encodeUrl(value: string) {
  if (!value) throw new Error("请输入要处理的文本");
  return encodeURIComponent(value);
}

export function decodeUrl(value: string) {
  if (!value) throw new Error("请输入要处理的文本");
  try {
    return decodeURIComponent(value);
  } catch (cause) {
    throw new Error("请输入有效的 URL 编码", { cause });
  }
}

export function validateUuidCount(value: string) {
  const count = Number(value);
  if (!Number.isInteger(count) || count < 1 || count > 100) {
    throw new Error("生成数量需为 1~100 的整数");
  }
  return count;
}
