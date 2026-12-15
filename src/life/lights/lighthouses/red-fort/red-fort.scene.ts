// The Red Fort, by the rules: `?empire=new&ready=red-fort` (order Lighthouses 08), and the two after it
// (./red-fort-landing.scene.ts, ./red-fort-won.scene.ts) made by the same `setUp`.
//
//   red-fort          chapter 6, by day, lights 1 to 5 lit (08b): she is at the helm of her galleon HELM_OFF columns
//                     off their jetty, her bow on it, three cogs in her line astern, spears aboard two of them; the
//                     five longships at their berths by the jetty (they come out to her as she comes in). The water
//                     and the fort are explored.
//   red-fort-landing  their five sunk, the harbour open ("Their harbour is open: land your squads"); her ships off
//                     the landing beach below the gate, she at her galleon's helm (E lands them).
//   red-fort-won      the Red Sails beaten (as both are beaten): the fort hers, its beacon lit, her ships in their
//                     harbour.
// All three by day, lights 1 to 5 lit (WRITTEN: relit, no gift, as firstlight's `lieOff` writes them).
// (How her ships fight, land and storm is the fleet's, Fighting 11: they follow her helm.)

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { drawnHullOf, headingOf, hullGap } from '@/empire/voyage/sailing';
import type { WorldNation } from '@/world/big/nations';
import { inTheDay } from '../../fighting/day';
import fleet from '../../fighting/fleet/fleet.rules';
import { abreast, astern, homePier, openOf } from '../../fighting/fleet/scenes';
import { writeSquads } from '../../fighting/squads/scenes';
import { fitted } from '../../sea/scenes';
import redFort, { N, NATION, SHIPS, siteOf } from './red-fort.rules';

/** How far outside their home water her ships lie, and how far apart; how far round the harbour the mist is lifted. */
export const OFF = { out: 5, apart: 6, seen: 12 } as const;
/** How far off their jetty her galleon lies in the harbour scene (columns), her bow on it (to HELM_OFF + 12 where the water is narrow). */
export const HELM_OFF = 30;
/** (08c) Seconds of play before a burnt hulk may come by her in the fort's scenes. */
export const NO_HULK = 3600;

type Phase = 'harbour' | 'landing' | 'won';
type Ship = { id: number; kind: string; state: string; startedAt: number; yard: string; route: string | null };

/**
 * (08b) The fort's scenes open by day with the five lights before it lit (WRITTEN: relit, no gift, as firstlight's
 * `lieOff` writes them), so the water off it is in her light: no "too rough", no taking water.
 */
export function litBefore(kit: Pick<SceneKit, 'st' | 'state'>): void {
  const { st, state } = kit;
  inTheDay(state);
  const lit = st.e.lighthouses().filter((l) => l.n >= 1 && l.n < N);
  const s = st.e.snapshot() as Record<string, unknown> & { seen: string[]; relit: { id: string; x: number; z: number }[] };
  for (const l of lit) {
    if (!s.seen.includes(l.id)) s.seen.push(l.id);
    if (!s.relit.some((r) => r.id === l.id)) s.relit.push({ id: l.id, x: l.x, z: l.z });
  }
  st.e = st.fresh(s);
  // Their lights in the field, as the shell gives them back at boot.
  for (const l of lit) {
    const light = st.e.lights().find((x) => x.id === `beacon:${l.id}`);
    if (light && !st.great.some((g) => g.id === light.id)) st.great.push(light);
  }
  st.look();
}

/** She at the helm of ship `id` where it lies (`state.voyage`: the craft last at the helm, and its pose), her gun fitted. */
function atHerHelm({ st, state }: Pick<SceneKit, 'st' | 'state'>, id: number, x: number, z: number, heading: number): void {
  const snap = st.e.snapshot() as { content: Record<string, unknown> };
  snap.content.gun = { ...(snap.content.gun as object | undefined), fitted: true };
  st.e = st.fresh(snap as unknown as Record<string, unknown>);
  st.look();
  state.voyage = { craft: id, ships: { [String(id)]: { x, z, heading } } };
}

