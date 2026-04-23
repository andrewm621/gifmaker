"use client";

import { useCallback, useRef } from "react";
import type { Frame } from "@/lib/types";
import { loadImageAsFrame } from "@/lib/canvas-utils";

interface Props {
  onFramesLoaded: (frames: Frame[]) => void;
  targetW?: number;
  targetH?: number;
}

const ACCEPTED = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/bmp"];

export function ImageUploader({ onFramesLoaded, targetW = 480, targetH = 480 }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      const validFiles = Array.from(files).filter((f) => ACCEPTED.includes(f.type));
      if (validFiles.length === 0) return;

      const frames = await Promise.all(
        validFiles.map((f) => loadImageAsFrame(f, targetW, targetH))
      );
      onFramesLoaded(frames);
    },
    [onFramesLoaded, targetW, targetH]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) processFiles(e.target.files);
  };

  const openPicker = () => inputRef.current?.click();

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(",")}
        multiple
        onChange={handleChange}
        className="hidden"
      />
      <button onClick={openPicker} className="hidden" data-image-upload-trigger />
    </>
  );
}

// Export a way to trigger the picker imperatively
ImageUploader.trigger = () => {
  document.querySelector<HTMLButtonElement>("[data-image-upload-trigger]")?.click();
};
