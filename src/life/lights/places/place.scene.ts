// The places' prepared scenes (World 07): `?empire=new&ready=place-<kind>`, `ready=greenhaven`, `ready=greenwood`.
// Owner: World.
//
// As a wonder's (../wonders/world-tree.scene.ts `offWonder`): WRITTEN into the save the scene starts from, her
// first boat lying in open water off the place on the side its pier (or its find) is, her bow to it, the mist
// cleared round it and its water lit (a sea light of the Sea rules' own: her lamp would founder her out there), the
// helm taken. Nothing is paid or done. It holds no scene of its own: it is named a scene for the shell's kit
// (a `*.scene.ts` is shell code, eslint.config.js).

import type { SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE, type WorldPlace } from '@/world/big/empire-world';
import { SLOTS } from '@/world/big/chart';
import { inTheDay } from '../fighting/day';
import fleet from '../fighting/fleet/fleet.rules';
import { abreast, astern, atTheHelm, homePier } from '../fighting/fleet/scenes';

/** A scene's look on her boat. */
type OnBoat = { x: number; z: number; zoom: number; on: 'boat' };

/** A region's place of a kind (its first in the table), or the place of that id (the Greenwood's unless named). */
export function placeIn(kit: SceneKit, which: string, region = 'greenwood'): WorldPlace | null {
  const list = (kit.st.g.plan.places ?? []).filter((p) => p.region === region);
  return list.find((p) => p.id === which) ?? list.find((p) => p.kind === which) ?? null;
}

/** Clears the mist and lights the water within `r` of (x, z), under the sea light `id`. */
function lightRound(kit: SceneKit, id: string, x: number, z: number, r: number): void {
  kit.st.field.look(x, z, r);
  kit.st.e.addSeaLight({ id, x, z, reach: r });
}

/** Her boat at (x, z), her bow on `heading`: the save's voyage, the look on her. */
function boatAt(kit: SceneKit, x: number, z: number, heading: number): OnBoat {
  kit.st.field.look(Math.floor(x), Math.floor(z));
  kit.st.look();
  kit.state.voyage = { x, z, heading };
  return { x, z, zoom: 2.4, on: 'boat' };
}

/**
 * Her first boat `off` columns off the place (from its edge for a big one: never closer than 12 to its box), on its
 * pier's side (else its first mark's, else home's), in open water, her bow to it. Null: no such place, no water.
 */
export function offPlace(kit: SceneKit, which: string, off = 25, region = 'greenwood'): OnBoat | null {
  const p = placeIn(kit, which, region);
  if (!p) return null;
  const at = spotOff(kit, p, off, true);
  return at && boatAt(kit, at.x, at.z, at.heading);
}

/**
 * A spot in open water `off` columns off the place (from its edge for a big one: never closer than 12 to its box), on
 * its pier's side (`pier`; else home's), a hull's room round it, the bow to it. Its water lit and the mist cleared;
 * a wonder near by counted as seen (its first look round would cover the place: src/life/lights/sea/start.ts
 * `seaWondersSeen`).
 */
function spotOff(kit: SceneKit, p: WorldPlace, off: number, pier: boolean): { x: number; z: number; heading: number } | null {
  const across = p.box[2] - p.box[0];
  const r0 = Math.max(off, across / 2 + 12);
  lightRound(kit, `place:${p.id}`, p.x, p.z, Math.ceil(r0 + 24));
  const { solid } = solidOf(EMPIRE_SIZE, kit.st.g.terrain.height, []);
  const mark = pier ? (p.marks.find((m) => m.kind === 'pier') ?? p.marks[0]) : undefined;
  const fire = kit.st.g.plan.landing.fire;
  const toward = mark && (mark.x !== p.x || mark.z !== p.z) ? Math.atan2(mark.z - p.z, mark.x - p.x) : Math.atan2(fire.z - p.z, fire.x - p.x);
  for (let k = 0; k <= 24; k++) {
    for (const s of k === 0 ? [1] : [1, -1]) {
      const a = toward + s * k * (Math.PI / 24);
      for (const r of [r0, r0 + 4, r0 + 8, r0 - 4]) {
        const x = p.x + 0.5 + r * Math.cos(a), z = p.z + 0.5 + r * Math.sin(a);
        const heading = headingOf(p.x + 0.5 - x, p.z + 0.5 - z);
        if (hullFits(solid, x, z, heading)) {
          kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
          return { x, z, heading };
        }
      }
    }
  }
  return null;
}

type Ship = { id: number; kind: string; state: string; startedAt: number; yard: string; route: string | null };

/**
 * (World 08) Her fleet at sea by day, `craft` (a galleon or a cog) at the helm at (x, z) on `heading`, the rest
 * astern of her, as a wonder's guns scene lays it (../fighting/wonder-guns/off-guns.ts). WRITTEN: a galleon if
 * `galleon`, cogs to `cogs`; no burnt hulk adrift by her for an hour of play. `lit` lights her water again on the
 * fresh game. Null: the fleet would not lay her.
 */
