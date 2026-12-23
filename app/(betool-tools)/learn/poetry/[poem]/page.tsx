import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LearningHeader } from "@/components/betool/learning/LearningHeader";
import { getSiteUrlForPath } from "@/src/config/site";
import styles from "@/components/betool/learning/learning.module.css";
import { POETRY_SOURCE, TANG_POEMS } from "@/src/data/tang-poetry";

type PoetryPageProps = { params: Promise<{ poem: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return TANG_POEMS.map(({ slug }) => ({ poem: slug }));
}

export async function generateMetadata({ params }: PoetryPageProps): Promise<Metadata> {
  const { poem } = await params;
  const entry = TANG_POEMS.find(({ slug }) => slug === poem);
  return entry ? {
    title: `${entry.title} · ${entry.author}`,
    description: entry.lines[0],
    alternates: { canonical: getSiteUrlForPath(`/learn/poetry/${entry.slug}/`) },
  } : {};
}

export default async function PoemPage({ params }: PoetryPageProps) {
  const { poem } = await params;
  const entry = TANG_POEMS.find(({ slug }) => slug === poem);
  if (!entry) notFound();

  return <main className={styles.page}>
    <LearningHeader title={entry.title} href="/learn/poetry/" label="古诗词查询" />
    <article className={styles.poem}>
      <p className={styles.author}>唐 · {entry.author}</p>
      <div className={styles.verse}>
        {entry.lines.map((line, index) => <p key={index}>{line}</p>)}
      </div>
      {entry.note && <p className={styles.note}>{entry.note}</p>}
      <p className={styles.source}>出处 <a href={POETRY_SOURCE.url}>{POETRY_SOURCE.label}</a></p>
      <details className={styles.original}>
        <summary>查看底本繁体</summary>
        <p>{entry.originalTitle} · {entry.originalAuthor}</p>
        {entry.originalLines.map((line, index) => <p key={index}>{line}</p>)}
      </details>
    </article>
  </main>;
}
