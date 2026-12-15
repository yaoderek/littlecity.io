// The Red Fort, by the rules: `?empire=new&ready=red-fort` (order Lighthouses 08), and the two after it
// (./red-fort-landing.scene.ts, ./red-fort-won.scene.ts) made by the same `setUp`.
//
//   red-fort          chapter 6: a galleon and three cogs lying off the fort's harbour just outside their home
//                     water; spears aboard two cogs, ladders aboard one; the five longships at their berths by the
//                     jetty; her own boat 20 columns off it, her bow on it (take the helm: the fort ahead, and the
//                     longships come out to her). The water and the fort are explored.
//   red-fort-landing  their five sunk, the harbour open ("Their harbour is open: land your squads"); her ships off
//                     the landing beach below the gate.
//   red-fort-won      the Red Sails beaten (as both are beaten): the fort hers, its beacon lit, her ships in their
//                     harbour.
// (How her ships fight, land and storm is the fleet's, Fighting 11: they follow her helm.)

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import type { WorldNation } from '@/world/big/nations';
import fleet from '../../fighting/fleet/fleet.rules';
import { abreast, homePier } from '../../fighting/fleet/scenes';
import { writeSquads } from '../../fighting/squads/scenes';
import { fitted } from '../../sea/scenes';
import redFort, { NATION, SHIPS, siteOf } from './red-fort.rules';

/** How far outside their home water her ships lie, and how far apart; how far round the harbour the mist is lifted. */
export const OFF = { out: 5, apart: 6, seen: 12 } as const;
/** How far off their jetty her own boat lies in the harbour scene (columns), her bow on it. */
export const HELM_OFF = 20;

type Phase = 'harbour' | 'landing' | 'won';
type Ship = { id: number; kind: string; state: string; startedAt: number; yard: string; route: string | null };

