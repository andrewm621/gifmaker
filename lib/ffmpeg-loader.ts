import type { Frame } from "./types";
import { loadImageAsFrame } from "./canvas-utils";

let ffmpegInstance: import("@ffmpeg/ffmpeg").FFmpeg | null = null;
let loading = false;
let loadPromise: Promise<import("@ffmpeg/ffmpeg").FFmpeg> | null = null;

async function getFFmpeg(): Promise<import("@ffmpeg/ffmpeg").FFmpeg> {
  if (ffmpegInstance) return ffmpegInstance;
  if (loadPromise) return loadPromise;

  loading = true;
  loadPromise = (async () => {
    const { FFmpeg } = await import("@ffmpeg/ffmpeg");
    const { toBlobURL } = await import("@ffmpeg/util");

    const ffmpeg = new FFmpeg();

    const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";
    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
    });

    ffmpegInstance = ffmpeg;
    loading = false;
    return ffmpeg;
  })();

  return loadPromise;
}

export { loading as ffmpegLoading };

export async function extractFramesFromVideo(
  file: File,
  fps: number = 10,
  startTime: number = 0,
  duration?: number,
  targetW: number = 480,
  targetH: number = 480,
  onProgress?: (pct: number) => void
): Promise<Frame[]> {
  const ffmpeg = await getFFmpeg();
  onProgress?.(5);

  // Write video file to ffmpeg filesystem
  const videoData = new Uint8Array(await file.arrayBuffer());
  await ffmpeg.writeFile("input.mp4", videoData);
  onProgress?.(15);

  // Build ffmpeg command
  const args = ["-i", "input.mp4"];
  if (startTime > 0) {
    args.push("-ss", startTime.toString());
  }
  if (duration && duration > 0) {
    args.push("-t", duration.toString());
  }
  args.push("-vf", `fps=${fps},scale=${targetW}:${targetH}:force_original_aspect_ratio=decrease`);
  args.push("frame_%04d.png");

  await ffmpeg.exec(args);
  onProgress?.(60);

  // Read output frames
  const frames: Frame[] = [];
  const delay = Math.round(1000 / fps);

  for (let i = 1; i <= 9999; i++) {
    const name = `frame_${String(i).padStart(4, "0")}.png`;
    try {
      const data = await ffmpeg.readFile(name);
      if (!(data instanceof Uint8Array) || data.length === 0) break;

      const blob = new Blob([data as BlobPart], { type: "image/png" });
      const blobFile = new File([blob], name, { type: "image/png" });
      const frame = await loadImageAsFrame(blobFile, targetW, targetH, delay);
      frames.push(frame);

      // Cleanup
      await ffmpeg.deleteFile(name);

      onProgress?.(60 + Math.round((i / Math.max(frames.length + 5, i + 5)) * 35));
    } catch {
      break;
    }
  }

  // Cleanup input
  await ffmpeg.deleteFile("input.mp4");
  onProgress?.(100);

  return frames;
}
