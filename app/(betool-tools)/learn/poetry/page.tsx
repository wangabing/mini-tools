import type { Metadata } from "next";
import { LearningHeader } from "@/components/betool/learning/LearningHeader";
import { PoetryQuery } from "@/components/betool/learning/LearningQueries";
import { getSiteUrlForPath } from "@/src/config/site";
import styles from "@/components/betool/learning/learning.module.css";

export const metadata: Metadata = {
  title: "古诗词查询",
  description: "按题名、作者和诗句查询唐诗，阅读原文及出处。",
  alternates: { canonical: getSiteUrlForPath("/learn/poetry/") },
};

export default function PoetryPage() {
  return <main className={styles.page}>
    <LearningHeader title="古诗词查询" />
    <PoetryQuery />
  </main>;
}
