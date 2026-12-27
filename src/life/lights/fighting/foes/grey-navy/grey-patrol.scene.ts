// `?empire=new&ready=grey-patrol` (Fighting 15): her fleet of three upgraded ships meets a Grey Court patrol. In the
// Grey Court's own waters off the west coast of its high island (World 10's chart), by day: she at the helm of a
// frigate of hers, a galleon and another frigate astern of her (WRITTEN: built at a yard she has; each with Hull 2,
// Guns 2 and Sails 1, as bought at a dock), and the Court's patrol coming down on them from the north: its ship of
// the line, a frigate ahead of it and two on its quarters, about NAVY.sight + 10 columns off her bow.
//
// `patrolScene` is every navy scene's (./grey-patrol-lone.scene.ts, ./grey-limping.scene.ts): her ship at the helm
// in the Court's water (World 10's `helmIn`: the mist cleared round her and the water lit), her fleet or none, and
// the patrol laid by the rules' own `lay`.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import gun from '@/life/lights/sea/acts/gun.rules';
import { fitted } from '@/life/lights/sea/scenes';
import { clearSlip } from '@/life/lights/ships/scenes/yard-kit';
import { helmIn } from '@/life/lights/lands/highlands.scene';
import { inTheDay } from '../../day';
import fleet from '../../fleet/fleet.rules';
import { astern, homePier, openOf } from '../../fleet/scenes';
import navy, { NAVY, type NavyKind, type NavyMode } from './grey-navy.rules';

/** Where she lies (columns of the chart: the open water west of the Grey Court) and where her bow points. */
export const PATROL_SCENE = { at: { x: 786, z: 712 }, toward: { x: 790, z: 600 }, ahead: NAVY.sight + 10, harbour: { x: 826, z: 632 } } as const;

/** The world's patrol round the Grey Court (its route as the rules lay it), laid by a scene. */
const ROUTE = NAVY.patrols[0]!.route.map(([x, z]) => ({ x, z }));

type Ship = { id: number; kind: string; state: string; startedAt: number; yard: string; route: string | null };
const UP = { hull: 2, guns: 2, sails: 1 } as const;
/** Upgrades as bought at a dock: levels of Hull, Guns and Sails. */
export type Ups = { hull: number; guns: number; sails: number };

/**
 * Her ships WRITTEN as `kinds` (the first at her helm), idle at the first yard, each upgraded as `up`: the ids. The
 * yard's own ships (the base scene's cog) are let go: only these sail.
 */
function herShips(kit: SceneKit, kinds: readonly string[], up: Ups = UP): number[] {
  const { st } = kit;
  clearSlip(st);
  const yard = st.e.yards()[0]?.key ?? '';
  const s = st.e.snapshot() as Record<string, unknown> & { ships: Ship[]; nextShip?: number; sea?: Record<string, unknown> };
  let id = Math.max(0, ...s.ships.map((x) => x.id));
  const ids = kinds.map(() => ++id);
  s.ships = kinds.map((kind, i) => ({ id: ids[i]!, kind, state: 'idle', startedAt: 0, yard, route: null }));
  s.nextShip = id + 1;
  const sea = (s.sea ??= {}) as Record<string, unknown>;
  sea.up = Object.fromEntries(ids.map((i) => [String(i), { ...up }]));
  st.e = st.fresh(s);
  st.look();
  return ids;
}

