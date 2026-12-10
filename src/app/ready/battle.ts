// Prepared scenes of Stage 5a's fights (docs/lights/HOW-TO-WORK.md, "Prepared scenes"). Owner: Battle.
//
//   fleet     chapter 6: the town with its shipyard (the ships' scene's way), three cogs built and launched one
//             after another and lying in line off the pier, two squads aboard the second and third, the first the
//             flagship and the other two with her, the Red Sails noticed and weakened (an assault beaten off).
//             "Send the fleet" is a pill over the flagship (until the Interface owner's fort card) or
//             `__lc.battle.send()`
//   seafight  the same, the fleet sent (the rules' `sendFleet`): the page opens with the flagship's helm taken
//             ten seconds' sail short of their ships coming out
//   landing   the same, the sea fight won (`battleBegun`, `battleOver`): the fleet at the anchorage off their
//             beach, the squads' boats pulling in
//   relight   the landing played to its end: the gate open, the garrison sitting beaten, the banner-bearer up
//             at the dark beacon; "Relight" one press away
//
// Reached from src/app/lights-ready.ts (marked lines). Made the honest way where a call can make it: the yard by
// real edits, the cogs paid for and built on the rules' clock (`buildShip`), `setFlagship`, `setFleet`,
// `notice`, `sendFleet`, `battleBegun`, `battleOver`. WRITTEN (no call makes them yet): chapter 6 (chapter 5's
// goal of eighty people is an hour of play), the two squads aboard (written, not trained: the scene has no barracks
// built; training two is four minutes of the rules' clock and 8,000 gold), the Red Sails weakened (an assault beaten off is 25 minutes of play after they notice),
// the gold for the cogs; the ships' clock moved with the save's (as the ships' scenes do). The moment within the
// expedition (`state.battle.ready`) is read once by the shell (src/life/lights/battle/start.ts).

import { keyX, keyZ } from '@/core/grid';
import type { NationId } from '@/empire/lights-api';
import { ASSAULT } from '@/empire/lights/tuning';
import { sweep } from '@/empire/voyage/voyage';
import { standInFort } from '@/life/lights/battle/fort';
import { courseTo } from '@/life/lights/battle/passage';
import { pierOf } from '../lights-ready';
import type { Ready, Scene, Stage } from '../lights-ready';
import { chapter5 } from './ships';

export type BattleSceneId = 'fleet' | 'seafight' | 'landing' | 'relight';

export const BATTLE_SCENES: readonly (Scene & { id: BattleSceneId })[] = [
  { id: 'fleet', name: 'The fleet', sees: 'Chapter 6: three cogs lying in line off the pier, two squads aboard, the Red Sails weakened: “Send the fleet” over the flagship.' },
  { id: 'seafight', name: 'The sea fight', sees: 'At the flagship’s helm, the fleet in line astern, ten seconds before the Red Sails’ longships come out: click the water to fire.' },
  { id: 'landing', name: 'The landing', sees: 'The sea won: the fleet at anchor off their beach, the squads’ boats pulling in; fire on their gate from the flagship.' },
  { id: 'relight', name: 'Relight their beacon', sees: 'Their gate open, the garrison sitting beaten, the banner-bearer up at their dark beacon: press Relight.' },
];

const NATION: NationId = 'red-sails';

/** Plays on until a ship laid down on the yard's slip is launched; her id. */
function launch(st: Stage, yard: string): number | null {
  const was = new Set(st.e.ships().map((s) => s.id));
  if (!st.e.buildShip(yard, 'cog')) return null;
  const id = st.e.ships().find((s) => !was.has(s.id))?.id ?? null;
  for (let i = 0; i < 4 * 400 && id !== null && st.e.ships().find((s) => s.id === id)?.state === 'building'; i++) st.tick(0.25);
  return id;
}

