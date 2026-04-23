import type { Frame } from "./types";

let nextId = 0;
function genId(): string {
  return `frame-${Date.now()}-${nextId++}`;
}

/**
 * Load an image file, scale it to fit within targetW × targetH
 * (preserving aspect ratio), and return a Frame.
 */
export async function loadImageAsFrame(
  file: File,
  targetW: number,
  targetH: number,
  delay = 100
): Promise<Frame> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(targetW / bitmap.width, targetH / bitmap.height, 1);
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);

  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const imageData = ctx.getImageData(0, 0, w, h);

  // Create a visible thumbnail via blob URL
  const blob = await canvas.convertToBlob({ type: "image/png" });
  const thumbUrl = URL.createObjectURL(blob);

  return { id: genId(), imageData, thumbUrl, delay, width: w, height: h };
}

/**
 * Normalize all frames to the same dimensions (the max width/height in the set).
 * Frames smaller than the target are centered on a transparent background.
 */
export function normalizeFrames(frames: Frame[]): Frame[] {
  if (frames.length === 0) return frames;

  const maxW = Math.max(...frames.map((f) => f.width));
  const maxH = Math.max(...frames.map((f) => f.height));

  // If all frames are already the same size, skip
  if (frames.every((f) => f.width === maxW && f.height === maxH)) return frames;

  return frames.map((frame) => {
    if (frame.width === maxW && frame.height === maxH) return frame;

    const canvas = new OffscreenCanvas(maxW, maxH);
    const ctx = canvas.getContext("2d")!;
    const offsetX = Math.round((maxW - frame.width) / 2);
    const offsetY = Math.round((maxH - frame.height) / 2);
    ctx.putImageData(frame.imageData, offsetX, offsetY);

    return {
      ...frame,
      imageData: ctx.getImageData(0, 0, maxW, maxH),
      width: maxW,
      height: maxH,
    };
  });
}

/**
 * Crop all frames to the given rectangle (pixel coordinates relative to the frame).
 * Returns new Frame objects with cropped pixel data and updated thumbnails.
 */
export async function cropFrames(
  frames: Frame[],
  cropX: number,
  cropY: number,
  cropW: number,
  cropH: number
): Promise<Frame[]> {
  const x = Math.round(cropX);
  const y = Math.round(cropY);
  const w = Math.round(cropW);
  const h = Math.round(cropH);

  return Promise.all(
    frames.map(async (frame) => {
      const srcCanvas = new OffscreenCanvas(frame.width, frame.height);
      const srcCtx = srcCanvas.getContext("2d")!;
      srcCtx.putImageData(frame.imageData, 0, 0);

      const destCanvas = new OffscreenCanvas(w, h);
      const destCtx = destCanvas.getContext("2d")!;
      destCtx.drawImage(srcCanvas, x, y, w, h, 0, 0, w, h);

      const imageData = destCtx.getImageData(0, 0, w, h);

      // Revoke old thumbnail, create new one
      URL.revokeObjectURL(frame.thumbUrl);
      const blob = await destCanvas.convertToBlob({ type: "image/png" });
      const thumbUrl = URL.createObjectURL(blob);

      return { ...frame, imageData, thumbUrl, width: w, height: h };
    })
  );
}

/**
 * Scale ImageData to new dimensions.
 */
export function scaleImageData(
  imageData: ImageData,
  targetW: number,
  targetH: number
): ImageData {
  const canvas = new OffscreenCanvas(imageData.width, imageData.height);
  const ctx = canvas.getContext("2d")!;
  ctx.putImageData(imageData, 0, 0);

  const outCanvas = new OffscreenCanvas(targetW, targetH);
  const outCtx = outCanvas.getContext("2d")!;
  outCtx.drawImage(canvas, 0, 0, targetW, targetH);
  return outCtx.getImageData(0, 0, targetW, targetH);
}
