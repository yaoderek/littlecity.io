// Where Fighting's raid scenes put things, and when (raiders/*/<name>.scene.ts, defences/*/<name>.scene.ts).
// Owner: Fighting. Shell code's helper: it works on the throwaway empire's Stage (src/app/lights-ready.ts).

// (A type only, gone when built: this is the scene files' helper, shell code as they are, kept beside them.)
// eslint-disable-next-line no-restricted-imports
import type { Stage } from '@/app/lights-ready';
import { columnIndex, keyX, keyY, keyZ } from '@/core/grid';
import type { PlacedKind } from '@/core/kinds';
import { SKY_DAY, SKY_LOOP, SKY_START_BEFORE_DUSK } from '@/empire/lights/sky';
import { FIGHTING_BAG } from '@/empire/lights/fighting/raids';
import { RAID } from '@/empire/lights/tuning';

type At = { x: number; z: number };

/** Seconds of play to midday from the start of a loop of the sky (dusk, night, dawn, then half the day). */
const MIDDAY = SKY_START_BEFORE_DUSK + SKY_LOOP.reduce((a, p) => a + (p.part === 'day' ? p.lasts / 2 : p.lasts), 0);

/**
 * From the `raid` scene (a raid due within seconds): `ask` is done (the kind of the next raid), raids are held
 * while the day comes round to midday, then let go and played on, touched, until the raid is due within `due`
 * seconds: it sets out at midday. The hold is the rules' own (`holdRaids`), lifted before the scene is handed on.
 */
export function raidAtMidday(st: Stage, ask: () => void, due = 8): void {
  ask();
  let noon = MIDDAY;
  while (noon - RAID.afterHold - due < st.play + 1) noon += SKY_DAY;
  st.e.holdRaids('scene', true);
  // Let go RAID.afterHold before midday, the next raid is due at midday.
  st.tickTo(noon - RAID.afterHold);
  st.e.holdRaids('scene', false);
  for (let i = 0; i < 4 * 120; i++) {
    const d = st.e.raidDue;
    if (d !== null && d <= due) break;
    if (i % 40 === 0) st.e.touched(st.play);
    st.tick(0.25);
  }
  st.e.touched(st.play);
  st.look();
}

/** Seconds from the page's opening to the sails, and from the sails to the first keel on the sand (`raidInSight`). */
const SAILS_IN = 1;
const KEEL_IN = 18;

/**
 * (Fighting 26b) `raidAtMidday`, the sails in sight as the page opens and ashore in under 20 seconds. WRITTEN: the
 * raid's lead is the scene's (`soon` in Fighting's bag); a raid of the game takes its whole minute.
 */
export function raidInSight(st: Stage, ask: () => void): void {
  raidAtMidday(st, ask, SAILS_IN);
  const snap = st.e.snapshot() as { content: Record<string, unknown> };
  snap.content[FIGHTING_BAG] = { ...(snap.content[FIGHTING_BAG] as object | undefined), soon: KEEL_IN };
  st.e = st.fresh(snap);
  st.e.touched(st.play);
  st.look();
}

/** Columns from the fire her own Cannons are looked for in: past it the world's Cannons are the forts' and wonders'. */
const OWN = 40;
const own = (st: Stage, x: number, z: number): boolean => Math.hypot(x - st.fire.x, z - st.fire.z) <= OWN;

/**
 * Where the `raid` scene's Cannon stands (the one nearest the fire), or null. (Fighting 26: the world has over a
 * hundred Cannons of its own since World 12; the first of them all was a fort's, 600 columns off, so the scene was
 * laid and looked at there, and no raid sets out while she looks away from home.)
 */
export function cannonOf(st: Stage): At | null {
  let best: At | null = null, near = Infinity;
  for (const [c, b] of st.b.world.blocks) {
    if (b.kind !== 'cannon') continue;
    const x = keyX(c), z = keyZ(c), d = Math.hypot(x - st.fire.x, z - st.fire.z);
    if (d < near && own(st, x, z)) [best, near] = [{ x, z }, d];
  }
  return best;
}

/** Takes the `raid` scene's Cannon off the shore (WRITTEN: a real piece removed, as her hand would). */
export function noCannon(st: Stage): void {
  for (const [c, b] of [...st.b.world.blocks]) if (b.kind === 'cannon' && own(st, keyX(c), keyZ(c))) st.b.erase(keyX(c), keyY(c), keyZ(c));
  st.look();
}

/**
 * The land column nearest `d` columns from `from` (and as near `toward` as can be) where a `w` × `w` piece
 * stands clear: on dry land in her light, every column free and a column from any other block. Null: none.
 */
export function spotAt(st: Stage, from: At, d: number, w = 1, toward: At = st.fire): At | null {
  const h = (x: number, z: number): number => st.g.terrain.height[columnIndex(x, z)] ?? 0;
  const taken = new Set<number>();
  for (const c of st.b.world.blocks.keys()) taken.add(keyX(c) * 4096 + keyZ(c));
  const free = (x: number, z: number): boolean => {
    for (let dz = -1; dz <= w; dz++) for (let dx = -1; dx <= w; dx++) if (taken.has((x + dx) * 4096 + (z + dz))) return false;
    for (let dz = 0; dz < w; dz++) for (let dx = 0; dx < w; dx++) if (h(x + dx, z + dz) === 0 || !st.field.clear(x + dx, z + dz)) return false;
    return true;
  };
  let best: { x: number; z: number; s: number } | null = null;
  const r = Math.ceil(d) + 2;
  for (let dz = -r; dz <= r; dz++)
    for (let dx = -r; dx <= r; dx++) {
      const x = Math.round(from.x) + dx, z = Math.round(from.z) + dz;
      const off = Math.abs(Math.hypot(dx, dz) - d);
      if (off > 1 || !free(x, z)) continue;
      const s = off * 10 + Math.hypot(x - toward.x, z - toward.z) / 100;
      if (!best || s < best.s) best = { x, z, s };
    }
  return best ? { x: best.x, z: best.z } : null;
}

/** Puts `kind` at `at` (`floors` high on a `w` × `w` footprint) and lets the rules see it (WRITTEN: the blocks it costs). */
export function raise(st: Stage, kind: PlacedKind, at: At | null, floors = 1, w = 1): At | null {
  if (!at) return null;
  st.b.stack(kind, at.x, at.z, { floors, w, d: w });
  st.look();
  return at;
}

/** A keep (Free build's: marble three storeys high on two by two) at `at`. */
export const keepAt = (st: Stage, at: At | null): At | null => raise(st, 'marble', at, 3, 2);
