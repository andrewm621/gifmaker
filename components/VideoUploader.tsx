"use client";

import { useState, useRef, useCallback } from "react";
import { Video } from "lucide-react";
import type { Frame } from "@/lib/types";

interface Props {
  onFramesExtracted: (frames: Frame[]) => void;
}

export function VideoUploader({ onFramesExtracted }: Props) {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [fps, setFps] = useState(10);
  const [startTime, setStartTime] = useState(0);
  const [duration, setDuration] = useState(3);
  const [extracting, setExtracting] = useState(false);
  const [loadingFfmpeg, setLoadingFfmpeg] = useState(false);
  const [extractProgress, setExtractProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    if (!file.type.startsWith("video/")) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoFile(file);
    setVideoUrl(URL.createObjectURL(file));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleExtract = useCallback(async () => {
    if (!videoFile) return;

    setExtracting(true);
    setLoadingFfmpeg(true);

    try {
      const { extractFramesFromVideo } = await import("@/lib/ffmpeg-loader");
      setLoadingFfmpeg(false);

      const frames = await extractFramesFromVideo(
        videoFile,
        fps,
        startTime,
        duration,
        480,
        480,
        (pct) => setExtractProgress(pct)
      );
      onFramesExtracted(frames);
    } catch (err) {
      console.error("Frame extraction failed:", err);
    } finally {
      setExtracting(false);
      setExtractProgress(0);
    }
  }, [videoFile, fps, startTime, duration, onFramesExtracted]);

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        onChange={handleChange}
        className="hidden"
      />

      {!videoFile ? (
        <button
          onClick={() => inputRef.current?.click()}
          className="w-full rounded-xl border-2 border-dashed border-border bg-surface-1 p-8 text-center transition-colors hover:border-border-hover hover:bg-surface-2"
        >
          <div className="space-y-2">
            <Video size={32} className="mx-auto text-text-muted" />
            <p className="text-sm font-medium text-text-primary">Upload a Video</p>
            <p className="text-xs text-text-muted">MP4, WebM, MOV — extract frames to GIF</p>
          </div>
        </button>
      ) : (
        <div className="space-y-3">
          {videoUrl && (
            <video
              src={videoUrl}
              controls
              className="max-h-48 w-full rounded-lg bg-surface-0 object-contain"
            />
          )}

          <div className="grid grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-xs text-text-secondary">FPS</span>
              <input
                type="number"
                min={1}
                max={30}
                value={fps}
                onChange={(e) => setFps(Math.max(1, parseInt(e.target.value) || 10))}
                className="w-full rounded-lg bg-surface-2 border border-border px-3 py-1.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-text-secondary">Start (s)</span>
              <input
                type="number"
                min={0}
                step={0.1}
                value={startTime}
                onChange={(e) => setStartTime(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full rounded-lg bg-surface-2 border border-border px-3 py-1.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-text-secondary">Duration (s)</span>
              <input
                type="number"
                min={0.1}
                step={0.1}
                value={duration}
                onChange={(e) => setDuration(Math.max(0.1, parseFloat(e.target.value) || 3))}
                className="w-full rounded-lg bg-surface-2 border border-border px-3 py-1.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </label>
          </div>

          <button
            onClick={handleExtract}
            disabled={extracting}
            className="w-full rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {extracting
              ? loadingFfmpeg
                ? "Loading ffmpeg…"
                : `Extracting frames… ${extractProgress}%`
              : "Extract Frames"}
          </button>

          {extracting && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{ width: `${extractProgress}%` }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
