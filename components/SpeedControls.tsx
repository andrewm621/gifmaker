"use client";

import { useState } from "react";
import type { Frame } from "@/lib/types";
import {
  SPEED_PRESETS,
  clampDelay,
  fpsToMs,
  msToFps,
  totalDuration,
  formatDuration,
} from "@/lib/delay-utils";

interface Props {
  frames: Frame[];
  previewSpeed: number;
  onPreviewSpeedChange: (speed: number) => void;
  onApplyDelays: (delayMap: Map<string, number>) => void;
}

type Tab = "scale" | "fps" | "duration";

export function SpeedControls({
  frames,
  previewSpeed,
  onPreviewSpeedChange,
  onApplyDelays,
}: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("scale");
  const [scaleValue, setScaleValue] = useState(1);
  const [targetFps, setTargetFps] = useState(10);
  const [targetDuration, setTargetDuration] = useState(1);

  const currentTotalMs = totalDuration(frames.map((f) => f.delay));

  const handleApplyScale = () => {
    const map = new Map<string, number>();
    for (const frame of frames) {
      map.set(frame.id, clampDelay(frame.delay / scaleValue));
    }
    onApplyDelays(map);
  };

  const handleApplyFps = () => {
    const delay = fpsToMs(targetFps);
    const map = new Map<string, number>();
    for (const frame of frames) {
      map.set(frame.id, delay);
    }
    onApplyDelays(map);
  };

  const handleApplyDuration = () => {
    const targetMs = targetDuration * 1000;
    const map = new Map<string, number>();
    if (currentTotalMs === 0) {
      const uniform = clampDelay(targetMs / frames.length);
      for (const frame of frames) {
        map.set(frame.id, uniform);
      }
    } else {
      for (const frame of frames) {
        map.set(frame.id, clampDelay(frame.delay * (targetMs / currentTotalMs)));
      }
    }
    onApplyDelays(map);
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: "scale", label: "Scale" },
    { key: "fps", label: "FPS" },
    { key: "duration", label: "Duration" },
  ];

  return (
    <div className="rounded-xl bg-surface-1 border border-border p-4 space-y-4">
      {/* Preview Speed */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-text-secondary">Preview Speed</label>
          <span className="text-xs font-mono text-text-primary">{previewSpeed}x</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={0.25}
            max={4}
            step={0.25}
            value={previewSpeed}
            onChange={(e) => onPreviewSpeedChange(parseFloat(e.target.value))}
            className="flex-1 accent-accent"
          />
          <div className="flex gap-1">
            {SPEED_PRESETS.filter((p) => [0.5, 1, 2].includes(p.value)).map((preset) => (
              <button
                key={preset.value}
                onClick={() => onPreviewSpeedChange(preset.value)}
                className={`px-2 py-0.5 text-[10px] rounded-md border transition-colors ${
                  previewSpeed === preset.value
                    ? "bg-accent text-white border-accent"
                    : "bg-surface-2 text-text-secondary border-border hover:bg-surface-3"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
        <p className="text-text-muted text-[10px]">Preview only — does not affect export</p>
      </div>

      {/* Tab row */}
      <div className="flex gap-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              activeTab === tab.key
                ? "bg-accent text-white"
                : "bg-surface-2 text-text-secondary hover:bg-surface-3"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "scale" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs text-text-secondary">Scale all delays by</label>
            <span className="text-xs font-mono text-text-primary">{scaleValue}x</span>
          </div>
          <input
            type="range"
            min={0.25}
            max={4}
            step={0.25}
            value={scaleValue}
            onChange={(e) => setScaleValue(parseFloat(e.target.value))}
            className="w-full accent-accent"
          />
          <button
            onClick={handleApplyScale}
            disabled={frames.length === 0}
            className="w-full py-1.5 text-xs font-medium rounded-lg bg-accent text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
          >
            Apply
          </button>
        </div>
      )}

      {activeTab === "fps" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs text-text-secondary">Target FPS</label>
            <span className="text-xs font-mono text-text-primary">{targetFps}</span>
          </div>
          <input
            type="range"
            min={1}
            max={30}
            step={1}
            value={targetFps}
            onChange={(e) => setTargetFps(parseInt(e.target.value, 10))}
            className="w-full accent-accent"
          />
          <div className="text-[10px] text-text-muted space-y-0.5">
            <p>{fpsToMs(targetFps)}ms per frame</p>
            <p>
              Total: {formatDuration(fpsToMs(targetFps) * frames.length)} ({frames.length} frames)
            </p>
          </div>
          <button
            onClick={handleApplyFps}
            disabled={frames.length === 0}
            className="w-full py-1.5 text-xs font-medium rounded-lg bg-accent text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
          >
            Apply
          </button>
        </div>
      )}

      {activeTab === "duration" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs text-text-secondary">Target Duration (seconds)</label>
            <span className="text-[10px] text-text-muted">
              Current: {formatDuration(currentTotalMs)}
            </span>
          </div>
          <input
            type="number"
            min={0.1}
            step={0.1}
            value={targetDuration}
            onChange={(e) => setTargetDuration(parseFloat(e.target.value) || 0.1)}
            className="w-full px-3 py-1.5 text-xs rounded-lg bg-surface-0 border border-border text-text-primary focus:outline-none focus:ring-1 focus:ring-accent"
          />
          <button
            onClick={handleApplyDuration}
            disabled={frames.length === 0}
            className="w-full py-1.5 text-xs font-medium rounded-lg bg-accent text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
          >
            Apply
          </button>
        </div>
      )}
    </div>
  );
}
