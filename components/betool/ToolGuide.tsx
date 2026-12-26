import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_NAME } from "@/src/config/brand";
import { getSiteUrlForPath } from "@/src/config/site";
import { BETOOL_TOOLS } from "@/src/data/betool";
import { guideFor } from "@/src/data/tool-guides";
import styles from "./betool-tools.module.css";

export function toolMetadata(slug: string): Metadata {
  const tool = BETOOL_TOOLS.find((entry) => entry.slug === slug);
  if (!tool) return {};
  const { title } = tool;
  const description = guideFor(slug)?.description ?? tool.description;
  const url = getSiteUrlForPath(`/${slug}/`);
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: "website", locale: "zh_CN", siteName: BRAND_NAME, title, description, url },
    twitter: { card: "summary", title, description },
  };
}

export function ToolGuide({ slug }: { slug: string }) {
  const guide = guideFor(slug);
  if (!guide) return null;
  return <section className={styles.guide} aria-label="使用说明">
    <nav aria-label="相关工具">
      <strong>相关工具</strong>
      {guide.related.map((id) => {
        const tool = BETOOL_TOOLS.find((entry) => entry.slug === id);
        if (!tool) throw new Error(`找不到相关工具 ${id}`);
        return <Link key={id} href={tool.href} prefetch={false}>{tool.title}</Link>;
      })}
    </nav>
    <p>{guide.description}</p>
    <p><strong>示例</strong>　{guide.example}</p>
    <details><summary>{guide.question}</summary><p>{guide.answer}</p></details>
  </section>;
}
