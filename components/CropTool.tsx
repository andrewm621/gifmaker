"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Crop, Check, X } from "lucide-react";
import type { Frame } from "@/lib/types";

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Props {
  frames: Frame[];
  onApplyCrop: (x: number, y: number, w: number, h: number) => void;
  onCancel: () => void;
}

export function CropTool({ frames, onApplyCrop, onCancel }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dragging, setDragging] = useState(false);
  const [startPos, setStartPos] = useState<{ x: number; y: number } | null>(null);
  const [crop, setCrop] = useState<CropRect | null>(null);

  // Use first frame as preview
  const frame = frames[0];
  if (!frame) return null;

  const frameW = frame.width;
  const frameH = frame.height;

  // Draw the frame with crop overlay
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;

    canvas.width = frameW;
    canvas.height = frameH;
    ctx.putImageData(frame.imageData, 0, 0);

    if (crop) {
      // Dim outside crop region
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.fillRect(0, 0, frameW, frameH);

      // Clear crop area to show original
      ctx.clearRect(crop.x, crop.y, crop.w, crop.h);
      ctx.putImageData(frame.imageData, 0, 0, crop.x, crop.y, crop.w, crop.h);

      // Draw crop border
      ctx.strokeStyle = "#6c5ce7";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 3]);
      ctx.strokeRect(crop.x, crop.y, crop.w, crop.h);
      ctx.setLineDash([]);

      // Dimension label
      ctx.fillStyle = "#6c5ce7";
      ctx.font = "12px system-ui";
      ctx.fillText(`${Math.round(crop.w)} × ${Math.round(crop.h)}`, crop.x + 4, crop.y - 6);
    }
  }, [frame, frameW, frameH, crop]);

  const getCanvasPos = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current!;
      const rect = canvas.getBoundingClientRect();
      const scaleX = frameW / rect.width;
      const scaleY = frameH / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    },
    [frameW, frameH]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const pos = getCanvasPos(e);
      setStartPos(pos);
      setDragging(true);
      setCrop(null);
    },
    [getCanvasPos]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!dragging || !startPos) return;
      const pos = getCanvasPos(e);
      const x = Math.max(0, Math.min(startPos.x, pos.x));
      const y = Math.max(0, Math.min(startPos.y, pos.y));
      const w = Math.min(Math.abs(pos.x - startPos.x), frameW - x);
      const h = Math.min(Math.abs(pos.y - startPos.y), frameH - y);
      if (w > 4 && h > 4) {
        setCrop({ x, y, w, h });
      }
    },
    [dragging, startPos, getCanvasPos, frameW, frameH]
  );

  const handleMouseUp = useCallback(() => {
    setDragging(false);
  }, []);

  const handleApply = () => {
    if (crop && crop.w > 0 && crop.h > 0) {
      onApplyCrop(crop.x, crop.y, crop.w, crop.h);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-text-primary flex items-center gap-1.5">
          <Crop size={14} /> Crop Frames
        </h3>
        <span className="text-xs text-text-muted">
          Draw a rectangle on the preview to crop all frames
        </span>
      </div>

      <div className="flex justify-center rounded-xl bg-surface-1 border border-border p-2">
        <canvas
          ref={canvasRef}
          className="max-h-[400px] max-w-full cursor-crosshair"
          style={{ imageRendering: "pixelated" }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={handleApply}
          disabled={!crop}
          className="flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Check size={14} /> Apply Crop
        </button>
        <button
          onClick={onCancel}
          className="flex items-center gap-1.5 rounded-lg bg-surface-2 px-3 py-1.5 text-xs text-text-secondary hover:bg-surface-3 hover:text-text-primary transition-colors border border-border"
        >
          <X size={14} /> Cancel
        </button>
        {crop && (
          <span className="text-xs text-text-muted">
            {Math.round(crop.w)} × {Math.round(crop.h)} px
          </span>
        )}
      </div>
    </div>
  );
}
