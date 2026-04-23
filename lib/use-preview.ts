"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import type { Frame } from "./types";

interface UsePreviewOptions {
  speedMultiplier?: number;
  onionSkinning?: boolean;
}

export function usePreview(frames: Frame[], options: UsePreviewOptions = {}) {
  const { speedMultiplier = 1, onionSkinning = false } = options;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameIndexRef = useRef(0);
  const lastTimeRef = useRef(0);
  const rafRef = useRef<number>(0);
  const [playing, setPlaying] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [elapsedFraction, setElapsedFraction] = useState(0);

  const framesRef = useRef(frames);
  framesRef.current = frames;
  const speedRef = useRef(speedMultiplier);
  speedRef.current = speedMultiplier;
  const onionRef = useRef(onionSkinning);
  onionRef.current = onionSkinning;

  const drawFrame = useCallback((index: number) => {
    const canvas = canvasRef.current;
    const currentFrames = framesRef.current;
    const f = currentFrames[index];
    if (!canvas || !f) return;

    canvas.width = f.width;
    canvas.height = f.height;
    const ctx = canvas.getContext("2d")!;

    // Onion skinning: draw previous frame at reduced opacity
    if (onionRef.current && index > 0) {
      const prev = currentFrames[index - 1];
      if (prev) {
        // putImageData ignores globalAlpha, so use a temp canvas
        const tmp = new OffscreenCanvas(prev.width, prev.height);
        const tmpCtx = tmp.getContext("2d")!;
        tmpCtx.putImageData(prev.imageData, 0, 0);
        ctx.globalAlpha = 0.25;
        ctx.drawImage(tmp, 0, 0, f.width, f.height);
        ctx.globalAlpha = 1.0;
      }
    }

    ctx.putImageData(f.imageData, 0, 0);
  }, []);

  const animate = useCallback(
    (time: number) => {
      const currentFrames = framesRef.current;
      if (currentFrames.length === 0) return;

      const idx = frameIndexRef.current;
      const frame = currentFrames[idx];
      if (!frame) {
        frameIndexRef.current = 0;
        rafRef.current = requestAnimationFrame(animate);
        return;
      }

      const effectiveDelay = frame.delay / speedRef.current;
      const elapsed = time - lastTimeRef.current;

      // Update elapsed fraction for playhead positioning
      setElapsedFraction(Math.min(elapsed / effectiveDelay, 1));

      if (elapsed >= effectiveDelay) {
        drawFrame(idx);
        setCurrentIndex(idx);
        lastTimeRef.current = time;
        frameIndexRef.current = (idx + 1) % currentFrames.length;
      }

      rafRef.current = requestAnimationFrame(animate);
    },
    [drawFrame]
  );

  useEffect(() => {
    if (frames.length === 0) return;

    drawFrame(0);
    frameIndexRef.current = 0;
    setCurrentIndex(0);
    setElapsedFraction(0);

    if (playing) {
      lastTimeRef.current = performance.now();
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [frames, playing, animate, drawFrame]);

  const togglePlay = useCallback(() => setPlaying((p) => !p), []);

  const seekToFrame = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, framesRef.current.length - 1));
      frameIndexRef.current = clamped;
      setCurrentIndex(clamped);
      setElapsedFraction(0);
      drawFrame(clamped);
      lastTimeRef.current = performance.now();
    },
    [drawFrame]
  );

  const stepForward = useCallback(() => {
    setPlaying(false);
    const next = (frameIndexRef.current + 1) % framesRef.current.length;
    seekToFrame(next);
  }, [seekToFrame]);

  const stepBackward = useCallback(() => {
    setPlaying(false);
    const prev =
      (frameIndexRef.current - 1 + framesRef.current.length) % framesRef.current.length;
    seekToFrame(prev);
  }, [seekToFrame]);

  return {
    canvasRef,
    playing,
    setPlaying,
    togglePlay,
    currentIndex,
    elapsedFraction,
    seekToFrame,
    stepForward,
    stepBackward,
  };
}