/** The scene of `phase`; null (the look unchanged) on a world with no fort of theirs. */
export function setUp({ st, state, seed, look }: SceneKit, phase: Phase): SceneKit['look'] | null {
  const nation = (st.g.plan.nations ?? []).find((n) => n.id === NATION) as WorldNation | undefined;
  if (!nation) return null;
  const site = siteOf(nation);
  const cogs = (st.e.snapshot() as { ships: Ship[] }).ships.filter((x) => x.kind === 'cog').slice(0, 3);
  if (cogs.length < 2) return null;
  // WRITTEN: the galleon (launched from the same yard), spears aboard two cogs, ladders aboard the first; for the
  // landing, their five sunk; for the won scene, the Red Sails beaten.
  writeSquads(
    st,
    [
      { kind: 'spears', state: 'aboard', ship: cogs[0]!.id },
      { kind: 'spears', state: 'aboard', ship: cogs[1]!.id },
      { kind: 'ladders', state: 'aboard', ship: cogs[0]!.id },
    ],
    (s) => {
      const ships = s.ships as Ship[];
      const id = Math.max(0, ...ships.map((x) => x.id)) + 1;
      ships.push({ id, kind: 'galleon', state: 'idle', startedAt: 0, yard: ships[0]?.yard ?? '', route: null });
      s.nextShip = id + 1;
      const content = s.content as Record<string, unknown>;
      const all = Array.from({ length: SHIPS }, (_, i) => i);
      if (phase === 'landing') content['red-fort'] = { site, sunk: all, laid: all, open: true, told: false, beaten: false };
      if (phase === 'won') {
        content['red-fort'] = { site: null, sunk: all, laid: all, open: true, told: true, beaten: true };
        const nations = (s.nations ?? {}) as Record<string, Record<string, unknown>>;
        nations[NATION] = { noticed: true, nextAt: null, count: 0, under: null, weakUntil: 0, lost: 0, rebuiltAt: 0, ...nations[NATION], beaten: true };
        s.nations = nations;
      }
    },
  );
  homePier(st, seed);
  const me = contentOf(st.e, redFort);
  if (phase === 'harbour') me?.settle(nation);
  // Explored: the harbour, the fort, and the water round them.
  const c = site.home;
  for (let r = 0; r <= c.r + OFF.seen; r += 6) {
    for (let a = 0; a < 360; a += r === 0 ? 360 : Math.max(10, 360 / Math.max(1, Math.round((2 * Math.PI * r) / 8)))) {
      const x = c.x + Math.sin((a * Math.PI) / 180) * r, z = c.z + Math.cos((a * Math.PI) / 180) * r;
      st.field.look(Math.round(x), Math.round(z), OFF.seen);
    }
  }
  st.field.look(Math.round(site.middle.x), Math.round(site.middle.z), OFF.seen);
  st.look();
  const f = contentOf(st.e, fleet);
  if (!f) return null;
  const mine = f.ships().filter((s) => s.kind !== 'first').sort((a, b) => (a.kind === 'galleon' ? -1 : b.kind === 'galleon' ? 1 : 0));
  // Where her ships lie: off the harbour, out past its mouth and just outside their water (the harbour scene);
  // off the landing beach (the landing); in the harbour by its mouth (won).
  const mouth = { x: nation.mouth.x + 0.5, z: nation.mouth.z + 0.5 };
  const land = { x: nation.landing.x + 0.5, z: nation.landing.z + 0.5 };
  let dx = mouth.x - c.x, dz = mouth.z - c.z;
  const l = Math.hypot(dx, dz) || 1;
  [dx, dz] = [dx / l, dz / l];
  const at =
    phase === 'harbour'
      ? { x: c.x + dx * (c.r + OFF.out), z: c.z + dz * (c.r + OFF.out) }
      : phase === 'landing'
        ? { x: land.x + (mouth.x - land.x) * 0.25, z: land.z + (mouth.z - land.z) * 0.25 }
        : mouth;
  const to = phase === 'landing' ? land : site.middle;
  const h = headingOf(to.x - at.x, to.z - at.z);
  // (Where the water is too narrow for them abreast there, the rest lie further out, toward the mouth.)
  const apart = phase === 'landing' ? 3.5 : OFF.apart;
  const spots: { x: number; z: number }[] = [];
  for (let k = 0; k <= 12 && spots.length < mine.length; k++) {
    const p = { x: at.x + (at.x - to.x) * 0.1 * k, z: at.z + (at.z - to.z) * 0.1 * k };
    for (const q of abreast(st, p.x, p.z, h, mine.length, apart)) {
      if (spots.length < mine.length && spots.every((o) => Math.hypot(o.x - q.x, o.z - q.z) >= apart - 0.75)) spots.push(q);
    }
  }
  mine.forEach((s, i) => spots[i] && f.lay(s.ship, spots[i]!.x, spots[i]!.z, h));
  // Her own boat, HELM_OFF columns off their jetty toward the mouth, her bow on it (take the helm: the fort ahead).
  if (phase === 'harbour') {
    fitted(st);
    const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
    const jetty = site.berths.reduce((a, b) => ({ x: a.x + b.x / site.berths.length, z: a.z + b.z / site.berths.length }), { x: 0, z: 0 });
    let ux = mouth.x - jetty.x, uz = mouth.z - jetty.z;
    const ul = Math.hypot(ux, uz) || 1;
    [ux, uz] = [ux / ul, uz / ul];
    for (let k = HELM_OFF; k <= HELM_OFF + 8; k++) {
      const x = Math.floor(jetty.x + ux * k) + 0.5, z = Math.floor(jetty.z + uz * k) + 0.5;
      const heading = headingOf(jetty.x - x, jetty.z - z);
      if (hullFits(solid, x, z, heading) && spots.every((o) => Math.hypot(o.x - x, o.z - z) >= 3)) {
        state.voyage = { x, z, heading };
        break;
      }
    }
  }
  f.drop();
  for (const s of mine) f.add(s.ship);
  // The camera between her ships and the fort.
  const k = phase === 'harbour' ? 0.45 : 0.5;
  return { ...look, x: at.x + (site.middle.x - at.x) * k, z: at.z + (site.middle.z - at.z) * k };
}

export default defineScene({
  id: 'red-fort',
  name: 'The Red Fort: their five longships',
  sees: "A galleon and three cogs off the Red Sails' fort, spears aboard two cogs and ladders aboard one. Five longships lie at their berths by the jetty; her own boat lies 20 columns off it, her bow on it. Near the fort: \"The Red Sails hold it: sink their longships, then storm the gate\". Take the helm: the fort ahead; nearer, the longships come out to her.",
  from: 'fleet',
  make: (kit) => setUp(kit, 'harbour') ?? kit.look,
});
