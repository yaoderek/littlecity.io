// The prepared scenes of Stage 5a's pieces (pieces owner): `?empire=new&ready=bridge` and `ready=barracks`.
//
//   bridge     the chapter 2 town of `ready=town`, and an islet five squares of water off its shore, still under
//              the cloud; 20 blocks and 300 gold in hand. Lay Arches across (the base game's bridge: Path and
//              Plaza go on its deck, never on open water): every square lights its own way, and the cloud draws
//              back over the islet as the last ones go down. Six squares a span are free; the seventh on cost gold.
//   barracks   the same town with its Flag on the plaza and a barracks beside it (a long house, its drill yard
//              fenced along it), one squad trained and drilling, two at the gate; 5,000 gold, and the second
//              squad a tap away (the bubble over the barracks, until the Interface owner's menu:
//              `window.__lc.barracks.train()`)
//
// Seeds whose landing has no open sea by it (seed 1's lies by a stream) get no islet: the camera on the nearest lit
// water, to bridge that. Made the honest way (../lights-ready.ts). WRITTEN: the gold and blocks granted (Stage.grant); the islet (seed 7's
// landing has none within reach: raised with the land tools before the light reached it, as the world's own islet
// would stand, and two trees planted on it); for the barracks the people (the homes full again after the first
// squad left them, as boats would fill them).

import { columnIndex } from '@/core/grid';
import { mayBuild } from '@/empire/light';
import { islandOf } from '@/terrain/land';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { setBuildGate } from '@/world/world';
import type { Stage } from '../lights-ready';

