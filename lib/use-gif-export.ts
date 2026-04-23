"use client";

import { useState, useCallback, useRef } from "react";
import type { Frame, GifSettings, ExportProgress, WorkerResponse } from "./types";
import { scaleImageData } from "./canvas-utils";

export interface GifResult {
  blob: Blob;
  url: string;
  size: number; // bytes
}

export function useGifExport() {
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [exporting, setExporting] = useState(false);
  const [result, setResult] = useState<GifResult | null>(null);
  const workerRef = useRef<Worker | null>(null);

  const clearResult = useCallback(() => {
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
  }, []);

  const exportGif = useCallback(
    async (frames: Frame[], settings: GifSettings) => {
      if (frames.length === 0) return;

      // Clear previous result
      clearResult();

      setExporting(true);
      setProgress({ phase: "quantizing", current: 0, total: frames.length });

      const frameData = frames.map((f) => {
        let imageData = f.imageData;
        if (f.width !== settings.width || f.height !== settings.height) {
          imageData = scaleImageData(imageData, settings.width, settings.height);
        }
        return {
          data: imageData.data,
          width: settings.width,
          height: settings.height,
          delay: settings.globalDelay ?? f.delay,
        };
      });

      const worker = new Worker(new URL("./gif-encoder.worker.ts", import.meta.url));
      workerRef.current = worker;

      return new Promise<GifResult | null>((resolve) => {
        worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
          const msg = e.data;

          if (msg.type === "progress") {
            setProgress(msg.progress);
          } else if (msg.type === "done") {
            const blob = new Blob([msg.buffer], { type: "image/gif" });
            const url = URL.createObjectURL(blob);
            const gifResult: GifResult = { blob, url, size: blob.size };

            setResult(gifResult);
            setExporting(false);
            setProgress(null);
            worker.terminate();
            workerRef.current = null;
            resolve(gifResult);
          } else if (msg.type === "error") {
            console.error("Encoding error:", msg.message);
            setExporting(false);
            setProgress(null);
            worker.terminate();
            workerRef.current = null;
            resolve(null);
          }
        };

        const transferables = frameData.map((f) => f.data.buffer);
        worker.postMessage({ type: "encode", frames: frameData, settings }, transferables);
      });
    },
    [clearResult]
  );

  const downloadResult = useCallback(() => {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `animation-${Date.now()}.gif`;
    a.click();
  }, [result]);

  const copyToClipboard = useCallback(async () => {
    if (!result) return false;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/gif": result.blob }),
      ]);
      return true;
    } catch {
      // Fallback: some browsers don't support GIF in clipboard, try PNG conversion
      try {
        const img = new Image();
        img.src = result.url;
        await new Promise((r) => (img.onload = r));
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        canvas.getContext("2d")!.drawImage(img, 0, 0);
        const pngBlob = await new Promise<Blob>((r) =>
          canvas.toBlob((b) => r(b!), "image/png")
        );
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": pngBlob }),
        ]);
        return true;
      } catch {
        return false;
      }
    }
  }, [result]);

  const cancelExport = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setExporting(false);
    setProgress(null);
  }, []);

  return {
    exportGif,
    cancelExport,
    downloadResult,
    copyToClipboard,
    clearResult,
    progress,
    exporting,
    result,
  };
}
