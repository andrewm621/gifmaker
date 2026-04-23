"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { Frame } from "@/lib/types";
import { loadImageAsFrame } from "@/lib/canvas-utils";

interface Props {
  onFramesExtracted: (frames: Frame[]) => void;
}

type Phase = "setup" | "countdown" | "recording" | "processing";

const FPS_OPTIONS = [5, 10, 15, 24] as const;
const COUNTDOWN_OPTIONS = [3, 5] as const;

export function ScreenCapture({ onFramesExtracted }: Props) {
  const [phase, setPhase] = useState<Phase>("setup");
  const [fps, setFps] = useState<number>(10);
  const [maxDuration, setMaxDuration] = useState<number>(3);
  const [countdownDuration, setCountdownDuration] = useState<number>(3);
  const [countdown, setCountdown] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [frameCount, setFrameCount] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const framesRef = useRef<Frame[]>([]);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const startTimeRef = useRef<number>(0);

  const cleanup = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (countdownRef.current) {
      clearTimeout(countdownRef.current);
      countdownRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoElRef.current) {
      videoElRef.current.srcObject = null;
      videoElRef.current = null;
    }
  }, []);

  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  const stopRecording = useCallback(() => {
    cleanup();
    const captured = framesRef.current;
    framesRef.current = [];

    if (captured.length > 0) {
      onFramesExtracted(captured);
    } else {
      setError("No frames were captured. Please try again.");
      setPhase("setup");
    }
  }, [cleanup, onFramesExtracted]);

  const beginCapture = useCallback(() => {
    if (!videoElRef.current) return;

    setPhase("recording");
    startTimeRef.current = Date.now();
    setElapsed(0);

    const intervalMs = 1000 / fps;
    const maxMs = maxDuration * 1000;
    const delay = Math.round(1000 / fps);

    // Timer for elapsed display
    timerRef.current = setInterval(() => {
      const now = Date.now();
      const el = (now - startTimeRef.current) / 1000;
      setElapsed(el);
      if (el >= maxDuration) {
        stopRecording();
      }
    }, 100);

    // Frame capture interval
    intervalRef.current = setInterval(async () => {
      if (!videoElRef.current || videoElRef.current.readyState < 2) return;

      const now = Date.now();
      if (now - startTimeRef.current >= maxMs) {
        stopRecording();
        return;
      }

      try {
        const v = videoElRef.current;
        const w = v.videoWidth;
        const h = v.videoHeight;
        if (w === 0 || h === 0) return;

        const canvas = new OffscreenCanvas(w, h);
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(v, 0, 0, w, h);

        const blob = await canvas.convertToBlob({ type: "image/png" });
        const file = new File([blob], `screen-${Date.now()}.png`, { type: "image/png" });
        const frame = await loadImageAsFrame(file, 800, 600, delay);

        framesRef.current.push(frame);
        setFrameCount(framesRef.current.length);
      } catch {
        // Skip frame on error
      }
    }, intervalMs);
  }, [fps, maxDuration, stopRecording]);

  // Countdown effect — ticks down each second, then starts capture
  useEffect(() => {
    if (phase !== "countdown") return;

    if (countdown <= 0) {
      beginCapture();
      return;
    }

    countdownRef.current = setTimeout(() => {
      setCountdown((c) => c - 1);
    }, 1000);

    return () => {
      if (countdownRef.current) {
        clearTimeout(countdownRef.current);
        countdownRef.current = null;
      }
    };
  }, [phase, countdown, beginCapture]);

  const cancelCountdown = useCallback(() => {
    cleanup();
    setPhase("setup");
    setCountdown(0);
  }, [cleanup]);

  const startRecording = useCallback(async () => {
    setError(null);
    framesRef.current = [];
    setFrameCount(0);

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
    } catch (err) {
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setError("Screen sharing was cancelled or denied.");
      } else {
        setError("Failed to start screen capture. Please try again.");
      }
      return;
    }

    streamRef.current = stream;

    // Handle user stopping share via browser UI (during countdown or recording)
    stream.getVideoTracks()[0]?.addEventListener("ended", () => {
      if (phase === "countdown" || countdownRef.current) {
        cancelCountdown();
      } else {
        stopRecording();
      }
    });

    const video = document.createElement("video");
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    videoElRef.current = video;

    await video.play();

    // Start countdown instead of recording immediately
    setCountdown(countdownDuration);
    setPhase("countdown");
  }, [fps, maxDuration, countdownDuration, stopRecording, cancelCountdown, phase]);

  if (error && phase === "setup") {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-text-primary">Screen Recording</h2>
        <div className="rounded-lg bg-danger/10 border border-danger/30 p-4 text-sm text-danger">
          {error}
        </div>
        <button
          onClick={() => setError(null)}
          className="rounded-lg bg-surface-2 px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-3 transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (phase === "countdown") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-text-primary">Screen Recording</h2>
        </div>

        <div className="flex flex-col items-center justify-center py-8 space-y-3">
          <p className="text-sm text-text-secondary">Recording starts in...</p>
          <span className="text-7xl font-bold text-accent animate-pulse">{countdown}</span>
        </div>

        <button
          onClick={cancelCountdown}
          className="w-full rounded-lg bg-surface-2 px-4 py-2.5 text-sm font-medium text-text-secondary hover:bg-surface-3 transition-colors"
        >
          Cancel
        </button>
      </div>
    );
  }

  if (phase === "recording") {
    const progress = Math.min((elapsed / maxDuration) * 100, 100);

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-text-primary">Recording...</h2>
          <span className="ml-auto rounded-full bg-danger px-2.5 py-0.5 text-xs font-semibold text-white animate-pulse">
            REC
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs text-text-muted">
            <span>{elapsed.toFixed(1)}s</span>
            <span>{maxDuration}s</span>
          </div>
          <div className="h-2 rounded-full bg-surface-1 overflow-hidden">
            <div
              className="h-full rounded-full bg-accent transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <p className="text-sm text-text-secondary text-center">
          {frameCount} frame{frameCount !== 1 ? "s" : ""} captured
        </p>

        <button
          onClick={stopRecording}
          className="w-full rounded-lg bg-danger px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:opacity-90"
        >
          Stop Recording
        </button>
      </div>
    );
  }

  // Setup phase
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => onFramesExtracted([])}
          className="rounded-lg bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-surface-3 transition-colors"
        >
          <ArrowLeft size={14} className="inline mr-1" />Back
        </button>
        <h2 className="text-lg font-semibold text-text-primary">Screen Recording</h2>
      </div>

      <div className="space-y-4 rounded-lg bg-surface-1 p-4">
        <div className="space-y-2">
          <label className="text-xs font-medium text-text-secondary">Frames Per Second</label>
          <div className="flex gap-2">
            {FPS_OPTIONS.map((option) => (
              <button
                key={option}
                onClick={() => setFps(option)}
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  fps === option
                    ? "bg-accent text-white"
                    : "bg-surface-2 text-text-secondary hover:bg-surface-3"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-text-secondary">
            Max Duration: {maxDuration}s
          </label>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={maxDuration}
            onChange={(e) => setMaxDuration(Number(e.target.value))}
            className="w-full accent-accent"
          />
          <div className="flex justify-between text-xs text-text-muted">
            <span>1s</span>
            <span>10s</span>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-text-secondary">Countdown</label>
          <div className="flex gap-2">
            {COUNTDOWN_OPTIONS.map((option) => (
              <button
                key={option}
                onClick={() => setCountdownDuration(option)}
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  countdownDuration === option
                    ? "bg-accent text-white"
                    : "bg-surface-2 text-text-secondary hover:bg-surface-3"
                }`}
              >
                {option}s
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        onClick={startRecording}
        className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
      >
        Start Recording
      </button>
    </div>
  );
}
