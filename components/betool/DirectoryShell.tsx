"use client";

import { ArrowUpToLine, House, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { BRAND_NAME } from "@/src/config/brand";
import { BeToolSearch } from "./BeToolSearch";
import { DirectorySidebar } from "./DirectorySidebar";
import styles from "./betool.module.css";

export function DirectoryShell({
  children,
  brand,
  categories,
  year,
}: {
  children: ReactNode;
  brand: ReactNode;
  categories: readonly { id: string; name: string }[];
  year: number;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [categoriesExpanded, setCategoriesExpanded] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>();
  const [showBackToTop, setShowBackToTop] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    const updateScroll = () => setShowBackToTop(window.scrollY > 180);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  function closeDrawer() {
    drawer.current?.close();
  }

  function scrollToCategory(id: string) {
    closeDrawer();
    setActiveCategory(id);
    const category = document.getElementById(id);
    if (category) category.scrollIntoView({ behavior: "smooth" });
    else router.push(`/#${id}`);
  }

  function scrollHome() {
    closeDrawer();
    setActiveCategory(undefined);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const sidebar = (
    <DirectorySidebar
      brand={brand}
      categories={categories}
      categoriesExpanded={categoriesExpanded}
      activeCategory={activeCategory}
      onToggleCategories={() => setCategoriesExpanded((expanded) => !expanded)}
      onCategorySelect={scrollToCategory}
      onClose={closeDrawer}
    />
  );

  return (
    <div className={styles.directory} data-sidebar-collapsed={sidebarCollapsed}>
      <aside className={styles.sidebar}>{sidebar}</aside>
      <dialog
        ref={drawer}
        className={styles.drawer}
        aria-label="工具分类"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        {sidebar}
      </dialog>

      <div className={styles.content}>
        <header className={styles.toolbar}>
          <button
            className={`${styles.iconButton} ${styles.desktopToggle}`}
            type="button"
            aria-expanded={!sidebarCollapsed}
            aria-label={sidebarCollapsed ? "展开侧栏" : "收起侧栏"}
            title={sidebarCollapsed ? "展开侧栏" : "收起侧栏"}
            onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={24} /> : <PanelLeftClose size={24} />}
          </button>
          <button
            className={`${styles.iconButton} ${styles.mobileToggle}`}
            type="button"
            aria-label="打开工具分类"
            aria-haspopup="dialog"
            title="打开工具分类"
            onClick={() => drawer.current?.showModal()}
          >
            <PanelLeftOpen size={24} />
          </button>
          <Link href="/" className={styles.mobileBrand} onClick={scrollHome}>
            <span>{BRAND_NAME}</span>
          </Link>
          <Link
            className={`${styles.iconButton} ${styles.homeButton}`}
            href="/"
            aria-label={`${BRAND_NAME}首页`}
            title="首页"
            onClick={scrollHome}
          >
            <House size={22} />
          </Link>
          <BeToolSearch />
        </header>

        {children}

        <footer className={styles.footer}>
          © {year} <strong>{BRAND_NAME}</strong>
        </footer>
      </div>
      {showBackToTop && (
        <button
          className={styles.backToTop}
          type="button"
          aria-label="回到顶部"
          title="回到顶部"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <ArrowUpToLine size={18} />
        </button>
      )}
    </div>
  );
}
