"use client";

import { ClipboardCopy } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useCopy } from "../useCopy";
import { convertUnit, decodeMorse, encodeMorse, radices, readRadix, unitCategories, writeRadix } from "./conversions";
import styles from "./academic.module.css";

export function CopyValue({ value, label = "复制" }: { value: string; label?: string }) {
  const { copy, status, disabled } = useCopy(value);
  return <span className={styles.copy}>
    <button type="button" onClick={copy} disabled={disabled} title={label}><ClipboardCopy size={15} />{label}</button>
    <span className={styles.copyStatus} role="status">{status}</span>
  </span>;
}

function UnitTabs() {
  const params = useSearchParams();
  const [category, name, groups] = unitCategories.find(([id]) => id === params.get("active")) ?? unitCategories[0];
  return <>
    <nav className={styles.tabs} aria-label="换算类别">
      {unitCategories.map(([id, label]) => (
        <button
          type="button"
          key={id}
          aria-current={category === id ? "page" : undefined}
          onClick={() => {
            const query = new URLSearchParams(params.toString());
            query.set("active", id);
            window.history.replaceState(null, "", "?" + query);
          }}
        >{label}</button>
      ))}
    </nav>
    <UnitFields key={category} name={name} groups={groups} />
  </>;
}

function UnitFields({ name, groups }: {
  name: string;
  groups: (typeof unitCategories)[number][2];
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [table, setTable] = useState("");
  const [error, setError] = useState<{ unit: Unit; message: string } | null>(null);
  type Unit = (typeof groups)[number]["units"][number];

  function reset(draft: Record<string, string> = {}) {
    setValues(draft);
    setTable("");
    setError(null);
  }

  function convert(source: Unit, raw: string) {
    const input = raw.trim();
    const value = Number(input);
    if (!input || Number.isNaN(value)) {
      setError({ unit: source, message: `请输入有效的${name}数值` });
      return;
    }
    const next: Record<string, string> = {};
    const rows: string[] = [];
    for (const group of groups) {
      for (const target of group.units) {
        const result = convertUnit(value, source, target);
        const formatted = Number(result.toPrecision(14));
        if (!Number.isFinite(formatted)) {
          setError({ unit: source, message: "换算结果超出数值范围" });
          return;
        }
        next[group.name + target[0]] = String(formatted);
        rows.push(`${target[0]}\t${formatted}`);
      }
    }
    setError(null);
    setValues(next);
    setTable(rows.join("\n"));
  }

  return <>
    <div className={styles.actions}>
      <button type="button" onClick={() => convert(groups[0].units[0], "1")}>示例</button>
      <CopyValue key={table} label="复制全部结果" value={table} />
      <button type="button" onClick={() => reset()}>清除全部</button>
    </div>
    {groups.map((group) => (
      <fieldset className={styles.unitGroup} key={group.name}>
        <legend>{group.name}</legend>
        <div className={styles.unitGrid}>
          {group.units.map((unit, index) => {
            const key = group.name + unit[0];
            const field = `unit-${group.name}-${index}`;
            const message = error?.unit === unit ? error.message : "";
            return <form key={key} onSubmit={(event) => { event.preventDefault(); convert(unit, values[key] ?? ""); }}>
              <label htmlFor={field}>{unit[0]}</label>
              <div className={styles.line}>
                <input id={field} inputMode="decimal" value={values[key] ?? ""}
                  aria-invalid={!!message} aria-describedby={message ? field + "-error" : undefined}
                  onChange={(event) => reset({ [key]: event.target.value })} />
                <button type="submit">转换</button>
              </div>
              {message && <p id={field + "-error"} role="alert">{message}</p>}
            </form>;
          })}
        </div>
      </fieldset>
    ))}
  </>;
}

function UnitConverter() {
  return <Suspense fallback={null}>
    <p>换算仅在当前浏览器完成，不会上传输入。</p>
    <UnitTabs />
  </Suspense>;
}

function MorseTool() {
  const [input, setInput] = useState("支持中文的摩斯电码编码(Encode)解码(Decode)");
  const [result, setResult] = useState("");

  return <>
    <textarea aria-label="待处理文本" rows={5} value={input} onChange={(event) => setInput(event.target.value)} />
    <div className={styles.actions}>
      <button type="button" data-primary onClick={() => setResult(encodeMorse(input))}>摩斯编码</button>
      <button type="button" data-primary onClick={() => setResult(decodeMorse(input))}>摩斯解码</button>
      <CopyValue key={result} value={result} label="复制结果" />
      <button type="button" onClick={() => { setInput(""); setResult(""); }}>清空内容</button>
    </div>
    <textarea aria-label="处理结果" placeholder="请输入" rows={5} readOnly value={result} />
  </>;
}

function RadixTool() {
  const [input, setInput] = useState("");
  const [radix, setRadix] = useState(10);
  const [result, setResult] = useState<bigint>();
  const [error, setError] = useState("");

  return <>
    <form className={styles.actions} onSubmit={(event) => {
      event.preventDefault();
      try {
        setResult(readRadix(input, radix)); setError("");
      } catch (error) {
        setResult(undefined); setError((error as Error).message);
      }
    }}>
      <select aria-label="输入进制" value={radix} onChange={(event) => setRadix(Number(event.target.value))}>
        {Array.from({ length: 63 }, (_, index) => index + 2).map((base) => <option key={base} value={base}>{base}进制</option>)}
      </select>
      <input aria-label="待转换的数字" placeholder="请输入" value={input} onChange={(event) => setInput(event.target.value)} />
      <button type="submit" data-primary>转换</button>
    </form>
    {error && <p role="alert">{error}</p>}
    <div className={styles.tableWrap}>
      <table>
        <thead><tr><th>进制</th><th>结果</th><th>操作</th></tr></thead>
        <tbody>{radices.map((base) => {
          const output = result === undefined ? "" : writeRadix(result, base);
          return <tr key={base}><th scope="row">{base}进制</th><td><code>{output}</code></td><td><CopyValue key={output} value={output} /></td></tr>;
        })}</tbody>
      </table>
    </div>
  </>;
}

const asciiControls = "NUL SOH STX ETX EOT ENQ ACK BEL BS HT LF VT FF CR SO SI DLE DC1 DC2 DC3 DC4 NAK SYN ETB CAN EM SUB ESC FS GS RS US".split(" ");
const asciiDescriptions = "空字符 标题开始 正文开始 正文结束 传输结束 询问 收到通知 铃 退格 水平制表符 换行键 垂直制表符 换页键 回车键 移出 移入 数据链路转义 设备控制1 设备控制2 设备控制3 设备控制4 拒绝接收 同步空闲 传输块结束 取消 介质中断 替换 换码符 文件分隔符 组分隔符 记录分离符 单元分隔符".split(" ");
const windows1252Symbols = Array.from("€·‚ƒ„…†‡ˆ‰Š‹Œ·Ž··‘’“”•–—˜™š›œ·žŸ");

function AsciiTable() {
  return <div className={styles.tableWrap}>
    <table>
      <thead><tr><th scope="col">DEC</th><th scope="col">OCT</th><th scope="col">HEX</th><th scope="col">符号</th><th scope="col">描述</th></tr></thead>
      <tbody>{Array.from({ length: 256 }, (_, value) => {
        const symbol = asciiControls[value] ?? (value === 32 ? "Space" : value === 127 ? "DEL" : windows1252Symbols[value - 128] ?? String.fromCharCode(value));
        return <tr key={value}>
          <td>{value}</td><td>{value.toString(8).padStart(3, "0")}</td>
          <td>{value.toString(16).toUpperCase()}</td><td>{symbol}</td>
          <td>{asciiDescriptions[value] ?? (value === 32 ? "空格" : value === 127 ? "删除" : "")}</td>
        </tr>;
      })}</tbody>
    </table>
  </div>;
}

export const educationTools = { unit: UnitConverter, morse: MorseTool, scaletran: RadixTool, ascii: AsciiTable };