/** The scenes' cards in the list. */
export const BRIDGE_SCENE = {
  id: 'bridge',
  name: 'A bridge to the islet',
  sees: 'The chapter 2 town by day and an islet five squares off its shore under the cloud; 20 blocks and 300 gold. Lay Arches across: each square lights its way, and the cloud draws back over the islet.',
} as const;
export const BARRACKS_SCENE = {
  id: 'barracks',
  name: 'The barracks',
  sees: 'A barracks by the town: its squad drilling in two ranks in the yard, two at the gate; 5,000 gold, and the next squad a tap on the bubble over it.',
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

// ── the barracks ─────────────────────────────────────────────────────────────────────────────────────

export interface BarracksLot {
  /** The house's four squares (low end first), the yard's eight, the front's lane squares. */
  house: Col[];
  yard: Col[];
  lane: Col[];
  /** From the house toward the yard. */
  side: Col;
}

/** Bare, lit, at level h, nothing on it, off the fire's ring. */
function bare(st: Stage, x: number, z: number, h: number): boolean {
  if (heightAt(st, x, z) !== h || st.b.onTerrain(x, z) !== h || !st.field.clear(x, z) || hasBlock(st, x, z)) return false;
  if (Math.hypot(x - st.fire.x, z - st.fire.z) < 4) return false;
  return !st.b.world.floors.has(st.b.cell(x, h, z));
}

/**
 * A lot for a barracks near the town: a row of four for the house, two rows of four beside it for the yard, the
 * row on the other side free for its lane (or already a street), and a square clear all round; the one nearest
 * the plaza, a street beside its front best.
 */
export function barracksLot(st: Stage): BarracksLot | null {
  const plaza = st.at.get('plaza') ?? [[st.fire.x, st.fire.z]];
  const px = plaza.reduce((a, c) => a + c[0], 0) / plaza.length, pz = plaza.reduce((a, c) => a + c[1], 0) / plaza.length;
  let best: { lot: BarracksLot; score: number } | null = null;
  for (let dz = -22; dz <= 22; dz++)
    for (let dx = -22; dx <= 22; dx++) {
      const x0 = st.fire.x + dx, z0 = st.fire.z + dz;
      const h = heightAt(st, x0, z0);
      if (h < 1) continue;
      for (const [ax, az] of [[1, 0], [0, 1]] as Col[]) {
        for (const s of [1, -1]) {
          const [sx, sz] = [az * s, ax * s];
          const house: Col[] = [0, 1, 2, 3].map((i) => [x0 + ax * i, z0 + az * i]);
          const yard: Col[] = [1, 2].flatMap((k) => house.map(([x, z]): Col => [x + sx * k, z + sz * k]));
          const lane: Col[] = house.map(([x, z]) => [x - sx, z - sz]);
          if (![...house, ...yard].every(([x, z]) => bare(st, x, z, h))) continue;
          // The front: free for a lane, or a street already.
          const street = lane.filter(([x, z]) => st.b.world.floors.get(st.b.cell(x, h, z)) === 'path').length;
          if (street < 4 && !lane.every(([x, z]) => bare(st, x, z, h) || st.b.world.floors.get(st.b.cell(x, h, z)) === 'path')) continue;
          // A square clear all round the house and yard (no other building against the fence).
          const all = new Set([...house, ...yard].map(([x, z]) => `${x},${z}`));
          let clear = true;
          for (const [x, z] of [...house, ...yard])
            for (const [ex, ez] of D4) {
              const nx = x + ex, nz = z + ez;
              if (all.has(`${nx},${nz}`) || lane.some(([lx, lz]) => lx === nx && lz === nz)) continue;
              if (hasBlock(st, nx, nz) && st.b.world.blocks.get(st.b.cell(nx, st.b.onTerrain(nx, nz) - 1, nz))?.kind !== 'tree') clear = false;
              if (heightAt(st, nx, nz) !== h) clear = false;
            }
          if (!clear) continue;
          const score = street * 6 - Math.hypot(x0 - px, z0 - pz);
          if (!best || score > best.score) best = { lot: { house, yard, lane, side: [sx, sz] }, score };
        }
      }
    }
  return best?.lot ?? null;
}

/** Builds the barracks by real edits, the light's gate on: the hall, its lane, the fence round the yard. */
function layBarracks(st: Stage, lot: BarracksLot): boolean {
  const b = st.b;
  const was = b.world;
  setBuildGate((edit) => mayBuild(st.field, edit));
  try {
    for (const [x, z] of lot.house) b.block('house', x, b.onTerrain(x, z), z, { color: 5 });
    for (const [x, z] of lot.lane) if (!b.world.floors.has(b.cell(x, b.onTerrain(x, z), z))) b.floor('path', x, z);
    const [sx, sz] = lot.side;
    const sideOf = (dx: number, dz: number): 'N' | 'E' | 'S' | 'W' => (dx === 1 ? 'E' : dx === -1 ? 'W' : dz === 1 ? 'S' : 'N');
    const far = lot.yard.slice(4);
    for (const [x, z] of far) b.fenceEdge(x, z, sideOf(sx, sz));
    const [ax, az] = [lot.house[1]![0] - lot.house[0]![0], lot.house[1]![1] - lot.house[0]![1]];
    for (const k of [0, 4]) {
      const [x, z] = lot.yard[k]!;
      b.fenceEdge(x, z, sideOf(-ax, -az));
      const [x2, z2] = lot.yard[k + 3]!;
      b.fenceEdge(x2, z2, sideOf(ax, az));
    }
  } catch {
    b.world = was;
    return false;
  } finally {
    setBuildGate(null);
  }
  st.look();
  return true;
}

/** The barracks scene: the town, its Flag, the barracks; a squad trained and drilling; the next a tap away. */
export function barracksScene(st: Stage, town: (st: Stage) => unknown): { lot: BarracksLot | null; key: string | null; look: { x: number; z: number; zoom: number } } {
  town(st);
  // What the player earned by chapter 6 (WRITTEN, see Stage.grant), the Flag bought and planted on the plaza.
  st.grant({ gold: 9000, blocks: 60 });
  st.e.buySpecial('flag');
  const plaza = st.at.get('plaza') ?? [];
  const cx = plaza.reduce((a, c) => a + c[0], 0) / Math.max(1, plaza.length), cz = plaza.reduce((a, c) => a + c[1], 0) / Math.max(1, plaza.length);
  // On the plaza, nearest its middle; where the landing's plan has no plaza, by the fire.
  const spots: Col[] = plaza.length ? [...plaza] : [];
  if (!spots.length) for (let dz = -8; dz <= 8; dz++) for (let dx = -8; dx <= 8; dx++) if (Math.hypot(dx, dz) >= 3) spots.push([st.fire.x + dx, st.fire.z + dz]);
  const [mx, mz] = plaza.length ? [cx, cz] : [st.fire.x, st.fire.z];
  setBuildGate((edit) => mayBuild(st.field, edit));
  try {
    for (const [x, z] of spots.sort((p, q) => Math.hypot(p[0] - mx, p[1] - mz) - Math.hypot(q[0] - mx, q[1] - mz))) {
      const was = st.b.world;
      try {
        st.b.put('flag', x, z);
        break;
      } catch {
        st.b.world = was;
      }
    }
  } finally {
    setBuildGate(null);
  }
  while (st.feedFire());
  st.look();
  const lot = barracksLot(st);
  if (lot) layBarracks(st, lot);
  const key = st.e.barracks()[0]?.key ?? null;
  // WRITTEN: the homes full (boats fill them over the chapter); the rules take the count down to the homes.
  const fill = (): void => {
    const s = st.e.snapshot() as { chapter: number; people: number };
    s.chapter = Math.max(6, s.chapter);
    s.people = 400;
    st.e = st.fresh(s);
    st.look();
  };
  fill();
  // The first squad: paid for and trained (two minutes of the clock), a little more drilling after.
  if (key && st.e.train(key)) st.tick(2 * 60 + 6);
  // The homes full again (the eight left theirs for the barracks) and 5,000 gold: the next squad is a tap away.
  fill();
  st.grant({ setGold: 5000 });
  st.look();
  const mid = (cols: readonly Col[]) => ({ x: cols.reduce((a, c) => a + c[0], 0) / cols.length + 0.5, z: cols.reduce((a, c) => a + c[1], 0) / cols.length + 0.5 });
  const at = lot ? mid([...lot.house, ...lot.yard]) : { x: st.fire.x + 0.5, z: st.fire.z + 0.5 };
  return { lot, key, look: { ...at, zoom: 3.2 } };
}

