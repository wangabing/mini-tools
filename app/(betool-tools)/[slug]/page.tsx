import { Favorite } from "@/components/betool/LocalTools";
import { ToolGuide, toolMetadata } from "@/components/betool/ToolGuide";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getGitHubPagesBasePath } from "@/src/config/site";
import { BETOOL_BASIC_TOOLS, BETOOL_TOOLS, BETOOL_TOOL_SLUGS } from "@/src/data/betool";
import { ToolLoader } from "@/components/betool/ToolLoader";
import styles from "@/components/betool/betool-tools.module.css";

type PageProps = { params: Promise<{ slug: string }> };

const categories: Record<string, "academic" | "devText" | "media" | "other"> = {
  cate_2: "devText",
  cate_3: "devText",
  cate_4: "academic",
  cate_8: "academic",
  cate_9: "academic",
  cate_5: "media",
  cate_10: "media",
  cate_7: "other",
};

export const dynamicParams = false;

export function generateStaticParams() {
  return BETOOL_TOOL_SLUGS.filter((slug) => !BETOOL_BASIC_TOOLS.some((tool) => tool === slug))
    .map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  return toolMetadata(slug);
}

export default async function ToolPage({ params }: PageProps) {
  const { slug } = await params;
  const tool = BETOOL_TOOLS.find((entry) => entry.slug === slug);
  if (!tool) notFound();

  const category = categories[tool.category];
  if (!category) notFound();

  return (
    <main className={styles.workbench}>
      <header className={styles.panel}><h1>{tool.title}</h1><Favorite slug={slug} /></header>
      <Suspense>
        <ToolLoader slug={slug} category={category} basePath={getGitHubPagesBasePath()} />
      </Suspense>
      <ToolGuide slug={slug} />
    </main>
  );
}
