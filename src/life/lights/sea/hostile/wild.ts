// (Sea 30) What the sea's shader is told of a hostile sea (src/render/sea-wild.ts), gathered from the two shows that
// know it: the whirlpools (./whirlpool/whirlpool.show.ts) and the rough water and storms (./rough-sea/rough-sea.show.ts).
// Owner: Sea.

import { setSeaWild, type SeaWild } from '@/render/sea-wild';

const parts: { swirls: SeaWild['swirls']; rough: SeaWild['rough'] } = { swirls: [], rough: [] };

/** One show tells its part (an empty list: none of it now). */
export function tellWild(part: 'swirls' | 'rough', list: SeaWild['swirls'] | SeaWild['rough']): void {
  if (part === 'swirls') parts.swirls = list as SeaWild['swirls'];
  else parts.rough = list as SeaWild['rough'];
  setSeaWild(parts.swirls.length || parts.rough.length ? { swirls: parts.swirls, rough: parts.rough } : null);
}
