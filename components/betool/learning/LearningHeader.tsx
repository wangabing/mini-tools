import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import styles from "./learning.module.css";

export function LearningHeader({ title, href = "/learn/", label = "学习查询" }: {
  title: string;
  href?: string;
  label?: string;
}) {
  return <header className={styles.header}>
    <Link href={href}><ArrowLeft size={16} aria-hidden="true" />{label}</Link>
    <h1>{title}</h1>
  </header>;
}
