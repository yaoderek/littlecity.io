// Where Sea's prepared scenes put the boat (./dark.scene.ts, ./heavy.scene.ts). Owner: Sea. Shell code's helper:
// it reads the throwaway empire's Stage (src/app/lights-ready.ts) and the sea's own rules, and writes nothing.

// (A type only, gone when built: this is the scene files' helper, shell code as they are, kept beside them.)
// eslint-disable-next-line no-restricted-imports
import type { Stage } from '@/app/lights-ready';
import { clearAhead, headingOf, hullFits } from '@/empire/voyage/sailing';
import { keyX, keyY, keyZ } from '@/core/grid';
import { berthOf, solidOf, type Mooring } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { columnTops, HOME_VIEW, pierRuns, pierSea, type P2 } from './pier-run';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

export interface SeaSpot {
  x: number;
  z: number;
  heading: number;
  /** Columns past lit water there (negative inside it). */
  dark: number;
}

/**
 * Her home berth as the sea gives it her (sea/start.ts `createVoyage`: the docks standing in the water and the
 * wrecks kept off), so a scene lays things by the berth she really lies at (Sea order 03d).
 */
export function homeBerth(st: Stage, seed: number): Mooring {
  const atSea: number[] = [];
  for (const c of st.g.world.blocks.keys()) if (keyY(c) === 0) atSea.push(keyX(c) + keyZ(c) * EMPIRE_SIZE);
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, atSea, st.g.plan.finds.filter((f) => f.kind === 'wreck'));
  return berthOf(st.g.plan, solid, layBeach(st.g.terrain, st.g.plan.landing, seed).wreck);
}

/** The lighthouse the chain points to next (the lowest number still dead), where the scenes turn her bow. */
export function nearestBeacon(st: Stage): { id: string; x: number; z: number } | null {
  return st.e.nextLighthouse();
}

/**
 * Open water `dark` columns past lit water (negative: inside it), her hull fitting and `ahead` columns of clear
 * water before her bow. `bow`: 'beacon' her bow to the next dead lighthouse (the spot nearest it is taken), 'out'
 * her bow straight away from the light she left (the spot with most water ahead).
 */
export function seaSpot(st: Stage, seed: number, dark: number, bow: 'beacon' | 'out', ahead = 14): SeaSpot | null {
  const height = st.g.terrain.height;
  const { solid } = solidOf(EMPIRE_SIZE, height, []);
  const berth = homeBerth(st, seed);
  const lights = [{ x: berth.x, z: berth.z, reach: 30 }, ...st.e.litWater()];
  const beacon = nearestBeacon(st);
  let best: (SeaSpot & { score: number }) | null = null;
  const span = 100;
  for (let z = Math.max(2, Math.floor(berth.z - span)); z < Math.min(EMPIRE_SIZE - 2, berth.z + span); z++)
    for (let x = Math.max(2, Math.floor(berth.x - span)); x < Math.min(EMPIRE_SIZE - 2, berth.x + span); x++) {
      let d = Infinity, from = lights[0]!;
      for (const l of lights) {
        const e = Math.hypot(x + 0.5 - l.x, z + 0.5 - l.z) - (l.reach ?? 30);
        if (e < d) {
          d = e;
          from = l;
        }
      }
      if (Math.abs(d - dark) > 0.5) continue;
      const to = bow === 'beacon' && beacon ? { x: beacon.x + 0.5 - (x + 0.5), z: beacon.z + 0.5 - (z + 0.5) } : { x: x + 0.5 - from.x, z: z + 0.5 - from.z };
      const heading = headingOf(to.x, to.z);
      if (!hullFits(solid, x + 0.5, z + 0.5, heading)) continue;
      const clear = clearAhead(solid, x + 0.5, z + 0.5, heading, 40);
      if (clear < ahead) continue;
      // (Bow outward she lies in the open sea: no shore within ten columns on any side.)
      if (bow === 'out' && [45, 90, 135, 180, 225, 270, 315].some((turn) => clearAhead(solid, x + 0.5, z + 0.5, heading + turn, 10) < 10)) continue;
      const score = bow === 'beacon' && beacon ? -Math.hypot(to.x, to.z) : clear - Math.abs(d - dark);
      if (!best || score > best.score) best = { x: x + 0.5, z: z + 0.5, heading, dark: d, score };
    }
  if (!best) return null;
  // What she saw on her way out from her berth (her own look, as she sails).
  const n = Math.ceil(Math.hypot(best.x - berth.x, best.z - berth.z) / 4);
  for (let i = 0; i <= n; i++) st.field.look(Math.round(berth.x + ((best.x - berth.x) * i) / n), Math.round(berth.z + ((best.z - berth.z) * i) / n));
  return { x: best.x, z: best.z, heading: best.heading, dark: best.dark };
}

