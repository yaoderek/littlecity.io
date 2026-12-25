// `?empire=new&ready=yard` (Sea 22, 22b): the yard's card open, gold for any one ship. Chapter 5's shipyard of
// pieces, its slip laid on six more columns out to sea as a player lays it (twelve long: a slipway of 12, so every
// kind can be built there, the galleon and the frigate's eight too), nothing on it, 21,000 gold and 420 Blocks: the Explore row
// (skiff, pathfinder) and the Fight row (cog, galleon, frigate) with their drawings, prices and Speed / Guns / Sight
// bars, none pencilled, each one's Build button open.
import { defineScene } from '@/app/ready/scene';
import { mayBuild } from '@/empire/light';
import { findPieceYards, onPieceSlip, slipOf } from '@/empire/lights/sea/yard';
import { YARD_KINDS, SHIPS } from '@/empire/lights/sea/tuning';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { setBuildGate } from '@/world/world';
import { key } from '@/core/grid';

/** The slipway every kind can be built on (the longest a kind wants, in whole sixes). */
export const LONG_SLIP = Math.ceil(Math.max(...YARD_KINDS.map((k) => SHIPS[k].slip)) / 6) * 6;

export default defineScene({
  id: 'yard',
  name: 'The yard: explore or fight',
  sees: 'The shipyard’s card open over a long slip, 21,000 gold and 420 Blocks: two rows, Explore (skiff, pathfinder) and Fight (cog, galleon, frigate), each ship with her hull drawn, her price and Speed, Guns and Sight bars, every one of them open to build.',
  from: 'shipyard-town',
  make({ st, look }) {
    const height = st.g.terrain.height;
    const water = (x: number, z: number): boolean => x >= 1 && z >= 1 && x < EMPIRE_SIZE - 1 && z < EMPIRE_SIZE - 1 && height[x + z * EMPIRE_SIZE] === 0;
    const yard = findPieceYards(st.b.world, water)[0];
    if (!yard) return look;
    const slip = slipOf(yard);
    // The slip laid on, column pair by column pair, out along its line while the water is free and in the light.
    const taken = (x: number, z: number): boolean => {
      for (let y = 0; y <= 6; y++) if (st.b.world.blocks.has(key(x, y, z))) return true;
      return false;
    };
    // A Lighthouse on the shore by the slip's land end (the player's own, bought, as ./harbour.scene.ts
    // stands one): the water out along the slip lit, where the mist's gate lets it be laid on.
    const lx = slip.x - slip.dx * 2, lz = slip.z - slip.dz * 2;
    let lit = false;
    for (let r = 0; r <= 4 && !lit; r++)
      for (let dz = -r; dz <= r && !lit; dz++)
        for (let dx = -r; dx <= r && !lit; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const x = lx + dx, z = lz + dz;
          const h = height[x + z * EMPIRE_SIZE] ?? 0;
          if (h <= 0 || taken(x, z) || !st.field.clear(x, z)) continue;
          try {
            st.b.block('lighthouse', x, h, z);
            lit = true;
          } catch {
            // (A column the world refuses: the next.)
          }
        }
    st.look();
    setBuildGate((edit) => mayBuild(st.field, edit));
    try {
      for (let i = slip.n; i < LONG_SLIP; i++) {
        const cells = [0, 1].map((k) => ({ x: slip.x + slip.dx * i - slip.dz * k, z: slip.z + slip.dz * i + slip.dx * k }));
        if (!cells.every((c) => water(c.x, c.z) && !taken(c.x, c.z) && st.field.clear(c.x, c.z))) break;
        const was = st.b.world;
        try {
          for (const c of cells) st.b.block('dock', c.x, 0, c.z);
        } catch {
          st.b.world = was;
          break;
        }
      }
    } finally {
      setBuildGate(null);
    }
    st.look();
    // WRITTEN: the gold in hand, what the town earned.
    st.grant({ setGold: 21000, setBlocks: 420 });
    // The camera over the slip's middle, as it now runs.
    const now = findPieceYards(st.b.world, water)[0];
    const long = now ? slipOf(now) : slip;
    const mid = onPieceSlip(long, 0, long.n / 2);
    return { x: mid.x, z: mid.z, zoom: look.zoom };
  },
  // The yard is found by the life a few frames in: tried until it is (four seconds at most).
  up: (lc) => {
    const open = (left: number): void => {
      const h = (lc as unknown as { ships?: { ships: { director: { yards: { key: string }[] } }; card: { openYard(k: string): void } | null } | null }).ships;
      const key = h?.ships.director.yards[0]?.key;
      if (key && h?.card) h.card.openYard(key);
      else if (left > 0) setTimeout(() => open(left - 1), 200);
    };
    open(20);
  },
});
