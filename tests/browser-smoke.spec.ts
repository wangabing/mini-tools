import { PDFDocument } from "pdf-lib";
import { expect, test as base } from "@playwright/test";
import jsQR from "jsqr";
import { readFile } from "node:fs/promises";
import { QR_EXAMPLE } from "../components/betool/media/qrBrowser";

const test = base.extend({
  page: async ({ page }, runTest) => {
    const errors: string[] = [];
    page.on("request", (request) => {
      if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) {
        errors.push(request.method() + " " + request.url());
      }
    });
    page.on("response", (response) => {
      if (response.status() >= 400) errors.push(response.status() + " " + response.url());
    });
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    await runTest(page);

    // Wait until the test has interacted with the dynamically loaded tool.
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("main")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect(errors).toEqual([]);
  },
});

test("首页搜索支持键盘关闭、重新打开和进入工具", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("combobox", { name: "搜索工具" });
  await search.fill("JSON");
  const result = page.getByRole("option", { name: /JSON格式化与校验/, selected: true });
  await expect(result).toBeVisible();
  await search.press("Escape");
  await expect(page.getByRole("listbox")).toBeHidden();
  await search.press("ArrowDown");
  await expect(result).toBeVisible();
  await search.press("Enter");
  await expect(page).toHaveURL(/\/json\/$/);
  await expect(page.getByLabel("代码")).toBeEditable();
});

test.describe("JSON 工具浏览器流程", () => {
  test("可以格式化、排序、复制和保存 JSON", async ({ page }) => {
    await page.goto("/json/");
    await expect(page.getByRole("heading", { name: "JSON格式化与校验" })).toBeVisible();
    const source = page.getByLabel("代码");
    const result = page.getByLabel("格式化结果");

    await source.fill('{"z":1,"a":{"name":"小站"}}');
    await expect(page.getByText("JSON 格式有效")).toBeVisible();
    await page.getByRole("button", { name: "校验/格式化" }).click();
    await expect(result).toHaveValue(`{
  "z": 1,
  "a": {
    "name": "小站"
  }
}`);

    await page.getByRole("button", { name: "排序键" }).click();
    await expect(source).toHaveValue(`{
  "a": {
    "name": "小站"
  },
  "z": 1
}`);
    await page.getByRole("button", { name: "复制结果" }).click();
    await expect(page.getByText("已复制")).toBeVisible();

    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "保存" }).click();
    await expect((await download).suggestedFilename()).toBe("formatted.json");

    await source.fill('{"name":}');
    await expect(page.getByText(/第 1 行第/)).toBeVisible();
  });

  test("可以输入并格式化短文本", async ({ page }) => {
    await page.goto("/json/");
    await page.getByLabel("代码").fill('{"mobile":true}');
    await page.getByRole("button", { name: "校验/格式化" }).click();
    await expect(page.getByLabel("格式化结果")).toHaveValue(`{
  "mobile": true
}`);
  });
});

async function pdfFile(name: string, widths: number[]) {
  const document = await PDFDocument.create();
  for (const width of widths) document.addPage([width, 240]);
  return {
    name,
    mimeType: "application/pdf",
    buffer: Buffer.from(await document.save()),
  };
}

