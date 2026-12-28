// (Sea 30) What the sea's shader is told of a hostile sea (src/render/sea-wild.ts), gathered from the two shows that
// know it: the whirlpools (./whirlpool/whirlpool.show.ts) and the rough water and storms (./rough-sea/rough-sea.show.ts);
// and (Fighting 27b) the dark water the Harpooners bring with them (../../fighting/harpooners/dread.ts).
// Owner: Sea.

import { SEA_ROUGHS, setSeaWild, type SeaWild } from '@/render/sea-wild';

const parts: { whirl: SeaWild['whirl']; rough: SeaWild['rough']; dread: SeaWild['rough']; squall: SeaWild['rough'] } = { whirl: null, rough: [], dread: [], squall: [] };

/** (Look 12) The whirlpool near the view, or null. */
export function tellWhirl(p: SeaWild['whirl']): void {
  parts.whirl = p;
  tellAll();
}

/** (Fighting 50) The Angler's throat, open: the sea goes down it as down a whirlpool. One hole at a time: it comes before the whirlpools', which it is never near. */
let throat: SeaWild['whirl'] = null;
export function tellThroat(p: SeaWild['whirl']): void {
  if (!p && !throat) return;
  throat = p;
  tellAll();
}
export const throatNow = (): SeaWild['whirl'] => throat;

/** One show tells its part (an empty list: none of it now). */
export function tellWild(part: 'rough' | 'dread' | 'squall', list: SeaWild['rough']): void {
  parts[part] = list;
  tellAll();
}

function tellAll(): void {
  // (The dark water under what is dreadful comes after the rough sea's own, in what room is left.)
  // (Sea 51: a squall is close to her when there is one: first.)
  const rough = parts.dread.length || parts.squall.length ? [...parts.squall, ...parts.rough, ...parts.dread].slice(0, SEA_ROUGHS) : parts.rough;
  const whirl = throat ?? parts.whirl;
  setSeaWild(whirl || rough.length ? { whirl, rough } : null);
}
