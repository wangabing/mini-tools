// @vitest-environment node

import { PDFDocument, StandardFonts, degrees } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { colorFormats, IMAGE_COMPRESSION_LIMITS, validateImageCompressionFiles } from "@/components/betool/media/imageBrowser";
import { messageFor } from "@/components/betool/media/mediaBrowser";
import { exportPdfPages, mergePdfs, openPdf, PDF_MERGE_LIMITS, validateMergeFiles } from "@/components/betool/media/pdfBrowser";
import { QR_EXAMPLE, validateQrContent } from "@/components/betool/media/qrBrowser";

async function pdfFixture(name: string, widths: number[]) {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  for (const width of widths) {
    const page = document.addPage([width, 240]);
    page.drawText(`${name} ${width}`, { x: 24, y: 100, font, size: 18 });
  }
  return new File([new Uint8Array(await document.save())], name + ".pdf", { type: "application/pdf" });
}

describe("PDF export", () => {
  it("enforces PDF merge count and size limits before processing", () => {
    const file = (name: string, size: number) => ({ name, size } as File);

    expect(() => validateMergeFiles(Array.from({ length: PDF_MERGE_LIMITS.maxFiles + 1 }, (_, index) => file(`${index}.pdf`, 1))))
      .toThrow("最多选择 20 份 PDF 文件");
    expect(() => validateMergeFiles([file("large.pdf", PDF_MERGE_LIMITS.maxFileBytes + 1)]))
      .toThrow("「large.pdf」超过 50 MB");
    expect(() => validateMergeFiles([
      file("first.pdf", PDF_MERGE_LIMITS.maxFileBytes),
      file("second.pdf", PDF_MERGE_LIMITS.maxFileBytes),
      file("third.pdf", 1),
    ]))
      .toThrow("所选 PDF 总大小超过 100 MB");
  });

  it("preserves a named file error and recognizes PDF.js password failures", () => {
    const malformed = new Error("无法读取「encrypted.pdf」");
    const secured = new Error("「encrypted.pdf」带有密码保护，请解锁后重试。");
    expect(messageFor(malformed)).toBe(malformed.message);
    expect(messageFor(secured)).toBe(secured.message);
    const pdfJsFailure = new Error("No password given");
    pdfJsFailure.name = "PasswordException";
    expect(messageFor(pdfJsFailure)).toBe("文件带有密码保护，请解锁后重试。");
  });

  it("merges every page in the supplied file order", async () => {
    const first = await pdfFixture("first", [180, 210]);
    const second = await pdfFixture("second", [250, 300]);
    const merged = await PDFDocument.load(await mergePdfs([second, first]));

    expect(merged.getPageCount()).toBe(4);
    expect(merged.getPages().map((page) => page.getWidth())).toEqual([250, 300, 180, 210]);
    expect(merged.getPages().every((page) => Boolean(page.node.Contents()))).toBe(true);
  });

  it("exports selections in the requested order and preserves cumulative rotation", async () => {
    const original = await pdfFixture("source", [180, 210, 250]);
    const document = await PDFDocument.load(await original.arrayBuffer());
    document.getPage(2).setRotation(degrees(90));
    const rotated = new File([new Uint8Array(await document.save())], "rotated.pdf");
    const result = await PDFDocument.load(await exportPdfPages(rotated, [{ index: 2, rotation: 270 }, { index: 0, rotation: 90 }]));

    expect(result.getPages().map((page) => page.getWidth())).toEqual([250, 180]);
    expect(result.getPages().map((page) => page.getRotation().angle)).toEqual([0, 90]);
  });

  it("rejects malformed PDF data", async () => {
    const invalid = new File(["invalid content"], "invalid.pdf", { type: "application/pdf" });
    const valid = await pdfFixture("valid", [180]);
    await expect(mergePdfs([valid, invalid])).rejects.toThrow("无法读取「invalid.pdf」");
  });

  it("identifies an encryption trailer and names the affected file", async () => {
    const document = await PDFDocument.create();
    document.addPage();
    document.context.trailerInfo.Encrypt = document.context.register(
      document.context.obj({ Filter: "Standard", V: 1, R: 2 }),
    );
    const bytes = await document.save({ useObjectStreams: false });
    const file = new File([new Uint8Array(bytes)], "protected.pdf");
    await expect(openPdf(file)).rejects.toThrow("「protected.pdf」带有密码保护");
  });
});

describe("image color sampling", () => {
  it("reports exact RGB and hexadecimal channels with the corresponding HSL conversion", () => {
    expect(colorFormats(255, 128, 0)).toEqual({ HEX: "#ff8000", RGB: "rgb(255, 128, 0)", HSL: "hsl(30, 100%, 50%)" });
    expect(colorFormats(128, 128, 128).HSL).toBe("hsl(0, 0%, 50%)");
  });
});

describe("image compression input", () => {
  it("enforces image count, size, total size and format limits", () => {
    const file = (name: string, size: number, type = "image/png") => ({ name, size, type } as File);

    expect(() => validateImageCompressionFiles(Array.from({ length: IMAGE_COMPRESSION_LIMITS.maxFiles + 1 }, (_, index) => file(`${index}.png`, 1))))
      .toThrow("最多选择 30 张图片");
    expect(() => validateImageCompressionFiles([file("large.png", IMAGE_COMPRESSION_LIMITS.maxFileBytes + 1)]))
      .toThrow("「large.png」超过 25 MB");
    expect(() => validateImageCompressionFiles([
      file("first.png", IMAGE_COMPRESSION_LIMITS.maxFileBytes),
      file("second.png", IMAGE_COMPRESSION_LIMITS.maxFileBytes),
      file("third.png", IMAGE_COMPRESSION_LIMITS.maxFileBytes),
      file("fourth.png", IMAGE_COMPRESSION_LIMITS.maxFileBytes),
      file("fifth.png", 1),
    ])).toThrow("所选图片总大小超过 100 MB");
    expect(() => validateImageCompressionFiles([file("animation.gif", 1, "image/gif")]))
      .toThrow("animation.gif 不是 JPG、PNG 或 WebP 图片");
  });
});

describe("QR code input", () => {
  it("rejects empty content and preserves a valid payload", () => {
    expect(() => validateQrContent("   ")).toThrow("请输入要生成二维码的内容。");
    expect(validateQrContent(QR_EXAMPLE)).toBe(QR_EXAMPLE);
  });
});

it("生成的两份 PDF 示例均可读取和合并", async () => {
  const { examplePdfs } = await import("@/components/betool/media/examples");
  const files = await examplePdfs();
  expect(files.map((file) => file.name)).toEqual(["正文.pdf", "封面.pdf"]);
  validateMergeFiles(files);
  const output = await PDFDocument.load(await mergePdfs(files.reverse()));
  expect(output.getPageCount()).toBe(2);
});
