"use client";

import { useState } from "react";
import type { TextOverlay } from "@/lib/types";
import { createDefaultOverlay } from "@/lib/text-overlay-utils";

interface Props {
  overlays: TextOverlay[];
  onOverlaysChange: (overlays: TextOverlay[]) => void;
  currentFrameId: string | null;
}

const FONT_OPTIONS = [
  { label: "Impact", value: "Impact" },
  { label: "System", value: "system-ui" },
  { label: "Monospace", value: "monospace" },
  { label: "Serif", value: "serif" },
];

const POSITION_PRESETS = [
  { label: "Top", x: 0.5, y: 0.1, align: "center" as const },
  { label: "Center", x: 0.5, y: 0.5, align: "center" as const },
  { label: "Bottom", x: 0.5, y: 0.85, align: "center" as const },
];

export function TextOverlayEditor({ overlays, onOverlaysChange, currentFrameId }: Props) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const addOverlay = () => {
    const overlay = createDefaultOverlay();
    onOverlaysChange([...overlays, overlay]);
    setExpandedIds((prev) => new Set(prev).add(overlay.id));
  };

  const updateOverlay = (id: string, changes: Partial<TextOverlay>) => {
    onOverlaysChange(
      overlays.map((o) => (o.id === id ? { ...o, ...changes } : o))
    );
  };

  const removeOverlay = (id: string) => {
    onOverlaysChange(overlays.filter((o) => o.id !== id));
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const toggleFrameScope = (overlay: TextOverlay) => {
    if (overlay.applyToAll) {
      // Switch to current frame only
      updateOverlay(overlay.id, {
        applyToAll: false,
        frameIds: currentFrameId ? [currentFrameId] : [],
      });
    } else {
      updateOverlay(overlay.id, { applyToAll: true, frameIds: [] });
    }
  };

  return (
    <div className="rounded-xl bg-surface-1 border border-border p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-text-primary">Text Overlays</h3>
        <button
          onClick={addOverlay}
          className="text-xs px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white transition-colors"
        >
          + Add Text
        </button>
      </div>

      {overlays.length === 0 && (
        <p className="text-xs text-text-muted text-center py-3">
          No text overlays yet. Click &quot;Add Text&quot; to get started.
        </p>
      )}

      <div className="space-y-2">
        {overlays.map((overlay) => {
          const expanded = expandedIds.has(overlay.id);
          return (
            <div
              key={overlay.id}
              className="rounded-lg bg-surface-2 border border-border overflow-hidden"
            >
              {/* Header — always visible */}
              <button
                onClick={() => toggleExpanded(overlay.id)}
                className="w-full flex items-center justify-between px-3 py-2 hover:bg-surface-3 transition-colors"
              >
                <span className="text-xs text-text-secondary truncate max-w-[200px]">
                  {overlay.text || "(empty)"}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-text-muted">
                    {overlay.applyToAll ? "All frames" : "This frame"}
                  </span>
                  <svg
                    className={`w-3 h-3 text-text-muted transition-transform ${expanded ? "rotate-180" : ""}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </button>

              {/* Expanded editor */}
              {expanded && (
                <div className="px-3 pb-3 space-y-3 border-t border-border pt-3">
                  {/* Text input */}
                  <textarea
                    value={overlay.text}
                    onChange={(e) => updateOverlay(overlay.id, { text: e.target.value })}
                    rows={2}
                    placeholder="Enter text..."
                    className="w-full rounded-md bg-surface-0 border border-border px-2 py-1.5 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent resize-none"
                  />

                  {/* Font family */}
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-text-muted w-10 shrink-0">Font</label>
                    <select
                      value={overlay.fontFamily}
                      onChange={(e) => updateOverlay(overlay.id, { fontFamily: e.target.value })}
                      className="flex-1 rounded-md bg-surface-0 border border-border px-2 py-1 text-xs text-text-primary focus:outline-none focus:border-accent"
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Font size */}
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-text-muted w-10 shrink-0">Size</label>
                    <input
                      type="range"
                      min={12}
                      max={72}
                      value={overlay.fontSize}
                      onChange={(e) => updateOverlay(overlay.id, { fontSize: Number(e.target.value) })}
                      className="flex-1 accent-accent"
                    />
                    <span className="text-[10px] text-text-muted w-8 text-right">
                      {overlay.fontSize}px
                    </span>
                  </div>

                  {/* Colors row */}
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <label className="text-[10px] text-text-muted">Fill</label>
                      <input
                        type="color"
                        value={overlay.color}
                        onChange={(e) => updateOverlay(overlay.id, { color: e.target.value })}
                        className="w-6 h-6 rounded border border-border cursor-pointer bg-transparent"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-[10px] text-text-muted">Stroke</label>
                      <input
                        type="color"
                        value={overlay.strokeColor}
                        onChange={(e) => updateOverlay(overlay.id, { strokeColor: e.target.value })}
                        className="w-6 h-6 rounded border border-border cursor-pointer bg-transparent"
                      />
                    </div>
                  </div>

                  {/* Stroke width */}
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-text-muted w-10 shrink-0">Stroke</label>
                    <input
                      type="range"
                      min={0}
                      max={6}
                      step={0.5}
                      value={overlay.strokeWidth}
                      onChange={(e) => updateOverlay(overlay.id, { strokeWidth: Number(e.target.value) })}
                      className="flex-1 accent-accent"
                    />
                    <span className="text-[10px] text-text-muted w-8 text-right">
                      {overlay.strokeWidth}px
                    </span>
                  </div>

                  {/* Bold + Alignment */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateOverlay(overlay.id, { bold: !overlay.bold })}
                      className={`px-2 py-1 rounded text-xs font-bold transition-colors ${
                        overlay.bold
                          ? "bg-accent text-white"
                          : "bg-surface-3 text-text-secondary hover:bg-surface-3"
                      }`}
                    >
                      B
                    </button>
                    <div className="flex rounded overflow-hidden border border-border">
                      {(["left", "center", "right"] as const).map((a) => (
                        <button
                          key={a}
                          onClick={() => updateOverlay(overlay.id, { align: a })}
                          className={`px-2 py-1 text-[10px] transition-colors ${
                            overlay.align === a
                              ? "bg-accent text-white"
                              : "bg-surface-3 text-text-secondary hover:bg-surface-3"
                          }`}
                        >
                          {a.charAt(0).toUpperCase() + a.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Position presets */}
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-text-muted w-10 shrink-0">Pos</label>
                    <div className="flex gap-1">
                      {POSITION_PRESETS.map((p) => (
                        <button
                          key={p.label}
                          onClick={() =>
                            updateOverlay(overlay.id, { x: p.x, y: p.y, align: p.align })
                          }
                          className="px-2 py-1 rounded text-[10px] bg-surface-3 text-text-secondary hover:bg-border-hover transition-colors"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* X/Y sliders */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] text-text-muted w-10 shrink-0">X</label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(overlay.x * 100)}
                        onChange={(e) =>
                          updateOverlay(overlay.id, { x: Number(e.target.value) / 100 })
                        }
                        className="flex-1 accent-accent"
                      />
                      <span className="text-[10px] text-text-muted w-8 text-right">
                        {Math.round(overlay.x * 100)}%
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] text-text-muted w-10 shrink-0">Y</label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(overlay.y * 100)}
                        onChange={(e) =>
                          updateOverlay(overlay.id, { y: Number(e.target.value) / 100 })
                        }
                        className="flex-1 accent-accent"
                      />
                      <span className="text-[10px] text-text-muted w-8 text-right">
                        {Math.round(overlay.y * 100)}%
                      </span>
                    </div>
                  </div>

                  {/* Frame scope toggle + delete */}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={() => toggleFrameScope(overlay)}
                      className={`text-[10px] px-2 py-1 rounded transition-colors ${
                        overlay.applyToAll
                          ? "bg-accent-dim text-accent"
                          : "bg-surface-3 text-text-secondary"
                      }`}
                    >
                      {overlay.applyToAll ? "All frames" : "This frame only"}
                    </button>
                    <button
                      onClick={() => removeOverlay(overlay.id)}
                      className="text-[10px] px-2 py-1 rounded text-danger hover:text-danger-hover transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
