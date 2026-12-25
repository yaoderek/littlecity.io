// A ruin's words as the town, the helm and the map say them (Home 35). Owner: Home.
import type { RuinWhat } from '@/world/big/ruins';
import lines from './ruins.lines';

// (Home 35: only the kinds that stand in the world have their words yet; ./ruins.lines.ts gains each kind's with it.)

/** What it is called: by its own name mended, "…, in ruins" before. */
export const ruinName = (what: RuinWhat, done: boolean): string => {
  const name = lines.line(`ruins.${what}` as 'ruins.observatory');
  return done ? name : lines.line('ruins.old', { name });
};
/** What mending it gave, in one line. */
export const giftLine = (what: RuinWhat, gold: number): string => lines.line(`ruins.${what}-gift` as 'ruins.observatory-gift', { gold });
/** What it lacks, or what a click does. */
export const lackLine = (why: 'dark' | 'blocks' | null, n: number): string => (why === 'dark' ? lines.line('ruins.dark') : lines.line(why === 'blocks' ? 'ruins.blocks' : 'ruins.mend', { n }));
