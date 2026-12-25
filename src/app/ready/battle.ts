// Prepared scenes of the fleet against the Red Sails (docs/lights/HOW-TO-WORK.md, "Prepared scenes"). Owner: Fighting.
//
//   fleet     chapter 6: the town with its shipyard (the ships' scene's way), three cogs built and launched one
//             after another, the Red Sails noticed and weakened (an assault beaten off). The page opens at the helm of her first boat just off her own pier, her three cogs in her
//             line astern of her (as `fleet-fort` lays them: ../../life/lights/fighting/fleet/scenes.ts): cast off and
//             they follow her.
//   seafight  the old fight's sea fight (order 06d deleted that fight): opens as `fleet-fort` does.
//   relight   the old fight's relight of their beacon: opens as `red-fort-won` does.
//
// The fleet scene's state is also the base every scene file `from: 'fleet'` starts from (fleet-fort, red-fort,
// …): those get the cogs and the Red Sails, never her at the helm. (Slice 03: `landing` is gone with the squads; its
// old link opens `red-fort`.)
//
// Reached from src/app/lights-ready.ts (marked lines). Made the honest way where a call can make it: the yard by
// real edits, the cogs paid for and built on the rules' clock (`buildShip`), `setFlagship`, `setFleet`, `notice`.
// WRITTEN (no call makes them yet): chapter 6 (chapter 5's goal of eighty people is an hour of play), the Red Sails
// weakened (an assault beaten off is 25 minutes of play after they notice), the gold for
// the cogs; the ships' clock moved with the save's (as the ships' scenes do).

import type { NationId } from '@/empire/lights-api';
import { SHIPS } from '@/empire/lights/sea/tuning';
import { ASSAULT } from '@/empire/lights/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import { abreast, astern, atTheHelm, homePier, outward } from '@/life/lights/fighting/fleet/scenes';
import { pierOf } from '../lights-ready';
import type { Ready, Scene, Stage } from '../lights-ready';
import type { SceneHandle } from './scene';
import { chapter5 } from './ships';

export type BattleSceneId = 'fleet' | 'seafight' | 'relight';

export const BATTLE_SCENES: readonly (Scene & { id: BattleSceneId })[] = [
  { id: 'fleet', name: 'The fleet', sees: 'Chapter 6: at the helm of her first boat just off her own pier, her three cogs in her line astern, the Red Sails weakened. Sail off and her ships follow her.' },
  { id: 'seafight', name: 'The sea fight', sees: 'Opens as “Fleet against five longships” (fleet-fort): at the helm, her ships in her line astern, five longships just out in the mist.' },
  { id: 'relight', name: 'Relight their beacon', sees: 'Opens as “The Red Fort, the Red Sails beaten” (red-fort-won): the fort hers, its great beacon lit.' },
];

/** The old fight's later moments open as the new fight's scene files do (their ids). */
export const BATTLE_AS: Readonly<Partial<Record<BattleSceneId, string>>> = { seafight: 'fleet-fort', relight: 'red-fort-won' };

const NATION: NationId = 'red-sails';

/** How far off her berth she lies at the helm in the fleet scene, and her ships' rows astern of her (columns). */
export const FLEET_AT = { out: 12, back: 4, rows: 7 } as const;

/** Plays on until a ship laid down on the yard's slip is launched; her id. */
function launch(st: Stage, yard: string): number | null {
  const was = new Set(st.e.ships().map((s) => s.id));
  if (!st.e.buildShip(yard, 'cog')) return null;
  const id = st.e.ships().find((s) => !was.has(s.id))?.id ?? null;
  for (let i = 0; i < 4 * 400 && id !== null && st.e.ships().find((s) => s.id === id)?.state === 'building'; i++) st.tick(0.25);
  return id;
}

