"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { savePreferences, usePreferences } from "./local-tools";
import styles from "./local-tools.module.css";

export function Favorite({ slug }: { slug: string }) {
  const { favorites } = usePreferences();
  const active = favorites.includes(slug);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    savePreferences(({ recent }) => ({ recent: [slug, ...recent.filter((item) => item !== slug)].slice(0, 6) }));
  }, [slug]);

  return <span className={styles.control}>
    <button type="button" aria-pressed={active} onClick={() => {
      setFailed(!savePreferences(({ favorites }) => ({
        favorites: active ? favorites.filter((item) => item !== slug) : [slug, ...favorites],
      })));
    }}>
      <span aria-hidden="true">{active ? "★" : "☆"}</span> {active ? "已收藏" : "收藏"}
    </button>
    {failed && <small role="alert">浏览器未能保存收藏</small>}
  </span>;
}

export function LocalTools({ titles }: { titles: Record<string, string> }) {
  const { recent, favorites } = usePreferences();
  function links(label: string, list: string[]) {
    const visible = list.filter((id) => Object.hasOwn(titles, id));
    return visible.length > 0 && <nav aria-label={label}>
      <strong>{label}</strong>
      {visible.map((id) => <Link key={id} href={`/${id}/`} prefetch={false}>{titles[id]}</Link>)}
    </nav>;
  }
  if (![...recent, ...favorites].some((id) => Object.hasOwn(titles, id))) return null;
  return <div className={styles.shelf}>
    {links("我的收藏", favorites)}
    {links("最近使用", recent)}
    <Link className={styles.manage} href="/privacy/" prefetch={false}>管理本地记录</Link>
  </div>;
}

export function ClearTools() {
  const [message, setMessage] = useState("");
  return <div className={styles.control}>
    <button type="button" onClick={() => setMessage(savePreferences(null)
      ? "已清除收藏、最近使用和工具偏好。" : "无法访问本地存储，请在浏览器设置中清除。")}>清除工具记录</button>
    <span role="status">{message}</span>
  </div>;
}
