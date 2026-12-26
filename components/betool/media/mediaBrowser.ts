export type MediaTask = {
  signal: AbortSignal;
  report: (text: string) => void;
};

export async function startFile(task: MediaTask, action: string, files: File[], index: number) {
  task.signal.throwIfAborted();
  task.report(`${action}（${index + 1}/${files.length}）· ${files[index].name}`);
  // Give the browser a turn to handle a pending cancel click between files.
  await new Promise((resolve) => setTimeout(resolve, 0));
  task.signal.throwIfAborted();
}

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

export function canvasContext(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("浏览器无法使用画布");
  return context;
}

export function canvasBlob(canvas: HTMLCanvasElement, type = "image/png", quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("图片导出失败")), type, quality);
  });
}

export async function drawImageFile(file: Blob) {
  const image = await createImageBitmap(file);
  try {
    const canvas = createCanvas(image.width, image.height);
    canvasContext(canvas).drawImage(image, 0, 0);
    return canvas;
  } finally {
    image.close();
  }
}

export function basename(name: string) {
  return name.replace(/\.[^.]+$/, "");
}

export function formatFileSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function downloadZip(files: { name: string; data: Blob | Uint8Array }[], name: string, task?: MediaTask) {
  task?.report("正在准备 ZIP，打包期间无法取消。");
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const file of files) zip.file(file.name, file.data);
  const blob = await zip.generateAsync({ type: "blob" }, ({ percent }) => {
    task?.report(`正在打包 ZIP（${Math.floor(percent)}%），打包期间无法取消。`);
  });
  task?.signal.throwIfAborted();
  downloadBlob(blob, name);
}

export function messageFor(error: unknown) {
  if (error instanceof Error && error.name === "PasswordException") {
    return "文件带有密码保护，请解锁后重试。";
  }
  return error instanceof Error ? error.message : "文件处理失败。";
}
