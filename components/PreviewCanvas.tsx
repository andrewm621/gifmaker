"use client";

import type { RefObject } from "react";
import { SkipBack, ChevronLeft, Play, Pause, ChevronRight, SkipForward, Layers } from "lucide-react";

interface Props {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  playing: boolean;
  currentIndex: number;
  frameCount: number;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onStepBackward: () => void;
  onSeek: (index: number) => void;
  onionSkinning: boolean;
  onToggleOnionSkin: () => void;
}

export function PreviewCanvas({
  canvasRef,
  playing,
  currentIndex,
  frameCount,
  onTogglePlay,
  onStepForward,
  onStepBackward,
  onSeek,
  onionSkinning,
  onToggleOnionSkin,
}: Props) {
  if (frameCount === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl bg-surface-1 border border-border">
        <p className="text-text-muted text-sm">Upload images or a video to preview your GIF</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative overflow-hidden rounded-xl bg-surface-1 border border-border p-2">
        <canvas
          ref={canvasRef}
          className="block max-h-[400px] max-w-full object-contain"
          style={{ imageRendering: "pixelated" }}
        />
      </div>

      {/* Transport controls */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => onSeek(0)}
          className="rounded-lg bg-surface-2 px-2 py-1.5 text-text-secondary hover:bg-surface-3 hover:text-text-primary transition-colors border border-border"
          title="First frame"
        >
          <SkipBack size={14} />
        </button>
        <button
          onClick={onStepBackward}
          className="rounded-lg bg-surface-2 px-2 py-1.5 text-text-secondary hover:bg-surface-3 hover:text-text-primary transition-colors border border-border"
          title="Previous frame"
        >
          <ChevronLeft size={14} />
        </button>
        <button
          onClick={onTogglePlay}
          className="rounded-lg bg-surface-2 px-3 py-1.5 text-sm text-text-secondary hover:bg-surface-3 hover:text-text-primary transition-colors border border-border flex items-center gap-1.5"
        >
          {playing ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Play</>}
        </button>
        <button
          onClick={onStepForward}
          className="rounded-lg bg-surface-2 px-2 py-1.5 text-text-secondary hover:bg-surface-3 hover:text-text-primary transition-colors border border-border"
          title="Next frame"
        >
          <ChevronRight size={14} />
        </button>
        <button
          onClick={() => onSeek(frameCount - 1)}
          className="rounded-lg bg-surface-2 px-2 py-1.5 text-text-secondary hover:bg-surface-3 hover:text-text-primary transition-colors border border-border"
          title="Last frame"
        >
          <SkipForward size={14} />
        </button>

        <span className="mx-1 text-xs text-text-muted tabular-nums">
          {currentIndex + 1} / {frameCount}
        </span>

        {/* Frame scrubber */}
        <input
          type="range"
          min={0}
          max={frameCount - 1}
          value={currentIndex}
          onChange={(e) => onSeek(parseInt(e.target.value))}
          className="w-24 accent-accent"
          title="Scrub frames"
        />

        <button
          onClick={onToggleOnionSkin}
          className={`rounded-lg px-2 py-1.5 transition-colors border ${
            onionSkinning
              ? "bg-accent text-white border-accent"
              : "bg-surface-2 text-text-secondary border-border hover:bg-surface-3 hover:text-text-primary"
          }`}
          title="Onion skinning"
        >
          <Layers size={14} />
        </button>
      </div>
    </div>
  );
}
