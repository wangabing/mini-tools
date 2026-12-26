import { LocalTools } from "./LocalTools";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import brandIcon from "@/app/icon.png";
import { BRAND_NAME, BRAND_SLOGAN } from "@/src/config/brand";
import { BETOOL_CATEGORIES, BETOOL_TOOLS } from "@/src/data/betool";
import { LEARNING_TOOLS } from "@/src/data/learning-tools";
import { POPULAR_TOOL_SLUGS, POPULAR_TOOL_TASKS } from "@/src/data/tool-priorities";
import { DirectoryShell } from "./DirectoryShell";
import styles from "./betool.module.css";

export function BeToolDirectory({ basePath, children }: { basePath: string; children?: ReactNode }) {
  const assetRoot = `${basePath}/betool/`;
  const popularTools = POPULAR_TOOL_SLUGS.map((slug) => {
    const tool = BETOOL_TOOLS.find((entry) => entry.slug === slug);
    return tool ? { ...tool, task: POPULAR_TOOL_TASKS[slug] } : undefined;
  }).filter((tool): tool is NonNullable<typeof tool> => Boolean(tool));

  const catalog = children ?? (
    <main className={styles.catalog} aria-label="小站工具目录">
      <section className={styles.quickTools} aria-labelledby="popular-tools-title">
        <div className={styles.quickToolsHeading}>
          <h2 id="popular-tools-title">常用工具</h2>
          <span>优先处理高频小任务</span>
        </div>
        <nav aria-label="常用工具入口">
          {popularTools.map((tool) => (
            <Link key={tool.slug} href={tool.href} prefetch={false}>
              <strong>{tool.title}</strong>
              <span>{tool.task}</span>
            </Link>
          ))}
        </nav>
      </section>
      <LocalTools titles={Object.fromEntries(BETOOL_TOOLS.filter(({ href }) => !href.includes("?")).map(({ slug, title }) => [slug, title]))} />
      <nav className={styles.learningLinks} aria-label="学习查询">
        <Link href="/learn/" prefetch={false}>学习查询</Link>
        {LEARNING_TOOLS.map(({ title, href }) => <Link key={href} href={href} prefetch={false}>{title}</Link>)}
      </nav>
      {BETOOL_CATEGORIES.map(({ id, name, tools }) => (
        <section key={id} aria-labelledby={id}>
          <h2 className={styles.categoryTitle} id={id}>{name}</h2>
          <div className={styles.cards}>
            {tools.map((tool) => (
              <Link className={styles.card} key={tool.href} href={tool.href} prefetch={false}>
                <div className={styles.cardHeader}>
                  <Image src={assetRoot + tool.icon} alt="" width={40} height={40} unoptimized />
                  <div className={styles.cardHeading}>
                    <h3 title={tool.title}>{tool.title}</h3>
                    <span>{name}</span>
                  </div>
                </div>
                <p title={tool.description}>{tool.description}</p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </main>
  );

  const brand = (
    <Link className={styles.brand} href="/">
      <Image src={brandIcon} alt="" width={46} height={46} priority unoptimized />
      <span className={styles.brandWordmark}><strong>{BRAND_NAME}</strong><small>{BRAND_SLOGAN}</small></span>
    </Link>
  );

  return (
    <DirectoryShell
      brand={brand}
      categories={BETOOL_CATEGORIES.map(({ id, name }) => ({ id, name }))}
      year={new Date().getFullYear()}
    >
      {catalog}
    </DirectoryShell>
  );
}
