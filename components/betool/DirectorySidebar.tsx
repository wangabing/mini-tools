"use client";

import { BookOpen, ChevronDown, Coffee, LayoutGrid, Shield } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./betool.module.css";

type DirectorySidebarProps = {
  brand: ReactNode;
  categories: readonly { id: string; name: string }[];
  categoriesExpanded: boolean;
  activeCategory?: string;
  onToggleCategories: () => void;
  onCategorySelect: (id: string) => void;
  onClose: () => void;
};

export function DirectorySidebar({
  brand,
  categories,
  categoriesExpanded,
  activeCategory,
  onToggleCategories,
  onCategorySelect,
  onClose,
}: DirectorySidebarProps) {
  return (
    <div className={styles.sideContent}>
      {brand}
      <nav className={styles.navigation} aria-label="工具分类">
        <button
          type="button"
          className={styles.navItem}
          aria-expanded={categoriesExpanded}
          data-active={Boolean(activeCategory)}
          onClick={onToggleCategories}
        >
          <LayoutGrid size={18} aria-hidden="true" />
          <span>分类</span>
          <ChevronDown className={styles.categoryChevron} size={15} aria-hidden="true" />
        </button>
        {categoriesExpanded && categories.map(({ id, name }) => (
          <button
            className={`${styles.navItem} ${styles.categoryItem}`}
            type="button"
            aria-current={activeCategory === id ? "location" : undefined}
            key={id}
            onClick={() => onCategorySelect(id)}
          >
            {name}
          </button>
        ))}
        <Link className={styles.navItem} href="/learn/" prefetch={false} onClick={onClose}>
          <BookOpen size={18} aria-hidden="true" />
          学习查询
        </Link>
        <Link className={styles.navItem} href="/donate/" prefetch={false} onClick={onClose}>
          <Coffee size={18} aria-hidden="true" />
          支持项目
        </Link>
        <Link className={styles.navItem} href="/privacy/" prefetch={false} onClick={onClose}>
          <Shield size={18} aria-hidden="true" />
          隐私说明
        </Link>
      </nav>
    </div>
  );
}
