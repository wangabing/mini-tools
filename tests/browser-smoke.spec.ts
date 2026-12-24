import { expect, test } from "@playwright/test";

test.describe("JSON 工具浏览器流程", () => {
  test("桌面用户可以格式化、排序、复制和保存 JSON", async ({ page }) => {
    const mutations: string[] = [];
    const consoleErrors: string[] = [];
    page.on("request", (request) => {
      if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) mutations.push(request.method());
    });
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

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
    await expect(mutations).toEqual([]);
    await expect(consoleErrors).toEqual([]);
  });

  test("移动视口可以完成输入且页面不横向溢出", async ({ page }) => {
    await page.goto("/json/");
    await page.getByLabel("代码").fill('{"mobile":true}');
    await page.getByRole("button", { name: "校验/格式化" }).click();
    await expect(page.getByLabel("格式化结果")).toHaveValue(`{
  "mobile": true
}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
