"use client";

import { ArrowUpRight, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { matchesLearningQuery } from "@/src/data/learning-search";
import { TANG_POEMS } from "@/src/data/tang-poetry";
import { TANG_EVENTS, TANG_PERIODS, chapterLink } from "@/src/data/tang-history";
import styles from "./learning.module.css";

export function PoetryQuery() {
  const [query, setQuery] = useState("");
  const matches = TANG_POEMS.filter((poem) => matchesLearningQuery(query, [
    poem.title, poem.author, poem.lines.join(""), poem.originalTitle, poem.originalAuthor,
    poem.originalLines.join(""), ...(poem.aliases ?? []),
  ]));

  return <>
    <label className={styles.field}>
      <span>题名、作者或诗句</span>
      <span className={styles.searchInput}>
        <Search size={18} aria-hidden="true" />
        <input type="search" value={query} placeholder="例如：李白、白日依山尽" onChange={(event) => setQuery(event.target.value)} />
      </span>
    </label>
    <p className={styles.count} role="status">共 {matches.length} 首</p>
    {matches.length ? <ul className={styles.poemList}>
      {matches.map((poem) => <li key={poem.slug}>
        <Link href={`/learn/poetry/${poem.slug}/`}>
          <span className={styles.poemHeading}><strong>{poem.title}</strong><span>{poem.author}</span></span>
          <span className={styles.verseExcerpt}>{poem.lines[0]}</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </li>)}
    </ul> : <p>没有找到匹配的诗词。试试缩短诗句或只输入作者名。</p>}
  </>;
}

export function TangHistoryQuery() {
  const [query, setQuery] = useState("");
  const [period, setPeriod] = useState("");
  const [year, setYear] = useState("");
  const selectedPeriod = TANG_PERIODS.find((item) => item.id === period);
  const parsedYear = year.normalize("NFKC").trim();
  const invalidYear = Boolean(parsedYear) && (!/^\d{3,4}$/.test(parsedYear) || Number(parsedYear) < 618 || Number(parsedYear) > 907);
  const matches = invalidYear ? [] : TANG_EVENTS.filter((event) => (
    (!parsedYear || event.year === Number(parsedYear))
    && (!selectedPeriod || (event.year >= selectedPeriod.start && event.year <= selectedPeriod.end))
    && matchesLearningQuery(query, [event.title, event.summary, ...event.keywords])
  ));

  return <>
    <div className={styles.historyFilters}>
      <label className={styles.field}>
        <span>事件关键词</span>
        <span className={styles.searchInput}><Search size={18} aria-hidden="true" />
          <input type="search" value={query} placeholder="例如：玄武门、安史之乱" onChange={(event) => setQuery(event.target.value)} />
        </span>
      </label>
      <label className={styles.field}>
        <span>公元年份</span>
        <input inputMode="numeric" value={year} placeholder="618–907" maxLength={4}
          aria-invalid={invalidYear || undefined} aria-describedby={invalidYear ? "history-year-error" : undefined}
          onChange={(event) => setYear(event.target.value)} />
      </label>
      <div className={styles.field}>
        <label htmlFor="history-period">时期</label>
        <select id="history-period" value={period} onChange={(event) => setPeriod(event.target.value)}>
          <option value="">全部时期</option>
          {TANG_PERIODS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </div>
    </div>
    {invalidYear && <p id="history-year-error" className={styles.error} role="alert">请输入 618 到 907 之间的公元年份。</p>}
    <p className={styles.count} role="status">共 {matches.length} 条</p>
    {matches.length ? <ol className={styles.timeline}>
      {matches.map((event) => <li key={event.id}>
        <time dateTime={String(event.year).padStart(4, "0")}>{event.year} 年</time>
        <div>
          <h2>{event.title}</h2>
          <p>{event.summary}</p>
          <a href={chapterLink(event.chapter)} rel="noreferrer">《资治通鉴》卷 {event.chapter}<ArrowUpRight size={14} aria-hidden="true" /></a>
        </div>
      </li>)}
    </ol> : !invalidYear && <p>首批年表中没有匹配事件。可以取消时期筛选或换个关键词。</p>}
  </>;
}