test.describe("PDF 合并浏览器流程", () => {
  test("可以提示损坏文件、读取页数并下载合并结果", async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/mergepdf/");
    await expect(page.getByRole("heading", { name: "合并 PDF" })).toBeVisible();
    await expect(page.getByText("文件仅在当前浏览器处理，不会上传。")).toBeVisible();
    const picker = page.locator('input[type="file"]');

    await picker.setInputFiles({ name: "broken.pdf", mimeType: "application/pdf", buffer: Buffer.from("invalid") });
    await expect(page.locator('p[role="alert"]')).toContainText("无法读取「broken.pdf」");
    await page.getByRole("button", { name: "删除broken.pdf" }).click();
    await expect(page.getByText("请选择至少 2 个 PDF 文件。")).toBeVisible();

    await picker.setInputFiles([
      await pdfFile("first.pdf", [180, 210]),
      await pdfFile("second.pdf", [300]),
    ]);
    await expect(page.getByText("共 2 份文件，3 页")).toBeVisible();
    await expect(page.getByRole("button", { name: "合并并下载" })).toBeEnabled();

    // Hold the next local file read until the cancel click has been handled.
    await page.evaluate(() => {
      const read = File.prototype.arrayBuffer;
      File.prototype.arrayBuffer = async function () {
        File.prototype.arrayBuffer = read;
        document.dispatchEvent(new Event("pdf-held"));
        await new Promise((resolve) => window.addEventListener("resume-pdf", resolve, { once: true }));
        return read.call(this);
      };
    });
    const downloads: string[] = [];
    page.on("download", (download) => downloads.push(download.suggestedFilename()));
    const held = page.evaluate(() => new Promise<void>((resolve) => {
      document.addEventListener("pdf-held", () => resolve(), { once: true });
    }));
    await page.getByRole("button", { name: "合并并下载" }).click();
    await held;
    await expect(page.getByRole("status")).toContainText("正在合并 PDF（1/2）· first.pdf");
    await expect(picker).toBeDisabled();
    await page.getByRole("button", { name: "取消处理" }).click();
    await expect(page.getByRole("status")).toContainText("正在取消");
    await page.evaluate(() => window.dispatchEvent(new Event("resume-pdf")));
    await expect(page.getByRole("status")).toContainText("已取消合并");
    expect(downloads).toEqual([]);

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "合并并下载" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("merged.pdf");
    const downloadPath = test.info().outputPath("merged.pdf");
    await download.saveAs(downloadPath);
    const result = await PDFDocument.load(await readFile(downloadPath));
    expect(result.getPageCount()).toBe(3);
    expect(result.getPages().map((page) => page.getWidth())).toEqual([180, 210, 300]);
    expect(downloads).toEqual(["merged.pdf"]);
    await expect(page.getByRole("status")).toContainText("已生成 merged.pdf，下载已开始。");
  });
});

const tinyPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");

test.describe("图片压缩浏览器流程", () => {
  test("可以提示损坏图片、压缩多张图片并下载 ZIP", async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/imagecompress/");
    await expect(page.getByRole("heading", { name: "图片压缩" })).toBeVisible();
    await expect(page.getByText("图片仅在当前浏览器处理，不会上传。")).toBeVisible();
    const picker = page.locator('input[type="file"]');

    await picker.setInputFiles({ name: "broken.png", mimeType: "image/png", buffer: Buffer.from("invalid") });
    await page.getByRole("button", { name: "压缩图片" }).click();
    await expect(page.locator('p[role="alert"]')).toContainText("无法读取「broken.png");

    await picker.setInputFiles([
      { name: "first.png", mimeType: "image/png", buffer: tinyPng },
      { name: "second.png", mimeType: "image/png", buffer: tinyPng },
    ]);
    await page.evaluate(() => {
      const encode = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (...args) {
        HTMLCanvasElement.prototype.toBlob = encode;
        document.dispatchEvent(new Event("image-held"));
        window.addEventListener("resume-image", () => encode.apply(this, args), { once: true });
      };
    });
    const held = page.evaluate(() => new Promise<void>((resolve) => {
      document.addEventListener("image-held", () => resolve(), { once: true });
    }));
    await page.getByRole("button", { name: "压缩图片" }).click();
    await held;
    await expect(page.getByText("正在压缩图片（1/2）· first.png")).toBeVisible();
    await expect(page.getByRole("slider")).toBeDisabled();
    await page.getByRole("button", { name: "取消处理" }).click();
    await expect(page.getByText(/正在取消/)).toBeVisible();
    await page.evaluate(() => window.dispatchEvent(new Event("resume-image")));
    await expect(page.getByText(/已取消压缩/)).toBeVisible();
    await expect(page.getByRole("button", { name: /下载/ })).toHaveCount(0);
    await page.getByRole("button", { name: "压缩图片" }).click();
    await expect(page.locator('p[role="status"]')).toContainText("已压缩 2 张图片，可下载单张文件或 ZIP。");
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "下载 ZIP" }).click();
    expect((await downloadPromise).suggestedFilename()).toBe("compressed-images.zip");
    await expect(page.getByText("已生成 compressed-images.zip，下载已开始。")).toBeVisible();
  });
});

