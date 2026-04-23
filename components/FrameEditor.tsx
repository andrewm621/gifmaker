"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import type { Frame } from "@/lib/types";
import { clampDelay } from "@/lib/delay-utils";
import { FrameThumb } from "./FrameThumb";
import { ArrowRightLeft, Repeat, Plus, Trash2, Copy, X } from "lucide-react";

interface Props {
  frames: Frame[];
  onReorder: (fromIndex: number, toIndex: number) => void;
  onRemove: (id: string) => void;
  onDelayChange: (id: string, delay: number) => void;
  onDelayChangeBulk: (ids: string[], delay: number) => void;
  onRemoveBulk: (ids: string[]) => void;
  onAddMore: () => void;
  onReverse: () => void;
  onBoomerang: () => void;
  onDuplicate: (id: string) => void;
}

export function FrameEditor({
  frames,
  onReorder,
  onRemove,
  onDelayChange,
  onDelayChangeBulk,
  onRemoveBulk,
  onAddMore,
  onReverse,
  onBoomerang,
  onDuplicate,
}: Props) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null);
  const [bulkDelay, setBulkDelay] = useState("100");
  const filmstripRef = useRef<HTMLDivElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const fromIndex = frames.findIndex((f) => f.id === active.id);
    const toIndex = frames.findIndex((f) => f.id === over.id);
    if (fromIndex !== -1 && toIndex !== -1) {
      onReorder(fromIndex, toIndex);
    }
  };

  const handleSelect = useCallback(
    (id: string, e: React.MouseEvent) => {
      const metaKey = e.metaKey || e.ctrlKey;

      if (e.shiftKey && lastSelectedId) {
        // Range select
        const lastIdx = frames.findIndex((f) => f.id === lastSelectedId);
        const currIdx = frames.findIndex((f) => f.id === id);
        if (lastIdx !== -1 && currIdx !== -1) {
          const start = Math.min(lastIdx, currIdx);
          const end = Math.max(lastIdx, currIdx);
          const rangeIds = frames.slice(start, end + 1).map((f) => f.id);
          setSelectedIds((prev) => {
            const next = new Set(prev);
            rangeIds.forEach((rid) => next.add(rid));
            return next;
          });
        }
      } else if (metaKey) {
        // Toggle
        setSelectedIds((prev) => {
          const next = new Set(prev);
          if (next.has(id)) {
            next.delete(id);
          } else {
            next.add(id);
          }
          return next;
        });
        setLastSelectedId(id);
      } else {
        // Single select
        setSelectedIds(new Set([id]));
        setLastSelectedId(id);
      }
    },
    [frames, lastSelectedId]
  );

  const deselectAll = useCallback(() => {
    setSelectedIds(new Set());
    setLastSelectedId(null);
  }, []);

  // Clean up selected IDs when frames change (e.g., frames removed)
  useEffect(() => {
    const frameIds = new Set(frames.map((f) => f.id));
    setSelectedIds((prev) => {
      const next = new Set<string>();
      prev.forEach((id) => {
        if (frameIds.has(id)) next.add(id);
      });
      if (next.size !== prev.size) return next;
      return prev;
    });
  }, [frames]);

  // Keyboard shortcuts
  useEffect(() => {
    const el = filmstripRef.current;
    if (!el) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Skip when focus is on an input
      if (document.activeElement?.tagName === "INPUT") return;

      const ids = Array.from(selectedIds);
      if (ids.length === 0 && !["Escape"].includes(e.key)) return;

      switch (e.key) {
        case "[": {
          e.preventDefault();
          const step = e.shiftKey ? 50 : 10;
          ids.forEach((id) => {
            const frame = frames.find((f) => f.id === id);
            if (frame) onDelayChange(id, clampDelay(frame.delay - step));
          });
          break;
        }
        case "]": {
          e.preventDefault();
          const step = e.shiftKey ? 50 : 10;
          ids.forEach((id) => {
            const frame = frames.find((f) => f.id === id);
            if (frame) onDelayChange(id, clampDelay(frame.delay + step));
          });
          break;
        }
        case "Escape":
          deselectAll();
          break;
        case "Delete":
        case "Backspace": {
          if (ids.length > 0) {
            e.preventDefault();
            onRemoveBulk(ids);
            deselectAll();
          }
          break;
        }
      }
    };

    el.addEventListener("keydown", handleKeyDown);
    return () => el.removeEventListener("keydown", handleKeyDown);
  }, [selectedIds, frames, onDelayChange, onRemoveBulk, deselectAll]);

  if (frames.length === 0) return null;

  const selectedCount = selectedIds.size;
  const singleSelectedId = selectedCount === 1 ? Array.from(selectedIds)[0] : null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-text-primary">
          Frames ({frames.length})
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onReverse}
            className="flex items-center gap-1 rounded-lg bg-surface-2 px-3 py-1 text-xs text-text-secondary hover:bg-surface-3 hover:text-text-primary transition-colors border border-border"
          >
            <ArrowRightLeft size={12} /> Reverse
          </button>
          <button
            onClick={onBoomerang}
            className="flex items-center gap-1 rounded-lg bg-surface-2 px-3 py-1 text-xs text-text-secondary hover:bg-surface-3 hover:text-text-primary transition-colors border border-border"
          >
            <Repeat size={12} /> Boomerang
          </button>
          <button
            onClick={onAddMore}
            className="flex items-center gap-1 rounded-lg bg-surface-2 px-3 py-1 text-xs text-text-secondary hover:bg-surface-3 hover:text-text-primary transition-colors border border-border"
          >
            <Plus size={12} /> Add More
          </button>
        </div>
      </div>

      {/* Bulk toolbar */}
      {selectedCount >= 1 && (
        <div className="flex items-center gap-3 rounded-lg bg-surface-2 border border-border px-3 py-2">
          <span className="text-xs font-medium text-text-primary">
            {selectedCount} frame{selectedCount !== 1 ? "s" : ""} selected
          </span>
          {selectedCount >= 2 && (
            <div className="flex items-center gap-1">
              <input
                type="number"
                value={bulkDelay}
                onChange={(e) => setBulkDelay(e.target.value)}
                className="w-16 rounded bg-surface-1 border border-border px-2 py-0.5 text-xs text-text-primary focus:border-accent focus:outline-none"
                placeholder="ms"
              />
              <button
                onClick={() => {
                  const val = parseInt(bulkDelay, 10);
                  if (!isNaN(val)) {
                    onDelayChangeBulk(Array.from(selectedIds), clampDelay(val));
                  }
                }}
                className="rounded bg-accent px-2 py-0.5 text-xs font-medium text-white hover:bg-accent-hover transition-colors"
              >
                Apply
              </button>
            </div>
          )}
          {singleSelectedId && (
            <button
              onClick={() => onDuplicate(singleSelectedId)}
              className="flex items-center gap-1 rounded bg-surface-1 border border-border px-2 py-0.5 text-xs text-text-secondary hover:bg-surface-3 hover:text-text-primary transition-colors"
            >
              <Copy size={11} /> Duplicate
            </button>
          )}
          <button
            onClick={() => {
              onRemoveBulk(Array.from(selectedIds));
              deselectAll();
            }}
            className="flex items-center gap-1 rounded bg-danger px-2 py-0.5 text-xs font-medium text-white hover:bg-danger-hover transition-colors"
          >
            <Trash2 size={11} /> Delete{selectedCount >= 2 ? " Selected" : ""}
          </button>
          <button
            onClick={deselectAll}
            className="flex items-center gap-1 rounded bg-surface-1 border border-border px-2 py-0.5 text-xs text-text-secondary hover:bg-surface-3 hover:text-text-primary transition-colors"
          >
            <X size={11} /> Deselect
          </button>
        </div>
      )}

      <div
        ref={filmstripRef}
        tabIndex={0}
        className="filmstrip-scroll overflow-x-auto rounded-xl bg-surface-1 border border-border p-3 focus:outline-none focus:ring-1 focus:ring-accent"
      >
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={frames.map((f) => f.id)} strategy={horizontalListSortingStrategy}>
            <div className="flex gap-2">
              {frames.map((frame, i) => (
                <FrameThumb
                  key={frame.id}
                  frame={frame}
                  index={i}
                  selected={selectedIds.has(frame.id)}
                  onSelect={(id, e) => handleSelect(id, e)}
                  onRemove={onRemove}
                  onDelayChange={onDelayChange}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
}
