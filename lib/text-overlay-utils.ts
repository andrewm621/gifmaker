import type { TextOverlay } from "./types";

let nextOverlayId = 0;

/**
 * Draw a single text overlay onto a canvas context.
 * Positions are computed from normalized (0-1) coordinates × canvas dimensions.
 */
export function drawTextOverlay(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  overlay: TextOverlay,
  canvasWidth: number,
  canvasHeight: number
): void {
  const actualX = overlay.x * canvasWidth;
  const actualY = overlay.y * canvasHeight;

  const weight = overlay.bold ? "bold" : "normal";
  ctx.font = `${weight} ${overlay.fontSize}px ${overlay.fontFamily}`;
  ctx.fillStyle = overlay.color;
  ctx.strokeStyle = overlay.strokeColor;
  ctx.lineWidth = overlay.strokeWidth;
  ctx.textAlign = overlay.align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";

  const lines = overlay.text.split("\n");
  const lineHeight = overlay.fontSize * 1.2;

  // Center the block of lines vertically around actualY
  const blockHeight = (lines.length - 1) * lineHeight;
  const startY = actualY - blockHeight / 2;

  for (let i = 0; i < lines.length; i++) {
    const lineY = startY + i * lineHeight;

    if (overlay.strokeWidth > 0) {
      ctx.strokeText(lines[i], actualX, lineY);
    }
    ctx.fillText(lines[i], actualX, lineY);
  }
}

/**
 * Bake text overlays into ImageData.
 * Creates an OffscreenCanvas, draws the original image, then draws
 * all overlays applicable to the given frame.
 */
export function applyOverlaysToImageData(
  imageData: ImageData,
  overlays: TextOverlay[],
  frameId: string
): ImageData {
  const applicable = overlays.filter(
    (o) => o.applyToAll || o.frameIds.includes(frameId)
  );

  if (applicable.length === 0) return imageData;

  const w = imageData.width;
  const h = imageData.height;
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d")!;

  ctx.putImageData(imageData, 0, 0);

  for (const overlay of applicable) {
    drawTextOverlay(ctx, overlay, w, h);
  }

  return ctx.getImageData(0, 0, w, h);
}

/**
 * Create a text overlay with sensible defaults:
 * centered, white text with black outline, 32px bold Impact.
 */
export function createDefaultOverlay(): TextOverlay {
  return {
    id: `overlay-${Date.now()}-${nextOverlayId++}`,
    text: "Your text here",
    x: 0.5,
    y: 0.85,
    fontSize: 32,
    fontFamily: "Impact",
    color: "#ffffff",
    strokeColor: "#000000",
    strokeWidth: 3,
    bold: true,
    align: "center",
    applyToAll: true,
    frameIds: [],
  };
}
