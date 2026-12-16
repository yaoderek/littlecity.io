// The prepared scene of Stage 5a's pieces (pieces owner): `?empire=new&ready=bridge`. (Slice 03: `ready=barracks`
// is gone with the squads; its old link opens `town`.)
//
//   bridge     the chapter 2 town of `ready=town`, and an islet five squares of water off its shore, still under
//              the cloud; 20 blocks and 300 gold in hand. Lay Arches across (the base game's bridge: Path and
//              Plaza go on its deck, never on open water): every square lights its own way, and the cloud draws
//              back over the islet as the last ones go down. Six squares a span are free; the seventh on cost gold.
//
// Seeds whose landing has no open sea by it (seed 1's lies by a stream) get no islet: the camera on the nearest lit
// water, to bridge that. Made the honest way (../lights-ready.ts). WRITTEN: the gold and blocks granted (Stage.grant); the islet (seed 7's
// landing has none within reach: raised with the land tools before the light reached it, as the world's own islet
// would stand, and two trees planted on it).

import { columnIndex } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import blockKinds from '@/life/lights/home/block-kinds/block-kinds.rules';
import { islandOf } from '@/terrain/land';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import type { Stage } from '../lights-ready';

/** The scenes' cards in the list. */
export const BRIDGE_SCENE = {
  id: 'bridge',
  name: 'A bridge to the islet',
  sees: 'The chapter 2 town by day and an islet five squares off its shore under the cloud; 20 blocks and 300 gold. Lay Arches across: each square lights its way, and the cloud draws back over the islet.',
} as const;

