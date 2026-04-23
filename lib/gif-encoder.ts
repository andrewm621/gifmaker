import { GIFEncoder, quantize, applyPalette } from "gifenc";
import type { GifSettings, ExportProgress } from "./types";

interface FrameInput {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  delay: number;
}

export function encodeGif(
  frames: FrameInput[],
  settings: GifSettings,
  onProgress?: (progress: ExportProgress) => void
): Uint8Array {
  if (frames.length === 0) throw new Error("No frames to encode");

  const { width, height, maxColors, globalDelay } = settings;
  const gif = GIFEncoder();

  for (let i = 0; i < frames.length; i++) {
    onProgress?.({ phase: "quantizing", current: i + 1, total: frames.length });

    const frame = frames[i];
    const rgba = frame.data;
    const palette = quantize(rgba, maxColors);
    const indexed = applyPalette(rgba, palette);

    onProgress?.({ phase: "encoding", current: i + 1, total: frames.length });

    const delay = globalDelay ?? frame.delay;
    gif.writeFrame(indexed, width, height, {
      palette,
      delay,
      dispose: 2, // restore to background
    });
  }

  gif.finish();
  onProgress?.({ phase: "done", current: frames.length, total: frames.length });

  return gif.bytes();
}
