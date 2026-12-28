// (Sea 30) What the sea's shader is told of a hostile sea (src/render/sea-wild.ts), gathered from the two shows that
// know it: the whirlpools (./whirlpool/whirlpool.show.ts) and the rough water and storms (./rough-sea/rough-sea.show.ts);
// and (Fighting 27b) the dark water the Harpooners bring with them (../../fighting/harpooners/dread.ts).
// Owner: Sea.

import { SEA_ROUGHS, setSeaWild, type SeaWild } from '@/render/sea-wild';

const parts: { swirls: SeaWild['swirls']; rough: SeaWild['rough']; dread: SeaWild['rough']; squall: SeaWild['rough'] } = { swirls: [], rough: [], dread: [], squall: [] };

/** One show tells its part (an empty list: none of it now). */
export function tellWild(part: 'swirls' | 'rough' | 'dread' | 'squall', list: SeaWild['swirls'] | SeaWild['rough']): void {
  if (part === 'swirls') parts.swirls = list as SeaWild['swirls'];
  else parts[part] = list as SeaWild['rough'];
  // (The dark water under what is dreadful comes after the rough sea's own, in what room is left.)
  // (Sea 51: a squall is close to her when there is one: first.)
  const rough = parts.dread.length || parts.squall.length ? [...parts.squall, ...parts.rough, ...parts.dread].slice(0, SEA_ROUGHS) : parts.rough;
  setSeaWild(parts.swirls.length || rough.length ? { swirls: parts.swirls, rough } : null);
}