type Col = [number, number];
const D4: readonly Col[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** The ground's height as the world has it now (its land shaped, if it was). */
const heightAt = (st: Stage, x: number, z: number): number =>
  x < 5 || z < 5 || x >= EMPIRE_SIZE - 5 || z >= EMPIRE_SIZE - 5 ? -1 : islandOf(st.b.world, st.g.terrain).height[columnIndex(x, z)]!;

export interface BridgeSpot {
  /** The shore's column the bridge leaves from, the way out, the five squares of water to lay, the islet's columns. */
  shore: Col;
  dir: Col;
  span: Col[];
  islet: Col[];
}

/**
 * Where an islet would lie five squares off the lit shore (or a little farther, see spotAt): a column of lit land at level 1, five squares of open
 * water straight out from it (water either side too, so the bridge stands clear of the coast; the first square
 * lit, as the player could lay it), and beyond them a 3 × 3 of water under the cloud with water round it. The
 * one nearest the fire.
 */
export function bridgeSpot(st: Stage): BridgeSpot | null {
  // Five squares; where the light already reaches past an islet five out, the nearest farther (to eight).
  for (let gap = 5; gap <= 8; gap++) {
    const s = spotAt(st, gap);
    if (s) return s;
  }
  return null;
}

function spotAt(st: Stage, gap: number): BridgeSpot | null {
  let best: { s: BridgeSpot; d: number } | null = null;
  const water = (x: number, z: number): boolean => heightAt(st, x, z) === 0 && !hasBlock(st, x, z);
  for (let dz = -30; dz <= 30; dz++)
    for (let dx = -30; dx <= 30; dx++) {
      const x = st.fire.x + dx, z = st.fire.z + dz;
      if (heightAt(st, x, z) !== 1 || !st.field.clear(x, z) || hasBlock(st, x, z)) continue;
      for (const [ux, uz] of D4) {
        const [px, pz] = [-uz, ux];
        const span: Col[] = [];
        let ok = true;
        for (let k = 1; k <= gap && ok; k++) {
          const sx = x + ux * k, sz = z + uz * k;
          ok = water(sx, sz) && water(sx + px, sz + pz) && water(sx - px, sz - pz);
          span.push([sx, sz]);
        }
        if (!ok || !st.field.clear(span[0]![0], span[0]![1])) continue;
        // The islet: 3 × 3 beyond, under the cloud, a ring of water round it.
        const islet: Col[] = [];
        for (let a = 1; a <= 3 && ok; a++)
          for (let b = -1; b <= 1 && ok; b++) {
            const ix = x + ux * (gap + a) + px * b, iz = z + uz * (gap + a) + pz * b;
            ok = water(ix, iz) && !st.field.clear(ix, iz) && !st.field.theirs(ix, iz);
            islet.push([ix, iz]);
          }
        for (let a = 0; a <= 4 && ok; a++)
          for (let b = -2; b <= 2 && ok; b++) {
            if (a >= 1 && a <= 3 && b >= -1 && b <= 1) continue;
            ok = heightAt(st, x + ux * (gap + a) + px * b, z + uz * (gap + a) + pz * b) === 0;
          }
        if (!ok) continue;
        const d = Math.hypot(dx, dz);
        if (!best || d < best.d) best = { s: { shore: [x, z], dir: [ux, uz], span, islet }, d };
      }
    }
  return best?.s ?? null;
}

function hasBlock(st: Stage, x: number, z: number): boolean {
  for (let y = 0; y < 8; y++) if (st.b.world.blocks.has(st.b.cell(x, y, z))) return true;
  return false;
}

/** The bridge scene: the town, and the islet raised off its shore. */
export function bridgeScene(st: Stage, town: (st: Stage) => unknown): { spot: BridgeSpot | null; look: { x: number; z: number; zoom: number } } {
  town(st);
  // (Slice 04c) The Arch is unlocked by the Almanac now: the scene that asks for Arches has it on the bar.
  contentOf(st.e, blockKinds)?.unlock(['arch']);
  const spot = bridgeSpot(st);
  if (spot) {
    // WRITTEN (the world's islet): raised a level with the land tools, its corners left to the sea so it is round,
    // and two trees on it.
    const [ux, uz] = spot.dir;
    const corner = (c: Col): boolean => {
      const i = spot.islet.indexOf(c);
      return i === 0 || i === 2 || i === 6 || i === 8;
    };
    const land = spot.islet.filter((c) => !corner(c));
    st.b.edit({ type: 'land', up: land.map(([x, z]) => columnIndex(x, z)), down: [] });
    const mid = spot.islet[4]!;
    for (const [x, z] of [[mid[0] + uz, mid[1] - ux], [mid[0] + ux, mid[1] + uz]] as Col[]) {
      const was = st.b.world;
      try {
        // (The builder's own terrain is the generated one: the tree goes on the raised ground's top.)
        st.b.block('tree', x, heightAt(st, x, z), z);
      } catch {
        st.b.world = was;
      }
    }
    st.look();
  }
  // What the player has by now (WRITTEN, see Stage.grant): 20 blocks (an Arch is a block) and 300 gold.
  st.grant({ setGold: 300, setBlocks: 20 });
  // (A landing with no open sea by it, as seed 1's by its stream: the camera on the nearest lit water to bridge.)
  const at = spot ? { x: (spot.shore[0] + spot.islet[4]![0]) / 2 + 0.5, z: (spot.shore[1] + spot.islet[4]![1]) / 2 + 0.5 } : nearestWater(st);
  return { spot, look: { ...at, zoom: 2.6 } };
}

function nearestWater(st: Stage): { x: number; z: number } {
  let best = { x: st.fire.x + 0.5, z: st.fire.z + 0.5 }, bd = Infinity;
  for (let dz = -30; dz <= 30; dz++)
    for (let dx = -30; dx <= 30; dx++) {
      const x = st.fire.x + dx, z = st.fire.z + dz, d = Math.hypot(dx, dz);
      if (d < bd && heightAt(st, x, z) === 0 && st.field.clear(x, z)) [bd, best] = [d, { x: x + 0.5, z: z + 0.5 }];
    }
  return best;
}
