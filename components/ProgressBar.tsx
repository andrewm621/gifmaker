"use client";

import type { ExportProgress } from "@/lib/types";

export function ProgressBar({ progress }: { progress: ExportProgress }) {
  const pct = progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;
  const label =
    progress.phase === "done"
      ? "Done!"
      : `${progress.phase === "quantizing" ? "Quantizing" : "Encoding"} frame ${progress.current}/${progress.total}`;

  return (
    <div className="w-full space-y-1.5">
      <div className="flex justify-between text-xs text-text-secondary">
        <span>{label}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full bg-accent transition-all duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
