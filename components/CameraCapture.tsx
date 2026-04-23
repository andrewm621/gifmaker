"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { Frame } from "@/lib/types";
import { loadImageAsFrame } from "@/lib/canvas-utils";

interface Props {
  onFramesCaptured: (frames: Frame[]) => void;
}

export function CameraCapture({ onFramesCaptured }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [capturedFrames, setCapturedFrames] = useState<Frame[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [snapping, setSnapping] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof DOMException && err.name === "NotAllowedError") {
            setError("Camera permission denied. Please allow camera access and try again.");
          } else if (err instanceof DOMException && err.name === "NotFoundError") {
            setError("No camera found. Please connect a camera and try again.");
          } else {
            setError("Failed to access camera. Please check your browser settings.");
          }
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const handleSnap = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !cameraReady || snapping) return;

    setSnapping(true);
    try {
      const w = video.videoWidth;
      const h = video.videoHeight;
      const canvas = new OffscreenCanvas(w, h);
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(video, 0, 0, w, h);

      const blob = await canvas.convertToBlob({ type: "image/png" });
      const file = new File([blob], `snap-${Date.now()}.png`, { type: "image/png" });
      const frame = await loadImageAsFrame(file, 640, 480);

      setCapturedFrames((prev) => [...prev, frame]);
    } catch {
      setError("Failed to capture frame. Please try again.");
    } finally {
      setSnapping(false);
    }
  }, [cameraReady, snapping]);

  const handleDone = useCallback(() => {
    if (capturedFrames.length > 0) {
      onFramesCaptured(capturedFrames);
    }
  }, [capturedFrames, onFramesCaptured]);

  if (error) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-text-primary">Camera Capture</h2>
        <div className="rounded-lg bg-danger/10 border border-danger/30 p-4 text-sm text-danger">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => onFramesCaptured([])}
          className="rounded-lg bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-surface-3 transition-colors"
        >
          <ArrowLeft size={14} className="inline mr-1" />Back
        </button>
        <h2 className="text-lg font-semibold text-text-primary">Camera Capture</h2>
        {capturedFrames.length > 0 && (
          <span className="ml-auto rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-white">
            {capturedFrames.length} frame{capturedFrames.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div className="overflow-hidden rounded-lg bg-surface-0">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full rounded-lg bg-surface-0"
          style={{ transform: "scaleX(-1)" }}
        />
      </div>

      {!cameraReady && (
        <p className="text-sm text-text-muted text-center">Starting camera...</p>
      )}

      <div className="flex gap-3">
        <button
          onClick={handleSnap}
          disabled={!cameraReady || snapping}
          className="flex-1 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {snapping ? "Capturing..." : "Snap!"}
        </button>
        <button
          onClick={handleDone}
          disabled={capturedFrames.length === 0}
          className="rounded-lg bg-success px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Done
        </button>
      </div>

      {capturedFrames.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-text-secondary">Captured Frames</p>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {capturedFrames.map((frame, i) => (
              <img
                key={frame.id}
                src={frame.thumbUrl}
                alt={`Frame ${i + 1}`}
                className="h-16 w-16 flex-shrink-0 rounded border border-border object-cover"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
