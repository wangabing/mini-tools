"use client";

import { useEffect, useState, type ComponentType } from "react";

type ToolProps = { slug: string; basePath?: string };
type ToolComponent = ComponentType<ToolProps>;

const loaders: Record<string, () => Promise<ToolComponent>> = {
  academic: () => import("./academic/AcademicTool").then((module) => module.AcademicTool),
  devText: () => import("./devText/DevTextTool").then((module) => module.DevTextTool),
  media: () => import("./media/MediaTool").then((module) => module.MediaTool),
  other: () => import("./other/OtherTool").then((module) => module.OtherTool),
};

export function ToolLoader({ slug, category, basePath = "" }: ToolProps & { category: string }) {
  const [Tool, setTool] = useState<ToolComponent>();

  useEffect(() => {
    let mounted = true;
    const load = loaders[category];
    if (!load) return () => { mounted = false; };
    void load().then((component) => {
      if (mounted) setTool(() => component);
    });
    return () => { mounted = false; };
  }, [category]);

  if (!Tool) return <p role="status">正在加载工具…</p>;
  return <Tool slug={slug} basePath={basePath} />;
}
