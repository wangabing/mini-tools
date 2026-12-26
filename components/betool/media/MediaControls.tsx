"use client";

import { ArrowDown, ArrowUp, Upload, X } from "lucide-react";
import { type ReactNode, useId, useRef, useState } from "react";
import styles from "./media.module.css";

export function FilePicker({ label, accept, multiple, disabled, onFiles }: {
  label: string;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  onFiles: (files: File[]) => void;
}) {
  const id = useId();
  const [dragging, setDragging] = useState(false);
  const choose = (files: FileList | null) => {
    if (files?.length && !disabled) onFiles(Array.from(files).slice(0, multiple ? undefined : 1));
  };

  return (
    <div className={styles.filePicker} data-dragging={dragging}
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        choose(event.dataTransfer.files);
      }}
    >
      <input id={id} type="file" accept={accept} multiple={multiple} disabled={disabled}
        onChange={(event) => {
          choose(event.currentTarget.files);
          event.currentTarget.value = "";
        }} />
      <label htmlFor={id}><Upload aria-hidden="true" size={18} />{label}</label>
    </div>
  );
}

export function moveItem<T>(items: T[], index: number, step: number) {
  const next = [...items];
  const [item] = next.splice(index, 1);
  next.splice(index + step, 0, item);
  return next;
}

export function SortButtons({ index, count, label, onMove, onRemove }: {
  index: number;
  count: number;
  label: string;
  onMove: (step: number) => void;
  onRemove?: () => void;
}) {
  return (
    <span className={styles.iconButtons}>
      <button type="button" aria-label={`上移${label}`} title={`上移${label}`} disabled={index === 0} onClick={() => onMove(-1)}>
        <ArrowUp size={16} aria-hidden="true" />
      </button>
      <button type="button" aria-label={`下移${label}`} title={`下移${label}`} disabled={index === count - 1} onClick={() => onMove(1)}>
        <ArrowDown size={16} aria-hidden="true" />
      </button>
      {onRemove && (
        <button type="button" aria-label={`删除${label}`} title={`删除${label}`} onClick={onRemove}>
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}

export function FileQueue({ files, onChange, detail, reorderByDrag = false }: {
  files: File[];
  onChange: (files: File[]) => void;
  detail?: (file: File, index: number) => ReactNode;
  reorderByDrag?: boolean;
}) {
  const dragged = useRef<number | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  if (!files.length) return null;
  return (
    <ol className={styles.queue} aria-label="文件顺序">
      {files.map((file, index) => (
        <li key={`${file.name}-${file.lastModified}-${index}`} draggable={reorderByDrag}
          data-drop-target={target === index}
          onDragStart={(event) => {
            if (!reorderByDrag) return;
            dragged.current = index;
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", file.name);
          }}
          onDragOver={(event) => {
            if (dragged.current === null || dragged.current === index) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            setTarget(index);
          }}
          onDragEnd={() => { dragged.current = null; setTarget(null); }}
          onDrop={(event) => {
            const from = dragged.current;
            if (from === null || from === index || !files[from]) return;
            event.preventDefault();
            onChange(moveItem(files, from, index - from));
            dragged.current = null;
            setTarget(null);
          }}>
          <div className={styles.filename}>
            <span>{file.name}</span>
            {detail && <div className={styles.fileDetail}>{detail(file, index)}</div>}
          </div>
          <SortButtons index={index} count={files.length} label={file.name}
            onMove={(step) => onChange(moveItem(files, index, step))}
            onRemove={() => onChange(files.filter((_, other) => index !== other))} />
        </li>
      ))}
    </ol>
  );
}

export function NumberField({ label, value, min, max, onChange }: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className={styles.field}>
      {label}
      <input type="number" min={min} max={max} value={value} required
        onChange={(event) => onChange(event.currentTarget.valueAsNumber || 0)} />
    </label>
  );
}

export function MediaResult({ busy, busyText = "正在处理…", error, message, cancel, cancelling }: {
  busy: boolean;
  busyText?: string;
  error: string;
  message: string;
  cancel?: () => void;
  cancelling?: boolean;
}) {
  return (
    <>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {busy && cancel ? (
        <div className={styles.progress}>
          <p role="status">{cancelling ? "正在取消，等待当前步骤结束…" : busyText}</p>
          <button type="button" onClick={cancel} disabled={cancelling}>取消处理</button>
        </div>
      ) : busy || message ? <p className={styles.status} role="status">{busy ? busyText : message}</p> : null}
    </>
  );
}
