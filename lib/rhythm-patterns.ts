import { clampDelay } from "./delay-utils";

export type RhythmPattern =
  | "uniform"
  | "ease-in"
  | "ease-out"
  | "ease-in-out"
  | "ping-pong"
  | "stagger";

export const RHYTHM_PATTERNS: { id: RhythmPattern; label: string }[] = [
  { id: "uniform", label: "Uniform" },
  { id: "ease-in", label: "Ease In" },
  { id: "ease-out", label: "Ease Out" },
  { id: "ease-in-out", label: "Ease In-Out" },
  { id: "ping-pong", label: "Ping Pong" },
  { id: "stagger", label: "Stagger" },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function uniformDelays(count: number, delay: number): number[] {
  return Array(count).fill(clampDelay(delay));
}

export function easeInDelays(count: number, minDelay: number, maxDelay: number): number[] {
  if (count <= 1) return [clampDelay(minDelay)];
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    // Quadratic ease-in: starts slow (high delay), ends fast (low delay)
    const eased = 1 - t * t;
    return clampDelay(lerp(minDelay, maxDelay, eased));
  });
}

export function easeOutDelays(count: number, minDelay: number, maxDelay: number): number[] {
  if (count <= 1) return [clampDelay(minDelay)];
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    // Quadratic ease-out: starts fast (low delay), ends slow (high delay)
    const eased = t * t;
    return clampDelay(lerp(minDelay, maxDelay, eased));
  });
}

export function easeInOutDelays(count: number, minDelay: number, maxDelay: number): number[] {
  if (count <= 1) return [clampDelay(minDelay)];
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    // Cubic ease-in-out: slow at edges, fast in middle
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    // Invert: high delay at edges, low delay in middle
    return clampDelay(lerp(maxDelay, minDelay, eased));
  });
}

export function pingPongDelays(count: number, minDelay: number, maxDelay: number): number[] {
  if (count <= 1) return [clampDelay(minDelay)];
  return Array.from({ length: count }, (_, i) => {
    // V-shape: fast at edges, slow in the middle
    const t = Math.abs(2 * (i / (count - 1)) - 1); // 1 -> 0 -> 1
    return clampDelay(lerp(maxDelay, minDelay, t));
  });
}

export function staggerDelays(count: number, baseDelay: number, increment: number): number[] {
  return Array.from({ length: count }, (_, i) => clampDelay(baseDelay + i * increment));
}

/**
 * Apply a rhythm pattern, deriving min/max from the current average delay.
 */
export function applyPattern(
  pattern: RhythmPattern,
  count: number,
  currentAvgDelay: number
): number[] {
  const minDelay = Math.max(20, currentAvgDelay * 0.3);
  const maxDelay = currentAvgDelay * 2;

  switch (pattern) {
    case "uniform":
      return uniformDelays(count, currentAvgDelay);
    case "ease-in":
      return easeInDelays(count, minDelay, maxDelay);
    case "ease-out":
      return easeOutDelays(count, minDelay, maxDelay);
    case "ease-in-out":
      return easeInOutDelays(count, minDelay, maxDelay);
    case "ping-pong":
      return pingPongDelays(count, minDelay, maxDelay);
    case "stagger":
      return staggerDelays(count, currentAvgDelay * 0.5, (currentAvgDelay * 1.5) / Math.max(count - 1, 1));
  }
}