/** The patrol, `ships` as laid round the point `ahead` columns off her bow, coming at her (or `heading`). */
export function layPatrol(kit: SceneKit, her: { x: number; z: number; heading: number }, ships: { kind: NavyKind; across: number; along: number; taken?: number; mode?: NavyMode; heading?: number }[], ahead: number): void {
  const { st } = kit;
  const open = openOf(st);
  const [fx, fz] = directionOf(her.heading);
  const c = { x: her.x + fx * ahead, z: her.z + fz * ahead };
  const back = (her.heading + 180) % 360;
  const [bx, bz] = directionOf(back);
  const laid = ships.map((sh) => {
    // `along` its own bow (toward her), `across` to its starboard; moved along its line to open water.
    let x = c.x + bx * sh.along - bz * sh.across, z = c.z + bz * sh.along + bx * sh.across;
    for (const k of [0, 2, -2, 4, -4, 6, -6]) {
      if (open(x + bx * k, z + bz * k)) {
        [x, z] = [Math.floor(x + bx * k) + 0.5, Math.floor(z + bz * k) + 0.5];
        break;
      }
    }
    return { kind: sh.kind, x, z, heading: sh.heading ?? back, ...(sh.taken ? { taken: sh.taken } : {}), ...(sh.mode ? { mode: sh.mode } : {}) };
  });
  contentOf(st.e, navy)?.lay('court', { route: ROUTE, harbour: { ...PATROL_SCENE.harbour }, ships: laid });
}

/**
 * Her ship at the helm in the Court's water, by day: `kinds` her ships WRITTEN and upgraded, the first at her helm and
 * the rest astern of her; none: her first boat, its long gun fitted. Null: no water there.
 */
export function patrolScene(kit: SceneKit, kinds: readonly string[]): { her: { x: number; z: number; heading: number }; look: SceneKit['look'] } | null {
  return helmScene(kit, 'grey-patrol', kinds, PATROL_SCENE.at, PATROL_SCENE.toward, UP);
}

/**
 * (Fighting 16) The same anywhere: her ship at the helm at `at`, her bow toward `toward`, by day, the mist cleared round
 * her (`id` the cleared light's), `kinds` her ships WRITTEN with `up`, the first at her helm and the rest astern; none:
 * her first boat, its long gun fitted. Null: no water there.
 */
export function helmScene(kit: SceneKit, id: string, kinds: readonly string[], at0: { x: number; z: number }, toward: { x: number; z: number }, up: Ups, cleared?: number): { her: { x: number; z: number; heading: number }; look: SceneKit['look'] } | null {
  const { st, state, seed } = kit;
  inTheDay(state);
  const ids = kinds.length ? herShips(kit, kinds, up) : [];
  if (!kinds.length) {
    fitted(st);
    const pier = homePier(st, seed);
    contentOf(st.e, gun)?.fit({ ...pier, helm: false, berth: pier });
  } else homePier(st, seed);
  const at = helmIn(kit, id, at0.x, at0.z, toward.x, toward.z, cleared);
  if (!at) return null;
  const v = state.voyage as { x: number; z: number; heading: number };
  const her = { x: v.x, z: v.z, heading: v.heading ?? headingOf(toward.x - at.x, toward.z - at.z) };
  if (ids.length) {
    state.voyage = { craft: ids[0], ships: { [String(ids[0])]: { x: her.x, z: her.z, heading: her.heading } } };
    const f = contentOf(st.e, fleet);
    const spots = astern(st, her.x, her.z, her.heading, ids.length - 1, 9, 8);
    f?.lay(ids[0]!, her.x, her.z, her.heading);
    ids.slice(1).forEach((id, i) => spots[i] && f?.lay(id, spots[i]!.x, spots[i]!.z, her.heading));
  }
  return { her, look: { x: her.x, z: her.z, zoom: 2.6, on: 'boat' } };
}

export default defineScene({
  id: 'grey-patrol',
  name: 'The Grey Court’s patrol against her fleet',
  sees: 'At the helm of her frigate in the Grey Court’s waters by day, a galleon and a frigate of hers astern (Hull, Guns and Sails upgraded); a Grey Court patrol, a slate-and-white ship of the line and three frigates, coming down on them from the north. Their guns outrange hers: close in and pick off a frigate; a beaten one limps home.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['frigate', 'galleon', 'frigate']);
    if (!r) return kit.look;
    layPatrol(kit, r.her, [
      { kind: 'line', across: 0, along: 0 },
      { kind: 'frigate', across: 0, along: 10 },
      { kind: 'frigate', across: -7, along: -5 },
      { kind: 'frigate', across: 7, along: -5 },
    ], PATROL_SCENE.ahead);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
