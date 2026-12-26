import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BeToolWorkbench } from "@/components/betool/BeToolWorkbench";
import { educationTools } from "@/components/betool/academic/EducationTools";
import { HashCalculator } from "@/components/betool/devText/code-tools";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
let clipboardText = "";
beforeEach(() => {
  clipboardText = "";
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      readText: vi.fn(async () => clipboardText),
      writeText: vi.fn(async (value: string) => { clipboardText = value; }),
    },
  });
});
afterEach(() => vi.restoreAllMocks());

it("单位示例可复制为两列，重新输入或溢出时不提供旧结果", async () => {
  const user = userEvent.setup();
  render(<educationTools.unit />);
  const copy = () => screen.getByRole("button", { name: "复制全部结果" });
  const meters = screen.getByLabelText("米(m)");
  expect(copy()).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "示例" }));
  expect(meters).toHaveValue("1000");
  await user.click(copy());
  expect(screen.getByRole("status")).toHaveTextContent("已复制");
  const rows = (await navigator.clipboard.readText()).split("\n");
  expect(rows).toHaveLength(22);
  expect(rows.slice(0, 2)).toEqual(["公里(km)\t1", "米(m)\t1000"]);
  expect(rows).toContain("里\t2");

  await user.clear(meters);
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
  expect(copy()).toBeDisabled();
  expect(screen.getByLabelText("厘米(cm)")).toHaveValue("");
  await user.keyboard("{Enter}");
  expect(screen.getByRole("alert")).toHaveTextContent("请输入有效的长度数值");
  fireEvent.change(meters, { target: { value: "9".repeat(1024) } });
  await user.keyboard("{Enter}");
  expect(screen.getByRole("alert")).toHaveTextContent("换算结果超出数值范围");
  expect(copy()).toBeDisabled();
  await user.clear(meters);
  await user.keyboard("1{Enter}");
  expect(screen.getByLabelText("厘米(cm)")).toHaveValue("100");
  expect(copy()).toBeEnabled();
});

it("URL 写入被拒绝时保留结果，重试成功后编辑文本会清除反馈", async () => {
  const user = userEvent.setup();
  render(<BeToolWorkbench tool="urlencode" />);
  await user.click(screen.getByRole("button", { name: "示例" }));
  await user.click(screen.getByRole("button", { name: "UrlEncode编码" }));
  const copy = screen.getByRole("button", { name: "复制结果" });
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new DOMException("Denied", "NotAllowedError"));
  await user.click(copy);
  expect(screen.getByRole("status")).toHaveTextContent("复制失败，请手动复制");
  const expected = encodeURIComponent("https://例子.cn/搜索?q=中文");
  expect(screen.getByLabelText("处理结果")).toHaveValue(expected);
  await user.click(copy);
  expect(await navigator.clipboard.readText()).toBe(expected);
  expect(screen.getByRole("status")).toHaveTextContent("已复制");
  await user.clear(screen.getByLabelText("待处理的文本"));
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
  expect(screen.getByRole("button", { name: "复制结果" })).toBeDisabled();
});

it("Base64 只复制当前分区的结果", async () => {
  const user = userEvent.setup();
  render(<BeToolWorkbench tool="base64" />);
  for (const [name, expected] of [["加密", "5L2g5aW977yM5bel5YW356uZ"], ["解密", "你好，工具站"]]) {
    const region = within(screen.getByRole("region", { name }));
    await user.click(region.getByRole("button", { name: "示例" }));
    await user.click(region.getByRole("button", { name }));
    await user.click(region.getByRole("button", { name: "复制" }));
    expect(await navigator.clipboard.readText()).toBe(expected);
    expect(region.getByRole("status")).toHaveTextContent("已复制");
  }
});

it("哈希复制后切换算法会清除反馈", async () => {
  const user = userEvent.setup();
  render(<HashCalculator />);
  await user.click(screen.getByRole("button", { name: "示例" }));
  await user.click(screen.getByRole("button", { name: "计算哈希" }));
  await waitFor(() => expect(screen.getByLabelText("哈希结果")).toHaveValue("5d41402abc4b2a76b9719d911017c592"));
  await user.click(screen.getByRole("button", { name: "复制结果" }));
  expect(await navigator.clipboard.readText()).toBe("5d41402abc4b2a76b9719d911017c592");
  expect(screen.getByRole("status")).toHaveTextContent("已复制");
  await user.selectOptions(screen.getByLabelText("哈希算法"), "SHA-256");
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});
