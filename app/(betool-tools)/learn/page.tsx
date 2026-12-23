import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LEARNING_TOOLS } from "@/src/data/learning-tools";
import { getSiteUrlForPath } from "@/src/config/site";
import { LearningHeader } from "@/components/betool/learning/LearningHeader";
import styles from "@/components/betool/learning/learning.module.css";

export const metadata: Metadata = { title: "学习查询", alternates: { canonical: getSiteUrlForPath("/learn/") } };

export default function LearningPage() {
  return <main className={styles.page}>
    <LearningHeader title="学习查询" href="/" label="实用工具" />
    <ul className={styles.poemList}>
      {LEARNING_TOOLS.map((tool) => <li key={tool.href}>
        <Link href={tool.href}>
          <strong>{tool.title}</strong>
          <span>{tool.description}</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </li>)}
    </ul>
  </main>;
}