/**
 * The first boat mended and nothing aboard (WRITTEN: the listed voyage scene buys her lamp oil; here it is taken
 * out of the snapshot again, as a boat just mended has it: the oil's crate stands on the pier).
 */
export function unfitted(st: Stage): void {
  const s = st.e.snapshot() as { sea: { kit: Record<'oil' | 'glass' | 'grapnel', boolean> } };
  s.sea.kit = { oil: false, glass: false, grapnel: false };
  st.e = st.fresh(s);
  st.look();
}

/** The first boat's whole kit aboard (WRITTEN: the gold it costs, what the player earned; the rules' own fitting out). */
export function fitted(st: Stage): void {
  for (const piece of ['oil', 'glass', 'grapnel'] as const) {
    if (st.e.kit[piece]) continue;
    st.grant({ gold: 400 });
    st.e.fitOut(piece);
  }
  st.grant({ setGold: 1200 });
}

// ── (Sea 16) the first boat, step by step: ./boat-pier.scene.ts, ./boat-mend.scene.ts, ./boat-oil.scene.ts ──

/** The rules are told where the sea is, as the shell tells them at boot (src/app/lights.ts): they judge a pier only then. */
export function tellSea(st: Stage): void {
  const h = st.g.terrain.height;
  st.e.setWater((x, z) => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && h[x + z * EMPIRE_SIZE] === 0);
}

/**
 * Chapter 3 with the boat still wrecked, nothing aboard and never cast off (WRITTEN: the listed voyage scene
 * mends her and buys her oil; here that is taken out of the snapshot again), and so much gold. The town's own
 * docks are taken up: she has no pier. The rules know the sea.
 */
export function wrecked(st: Stage, gold: number): void {
  for (const [c, b] of [...st.b.world.blocks]) if ((b as { kind?: string }).kind === 'dock') st.b.erase(keyX(c), keyY(c), keyZ(c));
  const s = st.e.snapshot() as { boatRepaired?: boolean; gold: number; sea: { kit: Record<'oil' | 'glass' | 'grapnel', boolean>; sailed?: boolean } };
  s.boatRepaired = false;
  s.gold = gold;
  s.sea.kit = { oil: false, glass: false, grapnel: false };
  s.sea.sailed = false;
  st.e = st.fresh(s);
  tellSea(st);
  st.look();
}

/**
 * (Sea 16b) Gold set to so much again, the town as it stands: a pier laid beside a home may answer its wish
 * and pay at the rules' look, and a scene promises its gold.
 */
export function goldTo(st: Stage, gold: number): void {
  const s = st.e.snapshot() as { gold: number };
  s.gold = gold;
  st.e = st.fresh(s);
  tellSea(st);
  st.look();
}

/**
 * Her pier built as the guide marks it (./pier-run.ts: in sight first, the nearest run of three squares to the wreck that the
 * rules' test passes), of real Docks; the first run the rules then count as her pier. Its squares, or null.
 */
export function herPier(st: Stage, seed: number): P2[] | null {
  const h = st.g.terrain.height;
  const inb = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE;
  const wreck = layBeach(st.g.terrain, st.g.plan.landing, seed).wreck;
  const ground = { water: (x: number, z: number) => inb(x, z) && h[x + z * EMPIRE_SIZE] === 0, land: (x: number, z: number) => inb(x, z) && h[x + z * EMPIRE_SIZE]! > 0, block: (c: number) => st.b.world.blocks.has(c as never) };
  // (Sea 16b) Never a run that closes water: the ways from her berth to the towns stay open.
  const sea = pierSea({ size: EMPIRE_SIZE, height: h, blocks: st.b.world.blocks.keys(), wrecks: st.g.plan.finds.filter((f) => f.kind === 'wreck'), from: homeBerth(st, seed), towns: st.g.plan.towns ?? [] });
  // (Sea 16c) In sight from the view the town opens on first: never behind a roof.
  const view = { ...HOME_VIEW, top: columnTops(EMPIRE_SIZE, h, st.b.world.blocks.keys()) };
  for (const run of pierRuns(ground, wreck, { sea, max: 12, view })) {
    for (const q of run) st.b.block('dock', q.x, 0, q.z);
    st.look();
    if (st.e.boat.pier) return run;
    for (const q of run) st.b.erase(q.x, 0, q.z);
  }
  st.look();
  return null;
}

/** The view of a boat scene: the wreck's beach and her berth both on the screen. */
export function boatLook(st: Stage, seed: number): { x: number; z: number; zoom: number } {
  const w = layBeach(st.g.terrain, st.g.plan.landing, seed).wreck, b = homeBerth(st, seed);
  return { x: (w.x + b.x) / 2, z: (w.z + b.z) / 2, zoom: 2.6 };
}
