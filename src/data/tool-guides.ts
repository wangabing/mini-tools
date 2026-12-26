import type { POPULAR_TOOL_SLUGS } from "./tool-priorities";

type Guide = {
  description: string;
  example: string;
  question: string;
  answer: string;
  related: [string, string];
};

export const guides: Record<typeof POPULAR_TOOL_SLUGS[number], Guide> = {
  json: {
    description: "在浏览器中校验 JSON，定位语法错误和重复键，格式化、压缩或排序后可复制或保存。",
    example: '粘贴 {"id":42,"tags":["工作","学习"]}，选择 2 或 4 个空格，再点“校验/格式化”。',
    question: "同一个对象里出现两个同名键怎么办？",
    answer: "先查看提示中的键路径。格式化时后面的值会覆盖前面的值，需要同时保留时请先改名。",
    related: ["diff", "urlencode"],
  },
  mergepdf: {
    description: "在本机按列表顺序合并 2 到 20 份 PDF，可调整顺序并下载 merged.pdf。",
    example: "载入示例，将封面移到正文前面，再合并并检查两页的顺序。",
    question: "为什么合并按钮不可用？",
    answer: "至少需要两份已成功读取的 PDF。请移除损坏或加密的文件，取消读取后可点“继续读取”。",
    related: ["managepdf", "compresspdf"],
  },
  imagecompress: {
    description: "在本机批量压缩 JPG、PNG 和 WebP，比较前后大小，支持单张或 ZIP 下载。",
    example: "载入示例，用 75% 质量压缩两张图片，点“对照”查看细节。",
    question: "为什么有些图片显示节省 0%？",
    answer: "如果重新编码后文件更大，或浏览器无法导出原格式，工具会保留原文件。可降低质量后再试。",
    related: ["imagewatermark", "imagetopdf"],
  },
  base64: {
    description: "在浏览器中对 UTF-8 文本进行 Base64 编码与解码，支持中文、换行和无填充输入。",
    example: "将 hello 编码为 aGVsbG8=，再把它粘贴到解码区还原。",
    question: "Base64 能保护敏感信息吗？",
    answer: "任何人都可以直接解码。请勿将 Base64 当作保密手段，解码区只接受能还原为 UTF-8 文本的数据。",
    related: ["urlencode", "hashcalculator"],
  },
  urlencode: {
    description: "在本机编码和解码 URL 组件，处理中文、空格、查询参数和百分号转义。",
    example: "将查询参数值 A B 编码为 A%20B，解码后恢复空格。",
    question: "为什么网址里的斜杠也会被编码？",
    answer: "工具按 URL 组件处理整段输入。拼接链接时只需编码参数值，保留原网址中的分隔符。",
    related: ["qrcode", "base64"],
  },
  qrcode: {
    description: "将文本或网址在本机生成二维码，调整尺寸、颜色与纠错级别，下载 PNG 图片。",
    example: "载入示例网址，生成二维码后下载 qrcode.png。发布前扫码核对完整网址。",
    question: "扫码不稳定时怎么调整？",
    answer: "增加边距和尺寸，使用深色图案与浅色背景。移除 Logo 后重试，并检查原文是否过长。",
    related: ["urlencode", "imagecompress"],
  },
  hashcalculator: {
    description: "在本机计算文本的 MD5、SHA 系列摘要或 HMAC，并复制十六进制结果。",
    example: "输入 hello 并选择 MD5，结果以 5d41402a 开头。",
    question: "同一段文字为什么会有不同结果？",
    answer: "核对算法、空格、换行和大小写。使用 HMAC 时还需确认两次采用的密钥一致。",
    related: ["diff", "base64"],
  },
  unit: {
    description: "在本机换算长度、面积、重量、时间、温度、压力、热量和功率，支持复制整组结果。",
    example: "在米的输入框填入 1.5，按回车后可看到 150 厘米。",
    question: "怎样把换算结果放进表格？",
    answer: "完成换算后点“复制全部结果”，粘贴到电子表格。每行包含单位和数值两列。",
    related: ["calculator", "storageconverter"],
  },
};

export function guideFor(slug: string): Guide | undefined {
  return Object.hasOwn(guides, slug) ? guides[slug as keyof typeof guides] : undefined;
}
