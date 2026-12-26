"use client";

import { Download, RotateCcw, RotateCw } from "lucide-react";
import { examplePdfs } from "./examples";
import Image from "next/image";
import { useState } from "react";
import { FilePicker, FileQueue, MediaResult, SortButtons, moveItem } from "./MediaControls";
import { basename, downloadBlob, downloadZip, formatFileSize, messageFor, startFile } from "./mediaBrowser";
import { useMediaTask } from "./useMediaTask";
import { compressPdf, exportPdfPages, imagesToPdf, mergePdfs, openPdf, pdfImages, pdfThumbnails, validateMergeFiles } from "./pdfBrowser";
import styles from "./media.module.css";

const PDF_ACCEPT = ".pdf,application/pdf";
const IMAGE_ACCEPT = ".jpg,.jpeg,.png,image/jpeg,image/png";

type PdfToolSlug = "mergepdf" | "splitpdf" | "managepdf" | "rotatepdf" | "compresspdf" | "imagetopdf" | "pdftoimage";
type PdfPage = { index: number; rotation: number; selected: boolean };
type PdfInfo = { pages?: number; error?: string };

function downloadPdf(bytes: Uint8Array, name: string) {
  downloadBlob(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), name);
}

export function PdfTools({ slug, basePath }: { slug: PdfToolSlug; basePath: string }) {
  const [files, setFiles] = useState<File[]>([]);
  const [fileInfo, setFileInfo] = useState<Map<File, PdfInfo>>(new Map());
  const [pages, setPages] = useState<PdfPage[]>([]);
  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [breaks, setBreaks] = useState<number[]>([]);
  const [margin, setMargin] = useState(0);
  const [quality, setQuality] = useState(70);
  const [format, setFormat] = useState<"jpg" | "png">("jpg");
  const task = useMediaTask();
  const { busy, setError, setMessage, run } = task;
  const file = files[0];
  const usesQueue = slug === "mergepdf" || slug === "imagetopdf";
  const usesPages = slug === "splitpdf" || slug === "managepdf" || slug === "rotatepdf";
  const merging = slug === "mergepdf";
  const unread = merging && files.some((entry) => !fileInfo.has(entry));
  const canMerge = files.length >= 2 && files.every((entry) => fileInfo.get(entry)?.pages);
  const totalPages = files.reduce((total, entry) => total + (fileInfo.get(entry)?.pages ?? 0), 0);
  const pageValidationError = files.map((entry) => fileInfo.get(entry)?.error).find(Boolean);
  const canDownload = merging ? canMerge : usesPages ? Boolean(pages.length) : Boolean(file);
  const buttonText: Record<PdfToolSlug, string> = {
    mergepdf: "合并并下载",
    splitpdf: "拆分并下载 ZIP",
    managepdf: "导出 PDF",
    rotatepdf: "保存并下载 PDF",
    compresspdf: "压缩并下载",
    imagetopdf: "生成并下载 PDF",
    pdftoimage: "转换并下载 ZIP",
  };

  function inspect(queue?: File[]) {
    void run(async (context) => {
      const selected = queue ?? await examplePdfs();
      context.signal.throwIfAborted();
      if (!queue) setFiles(selected);
      const pending = selected.filter((entry) => !fileInfo.has(entry));
      for (const [index, entry] of pending.entries()) {
        await startFile(context, "正在读取 PDF", pending, index);
        let info: PdfInfo;
        try { info = { pages: (await openPdf(entry)).getPageCount() }; }
        catch (failure) { info = { error: messageFor(failure) }; }
        context.signal.throwIfAborted();
        setFileInfo((previous) => new Map(previous).set(entry, info));
      }
    }, "已取消读取，文件和已读取的页数已保留。");
  }

  function selectFiles(selected: File[]) {
    setError("");
    setMessage("");
    if (usesQueue) {
      if (merging) {
        const next = [...files, ...selected];
        try { validateMergeFiles(next); }
        catch (failure) { setError(messageFor(failure)); return; }
        setFiles(next);
        inspect(next);
      } else {
        setFiles((previous) => [...previous, ...selected]);
      }
      return;
    }
    setFiles([]);
    setPages([]);
    setThumbnails([]);
    setBreaks([]);
    if (!usesPages) {
      setFiles(selected);
      return;
    }
    void run(async () => {
      const document = await openPdf(selected[0]);
      setPages(document.getPageIndices().map((index) => ({ index, rotation: 0, selected: false })));
      setFiles(selected);
      try { setThumbnails(await pdfThumbnails(selected[0], basePath)); }
      catch { setMessage("页面预览暂不可用，仍可按页码处理。"); }
    });
  }

  function rotatePages(turn: number, index?: number) {
    setPages((previous) => previous.map((page) => index === undefined || index === page.index
      ? { ...page, rotation: (page.rotation + turn + 360) % 360 }
      : page));
  }

  function download(selectedOnly = false) {
    void run(async (context) => {
      if (slug === "mergepdf") {
        const bytes = await mergePdfs(files, context);
        context.signal.throwIfAborted();
        downloadPdf(bytes, "merged.pdf");
        setMessage("已生成 merged.pdf，下载已开始。");
      } else if (slug === "imagetopdf") {
        downloadPdf(await imagesToPdf(files, margin), "images.pdf");
      } else if (slug === "splitpdf") {
        const bounds = [0, ...breaks.slice().sort((a, b) => a - b), pages.length];
        const parts = [];
        for (let i = 1; i < bounds.length; i++) {
          const start = bounds[i - 1];
          const end = bounds[i];
          parts.push({ name: `${basename(file.name)}-${start + 1}-${end}.pdf`, data: await exportPdfPages(file, pages.slice(start, end)) });
        }
        await downloadZip(parts, `${basename(file.name)}-split.zip`);
      } else if (slug === "pdftoimage") {
        await downloadZip(await pdfImages(file, format, basePath), `${basename(file.name)}-images.zip`);
      } else if (slug === "compresspdf") {
        const bytes = await compressPdf(file, quality / 100, basePath);
        downloadPdf(bytes, `${basename(file.name)}-compressed.pdf`);
        setMessage(bytes.byteLength < file.size ? `文件缩小 ${((1 - bytes.byteLength / file.size) * 100).toFixed(1)}%` : "已下载原始大小的文件，当前质量设置未减少体积。");
        return;
      } else {
        const selected = selectedOnly ? pages.filter((page) => page.selected) : pages;
        const suffix = selectedOnly ? "extracted" : slug === "rotatepdf" ? "rotated" : "arranged";
        downloadPdf(await exportPdfPages(file, selected), `${basename(file.name)}-${suffix}.pdf`);
      }
      if (slug !== "mergepdf") setMessage("文件已生成，下载已开始。");
    }, merging ? "已取消合并，文件顺序已保留，未开始下载。" : undefined);
  }

  const result = <MediaResult {...task} error={task.error || pageValidationError || ""} />;
  return (
    <div className={styles.panel}>
      {merging && <div className={styles.notice}>
        <p>文件仅在当前浏览器处理，不会上传。</p>
        <p>最多选择 20 份 PDF，单份不超过 50 MB，总大小不超过 100 MB。按列表顺序合并。</p>
        <p>读取和合并时可取消。当前步骤结束后停止，保留文件顺序。</p>
      </div>}
      <div className={styles.actions}>
        <FilePicker label={slug === "imagetopdf" ? "选择图片" : "选择 PDF"} accept={slug === "imagetopdf" ? IMAGE_ACCEPT : PDF_ACCEPT}
          multiple={usesQueue} disabled={busy} onFiles={selectFiles} />
        {merging && !files.length && <button type="button" disabled={busy} onClick={() => inspect()}>载入示例</button>}
        {!usesQueue && file && <span className={styles.filename}>{file.name}</span>}
        {unread && !busy && <button type="button" onClick={() => inspect(files)}>继续读取</button>}
      </div>
      {unread && result}
      <fieldset className={styles.fieldset} disabled={busy}>
        {usesQueue && <FileQueue files={files} reorderByDrag={merging && !busy} onChange={(next) => {
          setFiles(next);
          if (merging) setFileInfo((previous) => new Map(next.flatMap((entry) => {
            const info = previous.get(entry);
            return info ? [[entry, info] as const] : [];
          })));
          setError("");
          setMessage("");
        }} detail={merging ? (entry, index) => {
          const info = fileInfo.get(entry);
          return `第 ${index + 1} 份 · ${formatFileSize(entry.size)} · ${info?.pages ? `${info.pages} 页` : info?.error ? "读取失败" : "待读取"}`;
        } : undefined} />}
        {merging && <p className={styles.queueSummary}>{files.length > 0
          ? `共 ${files.length} 份文件，${unread ? "已读取 " : ""}${totalPages} 页${files.length < 2 ? "，请选择至少 2 个 PDF 文件。" : ""}`
          : "请选择至少 2 个 PDF 文件。"}</p>}
        {slug === "imagetopdf" && (
          <div className={styles.options} role="group" aria-label="页面边距">
            <span>页面边距</span>
            {[[0, "无边距"], [16, "窄边距"], [36, "宽边距"]].map(([size, label]) => (
              <label key={size}><input type="radio" name="margin" checked={margin === size} onChange={() => setMargin(Number(size))} />{label}</label>
            ))}
          </div>
        )}
        {slug === "pdftoimage" && (
          <div className={styles.options} role="group" aria-label="输出格式">
            <span>输出格式</span>
            {(["jpg", "png"] as const).map((type) => (
              <label key={type}><input type="radio" name="format" checked={format === type} onChange={() => setFormat(type)} />{type.toUpperCase()}</label>
            ))}
          </div>
        )}
        {slug === "compresspdf" && (
          <label className={styles.slider}>图片质量 <input type="range" min="10" max="100" value={quality} onChange={(event) => setQuality(Number(event.currentTarget.value))} /> <output>{quality}%</output></label>
        )}
        {usesPages && Boolean(pages.length) && (
          <>
            {slug === "rotatepdf" && (
              <div className={styles.actions}>
                <button type="button" onClick={() => rotatePages(-90)}><RotateCcw size={16} />全部向左旋转</button>
                <button type="button" onClick={() => rotatePages(90)}><RotateCw size={16} />全部向右旋转</button>
              </div>
            )}
            <ol className={styles.pageGrid}>
              {pages.map((page, position) => {
                const pageLabel = `第 ${page.index + 1} 页`;
                return (
                  <li key={page.index}>
                    <div className={styles.thumbnail}>
                      {thumbnails[page.index] ? <Image src={thumbnails[page.index]} alt={pageLabel} width={141} height={180} unoptimized style={{ transform: `rotate(${page.rotation}deg)` }} /> : <span>{pageLabel}</span>}
                    </div>
                    <span>{pageLabel}</span>
                    {slug === "splitpdf" && position < pages.length - 1 && (
                      <label className={styles.pageOption}>
                        <input type="checkbox" checked={breaks.includes(position + 1)} onChange={(event) => {
                          const point = position + 1;
                          setBreaks((previous) => event.target.checked ? [...previous, point] : previous.filter((value) => value !== point));
                        }} />在此页后拆分
                      </label>
                    )}
                    {slug === "managepdf" && (
                      <>
                        <label className={styles.pageOption}>
                          <input type="checkbox" checked={page.selected} onChange={(event) => {
                            setPages((previous) => previous.map((entry) => page.index === entry.index ? { ...entry, selected: event.target.checked } : entry));
                          }} />选择{pageLabel}
                        </label>
                        <SortButtons index={position} count={pages.length} label={pageLabel}
                          onMove={(step) => setPages((previous) => moveItem(previous, position, step))}
                          onRemove={() => setPages((previous) => previous.filter((entry) => entry.index !== page.index))} />
                      </>
                    )}
                    {slug === "rotatepdf" && (
                      <div className={styles.iconButtons}>
                        <button type="button" aria-label={`${pageLabel}向左旋转`} title="向左旋转" onClick={() => rotatePages(-90, page.index)}><RotateCcw size={16} /></button>
                        <button type="button" aria-label={`${pageLabel}向右旋转`} title="向右旋转" onClick={() => rotatePages(90, page.index)}><RotateCw size={16} /></button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </>
        )}
        <div className={styles.actions}>
          <button type="button" data-variant="primary" disabled={!canDownload || (slug === "splitpdf" && !breaks.length)} onClick={() => download()}>
            <Download size={16} aria-hidden="true" />{buttonText[slug]}
          </button>
          {slug === "managepdf" && (
            <button type="button" disabled={!pages.some((page) => page.selected)} onClick={() => download(true)}>
              <Download size={16} aria-hidden="true" />提取所选页面
            </button>
          )}
        </div>
      </fieldset>
      {!unread && result}
    </div>
  );
}
