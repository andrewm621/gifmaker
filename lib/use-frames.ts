"use client";

import { useState, useCallback } from "react";
import type { Frame } from "./types";
import { useHistory } from "./use-history";

export function useFrames() {
  const [frames, setFramesRaw] = useState<Frame[]>([]);
  const { pushSnapshot, undo, redo, canUndo, canRedo } = useHistory(frames, setFramesRaw);

  // Wrap setFrames to auto-push history before every mutation
  const setFrames = useCallback(
    (updater: Frame[] | ((prev: Frame[]) => Frame[])) => {
      setFramesRaw((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        // Only push snapshot if actually changing
        if (next !== prev) pushSnapshot(prev);
        return next;
      });
    },
    [pushSnapshot]
  );

  const addFrames = useCallback((newFrames: Frame[]) => {
    setFrames((prev) => [...prev, ...newFrames]);
  }, [setFrames]);

  const removeFrame = useCallback((id: string) => {
    setFrames((prev) => {
      const frame = prev.find((f) => f.id === id);
      if (frame) URL.revokeObjectURL(frame.thumbUrl);
      return prev.filter((f) => f.id !== id);
    });
  }, [setFrames]);

  const reorderFrames = useCallback((fromIndex: number, toIndex: number) => {
    setFrames((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, [setFrames]);

  const updateDelay = useCallback((id: string, delay: number) => {
    setFrames((prev) => prev.map((f) => (f.id === id ? { ...f, delay } : f)));
  }, [setFrames]);

  const updateDelayBulk = useCallback((ids: string[], delay: number) => {
    const idSet = new Set(ids);
    setFrames((prev) => prev.map((f) => (idSet.has(f.id) ? { ...f, delay } : f)));
  }, [setFrames]);

  const updateAllDelays = useCallback((delayMap: Map<string, number>) => {
    setFrames((prev) =>
      prev.map((f) => {
        const d = delayMap.get(f.id);
        return d !== undefined ? { ...f, delay: d } : f;
      })
    );
  }, [setFrames]);

  const removeFrames = useCallback((ids: string[]) => {
    const idSet = new Set(ids);
    setFrames((prev) => {
      prev.filter((f) => idSet.has(f.id)).forEach((f) => URL.revokeObjectURL(f.thumbUrl));
      return prev.filter((f) => !idSet.has(f.id));
    });
  }, [setFrames]);

  const clearFrames = useCallback(() => {
    setFrames((prev) => {
      prev.forEach((f) => URL.revokeObjectURL(f.thumbUrl));
      return [];
    });
  }, [setFrames]);

  const reverseFrames = useCallback(() => {
    setFrames((prev) => [...prev].reverse());
  }, [setFrames]);

  const duplicateFrame = useCallback((id: string) => {
    setFrames((prev) => {
      const idx = prev.findIndex((f) => f.id === id);
      if (idx === -1) return prev;
      const original = prev[idx];
      const clone: Frame = {
        ...original,
        id: `frame-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      const next = [...prev];
      next.splice(idx + 1, 0, clone);
      return next;
    });
  }, [setFrames]);

  const boomerangFrames = useCallback(() => {
    setFrames((prev) => {
      if (prev.length < 2) return prev;
      const reversed = prev.slice(1, -1).reverse();
      return [...prev, ...reversed];
    });
  }, [setFrames]);

  return {
    frames,
    addFrames,
    removeFrame,
    removeFrames,
    reorderFrames,
    updateDelay,
    updateDelayBulk,
    updateAllDelays,
    clearFrames,
    reverseFrames,
    duplicateFrame,
    boomerangFrames,
    setFrames,
    undo,
    redo,
    canUndo,
    canRedo,
  };
}
