import { afterEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { ClearTools, Favorite, LocalTools } from "@/components/betool/LocalTools";
import { preferences } from "@/components/betool/local-tools";
import { JsonTool } from "@/components/betool/devText/JsonTool";
import { ImageCompressionTool } from "@/components/betool/media/ImageTools";
import { BETOOL_TOOL_SLUGS } from "@/src/data/betool";
import { guides } from "@/src/data/tool-guides";
import { POPULAR_TOOL_SLUGS } from "@/src/data/tool-priorities";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

it("收藏与最近打开同步，去重保留六项，清除时保留其他站点数据", () => {
  localStorage.setItem("other", "keep");
  const titles = Object.fromEntries(POPULAR_TOOL_SLUGS.map((id) => [id, id]));
  const page = (slug: string) => <><Favorite slug={slug} /><LocalTools titles={titles} /><ClearTools /></>;
  const view = render(page("json"));
  fireEvent.click(screen.getByRole("button", { name: "收藏" }));
  for (const slug of POPULAR_TOOL_SLUGS) view.rerender(page(slug));
  view.rerender(page("unit"));
  const recent = within(screen.getByRole("navigation", { name: "最近使用" })).getAllByRole("link");
  expect(recent).toHaveLength(6);
  expect(recent[0]).toHaveAttribute("href", expect.stringMatching(/^\/unit\/?$/));
  expect(within(screen.getByRole("navigation", { name: "我的收藏" })).getByRole("link")).toHaveAttribute("href", expect.stringMatching(/^\/json\/?$/));
  view.rerender(page("json"));
  fireEvent.click(screen.getByRole("button", { name: "已收藏" }));
  expect(screen.queryByText("我的收藏")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "清除工具记录" }));
  expect(screen.queryByText("最近使用")).toBeNull();
  expect(localStorage.getItem("other")).toBe("keep");
});

it("偏好跨页面保留，输入不写入存储，清除后还原默认值", () => {
  const view = render(<JsonTool />);
  fireEvent.change(screen.getByLabelText("代码"), { target: { value: "private" } });
  fireEvent.change(screen.getByLabelText("缩进"), { target: { value: "4" } });
  view.rerender(<ImageCompressionTool />);
  fireEvent.change(screen.getByRole("slider"), { target: { value: "38" } });
  expect(JSON.parse(localStorage.getItem("xiaozhan.tools.v1")!)).toEqual({ recent: [], favorites: [], indent: 4, quality: 38 });
  view.rerender(<JsonTool />);
  expect(screen.getByLabelText("缩进")).toHaveValue("4");
  view.rerender(<ImageCompressionTool />);
  expect(screen.getByRole("slider")).toHaveValue("38");
  view.rerender(<ClearTools />);
  fireEvent.click(screen.getByRole("button"));
  view.rerender(<JsonTool />);
  expect(screen.getByLabelText("缩进")).toHaveValue("2");
  view.rerender(<ImageCompressionTool />);
  expect(screen.getByRole("slider")).toHaveValue("75");
});

it("存储损坏或禁止访问时仍可操作", () => {
  expect(preferences("{")).toEqual(preferences(null));
  expect(preferences('{"quality":200,"favorites":["../",1]}')).toEqual(preferences(null));
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  render(<><Favorite slug="json" /><JsonTool /></>);
  fireEvent.click(screen.getByRole("button", { name: "收藏" }));
  expect(screen.getByRole("alert")).toHaveTextContent("未能保存收藏");
  fireEvent.change(screen.getByLabelText("缩进"), { target: { value: "4" } });
  expect(screen.getByLabelText("缩进")).toHaveValue("4");
});

it("重点工具的相邻任务都指向不同的有效工具", () => {
  for (const slug of POPULAR_TOOL_SLUGS) {
    const guide = guides[slug];
    expect(new Set([slug, ...guide.related]).size).toBe(3);
    for (const target of guide.related) expect(BETOOL_TOOL_SLUGS).toContain(target);
    for (const text of [guide.example, guide.question, guide.answer, guide.description]) expect(text).toMatch(/\S/);
  }
});

it("编辑 JSON 后清空旧格式化结果并禁用保存", () => {
  render(<JsonTool />);
  fireEvent.click(screen.getByRole("button", { name: "示例" }));
  expect(screen.getByRole("button", { name: "保存" })).toBeEnabled();
  fireEvent.change(screen.getByLabelText("代码"), { target: { value: "{}" } });
  expect(screen.getByLabelText("格式化结果")).toHaveValue("");
  expect(screen.getByRole("button", { name: "保存" })).toBeDisabled();
});
