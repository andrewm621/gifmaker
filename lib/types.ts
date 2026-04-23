export interface Frame {
  id: string;
  imageData: ImageData;
  thumbUrl: string; // object URL for thumbnail display
  delay: number; // ms between this frame and the next
  width: number;
  height: number;
}

export interface GifSettings {
  width: number;
  height: number;
  maxColors: number; // 2–256
  globalDelay: number | null; // if set, overrides per-frame delays
}

export interface ExportProgress {
  phase: "quantizing" | "encoding" | "done";
  current: number;
  total: number;
}

export type WorkerMessage =
  | {
      type: "encode";
      frames: { data: Uint8ClampedArray; width: number; height: number; delay: number }[];
      settings: GifSettings;
    }
  | { type: "abort" };

export interface TextOverlay {
  id: string;
  text: string;
  x: number; // 0-1 normalized position (percentage of canvas width)
  y: number; // 0-1 normalized position (percentage of canvas height)
  fontSize: number; // pixels
  fontFamily: string;
  color: string; // hex
  strokeColor: string; // hex, for outline
  strokeWidth: number;
  bold: boolean;
  align: "left" | "center" | "right";
  applyToAll: boolean; // true = all frames, false = current frame only
  frameIds: string[]; // specific frames this overlay applies to (when applyToAll is false)
}

export type WorkerResponse =
  | { type: "progress"; progress: ExportProgress }
  | { type: "done"; buffer: ArrayBuffer }
  | { type: "error"; message: string };
