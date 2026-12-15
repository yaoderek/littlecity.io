// Where the fleet's prepared scenes put things (./fleet-command.scene.ts, ./fleet-fort.scene.ts). Shell code's
// helper, as Sea's src/life/lights/sea/scenes.ts is: it reads the throwaway empire's Stage and writes the rules'
// own calls. Both start from the old `fleet` scene (chapter 6, the town's yard, three cogs launched one after
// another); WRITTEN where no call makes it yet: which squad is aboard, the galleon.

// (A type only, gone when built: this is the scene files' helper, shell code as they are, kept beside them.)
// eslint-disable-next-line no-restricted-imports
import type { Stage } from '@/app/lights-ready';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import fleet from './fleet.rules';

export const FLEET_SCENE = { hulk: 15, longships: 30, apart: 3, fort: 25 } as const;

/**
 * (Fighting 06c) The Red Fort's sea: the longships `fort` columns beyond her ships, `apart` apart (as hers are); the
 * water between explored (the mist lifted: her ships' look, `seen` columns round the way out) to `edge` columns short
 * of them, so they lie just out in the mist; their home water reaching `reach` columns past her ships.
 */
export const FORT_SCENE = { fort: 18, apart: 6, seen: 10, edge: 1, reach: 10 } as const;

/** Water at a column of the stage's sea. */
export const waterOf =
  (st: Stage) =>
  (x: number, z: number): boolean => {
    const cx = Math.floor(x), cz = Math.floor(z);
    return cx >= 0 && cz >= 0 && cx < EMPIRE_SIZE && cz < EMPIRE_SIZE && st.g.terrain.height[cx + cz * EMPIRE_SIZE] === 0;
  };

/** Open water all round (x, z). */
export const openOf = (st: Stage) => {
  const water = waterOf(st);
  return (x: number, z: number): boolean => [-1, 0, 1].every((dz) => [-1, 0, 1].every((dx) => water(x + dx, z + dz)));
};

/** The home pier (the first boat's berth), told to the fleet. */
export function homePier(st: Stage, seed: number): { x: number; z: number } {
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  const berth = berthOf(st.g.plan, solid, layBeach(st.g.terrain, st.g.plan.landing, seed).wreck);
  contentOf(st.e, fleet)?.moor(berth.x, berth.z);
  return { x: berth.x, z: berth.z };
}

/** The heading from (x, z) with open water all the way from `from` to `to` columns out (null: none). */
export function outward(st: Stage, x: number, z: number, from: number, to: number): number | null {
  const open = openOf(st);
  let best: { h: number; run: number } | null = null;
  for (let h = 0; h < 360; h += 5) {
    const [dx, dz] = directionOf(h);
    let run = 0;
    for (let k = from; k <= to + 4 && open(x + dx * k, z + dz * k); k++) run++;
    if (run >= to - from + 1 && (!best || run > best.run)) best = { h, run };
  }
  return best?.h ?? null;
}

/** `n` points in a line across `heading` round (x, z), `apart` columns apart, each on open water (moved along the heading if not); `ok` too if given. */
export function abreast(st: Stage, x: number, z: number, heading: number, n: number, apart: number, ok?: (x: number, z: number) => boolean): { x: number; z: number }[] {
  const water = openOf(st);
  const open = (px: number, pz: number): boolean => water(px, pz) && (!ok || ok(Math.floor(px) + 0.5, Math.floor(pz) + 0.5));
  const [dx, dz] = directionOf(heading);
  const out: { x: number; z: number }[] = [];
  for (let i = 0; i < n; i++) {
    const k = (i - (n - 1) / 2) * apart;
    for (const a of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8]) {
      const px = x - dz * k + dx * a, pz = z + dx * k + dz * a;
      if (out.some((p) => Math.hypot(p.x - px, p.z - pz) < apart - 0.75)) continue;
      if (open(px, pz)) {
        out.push({ x: Math.floor(px) + 0.5, z: Math.floor(pz) + 0.5 });
        break;
      }
    }
  }
  return out;
}

/** One squad aboard the first of the old scene's cogs, no other (WRITTEN: the old scene wrote two). */
export function oneSquadAboard(st: Stage, extra?: (s: Record<string, unknown>) => void): void {
  const s = st.e.snapshot() as { ships: { id: number; kind: string }[]; squads: unknown[]; nextSquad: number } & Record<string, unknown>;
  const cog = s.ships.find((x) => x.kind === 'cog');
  s.squads = cog ? [{ id: 1, barracks: 'barracks', town: 'landing', state: 'aboard', ship: cog.id, startedAt: 0 }] : [];
  s.nextSquad = 2;
  extra?.(s);
  st.e = st.fresh(s);
  st.look();
}

/**
 * (Order 11) Her first boat out at (x, z), her bow `heading`, her gun fitted (WRITTEN, not bought), for the scene's
 * `up` to take her helm there (`lc.sea.takeHelm()`): her ships cast off with her on the first tick at the helm.
 */
export function atTheHelm(kit: { st: Stage; state: Record<string, unknown> }, x: number, z: number, heading: number): void {
  const { st, state } = kit;
  const snap = st.e.snapshot() as { content: Record<string, unknown> };
  snap.content.gun = { ...(snap.content.gun as object | undefined), fitted: true };
  st.e = st.fresh(snap as unknown as Record<string, unknown>);
  st.look();
  state.voyage = { x, z, heading };
}

/**
 * (Order 11) Her ships laid in her line astern of her (x, z, heading): two abreast `back` columns astern, the rest in
 * rows `rows` columns behind (wider where a galleon lies in the first row: her hull is half as long again as a cog's).
 */
export function astern(st: Stage, x: number, z: number, heading: number, n: number, back = 4, rows = 5): { x: number; z: number }[] {
  const [dx, dz] = directionOf(heading);
  const out: { x: number; z: number }[] = [];
  for (let row = 0; out.length < n && row < 4; row++) {
    const k = back + row * rows;
    out.push(...abreast(st, x - dx * k, z - dz * k, heading, Math.min(row === 0 ? 2 : 3, n - out.length), FORT_SCENE.apart).filter((p) => out.every((q) => Math.hypot(q.x - p.x, q.z - p.z) >= 3) && Math.hypot(p.x - x, p.z - z) >= 3));
  }
  return out.slice(0, n);
}
