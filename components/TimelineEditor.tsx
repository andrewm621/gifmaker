"use client";

import { useRef, useCallback, useMemo } from "react";
import { clampDelay, totalDuration, formatDuration } from "@/lib/delay-utils";
import { RHYTHM_PATTERNS, applyPattern } from "@/lib/rhythm-patterns";
import type { Frame } from "@/lib/types";

interface Props {
  frames: Frame[];
  currentIndex: number;
  playing: boolean;
  elapsedFraction: number; // 0-1, how far through current frame's delay
  onDelayChange: (id: string, delay: number) => void;
  onBulkDelayChange: (delayMap: Map<string, number>) => void;
}

interface DragState {
  frameId: string;
  startY: number;
  startDelay: number;
}

export function TimelineEditor({
  frames,
  currentIndex,
  playing,
  elapsedFraction,
  onDelayChange,
  onBulkDelayChange,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);

  const maxDelay = useMemo(
    () => Math.max(...frames.map((f) => f.delay), 1),
    [frames]
  );

  const avgDelay = useMemo(() => {
    if (frames.length === 0) return 100;
    return frames.reduce((sum, f) => sum + f.delay, 0) / frames.length;
  }, [frames]);

  const total = useMemo(
    () => totalDuration(frames.map((f) => f.delay)),
    [frames]
  );

  const handlePatternClick = useCallback(
    (patternId: (typeof RHYTHM_PATTERNS)[number]["id"]) => {
      const delays = applyPattern(patternId, frames.length, avgDelay);
      const delayMap = new Map<string, number>();
      frames.forEach((frame, i) => {
        delayMap.set(frame.id, delays[i]);
      });
      onBulkDelayChange(delayMap);
    },
    [frames, avgDelay, onBulkDelayChange]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent, frame: Frame) => {
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      dragRef.current = {
        frameId: frame.id,
        startY: e.clientY,
        startDelay: frame.delay,
      };
    },
    []
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const delta = drag.startY - e.clientY;
      const newDelay = clampDelay(drag.startDelay + delta * 3);
      onDelayChange(drag.frameId, newDelay);
    },
    [onDelayChange]
  );

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (dragRef.current) {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      dragRef.current = null;
    }
  }, []);

  if (frames.length === 0) return null;

  // Calculate playhead position
  const barCount = frames.length;
  const playheadFraction =
    barCount > 1
      ? (currentIndex + elapsedFraction) / barCount
      : 0.5;

  return (
    <div className="space-y-2">
      {/* Rhythm pattern toolbar + total duration */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {RHYTHM_PATTERNS.map((pattern) => (
            <button
              key={pattern.id}
              onClick={() => handlePatternClick(pattern.id)}
              className="px-2 py-0.5 text-[10px] font-medium rounded bg-surface-2 text-text-secondary
                hover:bg-surface-3 hover:text-text-primary transition-colors border border-border"
            >
              {pattern.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-text-muted whitespace-nowrap">
          {formatDuration(total)}
        </span>
      </div>

      {/* Bar chart area with playhead */}
      <div
        ref={containerRef}
        className="relative filmstrip-scroll overflow-x-auto"
      >
        {/* Bars */}
        <div
          className="flex items-end gap-px px-1"
          style={{ minHeight: 140 }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          {frames.map((frame, i) => {
            const ratio = frame.delay / maxDelay;
            const barHeight = Math.max(6, Math.round(ratio * 120));
            const isCurrent = i === currentIndex;

            return (
              <div
                key={frame.id}
                className="flex flex-col items-center flex-1"
                style={{ minWidth: 8, maxWidth: 40 }}
              >
                {/* Bar */}
                <div
                  className={`w-full rounded-t cursor-ns-resize transition-colors ${
                    isCurrent ? "bg-accent-hover" : "bg-accent"
                  }`}
                  style={{ height: barHeight }}
                  title={`${frame.delay}ms`}
                  onPointerDown={(e) => handlePointerDown(e, frame)}
                />
                {/* Frame number */}
                <span className="text-[9px] text-text-muted leading-tight mt-0.5 select-none">
                  {i + 1}
                </span>
              </div>
            );
          })}
        </div>

        {/* Playhead */}
        {frames.length > 1 && (
          <div
            className="absolute top-0 bottom-0 w-[2px] bg-success pointer-events-none"
            style={{
              left: `${playheadFraction * 100}%`,
              transition: playing ? "left 50ms linear" : "none",
            }}
          />
        )}
      </div>
    </div>
  );
}
