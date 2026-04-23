"use client";

import { useState, useEffect, useRef } from "react";
import type { Frame, GifSettings } from "@/lib/types";
import { ProgressBar } from "./ProgressBar";
import type { ExportProgress } from "@/lib/types";
import type { GifResult } from "@/lib/use-gif-export";
import { msToFps, fpsToMs } from "@/lib/delay-utils";
import { Download, ClipboardCopy, X } from "lucide-react";
import { useToast } from "@/lib/toast-context";

const SPEED_BUTTONS = [
  { label: "Slow", fps: 4, ms: 250 },
  { label: "Normal", fps: 10, ms: 100 },
  { label: "Fast", fps: 25, ms: 40 },
] as const;

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.round(bytes / 1024)} KB`;
}

interface Props {
  frames: Frame[];
  exporting: boolean;
  progress: ExportProgress | null;
  onExport: (settings: GifSettings) => void;
  onCancel: () => void;
  result: GifResult | null;
  onDownload: () => void;
  onCopyToClipboard: () => Promise<boolean>;
  onClearResult: () => void;
}

export function ExportControls({
  frames,
  exporting,
  progress,
  onExport,
  onCancel,
  result,
  onDownload,
  onCopyToClipboard,
  onClearResult,
}: Props) {
  const defaultW = frames[0]?.width ?? 480;
  const defaultH = frames[0]?.height ?? 480;

  const [width, setWidth] = useState(defaultW);
  const [height, setHeight] = useState(defaultH);
  const [maxColors, setMaxColors] = useState(256);
  const [globalDelay, setGlobalDelay] = useState<string>("");
  const [showCustom, setShowCustom] = useState(false);
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();
  const prevResult = useRef<GifResult | null>(null);

  useEffect(() => {
    if (result && result !== prevResult.current) {
      showToast("GIF exported successfully!", "success");
    }
    prevResult.current = result;
  }, [result, showToast]);

  const activePreset = SPEED_BUTTONS.find((p) => globalDelay === String(p.ms));

  const handlePreset = (ms: number) => {
    setGlobalDelay(String(ms));
    setShowCustom(false);
  };

  const handleCustom = () => {
    setShowCustom(true);
  };

  const handleExport = () => {
    onExport({
      width,
      height,
      maxColors,
      globalDelay: globalDelay ? parseInt(globalDelay, 10) : null,
    });
  };

  const handleCopy = async () => {
    const success = await onCopyToClipboard();
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-4 rounded-xl bg-surface-1 p-4 border border-border">
      <h3 className="text-sm font-semibold text-text-primary">Export Settings</h3>

      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1">
          <span className="text-xs text-text-secondary">Width</span>
          <input
            type="number"
            value={width}
            onChange={(e) => setWidth(Math.max(1, parseInt(e.target.value) || 1))}
            className="w-full rounded-lg bg-surface-2 border border-border px-3 py-1.5 text-sm text-text-primary focus:border-accent focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-text-secondary">Height</span>
          <input
            type="number"
            value={height}
            onChange={(e) => setHeight(Math.max(1, parseInt(e.target.value) || 1))}
            className="w-full rounded-lg bg-surface-2 border border-border px-3 py-1.5 text-sm text-text-primary focus:border-accent focus:outline-none"
          />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-xs text-text-secondary">
          Max Colors: {maxColors}
        </span>
        <input
          type="range"
          min={2}
          max={256}
          value={maxColors}
          onChange={(e) => setMaxColors(parseInt(e.target.value))}
          className="w-full accent-accent"
        />
      </label>

      {/* Playback Speed */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-xs text-text-secondary">Playback Speed</span>
          {globalDelay && (
            <span className="text-[10px] text-text-muted">
              ~{msToFps(parseInt(globalDelay, 10))} fps
            </span>
          )}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {SPEED_BUTTONS.map((preset) => (
            <button
              key={preset.label}
              onClick={() => handlePreset(preset.ms)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                !showCustom && globalDelay === String(preset.ms)
                  ? "bg-accent text-white"
                  : "bg-surface-2 text-text-secondary border border-border hover:bg-surface-3 hover:text-text-primary"
              }`}
            >
              {preset.label} ({preset.fps} fps)
            </button>
          ))}
          <button
            onClick={handleCustom}
            className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
              showCustom
                ? "bg-accent text-white"
                : "bg-surface-2 text-text-secondary border border-border hover:bg-surface-3 hover:text-text-primary"
            }`}
          >
            Custom
          </button>
          {globalDelay && (
            <button
              onClick={() => {
                setGlobalDelay("");
                setShowCustom(false);
              }}
              className="rounded-lg px-3 py-1 text-xs text-text-muted border border-border hover:bg-surface-2 hover:text-text-secondary transition-colors"
            >
              Per-frame
            </button>
          )}
        </div>
        {showCustom && (
          <input
            type="number"
            value={globalDelay}
            placeholder="Delay in ms"
            onChange={(e) => setGlobalDelay(e.target.value)}
            className="w-full rounded-lg bg-surface-2 border border-border px-3 py-1.5 text-sm text-text-primary focus:border-accent focus:outline-none"
          />
        )}
      </div>

      {progress && <ProgressBar progress={progress} />}

      <div className="flex gap-2">
        <button
          onClick={handleExport}
          disabled={exporting || frames.length === 0}
          className="flex-1 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {exporting ? "Encoding..." : "Export GIF"}
        </button>
        {exporting && (
          <button
            onClick={onCancel}
            className="rounded-lg bg-surface-2 px-4 py-2 text-sm text-text-secondary hover:bg-surface-3 transition-colors"
          >
            Cancel
          </button>
        )}
      </div>

      {/* Preview Panel */}
      {result && (
        <div className="rounded-xl bg-surface-2 border border-border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-text-primary">Preview</h4>
            <button
              onClick={onClearResult}
              className="text-xs text-text-muted hover:text-text-secondary transition-colors"
              aria-label="Close preview"
            >
              &times; Close
            </button>
          </div>

          <div
            className="flex items-center justify-center rounded-lg overflow-hidden"
            style={{
              backgroundImage:
                "repeating-conic-gradient(#2a2a30 0% 25%, #1e1e22 0% 50%)",
              backgroundSize: "16px 16px",
            }}
          >
            <img
              src={result.url}
              alt="Exported GIF preview"
              className="max-w-full max-h-80 object-contain"
            />
          </div>

          <div className="flex items-center gap-3 text-xs text-text-secondary">
            <span>{formatFileSize(result.size)}</span>
            <span>{width} &times; {height}</span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={onDownload}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover transition-colors"
            >
              <Download size={13} /> Download
            </button>
            <button
              onClick={handleCopy}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                copied
                  ? "bg-success text-white"
                  : "bg-surface-3 text-text-primary border border-border hover:bg-surface-1"
              }`}
            >
              <ClipboardCopy size={13} /> {copied ? "Copied!" : "Copy to Clipboard"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
