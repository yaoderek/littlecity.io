// What the races of the Stacks pay (Sea 44): gold the first time she is home first, for each medal once, and for every win after
// the first. The numbers are the economy's (src/empire/lights/sea/pay.ts): tune them there. Data only. Owner: Sea.

import { PAY } from '@/empire/lights/sea/pay';

export type Medal = 'bronze' | 'silver' | 'gold';

const { again, ...races } = PAY.races;

export const PRIZES: Readonly<Record<keyof typeof races, Readonly<Record<'win' | Medal, number>>>> = {
  stacks: { win: races.stacks.prize, ...races.stacks.medal },
  needle: { win: races.needle.prize, ...races.needle.medal },
  rockfall: { win: races.rockfall.prize, ...races.rockfall.medal },
  fire: { win: races.fire.prize, ...races.fire.medal },
  maw: { win: races.maw.prize, ...races.maw.medal },
};

/** Gold for every race won after the first time. */
export const AGAIN = again;
