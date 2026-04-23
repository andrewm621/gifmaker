"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useFrames } from "@/lib/use-frames";
import { usePreview } from "@/lib/use-preview";
import { useGifExport } from "@/lib/use-gif-export";
import { loadImageAsFrame, normalizeFrames, cropFrames } from "@/lib/canvas-utils";
import type { Frame, GifSettings, TextOverlay } from "@/lib/types";
import { applyOverlaysToImageData } from "@/lib/text-overlay-utils";
import { SourcePicker } from "./SourcePicker";
import { VideoUploader } from "./VideoUploader";
import { CameraCapture } from "./CameraCapture";
import { ScreenCapture } from "./ScreenCapture";
import { FrameEditor } from "./FrameEditor";
import { PreviewCanvas } from "./PreviewCanvas";
import { ExportControls } from "./ExportControls";
import { SpeedControls } from "./SpeedControls";
import { TimelineEditor } from "./TimelineEditor";
import { TextOverlayEditor } from "./TextOverlayEditor";
import { CropTool } from "./CropTool";
import { ConfirmDialog } from "./ConfirmDialog";
import { Undo2, Redo2, Crop } from "lucide-react";
import { useToast } from "@/lib/toast-context";

type Mode = "pick" | "images" | "video" | "camera" | "screen" | "edit";

