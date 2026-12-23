/**
 * The first screen stays curated around tasks that benefit from a short path
 * and frequent reuse. This list is intentionally small and independent from
 * category order so it can be reviewed with usage evidence later.
 */
export const POPULAR_TOOL_SLUGS = [
  "json",
  "mergepdf",
  "imagecompress",
  "base64",
  "urlencode",
  "qrcode",
  "hashcalculator",
  "unit",
] as const;

export const POPULAR_TOOL_TASKS: Record<(typeof POPULAR_TOOL_SLUGS)[number], string> = {
  json: "校验、格式化和压缩 JSON",
  mergepdf: "按顺序合并多个 PDF",
  imagecompress: "压缩图片并查看体积变化",
  base64: "编码或解码文本",
  urlencode: "处理网址编码",
  qrcode: "生成可下载的二维码",
  hashcalculator: "计算常见哈希值",
  unit: "快速换算常用单位",
};
