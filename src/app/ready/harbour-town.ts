// What the scenes of her harbour share (Home 18, part 2): cogs bought and launched on the rules' clock, and the day come up,
// so what stands on the water is seen in daylight. Owner: Home.

import type { Stage } from '@/app/lights-ready';
import { key } from '@/core/grid';
import { mayBuild } from '@/empire/light';
import type { ShipKind } from '@/empire/lights-api';
import type { Settlement } from '@/empire/lights/home/realm';
import { shipBlocks, SHIPS } from '@/empire/lights/sea/tuning';
import { skyAt } from '@/empire/lights/sky';
import { islandOf } from '@/terrain/land';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { setBuildGate } from '@/world/world';
import { layWorks, lotFor } from './works-lots';

/** Tells the rules the sea and the ground, as the shell does (src/app/lights.ts `setWater`): a grant makes the rules anew without them. */
export function tellSea(st: Stage): void {
  const height = st.g.terrain.height, size = EMPIRE_SIZE;
  const at = (x: number, z: number): number => (x < 0 || z < 0 || x >= size || z >= size ? -1 : height[x + z * size]!);
  st.e.setWater((x, z) => at(x, z) === 0, (x, z) => Math.max(0, at(x, z)));
  st.look();
}

/** Ships of these kinds bought one after another and played to the water (WRITTEN: their gold); their ids. */
export function launchAll(st: Stage, state: Record<string, unknown>, kinds: readonly ShipKind[]): number[] {
  const ids: number[] = [];
  for (const kind of kinds) {
    st.grant({ gold: Math.max(3000, SHIPS[kind].price), blocks: shipBlocks(kind) });
    tellSea(st);
    const yard = st.e.yards()[0];
    if (!yard) break;
    const was = new Set(st.e.ships().map((s) => s.id));
    st.e.unlockShip(kind);
    if (!st.e.buildShip(yard.key, kind)) continue;
    const id = st.e.ships().find((s) => !was.has(s.id))!.id;
    for (let i = 0; i < 4 * 400 && st.e.ships().find((s) => s.id === id)?.state === 'building'; i++) st.tick(0.25);
    ids.push(id);
  }
  // WRITTEN: where the shell last saw them lie.
  state.ships = { lying: Object.fromEntries(st.e.ships().map((s) => [s.id, 'quay'])) };
  return ids;
}

/** Plays on to the morning. */
export function tillDay(st: Stage): void {
  for (let i = 0; i < 4 * 1200 && !(skyAt(st.play).part === 'day' && skyAt(st.play).progress < 0.5); i++) {
    if (i % 40 === 0) st.e.touched(st.play);
    st.tick(0.25);
    const id = st.e.raiding;
    if (id !== null) st.e.raidOver(id, { repelled: true, burnt: 0, stolen: false });
  }
}

/** (Home 46) Container ships built in her dry docks, one after another (WRITTEN: their gold and Blocks). */
export function layBoxes(st: Stage, n: number): void {
  for (let i = 0; i < n; i++) {
    st.grant({ gold: SHIPS.freighter.price, blocks: shipBlocks('freighter') });
    st.look();
    const dock = st.e.realm.standing('drydock')[0];
    if (!dock || !st.e.realm.layDown(dock.first)) throw new Error('no container ship was laid down');
    for (let k = 0; k < 4 * 400 && st.e.realm.dock(dock.first)?.building !== null; k++) st.tick(0.25);
  }
}

/** WRITTEN: these lighthouses relit (no gift), their light in the field as the shell gives it back at boot. */
export function litLights(st: Stage, ids: readonly string[]): void {
  const s = st.e.snapshot() as Record<string, unknown> & { seen: string[]; relit: { id: string; x: number; z: number }[] };
  const all = st.e.lighthouses().filter((l) => ids.includes(l.id));
  for (const l of all) {
    if (!s.seen.includes(l.id)) s.seen.push(l.id);
    if (!s.relit.some((r) => r.id === l.id)) s.relit.push({ id: l.id, x: l.x, z: l.z });
  }
  st.e = st.fresh(s);
  for (const l of all) {
    const light = st.e.lights().find((x) => x.id === `beacon:${l.id}`);
    if (light && !st.great.some((g) => g.id === light.id)) st.great.push(light);
  }
  tellSea(st);
}

/**
 * A settlement of hers on the island of the beacon relit in chapter 4: a brickworks (which founds it) and a sawpit, five
 * cottages between them, and a pier of three. `cottages` first, so the last thing built founds it.
 */