export function GifMaker() {
  const {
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
  } = useFrames();
  const {
    exportGif,
    cancelExport,
    progress,
    exporting,
    result,
    downloadResult,
    copyToClipboard,
    clearResult,
  } = useGifExport();
  const { showToast } = useToast();
  const [mode, setMode] = useState<Mode>("pick");
  const [showCrop, setShowCrop] = useState(false);
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Text overlays
  const [overlays, setOverlays] = useState<TextOverlay[]>([]);

  // Preview state — lifted here so multiple components can share it
  const [previewSpeed, setPreviewSpeed] = useState(1);
  const [onionSkinning, setOnionSkinning] = useState(false);
  const {
    canvasRef,
    playing,
    togglePlay,
    currentIndex,
    elapsedFraction,
    seekToFrame,
    stepForward,
    stepBackward,
  } = usePreview(frames, { speedMultiplier: previewSpeed, onionSkinning });

  const handleImageFiles = useCallback(
    async (files: FileList | File[]) => {
      const accepted = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/bmp"];
      const valid = Array.from(files).filter((f) => accepted.includes(f.type));
      if (valid.length === 0) return;

      const newFrames = await Promise.all(valid.map((f) => loadImageAsFrame(f, 480, 480)));
      addFrames(newFrames);
      setMode("edit");
    },
    [addFrames]
  );

  const handleVideoFrames = useCallback(
    (extractedFrames: Frame[]) => {
      if (extractedFrames.length > 0) {
        addFrames(extractedFrames);
        setMode("edit");
      } else {
        setMode("pick");
      }
    },
    [addFrames]
  );

  const handleCameraFrames = useCallback(
    (capturedFrames: Frame[]) => {
      if (capturedFrames.length > 0) {
        addFrames(capturedFrames);
        setMode("edit");
      } else {
        setMode("pick");
      }
    },
    [addFrames]
  );

  const handleScreenFrames = useCallback(
    (extractedFrames: Frame[]) => {
      if (extractedFrames.length > 0) {
        addFrames(extractedFrames);
        setMode("edit");
      } else {
        setMode("pick");
      }
    },
    [addFrames]
  );

  const handleExport = useCallback(
    (settings: GifSettings) => {
      // Bake text overlays into frame data before encoding
      const normalized = normalizeFrames(frames);
      const withOverlays =
        overlays.length > 0
          ? normalized.map((f) => ({
              ...f,
              imageData: applyOverlaysToImageData(f.imageData, overlays, f.id),
            }))
          : normalized;
      exportGif(withOverlays, settings);
    },
    [frames, overlays, exportGif]
  );

  const handleStartOver = () => {
    clearFrames();
    clearResult();
    setOverlays([]);
    setShowCrop(false);
    setMode("pick");
  };

  const handleAddMore = () => {
    imageInputRef.current?.click();
  };

  const handleAddMoreFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      await handleImageFiles(e.target.files);
    }
    e.target.value = "";
  };

  const handlePageDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer.files.length > 0) {
        const files = e.dataTransfer.files;
        const firstFile = files[0];
        if (firstFile.type.startsWith("video/")) {
          setMode("video");
        } else {
          handleImageFiles(files);
        }
      }
    },
    [handleImageFiles]
  );

  const handleApplyCrop = useCallback(
    async (x: number, y: number, w: number, h: number) => {
      const cropped = await cropFrames(frames, x, y, w, h);
      setFrames(cropped);
      setShowCrop(false);
    },
    [frames, setFrames]
  );

  // Clipboard paste handler
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (!e.clipboardData?.files.length) return;
      const files = Array.from(e.clipboardData.files).filter((f) =>
        f.type.startsWith("image/")
      );
      if (files.length > 0) {
        handleImageFiles(files);
      }
    };

    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [handleImageFiles]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Skip when focus is on an input/textarea
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      // Undo: Cmd/Ctrl+Z
      if ((e.metaKey || e.ctrlKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
        return;
      }

      // Redo: Cmd/Ctrl+Shift+Z or Cmd/Ctrl+Y
      if ((e.metaKey || e.ctrlKey) && (e.key === "Z" || e.key === "y")) {
        e.preventDefault();
        redo();
        return;
      }

      // Only handle playback shortcuts when in edit mode with frames
      if (frames.length === 0) return;

      switch (e.key) {
        case " ":
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowLeft":
          e.preventDefault();
          stepBackward();
          break;
        case "ArrowRight":
          e.preventDefault();
          stepForward();
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [frames.length, togglePlay, stepForward, stepBackward, undo, redo]);

  const currentFrameId = frames[currentIndex]?.id ?? null;

  return (
    <div onDragOver={(e) => e.preventDefault()} onDrop={handlePageDrop} className="space-y-6">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"
        multiple
        onChange={handleAddMoreFiles}
        className="hidden"
      />

      {mode === "pick" && (
        <SourcePicker
          onPickImages={() => imageInputRef.current?.click()}
          onPickVideo={() => setMode("video")}
          onPickCamera={() => setMode("camera")}
          onPickScreen={() => setMode("screen")}
        />
      )}

      {mode === "video" && frames.length === 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-text-primary">Video to GIF</h2>
            <button
              onClick={() => setMode("pick")}
              className="text-xs text-text-muted hover:text-text-secondary transition-colors"
            >
              &larr; Back
            </button>
          </div>
          <VideoUploader onFramesExtracted={handleVideoFrames} />
        </div>
      )}

      {mode === "camera" && frames.length === 0 && (
        <CameraCapture onFramesCaptured={handleCameraFrames} />
      )}

      {mode === "screen" && frames.length === 0 && (
        <ScreenCapture onFramesExtracted={handleScreenFrames} />
      )}

      {(mode === "edit" || frames.length > 0) && (
        <>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-text-primary">Preview</h2>
              <div className="flex items-center gap-1">
                <button
                  onClick={undo}
                  disabled={!canUndo}
                  className="rounded-lg p-1.5 text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Undo (⌘Z)"
                >
                  <Undo2 size={16} />
                </button>
                <button
                  onClick={redo}
                  disabled={!canRedo}
                  className="rounded-lg p-1.5 text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Redo (⌘⇧Z)"
                >
                  <Redo2 size={16} />
                </button>
                <button
                  onClick={() => setShowCrop((v) => !v)}
                  className={`rounded-lg p-1.5 transition-colors ${
                    showCrop
                      ? "text-accent bg-accent-dim"
                      : "text-text-muted hover:text-text-primary hover:bg-surface-2"
                  }`}
                  title="Crop frames"
                >
                  <Crop size={16} />
                </button>
              </div>
            </div>
            <button
              onClick={() => setShowConfirmReset(true)}
              className="text-xs text-danger hover:text-danger-hover transition-colors"
            >
              Start Over
            </button>
          </div>

          {showCrop ? (
            <CropTool
              frames={frames}
              onApplyCrop={handleApplyCrop}
              onCancel={() => setShowCrop(false)}
            />
          ) : (
            <PreviewCanvas
              canvasRef={canvasRef}
              playing={playing}
              currentIndex={currentIndex}
              frameCount={frames.length}
              onTogglePlay={togglePlay}
              onStepForward={stepForward}
              onStepBackward={stepBackward}
              onSeek={seekToFrame}
              onionSkinning={onionSkinning}
              onToggleOnionSkin={() => setOnionSkinning((o) => !o)}
            />
          )}

          <SpeedControls
            frames={frames}
            previewSpeed={previewSpeed}
            onPreviewSpeedChange={setPreviewSpeed}
            onApplyDelays={updateAllDelays}
          />

          <FrameEditor
            frames={frames}
            onReorder={reorderFrames}
            onRemove={removeFrame}
            onDelayChange={updateDelay}
            onDelayChangeBulk={updateDelayBulk}
            onRemoveBulk={removeFrames}
            onAddMore={handleAddMore}
            onReverse={reverseFrames}
            onBoomerang={boomerangFrames}
            onDuplicate={duplicateFrame}
          />

          <TimelineEditor
            frames={frames}
            currentIndex={currentIndex}
            playing={playing}
            elapsedFraction={elapsedFraction}
            onDelayChange={updateDelay}
            onBulkDelayChange={updateAllDelays}
          />

          <TextOverlayEditor
            overlays={overlays}
            onOverlaysChange={setOverlays}
            currentFrameId={currentFrameId}
          />

          <ExportControls
            frames={frames}
            exporting={exporting}
            progress={progress}
            onExport={handleExport}
            onCancel={cancelExport}
            result={result}
            onDownload={downloadResult}
            onCopyToClipboard={copyToClipboard}
            onClearResult={clearResult}
          />
        </>
      )}

      <ConfirmDialog
        open={showConfirmReset}
        title="Start Over?"
        message="This will clear all frames, overlays, and export results. This action cannot be undone."
        confirmLabel="Start Over"
        variant="danger"
        onConfirm={() => {
          handleStartOver();
          setShowConfirmReset(false);
          showToast("All frames cleared", "info");
        }}
        onCancel={() => setShowConfirmReset(false)}
      />

      {/* Keyboard shortcuts help */}
      {frames.length > 0 && !showCrop && (
        <details className="text-xs text-text-muted">
          <summary className="cursor-pointer hover:text-text-secondary transition-colors">
            Keyboard shortcuts
          </summary>
          <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 rounded-lg bg-surface-1 border border-border p-3">
            <span><kbd className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-mono">Space</kbd> Play / Pause</span>
            <span><kbd className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-mono">←</kbd> <kbd className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-mono">→</kbd> Step frames</span>
            <span><kbd className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-mono">⌘Z</kbd> Undo</span>
            <span><kbd className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-mono">⌘⇧Z</kbd> Redo</span>
            <span><kbd className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-mono">[</kbd> <kbd className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-mono">]</kbd> Adjust delay ±10ms</span>
            <span><kbd className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-mono">Del</kbd> Delete selected frames</span>
          </div>
        </details>
      )}
    </div>
  );
}
