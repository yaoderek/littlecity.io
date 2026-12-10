// The jobs' own numbers (design 10). Owner: Jobs. (Moved here from the retired src/empire/tuning.ts at
// the Stage 1 join: what a fish is worth on the line and what a mown square paid.)

export const FISHING = {
  /** Fish a day before the worth halves ("the shoal thins"). */
  perDay: 10,
  thinned: 0.5,
  worthMin: 3,
  worthMax: 40,
  chestMin: 60,
  chestMax: 150,
} as const;

export const HARVEST = {
  square: 2,
  clean: 3,
} as const;
