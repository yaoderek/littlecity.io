// The serpent's scale (Fighting 24): what the first sea serpent beaten leaves her. A figurehead the ship she steers wears
// for good (drawn by ./scale.mesh.ts, stood on her by ../../ships/dress.ts), and her helm a tenth quicker (../../sea/start.ts
// lays it on her turn). Pure.

export const SCALE = {
  /** Her turn at the helm, times this. */
  turn: 1.1,
} as const;

/** Her turn's share with it, or without (1): read from the serpent's bag, whatever is in it. */
export const scaleTurn = (bag: unknown): number => (hasScale(bag) ? SCALE.turn : 1);
export const hasScale = (bag: unknown): boolean => !!bag && typeof bag === 'object' && (bag as { scale?: unknown }).scale === true;
