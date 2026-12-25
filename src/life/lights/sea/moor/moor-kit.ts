// Six ships of mixed sizes brought in to one pier (Sea 47), for the prepared scenes and ./many.test.ts. Owner: Sea.
// Each is sailed in as the player sails her: at the helm a few columns off, E, and tied where she comes to lie.

// (A type only, gone when built: this is the scene files' helper, shell code as they are, kept beside them.)
// eslint-disable-next-line no-restricted-imports
import type { SceneKit } from '@/app/ready/scene';
import { keyX, keyY, keyZ } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import type { ShipKind } from '@/empire/lights-api';
import { deepestIn, headingOf, hullOf, type Afloat } from '@/empire/voyage/sailing';
import { depthIn } from '@/empire/voyage/solid';
import { createVoyage, type Voyage, type VoyageHost } from '@/empire/voyage/voyage';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import { dockSquares } from '@/life/lights/ships/dock';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

export const SIX: readonly ShipKind[] = ['cog', 'galleon', 'skiff', 'frigate', 'cog', 'pathfinder'];
const WIND = { dirX: 1, dirZ: 0, strength: 0.8 };

/** WRITTEN: her ships are these, afloat, laid up at her first yard. Their ids. */
export function giveShips(st: SceneKit['st'], kinds: readonly ShipKind[]): number[] {
  const s = st.e.snapshot() as { ships: { id: number; kind: string }[]; nextShip: number };
  const like = s.ships[0]!, first = s.nextShip;
  s.ships = kinds.map((kind, i) => ({ ...like, id: first + i, kind, state: 'idle', route: null }));
  s.nextShip = first + kinds.length;
  st.e = st.fresh(s as unknown as Record<string, unknown>);
  st.look();
  return kinds.map((_k, i) => first + i);
}

export interface Brought {
  /** Every ship tied, as she lies. */
  lying: Afloat[];
  /** The ships no place was found for. */
  left: number[];
}

/** The voyage as the page makes it, `hulls` lying there, ship `id` at `at`. */
export function voyageOf({ st }: Pick<SceneKit, 'st'>, id: number, at: { x: number; z: number; heading: number }, hulls: () => readonly Afloat[]): Voyage {
  const atSea: number[] = [];
  for (const c of st.g.world.blocks.keys()) if (keyY(c) === 0) atSea.push(keyX(c) + keyZ(c) * EMPIRE_SIZE);
  return createVoyage({
    plan: st.g.plan, height: st.g.terrain.height, material: st.g.terrain.material, atSea, field: st.field, rules: st.e, hulls, moored: () => true,
    saved: { x: at.x, z: at.z, heading: at.heading, craft: id, ships: { [id]: at } },
  } as unknown as VoyageHost);
}

/** Places off (x, z) she may be at the helm, her bow to it, the nearest ring first; clear of everything there. */
export function offPier(v: Voyage, kind: ShipKind, x: number, z: number, hulls: readonly Afloat[], from = 5): { x: number; z: number; heading: number }[] {
  const [long, beam] = hullOf(kind), out: { x: number; z: number; heading: number }[] = [];
  for (let r = from; r <= from + 6; r += 1.5)
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2, p = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r };
      const at = { ...p, heading: headingOf(x - p.x, z - p.z) }, box = { ...at, long: long + 1, beam: beam + 1 };
      if (depthIn(v.solid, box) <= 0 && deepestIn(box, hulls) <= 0) out.push(at);
    }
  return out;
}

/** Brings the ships in to the pier by (x, z), one after another, and ties each. */
export function bringIn(kit: Pick<SceneKit, 'st'>, ids: readonly number[], x: number, z: number, already: readonly Afloat[] = []): Brought {
  const lying: Afloat[] = [...already], left: number[] = [];
  for (const id of ids) {
    const kind = kit.st.e.ships().find((s) => s.id === id)!.kind, [long, beam] = hullOf(kind);
    const v0 = voyageOf(kit, id, { x, z, heading: 0 }, () => lying);
    let done = false;
    for (const at of offPier(v0, kind, x, z, lying)) {
      const v = voyageOf(kit, id, at, () => lying);
      v.takeHelm(id);
      if (Math.hypot(v.boat.x - at.x, v.boat.z - at.z) > 0.1 || !v.moor()) continue;
      v.on('moored', () => (done = true));
      for (let t = 0; t < 16 && !done; t += 1 / 30) v.step(1 / 30, WIND);
      if (!done) continue;
      const b = v.boat;
      contentOf(kit.st.e, fleet)?.tie(id, b.x, b.z, b.heading);
      lying.push({ what: `ship:${id}`, x: b.x, z: b.z, heading: b.heading, long, beam });
      break;
    }
    if (!done) left.push(id);
  }
  return { lying, left };
}

/** The sixth of six at the helm off a pier, five lying there: the scene's look. */
export function sixAt(kit: SceneKit, x: number, z: number): SceneKit['look'] {
  const { st, state } = kit;
  const ids = giveShips(st, SIX), last = ids[ids.length - 1]!, kind = SIX[SIX.length - 1]!;
  const { lying } = bringIn(kit, ids.slice(0, -1), x, z);
  const probe = voyageOf(kit, last, { x, z, heading: 0 }, () => lying);
  const at = offPier(probe, kind, x, z, lying, 6.5).find((p) => {
    const v = voyageOf(kit, last, p, () => lying);
    v.takeHelm(last);
    return !!v.dock();
  });
  if (!at) return kit.look;
  contentOf(st.e, fleet)?.lay(last, at.x, at.z, at.heading);
  state.voyage = { ...at, craft: last, ships: { [last]: at } };
  st.field.look(Math.floor(x), Math.floor(z), 30);
  return { x: (x + at.x) / 2, z: (z + at.z) / 2, zoom: 2.2, on: 'boat' };
}

/** The town the scene is at: Haverstock where the world has one, else the first with a berth. */
export const haverstock = (st: SceneKit['st']): NonNullable<SceneKit['st']['g']['plan']['towns']>[number] | null => st.g.plan.towns?.find((t) => t.name === 'Haverstock') ?? st.g.plan.towns?.[0] ?? null;

/** The middle of the pier nearest (x, z), her own at home, or null: none standing. */
export function pierBy(st: SceneKit['st'], x: number, z: number): { x: number; z: number } | null {
  const all = dockSquares(st.g.world).map((q) => ({ ...q, d: Math.hypot(q.x - x, q.z - z) })).sort((a, b) => a.d - b.d);
  const near = all.filter((q) => Math.hypot(q.x - all[0]!.x, q.z - all[0]!.z) <= 4);
  return near.length ? { x: near.reduce((n, q) => n + q.x, 0) / near.length, z: near.reduce((n, q) => n + q.z, 0) / near.length } : null;
}
