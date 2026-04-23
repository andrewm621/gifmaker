"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { DELAY_PRESETS, msToFps, clampDelay } from "@/lib/delay-utils";

interface Props {
  delay: number;
  onChange: (delay: number) => void;
}

export function DelayPopover({ delay, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Close on click outside
  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const handleStep = useCallback(
    (delta: number, e: React.MouseEvent) => {
      const step = e.shiftKey ? 50 : 10;
      onChange(clampDelay(delay + delta * step));
    },
    [delay, onChange]
  );

  const handleSlider = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange(clampDelay(parseInt(e.target.value, 10)));
    },
    [onChange]
  );

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        onClick={() => setOpen(!open)}
        className="rounded-full bg-surface-1 border border-border px-2 py-0.5 text-[10px] text-text-secondary hover:bg-surface-2 hover:text-text-primary transition-colors cursor-pointer"
        title="Edit delay"
      >
        {delay}ms
      </button>

      {open && (
        <div
          ref={popoverRef}
          className="absolute top-full left-1/2 -translate-x-1/2 mt-1 z-50 w-[220px] rounded-lg bg-surface-2 border border-border p-3 shadow-lg space-y-3"
        >
          {/* Slider */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-text-muted">10ms</span>
              <span className="text-xs font-medium text-text-primary">{delay}ms</span>
              <span className="text-[10px] text-text-muted">2000ms</span>
            </div>
            <input
              type="range"
              min={10}
              max={2000}
              step={10}
              value={delay}
              onChange={handleSlider}
              className="w-full accent-accent"
            />
          </div>

          {/* Stepper buttons */}
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={(e) => handleStep(-1, e)}
              className="flex h-6 w-6 items-center justify-center rounded bg-surface-1 border border-border text-text-secondary text-xs hover:bg-surface-3 hover:text-text-primary transition-colors"
              title="Decrease (Shift = 50ms)"
            >
              -
            </button>
            <span className="text-xs text-text-primary w-14 text-center">{delay}ms</span>
            <button
              onClick={(e) => handleStep(1, e)}
              className="flex h-6 w-6 items-center justify-center rounded bg-surface-1 border border-border text-text-secondary text-xs hover:bg-surface-3 hover:text-text-primary transition-colors"
              title="Increase (Shift = 50ms)"
            >
              +
            </button>
          </div>

          {/* Preset chips */}
          <div className="flex flex-wrap gap-1">
            {DELAY_PRESETS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => onChange(preset.ms)}
                className={`rounded-full px-2 py-0.5 text-[10px] transition-colors ${
                  delay === preset.ms
                    ? "bg-accent text-white"
                    : "bg-surface-1 text-text-secondary hover:bg-surface-3 hover:text-text-primary border border-border"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* FPS readout */}
          <div className="text-center text-[11px] text-text-muted">
            ~{msToFps(delay)} fps
          </div>
        </div>
      )}
    </div>
  );
}
