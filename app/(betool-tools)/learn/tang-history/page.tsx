import type { Metadata } from "next";
import { LearningHeader } from "@/components/betool/learning/LearningHeader";
import { TangHistoryQuery } from "@/components/betool/learning/LearningQueries";
import { getSiteUrlForPath } from "@/src/config/site";
import styles from "@/components/betool/learning/learning.module.css";

export const metadata: Metadata = {
  title: "唐代大事查询",
  description: "按年份、时期和关键词查询唐代大事。",
  alternates: { canonical: getSiteUrlForPath("/learn/tang-history/") },
};

export default function TangHistoryPage() {
  return <main className={styles.page}>
    <LearningHeader title="唐代大事查询" />
    <TangHistoryQuery />
  </main>;
}