test.describe("二维码生成浏览器流程", () => {
  test("可以载入示例、生成二维码并下载 PNG", async ({ page }) => {
    await page.goto("/qrcode/");
    await expect(page.getByRole("heading", { name: "二维码生成" })).toBeVisible();
    await expect(page.getByText("内容仅在当前浏览器处理，不会上传。")).toBeVisible();
    const content = page.getByLabel("内容");

    await page.getByRole("button", { name: "生成二维码" }).click();
    await expect(page.locator('p[role="alert"]')).toContainText("请输入要生成二维码的内容。");

    await page.getByRole("button", { name: "示例" }).click();
    await expect(content).toHaveValue("https://example.com/小站工具");
    await page.getByRole("button", { name: "生成二维码" }).click();
    await expect(page.getByLabel("生成的二维码")).toBeVisible();
    await expect(page.getByRole("status")).toContainText("二维码已生成，可下载 PNG。");

    const qrImage = await page.getByLabel("生成的二维码").evaluate((element) => {
      const canvas = element as HTMLCanvasElement;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("无法读取二维码画布");
      return {
        data: Array.from(context.getImageData(0, 0, canvas.width, canvas.height).data),
        width: canvas.width,
        height: canvas.height,
      };
    });
    const decoded = jsQR(new Uint8ClampedArray(qrImage.data), qrImage.width, qrImage.height);
    expect(decoded?.data).toBe(QR_EXAMPLE);

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "下载二维码" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("qrcode.png");
    const pngPath = test.info().outputPath("qrcode.png");
    await download.saveAs(pngPath);
    const png = await readFile(pngPath);
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    const pixels = await page.evaluate(async (bytes) => {
      const bitmap = await createImageBitmap(new Blob([Uint8Array.from(bytes)], { type: "image/png" }));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("无法读取下载的 PNG");
      context.drawImage(bitmap, 0, 0);
      bitmap.close();
      return { width: canvas.width, height: canvas.height,
        data: Array.from(context.getImageData(0, 0, canvas.width, canvas.height).data) };
    }, Array.from(png));
    expect(jsQR(new Uint8ClampedArray(pixels.data), pixels.width, pixels.height)?.data).toBe(QR_EXAMPLE);
    await expect(page.getByRole("status")).toContainText("二维码已下载，文件名为 qrcode.png。");
  });
});

