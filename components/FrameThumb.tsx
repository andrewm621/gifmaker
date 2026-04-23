"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Frame } from "@/lib/types";
import { DelayPopover } from "./DelayPopover";

interface Props {
  frame: Frame;
  index: number;
  selected: boolean;
  onSelect: (id: string, e: React.MouseEvent) => void;
  onRemove: (id: string) => void;
  onDelayChange: (id: string, delay: number) => void;
}

export function FrameThumb({ frame, index, selected, onSelect, onRemove, onDelayChange }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: frame.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative flex flex-col items-center gap-1 rounded-lg bg-surface-2 p-1.5 border transition-colors shrink-0 ${
        selected
          ? "ring-2 ring-accent border-accent"
          : "border-border hover:border-border-hover"
      }`}
    >
      {/* Drag handle */}
      <div
        {...attributes}
        {...listeners}
        className="absolute top-0 left-0 right-0 h-5 cursor-grab active:cursor-grabbing flex items-center justify-center"
      >
        <div className="flex gap-0.5">
          <span className="block h-0.5 w-0.5 rounded-full bg-text-muted" />
          <span className="block h-0.5 w-0.5 rounded-full bg-text-muted" />
          <span className="block h-0.5 w-0.5 rounded-full bg-text-muted" />
        </div>
      </div>

      {/* Delete button */}
      <button
        onClick={() => onRemove(frame.id)}
        className="absolute -top-1.5 -right-1.5 hidden group-hover:flex h-5 w-5 items-center justify-center rounded-full bg-danger text-white text-xs leading-none hover:bg-danger-hover transition-colors"
        title="Remove frame"
      >
        &times;
      </button>

      {/* Thumbnail — clickable for selection */}
      <img
        src={frame.thumbUrl}
        alt={`Frame ${index + 1}`}
        className="mt-3 h-16 w-16 rounded object-contain bg-surface-0 cursor-pointer"
        draggable={false}
        onClick={(e) => onSelect(frame.id, e)}
      />

      {/* Frame number */}
      <span className="text-[10px] text-text-muted">{index + 1}</span>

      {/* Delay popover */}
      <DelayPopover delay={frame.delay} onChange={(d) => onDelayChange(frame.id, d)} />
    </div>
  );
}
