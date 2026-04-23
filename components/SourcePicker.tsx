"use client";

import { useCallback, useState } from "react";
import { ImageIcon, Video, Camera, Monitor } from "lucide-react";

interface Props {
  onPickImages: () => void;
  onPickVideo: () => void;
  onPickCamera: () => void;
  onPickScreen: () => void;
}

export function SourcePicker({ onPickImages, onPickVideo, onPickCamera, onPickScreen }: Props) {
  const [dragOver, setDragOver] = useState<"images" | "video" | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent, zone: "images" | "video") => {
    e.preventDefault();
    setDragOver(zone);
  }, []);

  const handleDragLeave = useCallback(() => setDragOver(null), []);

  const handleDrop = useCallback(
    (e: React.DragEvent, zone: "images" | "video") => {
      e.preventDefault();
      setDragOver(null);
      if (zone === "images") onPickImages();
      else onPickVideo();
    },
    [onPickImages, onPickVideo]
  );

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">GIF Maker</h1>
        <p className="text-sm text-text-secondary">
          Convert images or video into animated GIFs — entirely in your browser
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <button
          onClick={onPickImages}
          onDragOver={(e) => handleDragOver(e, "images")}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, "images")}
          className={`group rounded-xl border-2 border-dashed p-8 text-center transition-all ${
            dragOver === "images"
              ? "border-accent bg-accent-dim"
              : "border-border bg-surface-1 hover:border-border-hover hover:bg-surface-2"
          }`}
        >
          <div className="space-y-3">
            <ImageIcon size={36} className="mx-auto text-text-muted group-hover:text-accent transition-colors" />
            <div>
              <p className="text-sm font-semibold text-text-primary">Upload Images</p>
              <p className="mt-1 text-xs text-text-muted">
                PNG, JPG, WebP — drag & drop or click
              </p>
            </div>
          </div>
        </button>

        <button
          onClick={onPickVideo}
          onDragOver={(e) => handleDragOver(e, "video")}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, "video")}
          className={`group rounded-xl border-2 border-dashed p-8 text-center transition-all ${
            dragOver === "video"
              ? "border-accent bg-accent-dim"
              : "border-border bg-surface-1 hover:border-border-hover hover:bg-surface-2"
          }`}
        >
          <div className="space-y-3">
            <Video size={36} className="mx-auto text-text-muted group-hover:text-accent transition-colors" />
            <div>
              <p className="text-sm font-semibold text-text-primary">Upload Video</p>
              <p className="mt-1 text-xs text-text-muted">
                MP4, WebM, MOV — extract frames to GIF
              </p>
            </div>
          </div>
        </button>

        <button
          onClick={onPickCamera}
          className="group rounded-xl border-2 border-dashed p-8 text-center transition-all border-border bg-surface-1 hover:border-border-hover hover:bg-surface-2"
        >
          <div className="space-y-3">
            <Camera size={36} className="mx-auto text-text-muted group-hover:text-accent transition-colors" />
            <div>
              <p className="text-sm font-semibold text-text-primary">Camera Capture</p>
              <p className="mt-1 text-xs text-text-muted">
                Take stop-motion photos from your webcam
              </p>
            </div>
          </div>
        </button>

        <button
          onClick={onPickScreen}
          className="group rounded-xl border-2 border-dashed p-8 text-center transition-all border-border bg-surface-1 hover:border-border-hover hover:bg-surface-2"
        >
          <div className="space-y-3">
            <Monitor size={36} className="mx-auto text-text-muted group-hover:text-accent transition-colors" />
            <div>
              <p className="text-sm font-semibold text-text-primary">Screen Recording</p>
              <p className="mt-1 text-xs text-text-muted">
                Record your screen and extract frames
              </p>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