test.describe("重点文本工具浏览器流程", () => {
  test("Base64 可以载入示例、往返处理中文并提示非法输入", async ({ page }) => {
    await page.goto("/base64/");
    await expect(page.getByRole("heading", { name: "Base64加解密工具" })).toBeVisible();
    await expect(page.getByText("处理在当前设备完成，默认不会上传输入或结果。")).toBeVisible();

    const encodeInput = page.getByLabel("请输入要加密的文本");
    await page.getByRole("region", { name: "加密" }).getByRole("button", { name: "示例" }).click();
    await expect(encodeInput).toHaveValue("你好，工具站");
    await page.getByRole("button", { name: "加密" }).click();
    await expect(page.getByLabel("加密结果")).toHaveValue("5L2g5aW977yM5bel5YW356uZ");
    const encode = page.getByRole("region", { name: "加密" });
    await encode.getByRole("button", { name: "复制" }).click();
    await expect(encode.getByRole("status")).toHaveText("已复制");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("5L2g5aW977yM5bel5YW356uZ");
    await encodeInput.fill("新文本");
    await expect(encode.getByRole("button", { name: "复制" })).toBeDisabled();
    await expect(encode.getByRole("status")).toBeEmpty();

    await page.getByRole("region", { name: "解密" }).getByRole("button", { name: "示例" }).click();
    await page.getByRole("button", { name: "解密" }).click();
    await expect(page.getByLabel("解密结果")).toHaveValue("你好，工具站");
    const decode = page.getByRole("region", { name: "解密" });
    await decode.getByRole("button", { name: "复制" }).click();
    await expect(decode.getByRole("status")).toHaveText("已复制");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("你好，工具站");
    await page.getByLabel("请输入要解密的Base64字符串").fill("***");
    await page.getByRole("button", { name: "解密" }).click();
    await expect(page.locator('p[role="alert"]')).toContainText("有效的 UTF-8 Base64");
  });

  test("URL 编码可以载入示例、往返处理中文并提示非法输入", async ({ page }) => {
    await page.goto("/urlencode/");
    await expect(page.getByRole("heading", { name: "URL编码/解码" })).toBeVisible();
    await expect(page.getByText("处理在当前设备完成，默认不会上传输入或结果。")).toBeVisible();

    const input = page.getByLabel("待处理的文本");
    const result = page.getByLabel("处理结果");
    await page.getByRole("button", { name: "示例" }).click();
    await expect(input).toHaveValue("https://例子.cn/搜索?q=中文");
    await page.getByRole("button", { name: "UrlEncode编码" }).click();
    await expect(result).toHaveValue("https%3A%2F%2F%E4%BE%8B%E5%AD%90.cn%2F%E6%90%9C%E7%B4%A2%3Fq%3D%E4%B8%AD%E6%96%87");
    await input.fill(await result.inputValue());
    await page.getByRole("button", { name: "UrlDecode解码" }).click();
    await expect(result).toHaveValue("https://例子.cn/搜索?q=中文");
    const copy = page.getByRole("button", { name: "复制结果" });
    await copy.click();
    await expect(page.getByText("已复制")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("https://例子.cn/搜索?q=中文");
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => { throw new DOMException("Denied", "NotAllowedError"); };
    });
    await copy.click();
    await expect(page.getByText("复制失败，请手动复制")).toBeVisible();
    await expect(result).toHaveValue("https://例子.cn/搜索?q=中文");
    await input.fill("%E0%A4%A");
    await expect(copy).toBeDisabled();
    await expect(page.getByText("复制失败，请手动复制")).toBeHidden();
    await page.getByRole("button", { name: "UrlDecode解码" }).click();
    await expect(page.locator('p[role="alert"]')).toContainText("有效的 URL 编码");
  });

  test("Hash 计算器可以生成 MD5 并提示空输入", async ({ page }) => {
    await page.goto("/hashcalculator/");
    await expect(page.getByRole("heading", { name: "Hash计算器" })).toBeVisible();
    await expect(page.getByText("计算仅在当前浏览器完成，不会上传输入。")).toBeVisible();
    await page.getByRole("button", { name: "示例" }).click();
    await page.getByRole("button", { name: "计算哈希" }).click();
    await expect(page.getByLabel("哈希结果")).toHaveValue("5d41402abc4b2a76b9719d911017c592");
    const copy = page.getByRole("button", { name: "复制结果" });
    await copy.click();
    await expect(page.getByText("已复制")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("5d41402abc4b2a76b9719d911017c592");
    await page.getByRole("button", { name: "清空" }).click();
    await expect(copy).toBeDisabled();
    await expect(page.getByText("已复制")).toBeHidden();
    await page.getByRole("button", { name: "计算哈希" }).click();
    await expect(page.locator('p[role="alert"]')).toContainText("请输入要计算哈希的文本");
  });

  test("单位换算可以完成长度换算并提示非法输入", async ({ page }) => {
    await page.goto("/unit/");
    await expect(page.getByRole("heading", { name: "单位换算" })).toBeVisible();
    await expect(page.getByText("换算仅在当前浏览器完成，不会上传输入。")).toBeVisible();
    const meters = page.getByLabel("米(m)", { exact: true });
    const copy = page.getByRole("button", { name: "复制全部结果" });
    await expect(copy).toBeDisabled();
    await page.getByRole("button", { name: "示例" }).click();
    await expect(meters).toHaveValue("1000");
    await copy.click();
    await expect(page.getByText("已复制")).toBeVisible();
    const rows = (await page.evaluate(() => navigator.clipboard.readText())).split(/\r?\n/);
    expect(rows).toHaveLength(22);
    expect(rows.slice(0, 2)).toEqual(["公里(km)\t1", "米(m)\t1000"]);
    expect(rows).toContain("里\t2");
    await meters.fill("1");
    await expect(copy).toBeDisabled();
    await expect(page.getByText("已复制")).toBeHidden();
    await expect(page.getByLabel("厘米(cm)")).toHaveValue("");
    await meters.press("Enter");
    await expect(page.getByLabel("厘米(cm)")).toHaveValue("100");
    await meters.fill("9".repeat(1024));
    await meters.press("Enter");
    await expect(page.getByText("换算结果超出数值范围")).toBeVisible();
    await expect(copy).toBeDisabled();
    await meters.fill("abc");
    await meters.press("Enter");
    await expect(page.locator('p[role="alert"]')).toContainText("请输入有效的长度数值");
    await page.getByRole("button", { name: "清除全部" }).click();
    await expect(meters).toHaveValue("");
    await expect(page.getByText("请输入有效的长度数值")).toBeHidden();
    await page.getByRole("button", { name: "温度" }).click();
    await expect(page.getByLabel("摄氏度(℃)")).toHaveValue("");
    await page.getByRole("button", { name: "示例" }).click();
    await expect(page.getByLabel("华氏度(℉)")).toHaveValue("33.8");
  });
});

