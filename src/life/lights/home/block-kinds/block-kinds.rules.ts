// The block kinds on the bar, unlocked by the Almanac (Slice 04c). Owner: Slice.
//
// Derek, 2026-12-15: "We can gatekeep some block types behind the new building progression, because now we have
// the Almanac as a progression mechanic. Pillars aren't even used in any of the early Almanac buildings, so we
// should just not have pillars available as an option for the player, or stairs. Eventually, as you get to the
// later Almanac things that need them … 'new block unlocks: stairs'. Otherwise it's too much information."
//
// From the start the bar has the House and the Dock (the Tree, and the special pieces as their own rules bring
// them). Every other kind (GATED) comes the moment a building that needs it is shown in the Almanac's "To try
// next", or is found: the interface asks `unlock` with the kinds those buildings are made of
// (src/ui/lights/new-block.ts says "New block: Stairs" as it comes). A kind she has set down herself stays,
// silently: her own Blocks are looked through when the town changes.
//
// On the first buildings (the recipes, cheapest first): Marble, Plaza and Path come first (the Plinth, the
// Country lane), then Arch, Garden, Tower and Wall (the Gateway, the Park, the Dovecote), Fence (the Paddock), Auto
// (the Lighthouse); Pillar only with the Bandstand or the Temple, and Stairs, which no building is drawn with,
// with the Grand steps (WITH). Pitch with the sports grounds.
//
// Its bag (`state.content['block-kinds']`): the kinds unlocked, in the order they came. An empire saved before
// this existed (play time on the clock and no bag) keeps its whole bar: nothing is taken from an old town.

import { hersIn } from '@/empire/lights/shared/own';
import { defineRules } from '@/empire/lights/shared/content';

/** The kinds that wait for the Almanac, in the order they are told when several come at once (the Build drawer's first). Anything else on the bar (House, Dock, Tree, the tools) is there from the start. */
export const GATED: readonly string[] = ['marble', 'plaza', 'path', 'arch', 'garden', 'tower', 'wall', 'fence', 'auto', 'pillar', 'stairs', 'field'];
/** Kinds no Almanac building is drawn with, brought by the building nearest them. */
export const WITH: Readonly<Record<string, readonly string[]>> = { 'grand-steps': ['stairs'] };

export interface KindsBag {
  kinds: string[];
}

export interface BlockKinds {
  /** The kind is on the bar now (never gated, or unlocked). */
  shows(kind: string): boolean;
  /** The gated kinds unlocked so far, in the order they came. */
  kinds(): readonly string[];
  /** These kinds are wanted now (a building in "To try next" or found is made of them): the ones new to the bar, in GATED's order. */
  unlock(kinds: Iterable<string>): string[];
}

const isGated = (k: string): boolean => GATED.includes(k);

export default defineRules<KindsBag, BlockKinds>({
  name: 'block-kinds',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : null) as Record<string, unknown> | null;
    const kinds = Array.isArray(o?.kinds) ? o.kinds.filter((k): k is string => typeof k === 'string' && isGated(k)) : [];
    const bag: KindsBag & { fresh?: boolean } = { kinds: [...new Set(kinds)] };
    // (`fresh`: no bag was saved. Not kept: see install.)
    if (!o) Object.defineProperty(bag, 'fresh', { value: true, enumerable: false });
    return bag;
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    // An empire from before this: its bar is kept whole.
    if ((bag as { fresh?: boolean }).fresh && s.played > 0) bag.kinds = [...GATED];
    const add = (k: string): boolean => {
      if (!isGated(k) || bag.kinds.includes(k)) return false;
      bag.kinds.push(k);
      return true;
    };
    /** The town as last looked through (nothing changed: nothing to look for). */
    let seenSize = -1, seenSeq = -1;
    const look = (): boolean => {
      const w = ctx.ownerWorld ?? ctx.world;
      if (!w || bag.kinds.length >= GATED.length) return false;
      if (w.blocks.size === seenSize && w.nextSeq === seenSeq) return false;
      seenSize = w.blocks.size;
      seenSeq = w.nextSeq;
      let changed = false;
      // Only Blocks she set down (never the towns in the mist, a ruin).
      for (const c of hersIn(w, s)) {
        const b = w.blocks.get(c)!;
        if (!b.ruin && add(b.kind)) changed = true;
      }
      return changed;
    };
    return {
      tick: () => look(),
      api: {
        shows: (kind) => !isGated(kind) || bag.kinds.includes(kind),
        kinds: () => bag.kinds,
        unlock(kinds) {
          const want = new Set(kinds);
          const out: string[] = [];
          for (const k of GATED) if (want.has(k) && add(k)) out.push(k);
          return out;
        },
      },
    };
  },
});