export function fleetAt(kit: SceneKit, x: number, z: number, heading: number, craft: 'galleon' | 'cog', galleon: boolean, cogs: number, lit?: () => void): SceneKit['look'] | null {
  const { st, seed, state, look } = kit;
  inTheDay(state);
  const s = st.e.snapshot() as Record<string, unknown> & { ships: Ship[]; nextShip?: number; content: Record<string, unknown>; played?: number };
  let n = Math.max(0, ...s.ships.map((q) => q.id));
  const yard = s.ships[0]?.yard ?? '';
  if (galleon) s.ships.push({ id: ++n, kind: 'galleon', state: 'idle', startedAt: 0, yard, route: null });
  for (let i = s.ships.filter((q) => q.kind === 'cog').length; i < cogs; i++) s.ships.push({ id: ++n, kind: 'cog', state: 'idle', startedAt: 0, yard, route: null });
  s.nextShip = n + 1;
  s.content.hulk = { ...(s.content.hulk as object | undefined), at: null, taken: 0, timber: null, next: (s.played ?? 0) + 3600 };
  st.e = st.fresh(s);
  st.look();
  homePier(st, seed);
  lit?.();
  st.look();
  const f = contentOf(st.e, fleet);
  const mine = f?.ships().find((q): q is typeof q & { ship: number } => q.kind === craft && typeof q.ship === 'number');
  if (!f || !mine) return null;
  const others = f.ships().filter((q) => q.key !== mine.key && typeof q.ship === 'number');
  const [me] = abreast(st, x, z, heading, 1, 0);
  if (!me) return null;
  const spots = astern(st, me.x, me.z, heading, others.length, 12, 7);
  atTheHelm(kit, me.x, me.z, heading);
  state.voyage = { craft: mine.ship, ships: { [String(mine.ship)]: { x: me.x, z: me.z, heading } } };
  const f2 = contentOf(st.e, fleet) ?? f;
  f2.lay(mine.ship, me.x, me.z, heading);
  others.forEach((c, i) => spots[i] && f2.lay(c.ship, spots[i]!.x, spots[i]!.z, heading));
  const [dx, dz] = directionOf(heading);
  return { ...look, x: me.x + dx * 8, z: me.z + dz * 8, zoom: 2.6, on: 'boat' };
}

/** (World 08) Her fleet `off` columns off a place of a region, `craft` at the helm, her bow on it (see `fleetAt`). */
export function fleetOff(kit: SceneKit, which: string, region: string, off: number, craft: 'galleon' | 'cog', galleon: boolean, cogs: number): SceneKit['look'] | null {
  const p = placeIn(kit, which, region);
  if (!p) return null;
  const r = Math.ceil(Math.max(off, (p.box[2] - p.box[0]) / 2 + 12) + 24);
  const at = spotOff(kit, p, off, false);
  return at && fleetAt(kit, at.x, at.z, at.heading, craft, galleon, cogs, () => lightRound(kit, `place:${p.id}`, p.x, p.z, r));
}

/** Where the Greenwood's scene starts: just over the near sea's north edge (row 256: World 15), toward the World Tree. */
export const GREENWOOD_START = { x: 372, z: 250 } as const;

/**
 * Her first boat on the Greenwood's open water by the near sea's edge, her bow to the World Tree; the water lit and
 * the mist cleared along the way out to it (rounds of 30 every 24 columns), as if a chart had been sailed. Null: no
 * water near the start.
 */
export function intoGreenwood(kit: SceneKit): OnBoat | null {
  return intoRegion(kit, GREENWOOD_START, 'world-tree', 'greenwood');
}

/** (World 08) The Red Sails' Waters' corner nearest home (its block runs x 256-511, z 512-767). */
export const RED_SAILS_START = { x: 262, z: 518 } as const;

/**
 * Her first boat on open water by `start`, her bow to the wonder `toward`; the water lit and the mist cleared along
 * the way out to it (rounds of 30 every 24 columns, sea lights `<tag>:<i>`), as if a chart had been sailed. Null: no
 * water near the start.
 */
export function intoRegion(kit: SceneKit, start: { x: number; z: number }, toward: string, tag: string): OnBoat | null {
  const at = startIn(kit, start, toward, tag);
  return at && boatAt(kit, at.x, at.z, at.heading);
}

/** (World 08) Her galleon (and two cogs astern) at the helm by `start`, as `intoRegion` lays her first boat. */
export function fleetInto(kit: SceneKit, start: { x: number; z: number }, toward: string, tag: string): SceneKit['look'] | null {
  const at = startIn(kit, start, toward, tag);
  if (!at) return null;
  const w = SLOTS.find((s) => s.id === toward)!;
  return fleetAt(kit, at.x, at.z, at.heading, 'galleon', true, 2, () => {
    const n = Math.ceil(Math.hypot(w.x - at.x, w.z - at.z) / 24);
    for (let i = 0; i <= n; i++) lightRound(kit, `${tag}:${i}`, Math.round(at.x + ((w.x - at.x) * i) / n), Math.round(at.z + ((w.z - at.z) * i) / n), 30);
  });
}

function startIn(kit: SceneKit, start: { x: number; z: number }, toward: string, tag: string): { x: number; z: number; heading: number } | null {
  const w = SLOTS.find((s) => s.id === toward)!;
  const { solid } = solidOf(EMPIRE_SIZE, kit.st.g.terrain.height, []);
  for (let r = 0; r <= 24; r += 3) {
    for (let k = 0; k < (r ? 12 : 1); k++) {
      const a = (k * Math.PI) / 6;
      const x = start.x + 0.5 + r * Math.cos(a), z = start.z + 0.5 + r * Math.sin(a);
      const heading = headingOf(w.x - x, w.z - z);
      if (!hullFits(solid, x, z, heading)) continue;
      const d = Math.hypot(w.x - x, w.z - z);
      const n = Math.ceil(d / 24);
      for (let i = 0; i <= n; i++) lightRound(kit, `${tag}:${i}`, Math.round(x + ((w.x - x) * i) / n), Math.round(z + ((w.z - z) * i) / n), 30);
      return { x, z, heading };
    }
  }
  return null;
}
