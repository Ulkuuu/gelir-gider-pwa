"use client";

/**
 * Fiş fotoğrafındaki yazıyı telefonda (tarayıcıda) okur. Fotoğraf hiçbir sunucuya gitmez.
 * Okuma motoru ve Türkçe veri /public/ocr altından gelir (kendi sitemizden, dış servis yok).
 */

/** Okuma için en uzun kenar; daha büyük fotoğraflar küçültülür (hız ve bellek). */
const MAX_SIDE = 1800;

/** Fotoğrafı döndürülmüş haliyle açar, küçültür ve gri tonlamalı, kontrastı artırılmış kanvasa çizer. */
async function prepare(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Kanvas açılamadı");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // Gri tonlama + kontrast germe: fişlerin soluk baskısı daha okunur olur.
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;
  let min = 255;
  let max = 0;
  for (let i = 0; i < data.length; i += 4) {
    const gray = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) | 0;
    data[i] = data[i + 1] = data[i + 2] = gray;
    if (gray < min) min = gray;
    if (gray > max) max = gray;
  }
  const range = Math.max(max - min, 1);
  for (let i = 0; i < data.length; i += 4) {
    const stretched = ((data[i] - min) * 255) / range;
    data[i] = data[i + 1] = data[i + 2] = stretched;
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

export type ScanStage = "hazirlaniyor" | "yukleniyor" | "okunuyor";

/**
 * Fiş fotoğrafındaki metni döndürür.
 * @param onProgress aşama ve 0–1 arası ilerleme (okuma sırasında)
 */
export async function readReceiptText(
  file: File,
  onProgress: (stage: ScanStage, progress: number) => void,
): Promise<string> {
  onProgress("hazirlaniyor", 0);
  const canvas = await prepare(file);

  onProgress("yukleniyor", 0);
  const { createWorker } = await import("tesseract.js");
  const base = `${location.origin}/ocr`;
  const worker = await createWorker("tur", 1, {
    workerPath: `${base}/worker.min.js`,
    corePath: base,
    langPath: base,
    workerBlobURL: false,
    logger: (message) => {
      if (message.status === "recognizing text") onProgress("okunuyor", message.progress);
    },
  });
  try {
    onProgress("okunuyor", 0);
    const { data } = await worker.recognize(canvas);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