test("本地偏好支持收藏、相关跳转、最近使用和清除", async ({ page }) => {
  await page.goto("/json/");
  const indent = page.getByLabel("缩进");
  await indent.selectOption("4");
  await page.getByLabel("代码").fill('{"private":123}');
  await page.getByRole("button", { name: "收藏", exact: true }).click();
  await expect(page.getByRole("button", { name: "已收藏" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("xiaozhan.tools.v1"))).not.toContain("private");
  await page.getByRole("navigation", { name: "相关工具" }).getByRole("link", { name: "URL编码/解码" }).click();
  await expect(page.getByLabel("待处理的文本")).toHaveValue("");
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "最近使用" }).getByRole("link").first()).toHaveText("URL编码/解码");
  await page.getByRole("navigation", { name: "我的收藏" }).getByRole("link", { name: "JSON格式化与校验" }).click();
  await expect(indent).toHaveValue("4");
  await page.goto("/privacy/");
  await page.getByRole("button", { name: "清除工具记录" }).click();
  await expect(page.getByText("已清除收藏、最近使用和工具偏好。")).toBeVisible();
  await page.goto("/json/");
  await expect(indent).toHaveValue("2");
  await expect(page.getByRole("button", { name: "收藏", exact: true })).toBeVisible();
});

test("PDF 和图片样例在本地载入并可直接处理", async ({ page }) => {
  await page.goto("/mergepdf/");
  await page.getByRole("button", { name: "载入示例" }).click();
  await expect(page.getByText("共 2 份文件，2 页")).toBeVisible();
  await page.getByRole("button", { name: "上移封面.pdf" }).click();
  await expect(page.getByRole("list", { name: "文件顺序" }).getByRole("listitem").first()).toContainText("封面.pdf");
  await expect(page.getByRole("button", { name: "合并并下载" })).toBeEnabled();
  await page.goto("/imagecompress/");
  await page.getByRole("button", { name: "载入示例" }).click();
  await expect(page.getByText(/共 2 张图片/)).toBeVisible();
  await page.getByRole("button", { name: "压缩图片" }).click();
  await expect(page.getByText(/已压缩 2 张图片/)).toBeVisible();
});
