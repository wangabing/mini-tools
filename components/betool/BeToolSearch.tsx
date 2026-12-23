"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import styles from "./betool.module.css";

type SearchResult = { title: string; href: string; description: string };

export function BeToolSearch() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [matches, setMatches] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);
  const listId = useId();
  const router = useRouter();

  async function updateMatches(value: string) {
    const currentRequest = ++requestId.current;
    setLoading(true);
    try {
      const { searchTools } = await import("@/src/data/tool-search");
      if (currentRequest === requestId.current) setMatches(searchTools(value));
    } catch {
      if (currentRequest === requestId.current) setMatches([]);
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }

  useEffect(() => {
    if (open) {
      document.getElementById(`${listId}-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [open, listId, activeIndex]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;

    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault();
        setOpen(true);
        const step = event.key === "ArrowDown" ? 1 : -1;
        if (open && matches.length) {
          setActiveIndex((index) => (index + step + matches.length) % matches.length);
        }
        break;
      }
      case "Enter":
        if (open && matches[activeIndex]) {
          event.preventDefault();
          setOpen(false);
          router.push(matches[activeIndex].href);
        }
        break;
      case "Escape":
        if (open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        }
        break;
    }
  }

  return (
    <div className={styles.search}>
      <input
        aria-label="搜索工具"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && matches.length ? `${listId}-${activeIndex}` : undefined}
        autoComplete="off"
        role="combobox"
        placeholder="输入关键词搜索，如文本、json、图片等"
        value={query}
        onBlur={() => setOpen(false)}
        onChange={(event) => {
          const value = event.target.value;
          setQuery(value);
          setActiveIndex(0);
          setOpen(true);
          void updateMatches(value);
        }}
        onClick={() => {
          setOpen(true);
          if (!matches.length) void updateMatches(query);
        }}
        onFocus={() => {
          setOpen(true);
          if (!matches.length) void updateMatches(query);
        }}
        onKeyDown={handleKeyDown}
      />
      <ChevronDown className={styles.searchChevron} size={15} aria-hidden="true" />

      {open && (
        <div className={styles.suggestions} id={listId} role="listbox" aria-label="匹配工具">
          {loading ? <div className={styles.noResults} role="status">正在准备搜索…</div>
            : matches.length ? matches.map((tool, index) => (
              <Link
                key={tool.href}
                href={tool.href}
                prefetch={false}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={activeIndex === index}
                tabIndex={-1}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => setOpen(false)}
              >
                {tool.title} - {tool.description}
              </Link>
            )) : <div className={styles.noResults} role="status">未找到匹配工具，试试「PDF」或「图片」。</div>}
        </div>
      )}
    </div>
  );
}
