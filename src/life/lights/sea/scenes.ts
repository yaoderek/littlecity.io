// Where Sea's prepared scenes put the boat (./dark.scene.ts, ./heavy.scene.ts). Owner: Sea. Shell code's helper:
// it reads the throwaway empire's Stage (src/app/lights-ready.ts) and the sea's own rules, and writes nothing.

// (A type only, gone when built: this is the scene files' helper, shell code as they are, kept beside them.)
// eslint-disable-next-line no-restricted-imports
import type { Stage } from '@/app/lights-ready';
import { clearAhead, headingOf, hullFits } from '@/empire/voyage/sailing';
import { keyX, keyY, keyZ } from '@/core/grid';
import { berthOf, solidOf, type Mooring } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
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
