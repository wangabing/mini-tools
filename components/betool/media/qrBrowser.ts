export const QR_EXAMPLE = "https://example.com/小站工具";

export function validateQrContent(content: string) {
  if (!content.trim()) throw new Error("请输入要生成二维码的内容。");
  return content;
}
