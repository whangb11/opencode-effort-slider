export const MIN_WIDTH = 60;

export type Stop = {
  label: string;
  value: string | undefined;
};

export type VisibilityInput = {
  width: number;
  mode: "normal" | "shell";
  hasModel: boolean;
  variants: readonly string[];
  currentVariant: string | undefined;
};

export type BlockCell = {
  glyph: "▰" | "▱";
  filled: boolean;
};

/**
 * Builds the stop list: the implicit Default stop followed by the model's
 * variants, in server order. Blank entries and a literal "default" are
 * dropped; duplicates keep their first occurrence.
 */
export function buildStops(variants: readonly string[]): Stop[] {
  const stops: Stop[] = [{ label: "default", value: undefined }];
  const seen = new Set<string>();
  for (const variant of variants) {
    if (typeof variant !== "string") continue;
    const trimmed = variant.trim();
    if (!trimmed || trimmed === "default") continue;
    if (seen.has(variant)) continue;
    seen.add(variant);
    stops.push({ label: variant, value: variant });
  }
  return stops;
}

/** Maps an explicit "default" (or blank) variant back to the Default stop. */
export function normalizeCurrentVariant(variant: string | undefined): string | undefined {
  if (variant === undefined) return undefined;
  const trimmed = variant.trim();
  if (!trimmed || trimmed === "default") return undefined;
  return variant;
}

/**
 * Resolves the highlighted stop. A valid preview wins, then the current
 * variant. Returns null when the current variant is not representable.
 */
export function resolveActiveIndex(
  stops: readonly Stop[],
  currentVariant: string | undefined,
  preview: number | undefined,
): number | null {
  if (stops.length === 0) return null;
  if (preview !== undefined && Number.isInteger(preview) && preview >= 0 && preview < stops.length) return preview;
  if (currentVariant === undefined) return 0;
  const index = stops.findIndex((stop) => stop.value === currentVariant);
  return index === -1 ? null : index;
}

/**
 * Maps an absolute terminal column to a stop index. Mouse events carry screen
 * coordinates, so the track's absolute screen origin and total width are the
 * only inputs that matter here.
 */
export function indexAtX(absoluteX: number, trackScreenX: number, trackWidth: number, stopCount: number): number {
  if (stopCount <= 0 || trackWidth <= 0) return 0;
  const start = trackScreenX;
  const end = trackScreenX + trackWidth - 1;
  const clamped = Math.min(Math.max(absoluteX, start), end);
  const cellWidth = trackWidth / stopCount;
  const index = Math.floor((clamped - start) / cellWidth);
  return Math.min(Math.max(index, 0), stopCount - 1);
}

/** Whether the slider should be mounted at all. */
export function shouldShow(input: VisibilityInput): boolean {
  if (!Number.isFinite(input.width) || input.width < MIN_WIDTH) return false;
  if (input.mode !== "normal") return false;
  if (!input.hasModel) return false;
  const stops = buildStops(input.variants);
  if (stops.length <= 1) return false;
  return resolveActiveIndex(stops, normalizeCurrentVariant(input.currentVariant), undefined) !== null;
}

/** One block per stop; every stop up to and including the active one is filled. */
export function blockCells(stopCount: number, activeIndex: number): BlockCell[] {
  const count = Math.max(0, Math.floor(stopCount));
  if (count === 0) return [];
  const active = Math.min(Math.max(Math.floor(activeIndex), 0), count - 1);
  return Array.from({ length: count }, (_, index) =>
    index <= active ? { glyph: "▰", filled: true } : { glyph: "▱", filled: false },
  );
}
