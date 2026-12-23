import { describe, expect, it } from "vitest";
import { BETOOL_TOOLS } from "@/src/data/betool";
import { matchesLearningQuery } from "@/src/data/learning-search";
import { TANG_EVENTS, TANG_PERIODS } from "@/src/data/tang-history";
import { TANG_POEMS } from "@/src/data/tang-poetry";
import { POPULAR_TOOL_SLUGS, POPULAR_TOOL_TASKS } from "@/src/data/tool-priorities";
import { searchTools } from "@/src/data/tool-search";

describe("工具搜索", () => {
  it.each([
    ["合并pdf", "/mergepdf/"],
    ["ｐｄｆ 合并", "/mergepdf/"],
    ["JSON 美化", "/json/"],
    ["pdf 压缩", "/compresspdf/"],
    ["唐诗三百首", "/learn/poetry/"],
  ])("将 %s 的首选结果指向 %s", (query, href) => {
    expect(searchTools(query)[0]?.href).toBe(href);
  });

  it("要求输入的每个关键词都能匹配", () => {
    expect(searchTools("JSON 水印")).toEqual([]);
  });
});

describe("首页高频工具", () => {
  it("每个优先入口都存在目录数据和任务说明", () => {
    expect(new Set(POPULAR_TOOL_SLUGS).size).toBe(POPULAR_TOOL_SLUGS.length);
    for (const slug of POPULAR_TOOL_SLUGS) {
      expect(BETOOL_TOOLS.some((tool) => tool.slug === slug)).toBe(true);
      expect(POPULAR_TOOL_TASKS[slug]).toMatch(/\S/);
    }
  });
});

describe("学习目录数据", () => {
  it("按诗句查到同一个版本的原文、繁体和常见异文", () => {
    const poem = TANG_POEMS.find(({ slug }) => slug === "jing-ye-si")!;
    const fields = [poem.title, poem.lines.join(""), poem.originalLines.join(""), ...poem.aliases!];
    for (const query of ["床前看月光", "牀前看月光", "床前明月光"]) {
      expect(matchesLearningQuery(query, fields)).toBe(true);
    }
    expect(poem.lines[0]).toBe("床前看月光，疑是地上霜。");
    expect(new Set(TANG_POEMS.map(({ slug }) => slug)).size).toBe(TANG_POEMS.length);
  });

  it("为年表事件提供唯一条目、出典和可用的时期筛选", () => {
    expect(new Set(TANG_EVENTS.map(({ id }) => id)).size).toBe(TANG_EVENTS.length);
    expect(TANG_EVENTS.map(({ year }) => year)).toEqual(TANG_EVENTS.map(({ year }) => year).toSorted((a, b) => a - b));
    for (const event of TANG_EVENTS) {
      expect(event.chapter).toBeGreaterThanOrEqual(185);
      expect(TANG_PERIODS.filter(({ start, end }) => event.year >= start && event.year <= end)).toHaveLength(1);
    }
  });
});
