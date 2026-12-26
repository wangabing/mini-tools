import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { PDFDocument } from "pdf-lib";
import { afterEach, expect, it, vi } from "vitest";
import { ImageCompressionTool } from "@/components/betool/media/ImageTools";
import { PdfTools } from "@/components/betool/media/PdfTools";
import * as images from "@/components/betool/media/imageBrowser";
import { downloadZip } from "@/components/betool/media/mediaBrowser";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function hold<T>() {
  let release!: (value: T) => void;
  const promise = new Promise<T>((resolve) => { release = resolve; });
  return { promise, release };
}

function button(name: string) {
  return screen.getByRole("button", { name });
}

function trackDownloads() {
  vi.stubGlobal("URL", { createObjectURL: () => "blob:test", revokeObjectURL: vi.fn() });
  return vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
}

it("取消读取保留已完成的页数，继续后可取消合并且不会误下载", async () => {
  const download = trackDownloads();
  const document = await PDFDocument.create();
  document.addPage();
  const bytes = new Uint8Array(await document.save()).buffer;
  const first = Object.assign(new File([], "first.pdf"), { arrayBuffer: vi.fn(async () => bytes) });
  const second = Object.assign(new File([], "second.pdf"), { arrayBuffer: vi.fn(async () => bytes) });
  const reading = hold<ArrayBuffer>();
  second.arrayBuffer.mockReturnValueOnce(reading.promise);
  render(<PdfTools slug="mergepdf" basePath="" />);
  const input = screen.getByLabelText("选择 PDF");
  fireEvent.change(input, { target: { files: [first, second] } });
  await waitFor(() => expect(second.arrayBuffer).toHaveBeenCalledOnce());
  expect(screen.getByRole("status")).toHaveTextContent("正在读取 PDF（2/2）· second.pdf");
  expect(input).toBeDisabled();
  fireEvent.click(button("取消处理"));
  expect(button("取消处理")).toBeDisabled();
  expect(screen.getByRole("status")).toHaveTextContent("正在取消");
  reading.release(bytes);
  await screen.findByText(/已取消读取/);
  expect(screen.getByText(/已读取 1 页/)).toBeVisible();
  expect(button("合并并下载")).toBeDisabled();
  fireEvent.click(button("继续读取"));
  await waitFor(() => expect(button("合并并下载")).toBeEnabled());
  expect(first.arrayBuffer).toHaveBeenCalledOnce();

  const merging = hold<ArrayBuffer>();
  first.arrayBuffer.mockReturnValueOnce(merging.promise);
  fireEvent.click(button("合并并下载"));
  await waitFor(() => expect(first.arrayBuffer).toHaveBeenCalledTimes(2));
  expect(screen.getByRole("status")).toHaveTextContent("正在合并 PDF（1/2）· first.pdf");
  expect(button("下移first.pdf")).toBeDisabled();
  fireEvent.click(button("取消处理"));
  merging.release(bytes);
  await screen.findByText(/已取消合并/);
  expect(second.arrayBuffer).toHaveBeenCalledTimes(2);
  expect(download).not.toHaveBeenCalled();
  fireEvent.click(button("合并并下载"));
  await screen.findByText(/已生成 merged.pdf/);
  expect(download).toHaveBeenCalledOnce();
});

it("最后一张图片处理时取消会丢弃本批结果，重试后可打包，修改质量清除旧结果", async () => {
  const download = trackDownloads();
  const files = ["first.png", "second.png"].map((name) => new File(["png"], name, { type: "image/png" }));
  const pending = hold<Blob>();
  const compress = vi.spyOn(images, "compressImage").mockResolvedValue(files[0])
    .mockResolvedValueOnce(files[0]).mockReturnValueOnce(pending.promise);
  render(<ImageCompressionTool />);
  fireEvent.change(screen.getByLabelText("选择图片"), { target: { files } });
  fireEvent.click(button("压缩图片"));
  await waitFor(() => expect(compress).toHaveBeenCalledTimes(2));
  expect(screen.getByText("正在压缩图片（2/2）· second.png")).toBeVisible();
  expect(screen.getByRole("slider")).toBeDisabled();
  expect(button("压缩图片")).toBeDisabled();
  fireEvent.click(button("取消处理"));
  pending.release(files[1]);
  await screen.findByText(/已取消压缩/);
  expect(screen.queryByRole("button", { name: /下载/ })).toBeNull();
  fireEvent.click(button("压缩图片"));
  await screen.findByText(/已压缩 2 张图片/);
  fireEvent.click(button("下载 ZIP"));
  expect(screen.getByText(/正在准备 ZIP/)).toBeVisible();
  expect(screen.queryByRole("button", { name: "取消处理" })).toBeNull();
  await screen.findByText(/已生成 compressed-images.zip/);
  expect(download).toHaveBeenCalledOnce();
  fireEvent.change(screen.getByRole("slider"), { target: { value: "50" } });
  expect(screen.queryByRole("button", { name: /下载/ })).toBeNull();
  expect(screen.queryByText(/已生成/)).toBeNull();
});

it("ZIP 报告实际打包进度，离开页面后不再触发下载", async () => {
  const download = trackDownloads();
  const controller = new AbortController();
  const report = vi.fn((text: string) => {
    if (text.includes("100%")) controller.abort();
  });
  await expect(downloadZip([{ name: "one.png", data: new Uint8Array([1]) }], "images.zip",
    { signal: controller.signal, report })).rejects.toMatchObject({ name: "AbortError" });
  expect(report).toHaveBeenCalledWith(expect.stringContaining("100%"));
  expect(download).not.toHaveBeenCalled();
});

it("PNG 分段处理覆盖最后一行，保留透明度并在完成或取消后释放画布", async () => {
  const file = new File(["original"], "large.png", { type: "image/png" });
  const controller = new AbortController();
  const read = vi.fn(() => ({ data: new Uint8ClampedArray([10, 20, 30, 127]) }));
  const write = vi.fn();
  const ctx = { drawImage: vi.fn(), getImageData: read, putImageData: write };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  const encode = vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) => {
    done(new Blob(["png"], { type: "image/png" }));
  });
  vi.stubGlobal("createImageBitmap", async () => ({ width: 2048, height: 1025, close: vi.fn() }));
  const output = await images.compressImage(file, .75);
  expect(output.size).toBe(3);
  expect(read.mock.calls).toEqual([[0, 0, 2048, 512], [0, 512, 2048, 512], [0, 1024, 2048, 1]]);
  expect(write.mock.calls[2]).toEqual([{ data: new Uint8ClampedArray([12, 24, 36, 127]) }, 0, 1024]);
  expect(encode.mock.contexts[0]).toMatchObject({ width: 0, height: 0 });

  write.mockImplementationOnce(() => controller.abort());
  await expect(images.compressImage(file, .75, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  expect(read).toHaveBeenCalledTimes(4);
  expect(encode).toHaveBeenCalledOnce();
});
