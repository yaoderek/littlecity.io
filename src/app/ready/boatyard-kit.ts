// What the light boats' prepared scenes share (Sea 43): an older town's boathouse (Home 37: a small shipyard) at the shore nearest a place,
// Docks built onto it, and a boat of hers put to sea. Owner: Sea.

import type { SceneKit } from '@/app/ready/scene';
import { DIR4, key, keyX, keyZ, type CellKey, type Dir4 } from '@/core/grid';
import { mayBuild } from '@/empire/light';
import { isBoathouse, type Boatyard } from '@/empire/lights-api';
import { LEVELS, slipCells } from '@/empire/lights/sea/boatyard';
import type { BoatKind } from '@/empire/lights/sea/boats';
import { stampBoatyard } from '@/ui/lights/boatyard/stamp';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { applyEdit, setBuildGate } from '@/world/world';
import { homeBerth } from '@/life/lights/sea/scenes';

type Stage = SceneKit['st'];
const boathouses = (st: Stage): Boatyard[] => st.e.yards().filter(isBoathouse);

/** Lays a boathouse with `level` levels of Docks on the lit shore nearest (x, z) that has the water for them. */
export function layBoatyard(st: Stage, x: number, z: number, level = 1, reach = 40): Boatyard | null {
  const H = (cx: number, cz: number): number => (cx >= 0 && cz >= 0 && cx < EMPIRE_SIZE && cz < EMPIRE_SIZE ? st.g.terrain.height[cx + cz * EMPIRE_SIZE]! : -1);
  const near: [number, number][] = [];
  for (let dz = -reach; dz <= reach; dz += 3) for (let dx = -reach; dx <= reach; dx += 3) near.push([dx, dz]);
  near.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  // (Home 37: no longer sold. WRITTEN: one she bought before.)
  const s = st.e.snapshot() as { owned: Record<string, number> };
  s.owned = { ...s.owned, boatyard: (s.owned.boatyard ?? 0) + 1 };
  st.e = st.fresh(s as unknown as Record<string, unknown>);
  setBuildGate((e) => mayBuild(st.field, e));
  try {
    for (const [dx, dz] of near) {
      const cx = Math.floor(x) + dx, cz = Math.floor(z) + dz;
      if (H(cx, cz) < 0 || !st.field.clear(cx, cz)) continue;
      const s = stampBoatyard(key(cx, 0, cz), st.b.world, st.g.terrain, null, (c) => keyX(c) === Math.floor(st.fire.x) && keyZ(c) === Math.floor(st.fire.z));
      // (Room for its Docks before it is laid: a look at the whole town for each place that has none was a minute of waiting.)
      if (s.no || sideSpots(st, s.house, s.turn!).length < LEVELS[level - 1]!) continue;
      for (const e of s.edits) st.b.world = applyEdit(st.b.world, st.g.terrain, e);
      st.look();
      const y = boathouses(st).find((b) => b.house === s.house);
      if (!y || !growBoatyard(st, y.key, level)) throw new Error('layBoatyard: laid, and the rules do not see it');
      return boathouses(st).find((b) => b.house === s.house)!;
    }
  } finally {
    setBuildGate(null);
  }
  return null;
}

/** The water beside its slip where Docks go, along its sides out from the shore: two rows by the paint shop, then the other side, then further. */
function sideSpots(st: Stage, house: CellKey, rot: Dir4): { x: number; z: number }[] {
  const at = slipCells(house, rot)[0]!, [ax, az] = DIR4[rot]!, [sx, sz] = DIR4[((rot + 1) & 3) as Dir4]!;
  const out: { x: number; z: number }[] = [];
  for (const j of [2, 3, 4, -1, -2, -3]) for (let i = 0; i < 4; i++) {
    const x = keyX(at) + ax * i + sx * j, z = keyZ(at) + az * i + sz * j;
    // (Each touches the one before it toward the slip, so a rock or the shore between ends the row.)
    const inner = j > 0 ? j - 1 : j + 1, ix = x + sx * (inner - j), iz = z + sz * (inner - j);
    const joined = inner === 1 || inner === 0 || out.some((o) => (o.x === ix && o.z === iz) || (o.x === x - ax && o.z === z - az));
    if (joined && st.g.terrain.height[x + z * EMPIRE_SIZE] === 0 && !st.b.world.blocks.has(key(x, 0, z))) out.push({ x, z });
  }
  return out;
}

/** Builds Docks onto it as a player would, along the slip's sides out from the shore, until it is of this level; false: no water for them. */
export function growBoatyard(st: Stage, yardKey: string, level: number): boolean {
  const y = boathouses(st).find((b) => b.key === yardKey);
  if (!y) return false;
  const left = LEVELS[level - 1]! - y.onto.length;
  if (left <= 0) return true;
  for (const c of sideSpots(st, y.house, y.rot).slice(0, left)) st.b.block('dock', c.x, 0, c.z);
  st.look();
  return boathouses(st).some((b) => b.key === yardKey && b.slip >= level);
}

/** Boats (or ships) lying idle, of her first boathouse (WRITTEN into the save, as if built there and launched), each with `hits` taken. Their ids. */
export function writtenBoats(st: Stage, kinds: readonly (BoatKind | 'cog' | 'frigate')[], hits = 0): number[] {
  const yard = boathouses(st)[0];
  if (!yard) return [];
  const s = st.e.snapshot() as { ships: { id: number; kind: string; state: string; startedAt: number; yard: string; route: null }[]; nextShip: number; content?: Record<string, unknown> };
  const ids = kinds.map((kind) => {
    const id = s.nextShip++;
    s.ships.push({ id, kind, state: 'idle', startedAt: 0, yard: yard.key, route: null });
    return id;
  });
  if (hits > 0) {
    const duel = { ...(s.content?.duel as { hits?: Record<string, number> } | undefined) };
    s.content = { ...s.content, duel: { ...duel, hits: { ...duel.hits, ...Object.fromEntries(kinds.map((k, i) => [`${k}-${ids[i]}`, hits])) } } };
  }
  st.e = st.fresh(s as unknown as Record<string, unknown>);
  st.look();
  return ids;
}

/** At this boat's helm, out at `at` (WRITTEN: where she lies, as the voyage keeps a ship taken). */
export function helmAt({ st, state, seed }: Pick<SceneKit, 'st' | 'state' | 'seed'>, id: number, at: { x: number; z: number; heading: number }): void {
  const berth = homeBerth(st, seed);
  state.voyage = { x: berth.x, z: berth.z, heading: berth.heading, craft: id, ships: { [id]: { x: at.x, z: at.z, heading: at.heading } } };
}
