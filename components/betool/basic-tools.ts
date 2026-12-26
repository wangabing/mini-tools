export function encodeBase64(value: string) {
  if (!value) throw new Error("请输入要处理的文本");
  const bytes = new TextEncoder().encode(value);
  // Limit the argument count and avoid a separate string array entry for each byte.
  const chunkSize = 8192;
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

export function decodeBase64(value: string) {
  const normalized = value.replace(/\s+/g, "");
  if (!normalized || !/^[A-Za-z0-9+/]*={0,2}$/.test(normalized) ||
      normalized.length % 4 === 1 || (normalized.endsWith("=") && normalized.length % 4 !== 0)) {
    throw new Error("请输入有效的 UTF-8 Base64 字符串");
  }
  try {
    const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch (cause) {
    throw new Error("请输入有效的 UTF-8 Base64 字符串", { cause });
  }
}

export function encodeUrl(value: string) {
  if (!value) throw new Error("请输入要处理的文本");
  try {
    return encodeURIComponent(value);
  } catch (cause) {
    throw new Error("文本包含无效字符，请检查输入", { cause });
  }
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
