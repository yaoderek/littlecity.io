// What the races of the Stacks pay (Sea 44), all of it here: gold the first time she is home first, for each medal once, and for every
// win after the first. Tune these and nothing else. Data only. Owner: Sea.

export type Medal = 'bronze' | 'silver' | 'gold';

export const PRIZES = {
  stacks: { win: 350, bronze: 100, silver: 200, gold: 400 },
  needle: { win: 200, bronze: 60, silver: 120, gold: 250 },
  rockfall: { win: 350, bronze: 100, silver: 200, gold: 400 },
  fire: { win: 500, bronze: 150, silver: 300, gold: 600 },
  maw: { win: 650, bronze: 200, silver: 400, gold: 800 },
} as const satisfies Record<string, Readonly<Record<'win' | Medal, number>>>;

/** Gold for every race won after the first time. */
export const AGAIN = 40;