/** The fleet scene's state: three cogs, the flagship and her fleet, the Red Sails noticed and weakened. */
export function fleetReady(st: Stage): { ships: number[] } {
  chapter5(st);
  const yard = st.e.yards()[0];
  const ships: number[] = [];
  if (yard) {
    for (let i = 0; i < 3; i++) {
      // WRITTEN: a cog's price, earned between them.
      st.grant({ gold: SHIPS.cog.price + 100, blocks: SHIPS.cog.blocks });
      const id = launch(st, yard.key);
      if (id !== null) ships.push(id);
    }
  }
  // WRITTEN: chapter 6, the Red Sails weakened (see the head).
  const s = st.e.snapshot() as Record<string, unknown>;
  s.chapter = 6;
  st.e = st.fresh(s);
  st.look();
  st.e.notice(NATION);
  const w = st.e.snapshot() as { nations: Record<string, { weakUntil: number }> };
  if (w.nations[NATION]) w.nations[NATION]!.weakUntil = st.play + ASSAULT.weakenFor;
  st.e = st.fresh(w);
  st.look();
  // The flagship and the two with her (the rules' calls).
  if (ships[0] !== undefined) st.e.setFlagship(ships[0]);
  for (const id of ships.slice(1)) st.e.setFleet(id, true);
  st.grant({ setGold: 800 });
  return { ships };
}

/**
 * Her at the helm of her first boat FLEET_AT.out columns off her berth, her bow out to sea, her three cogs in her line
 * astern of her, back toward the pier (as fleet-fort lays them). The camera on her boat; null where her berth has no
 * open water before it (the pier's look is kept).
 */
function atHerPier(st: Stage, state: Record<string, unknown>, seed: number): Ready['look'] | null {
  const home = homePier(st, seed);
  const h = outward(st, home.x, home.z, 2, FLEET_AT.out + 2);
  if (h === null) return null;
  const [dx, dz] = directionOf(h);
  const [me] = abreast(st, home.x + dx * FLEET_AT.out, home.z + dz * FLEET_AT.out, h, 1, 0);
  if (!me) return null;
  const f = contentOf(st.e, fleet);
  if (!f) return null;
  const mine = f.ships().filter((s) => s.kind !== 'first');
  const spots = astern(st, me.x, me.z, h, mine.length, FLEET_AT.back, FLEET_AT.rows);
  atTheHelm({ st, state }, me.x, me.z, h);
  const f2 = contentOf(st.e, fleet) ?? f;
  mine.forEach((s, i) => spots[i] && f2.lay(s.ship, spots[i]!.x, spots[i]!.z, h));
  return { x: me.x, z: me.z, zoom: 2.6, on: 'boat' };
}

/**
 * Makes a fights' scene on the Stage; answers the camera, what moves the ships' clock with the save's, and what is done
 * once the page is up. `alone`: the fleet scene itself (not a scene file built on it), which opens at the helm.
 */
export function battleScene(
  id: BattleSceneId,
  st: Stage,
  state: Record<string, unknown>,
  seed: number,
  alone: boolean,
): { look: Ready['look']; clock: (snapshot: Record<string, unknown>, now: number, clock: number) => void; up?: (lc: SceneHandle) => void } {
  const { ships } = fleetReady(st);
  // WRITTEN: where the shell last saw them lie (`state.ships.lying`, as the route scene does): at the quay, the pier.
  state.ships = { lying: Object.fromEntries(ships.map((id) => [id, 'quay'])) };
  // WRITTEN: the ships' `startedAt` is the rules' clock (ms); the save's clock becomes the page's.
  const clock = (snapshot: Record<string, unknown>, now: number, at: number): void => {
    for (const s of (snapshot.ships as { startedAt: number }[] | undefined) ?? []) s.startedAt += now - at;
  };
  const quay = { ...pierOf(st), zoom: 2.2 };
  if (id !== 'fleet' || !alone) return { look: quay, clock };
  const helm = atHerPier(st, state, seed);
  return helm ? { look: helm, clock, up: (lc) => void lc.sea?.takeHelm() } : { look: quay, clock };
}
