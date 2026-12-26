import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { mergePdfs, validateMergeFiles } from "../components/betool/media/pdfBrowser";

// An uncompressed RGB image keeps the fixture size stable without storing a binary in Git.
async function sample(name: string, width: number, withImage: boolean) {
  const document = await PDFDocument.create();
  const page = document.addPage([width, 480]);
  if (withImage) {
    const stream = document.context.stream(new Uint8Array(2048 * 2048 * 3).fill(128), {
      Type: "XObject", Subtype: "Image", Width: 2048, Height: 2048,
      ColorSpace: "DeviceRGB", BitsPerComponent: 8,
    });
    const image = page.node.newXObject("Sample", document.context.register(stream));
    const content = document.context.stream(`q 400 0 0 400 0 0 cm ${image} Do Q`);
    page.node.addContentStream(document.context.register(content));
  }
  return new File([new Uint8Array(await document.save())], name, { type: "application/pdf" });
}

const files = [await sample("large.pdf", 480, true), await sample("small.pdf", 640, false)];
validateMergeFiles(files);
assert.ok(files[0].size > 10 * 1024 * 1024);
const rssBefore = process.memoryUsage().rss;
const start = performance.now();
const bytes = await mergePdfs(files, { signal: new AbortController().signal, report: console.log });
const elapsedMs = Math.round(performance.now() - start);
const rssAfter = process.memoryUsage().rss;
const widths = (await PDFDocument.load(bytes)).getPages().map((page) => page.getWidth());
assert.deepEqual(widths, [480, 640]);
assert.ok(bytes.length >= 2048 * 2048 * 3);
console.log({
  inputBytes: files.map((file) => file.size), outputBytes: bytes.length, widths, elapsedMs,
  rssBefore, rssAfter, processPeakKiB: process.resourceUsage().maxRSS,
});