export function settle(st: Stage): { town: Settlement; pier: { x: number; z: number } } | null {
  const beacon = st.e.lighthouses().find((l) => l.state === 'lit');
  if (!beacon) return null;
  tellSea(st);
  const h = (x: number, z: number): number => (x < 0 || z < 0 || x >= EMPIRE_SIZE || z >= EMPIRE_SIZE ? -1 : islandOf(st.b.world, st.g.terrain).height[x + z * EMPIRE_SIZE]!);
  const taken = (x: number, z: number): boolean => {
    for (let y = 0; y <= 12; y++) if (st.b.world.blocks.has(key(x, y, z)) || st.b.world.floors.has(key(x, y, z))) return true;
    return false;
  };
  const near: [number, number][] = [];
  for (let dz = -20; dz <= 20; dz++) for (let dx = -20; dx <= 20; dx++) near.push([Math.floor(beacon.x) + dx, Math.floor(beacon.z) + dz]);
  near.sort((a, b) => Math.hypot(a[0] - beacon.x, a[1] - beacon.z) - Math.hypot(b[0] - beacon.x, b[1] - beacon.z) || a[0] - b[0] || a[1] - b[1]);
  setBuildGate((e) => mayBuild(st.field, e));
  let pier: { x: number; z: number } | null = null;
  try {
    // The pier: three Docks straight off a level shore, open water all round them.
    for (const [x, z] of near) {
      if (pier) break;
      if (h(x, z) !== 1 || taken(x, z)) continue;
      for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
        let ok = true;
        for (let i = 1; i <= 9 && ok; i++) for (let k = -2; k <= 2 && ok; k++) if (i > 1 || Math.abs(k) < 2) ok = h(x + dx * i + dz * k, z + dz * i + dx * k) === 0 && !taken(x + dx * i + dz * k, z + dz * i + dx * k);
        for (let i = 1; i <= 3 && ok; i++) ok = st.field.clear(x + dx * i, z + dz * i);
        if (!ok) continue;
        for (let i = 1; i <= 3; i++) st.b.block('dock', x + dx * i, 0, z + dz * i);
        pier = { x: x + dx * 3, z: z + dz * 3 };
        break;
      }
    }
    if (!pier) return null;
    // Cottages up the shore from it, two columns each, a column between them.
    const from = pier, used = new Set<string>();
    let built = 0;
    for (const [x, z] of [...near].sort((a, b) => Math.hypot(a[0] - from.x, a[1] - from.z) - Math.hypot(b[0] - from.x, b[1] - from.z))) {
      if (built >= 5) break;
      const l = h(x, z);
      let ok = l > 0 && Math.hypot(x - from.x, z - from.z) > 5;
      for (let i = -1; i <= 2 && ok; i++) for (let k = -1; k <= 1 && ok; k++) ok = h(x + i, z + k) === l && !taken(x + i, z + k) && !used.has(`${x + i},${z + k}`);
      if (!ok || !st.field.clear(x, z) || !st.field.clear(x + 1, z)) continue;
      for (const i of [0, 1]) for (let f = 0; f <= built % 2; f++) st.b.block('house', x + i, l + f, z, { color: (built * 3 + 1) % 8 });
      for (let i = -2; i <= 3; i++) for (let k = -2; k <= 2; k++) used.add(`${x + i},${z + k}`);
      built++;
    }
  } finally {
    setBuildGate(null);
  }
  st.look();
  const saw = lotFor(st, 'sawpit', pier.x, pier.z, { good: true });
  if (saw) layWorks(st, saw);
  const kiln = lotFor(st, 'brickworks', pier.x, pier.z);
  if (kiln) layWorks(st, kiln);
  tellSea(st);
  const town = st.e.realm.settlements()[0];
  return town ? { town, pier } : null;
}

/** (Home 38) WRITTEN: the first `towns` towns of the chart hers, and the first `lights` lighthouses lit. */
export function reachOut(st: Stage, towns: number, lights: number): void {
  litLights(st, st.e.lighthouses().slice(0, lights).map((l) => l.id));
  const s = st.e.snapshot() as Record<string, unknown> & { towns: Record<string, object> };
  for (const t of st.e.towns().slice(0, towns)) s.towns[t.id] = { ...(s.towns[t.id] ?? {}), met: true, joined: true };
  st.e = st.fresh(s);
  tellSea(st);
}

/** WRITTEN: the `n` towns nearest her fire met, neither friends nor wary. */
export function metTowns(st: Stage, n: number): void {
  const s = st.e.snapshot() as Record<string, unknown> & { towns: Record<string, object> }, off = (t: { x: number; z: number }): number => Math.hypot(t.x - st.fire.x, t.z - st.fire.z);
  for (const t of [...(st.g.plan.towns ?? [])].sort((a, b) => off(a) - off(b)).slice(0, n)) s.towns[t.id] = { ...(s.towns[t.id] ?? {}), met: true, standing: 30 };
  st.e = st.fresh(s);
  tellSea(st);
}
