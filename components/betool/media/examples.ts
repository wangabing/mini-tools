import { canvasBlob, canvasContext, createCanvas } from "./mediaBrowser";

export async function examplePdfs() {
  const { PDFDocument, rgb } = await import("pdf-lib");
  return Promise.all(["正文", "封面"].map(async (name, index) => {
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([420, 595]);
    const color = rgb(.08, .43, .58);
    page.drawRectangle({ x: 36, y: 500, width: 348, height: 6, color });
    page.drawText(index ? "01   Cover" : "02   Notes", { x: 36, y: 435, size: 32, color });
    page.drawText("PDF merge sample", { x: 36, y: 55, size: 14 });
    return new File([new Uint8Array(await pdf.save())], name + ".pdf", { type: "application/pdf" });
  }));
}

export async function exampleImages() {
  return Promise.all(["#117e89", "#c45e37"].map(async (color, index) => {
    const canvas = createCanvas(800, 480);
    const ctx = canvasContext(canvas);
    const sky = ctx.createLinearGradient(0, 0, 800, 480);
    sky.addColorStop(0, "#fff3cd");
    sky.addColorStop(1, color);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 800, 480);
    ctx.fillStyle = "#fff9da";
    ctx.beginPath();
    ctx.arc(index ? 580 : 240, 175, 80, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 350);
    ctx.bezierCurveTo(280, 170, 490, 540, 800, 260);
    ctx.lineTo(800, 480);
    ctx.lineTo(0, 480);
    ctx.fill();
    return new File([await canvasBlob(canvas)], index ? "落日.png" : "晨光.png", { type: "image/png" });
  }));
}
