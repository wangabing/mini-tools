import { canvasBlob, canvasContext, createCanvas, drawImageFile } from "./mediaBrowser";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

export const IMAGE_COMPRESSION_LIMITS = {
  maxFiles: 30,
  maxFileBytes: 25 * 1024 * 1024,
  maxTotalBytes: 100 * 1024 * 1024,
} as const;

function imageType(file: File) {
  const type = file.type || (/\.png$/i.test(file.name) ? "image/png" : /\.webp$/i.test(file.name) ? "image/webp" : /\.(?:jpg|jpeg)$/i.test(file.name) ? "image/jpeg" : "");
  return IMAGE_TYPES.includes(type as typeof IMAGE_TYPES[number]) ? type as typeof IMAGE_TYPES[number] : undefined;
}

export function validateImageCompressionFiles(files: File[]) {
  if (files.length > IMAGE_COMPRESSION_LIMITS.maxFiles) {
    throw new Error(`最多选择 ${IMAGE_COMPRESSION_LIMITS.maxFiles} 张图片。`);
  }
  const oversized = files.find((file) => file.size > IMAGE_COMPRESSION_LIMITS.maxFileBytes);
  if (oversized) {
    throw new Error(`「${oversized.name}」超过 25 MB，请选择较小的图片。`);
  }
  const totalBytes = files.reduce((total, file) => total + file.size, 0);
  if (totalBytes > IMAGE_COMPRESSION_LIMITS.maxTotalBytes) {
    throw new Error("所选图片总大小超过 100 MB，请减少文件或选择较小的图片。");
  }
  const unsupported = files.find((file) => !imageType(file));
  if (unsupported) {
    throw new Error(`${unsupported.name} 不是 JPG、PNG 或 WebP 图片。`);
  }
}

export function canvasPoint(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(canvas.width - 1, (clientX - bounds.left) * canvas.width / bounds.width)),
    y: Math.max(0, Math.min(canvas.height - 1, (clientY - bounds.top) * canvas.height / bounds.height)),
  };
}

export function colorFormats(red: number, green: number, blue: number) {
  const [r, g, b] = [red, green, blue].map((channel) => channel / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;
  const saturation = delta ? delta / (1 - Math.abs(2 * lightness - 1)) : 0;
  const hue = delta ? max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4 : 0;
  return {
    HEX: `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`,
    RGB: `rgb(${red}, ${green}, ${blue})`,
    HSL: `hsl(${Math.round(hue * 60) % 360}, ${Math.round(saturation * 100)}%, ${Math.round(lightness * 100)}%)`,
  };
}

export function splitCanvas(source: HTMLCanvasElement, rows: number, columns: number) {
  if (rows < 1 || columns < 1 || !Number.isInteger(rows) || !Number.isInteger(columns) || rows > source.height || columns > source.width) {
    throw new Error("行列数需要是整数，且不能超过图片像素尺寸。");
  }
  const tiles = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = Math.floor(column * source.width / columns);
      const y = Math.floor(row * source.height / rows);
      const width = Math.floor((column + 1) * source.width / columns) - x;
      const height = Math.floor((row + 1) * source.height / rows) - y;
      const piece = createCanvas(width, height);
      canvasContext(piece).drawImage(source, x, y, width, height, 0, 0, width, height);
      tiles.push(piece);
    }
  }
  return tiles;
}

async function quantizePng(canvas: HTMLCanvasElement, quality: number, signal?: AbortSignal) {
  const ctx = canvasContext(canvas);
  const level = 1 + Math.round((1 - quality) * 43);
  // Read at most about 4 MiB of RGBA pixels per strip.
  const rows = Math.max(1, Math.floor(1024 * 1024 / canvas.width));
  for (let y = 0; y < canvas.height; y += rows) {
    if (y > 0) await new Promise((resolve) => setTimeout(resolve, 0));
    signal?.throwIfAborted();
    const pixels = ctx.getImageData(0, y, canvas.width, Math.min(rows, canvas.height - y));
    for (let index = 0; index < pixels.data.length; index += 4) {
      for (let channel = 0; channel < 3; channel++) {
        pixels.data[index + channel] = Math.round(pixels.data[index + channel] / level) * level;
      }
    }
    ctx.putImageData(pixels, 0, y);
  }
}

export async function compressImage(file: File, quality: number, signal?: AbortSignal) {
  const type = imageType(file);
  if (!type) throw new Error(`${file.name} 不是 JPG、PNG 或 WebP 图片。`);
  let canvas: HTMLCanvasElement;
  try { canvas = await drawImageFile(file); }
  catch (error) { throw new Error(`无法读取「${file.name}」，请确认图片未损坏。`, { cause: error }); }
  try {
    signal?.throwIfAborted();
    if (type === "image/png" && quality < 1) await quantizePng(canvas, quality, signal);
    const compressed = await canvasBlob(canvas, type, quality);
    return compressed.type === type && compressed.size < file.size ? compressed : file;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

export async function analyzeImage(source: HTMLCanvasElement, quality: number, gain: number) {
  const jpeg = await drawImageFile(await canvasBlob(source, "image/jpeg", quality));
  const original = canvasContext(source).getImageData(0, 0, source.width, source.height);
  const comparison = canvasContext(jpeg).getImageData(0, 0, source.width, source.height);
  for (let index = 0; index < original.data.length; index += 4) {
    const alpha = original.data[index + 3] / 255;
    for (let channel = 0; channel < 3; channel++) {
      comparison.data[index + channel] = Math.abs(original.data[index + channel] - comparison.data[index + channel]) * alpha * gain;
    }
    comparison.data[index + 3] = 255;
  }
  const heatmap = createCanvas(source.width, source.height);
  canvasContext(heatmap).putImageData(comparison, 0, 0);
  return heatmap;
}

export function drawTextLines(context: CanvasRenderingContext2D, text: string, width: number) {
  return text.split(/\r?\n/).flatMap((line) => {
    const rows: string[] = [];
    let row = "";
    for (const character of line) {
      if (row && context.measureText(row + character).width > width) {
        rows.push(row);
        row = character;
      } else {
        row += character;
      }
    }
    return [...rows, row];
  });
}
