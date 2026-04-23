export const DELAY_PRESETS = [
  { label: "Fast", ms: 40, fps: 25 },
  { label: "Normal", ms: 100, fps: 10 },
  { label: "Slow", ms: 250, fps: 4 },
  { label: "Very Slow", ms: 500, fps: 2 },
] as const;

export const SPEED_PRESETS = [
  { label: "0.25x", value: 0.25 },
  { label: "0.5x", value: 0.5 },
  { label: "1x", value: 1 },
  { label: "2x", value: 2 },
  { label: "4x", value: 4 },
] as const;

export function msToFps(ms: number): string {
  if (ms <= 0) return "∞";
  const fps = 1000 / ms;
  return fps >= 100 ? Math.round(fps).toString() : fps.toFixed(1);
}

export function fpsToMs(fps: number): number {
  return Math.round(1000 / fps);
}

export function clampDelay(ms: number): number {
  return Math.max(10, Math.min(5000, Math.round(ms)));
}

export function totalDuration(delays: number[]): number {
  return delays.reduce((sum, d) => sum + d, 0);
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}
