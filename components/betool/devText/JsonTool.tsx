import { useToolSetting } from "../local-tools";
import { useMemo, useState } from "react";
import { Action, Copy, Failure, Panel, SelectField, TextArea, saveText } from "./controls";
import {
  escapeJsonString, formatJson, minifyJson, parseJson, sortedJson, unescapeJsonString,
  findDuplicateJsonKeys,
  type JsonIndent,
} from "./json-tools";
import styles from "./dev-text.module.css";

const JSON_EXAMPLE = `{
  "name": "小站工具",
  "features": ["校验", "格式化", "压缩"],
  "localFirst": true,
  "count": 3
}`;

const indentOptions = [["2", "2 个空格"], ["4", "4 个空格"]] as const;

export function JsonTool() {
  const [source, setSource] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [operationStatus, setOperationStatus] = useState("");
  const [indent, setIndent] = useToolSetting("indent");
  const [pending, setPending] = useState(false);

  const validation = useMemo(() => {
    if (!source.trim()) {
      return { status: "等待输入 JSON", error: "" };
    }
    try {
      parseJson(source);
      return { status: "JSON 格式有效", error: "" };
    } catch (cause) {
      return { status: "JSON 格式需要修正", error: cause instanceof Error ? cause.message : "JSON 格式无效" };
    }
  }, [source]);
  const duplicateKeys = useMemo(
    () => validation.error ? [] : findDuplicateJsonKeys(source),
    [source, validation.error],
  );
  const status = operationStatus || validation.status;
  const displayedError = error || validation.error;
  const duplicateMessage = duplicateKeys.length
    ? `发现重复键：${duplicateKeys.map(({ path }) => path).join("、")}。后出现的值会覆盖先出现的值。`
    : "";

  function updateSource(value: string) {
    setSource(value);
    setResult("");
    setError("");
    setOperationStatus("");
  }

  function run(operation: (value: string) => string) {
    setPending(true);
    try {
      const next = operation(source);
      setSource(next);
      setResult(next);
      setError("");
      setOperationStatus("处理完成");
    } catch (cause) {
      setResult("");
      setError(cause instanceof Error ? cause.message : "JSON 处理失败");
      setOperationStatus("JSON 格式需要修正");
    } finally {
      setPending(false);
    }
  }

  function clear() {
    setSource("");
    setResult("");
    setError("");
    setOperationStatus("");
  }

  return (
    <Panel>
      <p className={styles.jsonHint}>数据只在当前设备处理。输入 JSON 后可校验、格式化、复制或保存。</p>
      <div className={styles.jsonToolbar}>
        <span className={styles.jsonStatus} data-invalid={Boolean(displayedError)} role="status">{status}</span>
        <SelectField label="缩进" value={String(indent) as "2" | "4"} options={indentOptions} change={(value) => setIndent(Number(value) as JsonIndent)} />
      </div>
      <div className={styles.jsonColumns}>
        <TextArea
          label="代码"
          placeholder="请输入 JSON 数据，支持实时校验"
          value={source}
          readOnly={pending}
          change={updateSource}
          mono
        />
        <TextArea label="格式化结果" value={result} readOnly mono />
      </div>
      <div className={styles.row}>
        <Action variant="primary" disabled={pending} onClick={() => run((value) => formatJson(value, indent))}>校验/格式化</Action>
        <Action disabled={pending} onClick={() => run(minifyJson)}>压缩</Action>
        <Action disabled={pending} onClick={() => run((value) => sortedJson(value, indent))}>排序键</Action>
        <Action disabled={pending} onClick={() => {
          setSource(JSON_EXAMPLE);
          setResult(formatJson(JSON_EXAMPLE, indent));
          setError("");
          setOperationStatus("示例已载入");
        }}>示例</Action>
        <Copy key={result || source} value={result || source} label="复制结果" />
        <Action disabled={!result} onClick={() => saveText("formatted.json", result, "application/json")}>保存</Action>
        <Action disabled={pending} onClick={clear}>清空</Action>
      </div>
      <div className={styles.row}>
        <Action disabled={pending} onClick={() => run(escapeJsonString)}>转义</Action>
        <Action disabled={pending} onClick={() => run(unescapeJsonString)}>去转义</Action>
      </div>
      <Failure message={displayedError} />
      {duplicateMessage && <p className={styles.jsonWarning}>{duplicateMessage}</p>}
      <p className={styles.jsonHint}>格式化会保留数字、布尔值、数组和对象结构，排序键只调整对象键的顺序。</p>
    </Panel>
  );
}
