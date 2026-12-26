"use client";

import { Favorite } from "./LocalTools";
import { useState, type ReactNode } from "react";
import type { BeToolLocalTool } from "@/src/data/betool";
import { decodeBase64, decodeUrl, encodeBase64, encodeUrl, validateUuidCount } from "./basic-tools";
import styles from "./betool-tools.module.css";
import { useCopy } from "./useCopy";

const toolContent = {
  urlencode: { title: "URL编码/解码", description: "在浏览器本地进行 URL 编码和解码，不上传输入。" },
  base64: {
    title: "Base64加解密工具",
    description: "在浏览器本地进行 Base64 编码和解码，支持中文文本和数据传输场景。",
  },
  uuid: { title: "UUID生成器", description: "在浏览器本地生成 1 到 100 个 UUID，不上传生成结果。" },
};

const URL_EXAMPLE = "https://例子.cn/搜索?q=中文";
const BASE64_EXAMPLE = "你好，工具站";
const BASE64_ENCODED_EXAMPLE = "5L2g5aW977yM5bel5YW356uZ";

function CopyButton({ value, label = "复制", primary = false }: {
  value: string;
  label?: string;
  primary?: boolean;
}) {
  const { copy, status, disabled } = useCopy(value);

  return (
    <span className={styles.copyControl}>
      <button type="button" data-variant={primary ? "primary" : undefined} onClick={copy} disabled={disabled}>
        {label}
      </button>
      <span className={styles.message} role="status">{status}</span>
    </span>
  );
}

function ResultField({ value, label }: { value: string; label: string }) {
  return <textarea aria-label={label} placeholder={label} value={value} readOnly spellCheck={false} />;
}

function UrlCodec() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  function transform(convert: (value: string) => string) {
    try {
      setResult(convert(input));
      setError("");
    } catch (cause) {
      setResult("");
      setError(cause instanceof Error ? cause.message : "输入不是有效的 URL 编码");
    }
  }

  return (
    <div className={`${styles.panel} ${styles.urlCodec}`}>
      <textarea
        aria-label="待处理的文本"
        placeholder="请输入或者粘贴需要处理的文本"
        value={input}
        onChange={(event) => {
          setInput(event.target.value);
          setResult("");
          setError("");
        }}
        spellCheck={false}
      />
      <div className={styles.actions}>
        <button type="button" onClick={() => {
          setInput(URL_EXAMPLE);
          setResult("");
          setError("");
        }}>示例</button>
        <button type="button" data-variant="primary" onClick={() => transform(encodeUrl)}>UrlEncode编码</button>
        <button type="button" data-variant="primary" onClick={() => transform(decodeUrl)}>UrlDecode解码</button>
        <CopyButton key={result} value={result} label="复制结果" primary />
        <button type="button" data-variant="danger" onClick={() => {
          setInput("");
          setResult("");
          setError("");
        }}>清空内容</button>
      </div>
      <div className={styles.urlResult}><ResultField label="处理结果" value={result} /></div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </div>
  );
}

function Base64Field({ decode = false }: { decode?: boolean }) {
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const verb = decode ? "解密" : "加密";
  const placeholder = decode ? "请输入要解密的Base64字符串" : "请输入要加密的文本";

  function transform() {
    try {
      setResult(decode ? decodeBase64(input) : encodeBase64(input));
      setError("");
    } catch (cause) {
      setResult("");
      setError(cause instanceof Error ? cause.message : "请输入有效的 UTF-8 Base64 字符串");
    }
  }

  return (
    <section className={styles.base64Field} aria-label={verb}>
      <h2>{verb}</h2>
      <textarea aria-label={placeholder} placeholder={placeholder} value={input}
        onChange={(event) => {
          setInput(event.target.value);
          setResult("");
          setError("");
        }} spellCheck={false} />
      <div className={styles.actions}>
        <button type="button" onClick={() => {
          setInput(decode ? BASE64_ENCODED_EXAMPLE : BASE64_EXAMPLE);
          setResult("");
          setError("");
        }}>示例</button>
        <button type="button" data-variant="primary" onClick={transform}>{verb}</button>
      </div>
      <div className={styles.base64Result}>
        <ResultField label={`${verb}结果`} value={result} />
        <CopyButton key={result} value={result} />
      </div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </section>
  );
}

function UuidGenerator() {
  const [count, setCount] = useState("1");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  return (
    <form className={`${styles.panel} ${styles.uuid}`} noValidate onSubmit={(event) => {
      event.preventDefault();
      try {
        setResult(Array.from({ length: validateUuidCount(count) }, () => crypto.randomUUID()).join("\n"));
        setError("");
      } catch (cause) {
        setResult("");
        setError(cause instanceof Error ? cause.message : "生成数量无效");
      }
    }}>
      <div className={styles.actions}>
        <label htmlFor="uuid-count">生成数量</label>
        <input id="uuid-count" type="number" value={count} min="1" max="100" step="1" required
          placeholder="范围1~100" onChange={(event) => {
            setCount(event.target.value);
            setError("");
          }} />
        <button type="submit" data-variant="primary">生成UUID</button>
        <CopyButton key={result} value={result} label="复制全部" primary />
      </div>
      <textarea aria-label="生成的 UUID" placeholder="请输入" value={result} readOnly spellCheck={false} />
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </form>
  );
}

export function BeToolWorkbench({ tool, children }: { tool: BeToolLocalTool; children?: ReactNode }) {
  const { title, description } = toolContent[tool];

  return (
    <main className={styles.workbench}>
      <header className={styles.panel}><h1>{title}</h1><Favorite slug={tool} /></header>
      <p className={styles.localHint}>处理在当前设备完成，默认不会上传输入或结果。</p>
      {tool === "urlencode" && <UrlCodec />}
      {tool === "base64" && (
        <div className={styles.panel}>
          <Base64Field />
          <Base64Field decode />
        </div>
      )}
      {tool === "uuid" && <UuidGenerator />}
      {children ?? <section className={`${styles.panel} ${styles.description}`} aria-labelledby="tool-description">
        <h2 id="tool-description"><span>描述</span></h2>
        <p>{description}</p>
      </section>}
    </main>
  );
}