/**
 * (08c) Three cogs of hers on every seed: the `fleet` base launches them from the town's yard where it has one (seed
 * 7); where it has none (seeds 1, 12, 23) they are WRITTEN, as the galleon is, so every seed's fort plays.
 */
function threeCogs(st: SceneKit['st']): void {
  const s = st.e.snapshot() as Record<string, unknown> & { ships: Ship[]; nextShip?: number };
  const have = s.ships.filter((x) => x.kind === 'cog').length;
  if (have >= 3) return;
  let id = Math.max(0, ...s.ships.map((x) => x.id));
  for (let i = have; i < 3; i++) s.ships.push({ id: ++id, kind: 'cog', state: 'idle', startedAt: 0, yard: s.ships[0]?.yard ?? '', route: null });
  s.nextShip = id + 1;
  st.e = st.fresh(s);
  st.look();
}

/** The scene of `phase`; null (the look unchanged) on a world with no fort of theirs. */
export function setUp(kit: SceneKit, phase: Phase): SceneKit['look'] | null {
  const { st, seed, look } = kit;
  const nation = (st.g.plan.nations ?? []).find((n) => n.id === NATION) as WorldNation | undefined;
  if (!nation) return null;
  const site = siteOf(nation);
  threeCogs(st);
  const cogs = (st.e.snapshot() as { ships: Ship[] }).ships.filter((x) => x.kind === 'cog').slice(0, 3);
  if (cogs.length < 2) return null;
  litBefore(kit);
  // WRITTEN: the galleon (launched from the same yard), spears aboard two cogs (ladders too in the landing, as
  // `squads-fort`); for the landing, their five sunk; for the won scene, the Red Sails beaten.
  writeSquads(
    st,
    [
      { kind: 'spears', state: 'aboard', ship: cogs[0]!.id },
      { kind: 'spears', state: 'aboard', ship: cogs[1]!.id },
      ...(phase === 'landing' ? [{ kind: 'ladders' as const, state: 'aboard' as const, ship: cogs[1]!.id }] : []),
    ],
    (s) => {
      const ships = s.ships as Ship[];
      const id = Math.max(0, ...ships.map((x) => x.id)) + 1;
      ships.push({ id, kind: 'galleon', state: 'idle', startedAt: 0, yard: ships[0]?.yard ?? '', route: null });
      s.nextShip = id + 1;
      const content = s.content as Record<string, unknown>;
      // (08c) No burnt hulk adrift by her as she comes to the fort, and none for an hour of play: her ships would
      // sink it at once ("Sunk. Her timber floats." before any fight, seen on the dev site at fc36931d).
      const played = typeof s.played === 'number' ? s.played : 0;
      content.hulk = { ...(content.hulk as object | undefined), at: null, taken: 0, timber: null, next: played + NO_HULK };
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
  const galleon = mine.find((s): s is typeof s & { ship: number } => s.kind === 'galleon' && typeof s.ship === 'number');
  const mouth = { x: nation.mouth.x + 0.5, z: nation.mouth.z + 0.5 };
  const land = { x: nation.landing.x + 0.5, z: nation.landing.z + 0.5 };
  if (phase === 'harbour' && galleon) {
    // (08b) She at her galleon's helm HELM_OFF columns off their jetty, out through the mouth, her bow on it; her
    // three cogs in her line astern of her.
    fitted(st);
    const jetty = site.berths.reduce((a, b) => ({ x: a.x + b.x / site.berths.length, z: a.z + b.z / site.berths.length }), { x: 0, z: 0 });
    let ux = mouth.x - jetty.x, uz = mouth.z - jetty.z;
    const ul = Math.hypot(ux, uz) || 1;
    [ux, uz] = [ux / ul, uz / ul];
    const open = openOf(st);
    const cogsOf = mine.filter((s) => s !== galleon);
    for (let k = HELM_OFF; k <= HELM_OFF + 12; k++) {
      const x = Math.floor(jetty.x + ux * k) + 0.5, z = Math.floor(jetty.z + uz * k) + 0.5;
      if (!open(x, z)) continue;
      const heading = headingOf(jetty.x - x, jetty.z - z);
      const [me] = abreast(st, x, z, heading, 1, 0);
      if (!me) continue;
      // (Her galleon's hull is half as long again as a cog's: her line starts further astern than behind her first boat.)
      const spots = astern(st, me.x, me.z, heading, cogsOf.length, 9, 7);
      if (spots.length < cogsOf.length) continue;
      // Explored: the water from their jetty out to her line, so she sails in in the clear.
      for (let j = 0; j <= k + 16; j += 4) st.field.look(Math.round(jetty.x + ux * j), Math.round(jetty.z + uz * j), OFF.seen);
      st.look();
      atHerHelm(kit, galleon.ship, me.x, me.z, heading);
      const f2 = contentOf(st.e, fleet) ?? f;
      f2.lay(galleon.ship, me.x, me.z, heading);
      cogsOf.forEach((s, i) => f2.lay(s.ship, spots[i]!.x, spots[i]!.z, heading));
      f2.drop();
      for (const s of mine) f2.add(s.ship);
      return { ...look, x: me.x, z: me.z, zoom: 2.6, on: 'boat' };
    }
  }
  // Where her ships lie: off the landing beach (the landing); in the harbour by its mouth (won; and the harbour
  // scene where no water for her line is found off it).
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
  // (08c) Each her own hull's room: a column taken only with a column of water between her hull as drawn and every
  // hull laid before her (her galleon's is half as long again as a cog's).
  const spots: { x: number; z: number }[] = [];
  const hullAt = (i: number, q: { x: number; z: number }) => {
    const [long, beam] = drawnHullOf((mine[i]?.kind ?? 'cog') as CraftKind);
    return { x: q.x, z: q.z, heading: h, long, beam };
  };
  for (let k = 0; k <= 12 && spots.length < mine.length; k++) {
    const p = { x: at.x + (at.x - to.x) * 0.1 * k, z: at.z + (at.z - to.z) * 0.1 * k };
    for (const q of abreast(st, p.x, p.z, h, mine.length, apart)) {
      if (spots.length >= mine.length) break;
      const b = hullAt(spots.length, q);
      if (spots.every((o, j) => Math.hypot(o.x - q.x, o.z - q.z) >= apart - 0.75 && hullGap(b, hullAt(j, o)) >= 1)) spots.push(q);
    }
  }
  // (08b) She at her galleon's helm where it lies (the landing: E lands her squads on the beach).
  const g = galleon ? mine.indexOf(galleon) : -1;
  if (galleon && spots[g]) atHerHelm(kit, galleon.ship, spots[g]!.x, spots[g]!.z, h);
  const f2 = contentOf(st.e, fleet) ?? f;
  mine.forEach((s, i) => spots[i] && f2.lay(s.ship, spots[i]!.x, spots[i]!.z, h));
  f2.drop();
  for (const s of mine) f2.add(s.ship);
  if (phase === 'landing' && galleon && spots[g]) return { ...look, x: spots[g]!.x, z: spots[g]!.z, zoom: 2.6, on: 'boat' };
  // The camera between her ships and the fort.
  return { ...look, x: at.x + (site.middle.x - at.x) * 0.5, z: at.z + (site.middle.z - at.z) * 0.5 };
}

export default defineScene({
  id: 'red-fort',
  name: 'The Red Fort: their five longships',
  sees: "By day, lights 1 to 5 lit: at the helm of her galleon 30 columns off the Red Sails' jetty, her bow on it, three cogs in her line astern, spears aboard two of them. Five longships lie apart at their berths by the jetty; the fort's tag says \"Sink their longships: 5 left\". Sail in: they come out to her.",
  from: 'fleet',
  make: (kit) => setUp(kit, 'harbour') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