/** The fleet scene's state: three cogs, two squads aboard, the flagship and her fleet, the Red Sails noticed and weakened. */
export function fleetReady(st: Stage): { ships: number[]; fort: ReturnType<typeof standInFort> } {
  chapter5(st);
  const yard = st.e.yards()[0];
  const fort = standInFort(st.g.plan, st.g.terrain.height);
  const ships: number[] = [];
  if (yard) {
    for (let i = 0; i < 3; i++) {
      // WRITTEN: a cog's price, earned between them.
      st.grant({ gold: 700 });
      const id = launch(st, yard.key);
      if (id !== null) ships.push(id);
    }
  }
  // WRITTEN: chapter 6, two squads aboard the second and third cogs, the Red Sails weakened (see the head).
  const s = st.e.snapshot() as Record<string, unknown>;
  s.chapter = 6;
  s.squads = ships.slice(1, 3).map((ship, i) => ({ id: i + 1, barracks: 'barracks', town: 'landing', state: 'aboard', ship, startedAt: st.clock }));
  s.nextSquad = 3;
  st.e = st.fresh(s);
  if (fort) st.e.setNations([{ id: NATION, x: Math.floor(fort.beacon.x), z: Math.floor(fort.beacon.z) }]);
  st.look();
  st.e.notice(NATION);
  const w = st.e.snapshot() as { nations: Record<string, { weakUntil: number }> };
  if (w.nations[NATION]) w.nations[NATION]!.weakUntil = st.play + ASSAULT.weakenFor;
  st.e = st.fresh(w);
  if (fort) st.e.setNations([{ id: NATION, x: Math.floor(fort.beacon.x), z: Math.floor(fort.beacon.z) }]);
  st.look();
  // The flagship and the two with her (the rules' calls).
  if (ships[0] !== undefined) st.e.setFlagship(ships[0]);
  for (const id of ships.slice(1)) st.e.setFleet(id, true);
  st.grant({ setGold: 800 });
  if (fort) st.e.setNations([{ id: NATION, x: Math.floor(fort.beacon.x), z: Math.floor(fort.beacon.z) }]);
  return { ships, fort };
}

/** Where the fleet lies at home: the pier (the quay its cogs were left at). */
function quayOf(st: Stage): { x: number; z: number } {
  return pierOf(st);
}

/** Makes a fights' scene on the Stage; answers the camera and what moves the ships' clock with the save's. */
export function battleScene(id: BattleSceneId, st: Stage, state: Record<string, unknown>): { look: Ready['look']; clock: (snapshot: Record<string, unknown>, now: number, clock: number) => void } {
  const { fort, ships } = fleetReady(st);
  // WRITTEN: where the shell last saw them lie (`state.ships.lying`, as the route scene does): at the quay, the pier.
  state.ships = { lying: Object.fromEntries(ships.map((id) => [id, 'quay'])) };
  // WRITTEN: the ships' `startedAt` is the rules' clock (ms); the save's clock becomes the page's.
  const clock = (snapshot: Record<string, unknown>, now: number, at: number): void => {
    for (const s of (snapshot.ships as { startedAt: number }[] | undefined) ?? []) s.startedAt += now - at;
  };
  state.battle = { ready: id };
  const yard = st.e.yards()[0];
  const atYard = yard ? { x: keyX(yard.at) + 0.5, z: keyZ(yard.at) + 0.5 } : { x: st.fire.x + 0.5, z: st.fire.z + 0.5 };
  // The fleet scene looks at the fleet (the quay its cogs lie at), not the yard that built it.
  if (id === 'fleet') return { look: { ...quayOf(st), zoom: 2.2 }, clock };
  if (!fort) return { look: { ...atYard, zoom: 2.2 }, clock };
  st.e.sendFleet(NATION);
  // The way there seen, as the fleet sailed it (its sweep: the flagship's sight either side).
  const course = courseTo(st.g.terrain.height, st.g.plan.size, quayOf(st), fort.anchorage);
  let last: { x: number; z: number } | null = null;
  for (const p of course ?? []) {
    sweep(st.field, last, p, 14);
    last = p;
  }
  st.look();
  if (id === 'seafight') return { look: { x: fort.harbour.x, z: fort.harbour.z, zoom: 1.6 }, clock };
  const n = st.e.battleBegun(NATION);
  st.e.battleOver(NATION, { theirsLost: n, oursLost: [], won: true });
  // Their part of the sea and the beach seen (the fleet sailed there).
  for (const p of [fort.harbour, fort.anchorage, fort.beach, fort.beacon]) st.field.look(Math.round(p.x), Math.round(p.z), 16);
  if (id === 'landing') return { look: { x: (fort.anchorage.x + fort.gate.x) / 2, z: (fort.anchorage.z + fort.gate.z) / 2, zoom: 2.4 }, clock };
  return { look: { x: (fort.gate.x + fort.beacon.x) / 2, z: (fort.gate.z + fort.beacon.z) / 2, zoom: 3 }, clock };
}
