// (Sea 22) What the yard's prepared scenes share (./yard.scene.ts, ./yard-launch.scene.ts, ./pathfinder.scene.ts,
// ./frigate-duel.scene.ts, ./hulls.scene.ts): they start `from: 'launch'` (chapter 5's yard of docks, a slip of six,
// the rules' own yard: a yard of pieces is only found by the life's geometry, so a scene cannot build on it), the
// cog there played off the slip first; then a ship built on it as a player builds her, or one WRITTEN in idle where
// the slip is too short for her.

// eslint-disable-next-line no-restricted-imports
import type { Stage } from '@/app/lights-ready';
import { shipBlocks, SHIPS } from '@/empire/lights/sea/tuning';
import type { ShipKind } from '@/empire/lights-api';
import { partPhases } from '@/life/signals';

/** Plays on until the first yard's slip is clear (the base scene's cog launched). */
export function clearSlip(st: Stage): void {
  for (let i = 0; i < 4 * 60 && st.e.ships().some((s) => s.state === 'building'); i++) st.tick(0.25);
  st.tick(1);
}

/** Builds a `kind` on the first yard (her price granted: what the player earned meanwhile) and plays on until she is launched. Her id, or null. */
export function built(st: Stage, kind: ShipKind): number | null {
  const yard = st.e.yards()[0];
  if (!yard) return null;
  st.grant({ gold: SHIPS[kind].price, blocks: shipBlocks(kind) });
  const was = new Set(st.e.ships().map((s) => s.id));
  st.e.unlockShip(kind);
  if (!st.e.buildShip(yard.key, kind)) return null;
  const id = st.e.ships().find((s) => !was.has(s.id))?.id ?? null;
  for (let i = 0; i < 4 * 400 && st.e.ships().find((s) => s.id === id)?.state === 'building'; i++) st.tick(0.25);
  return id;
}

/** A `kind` lying idle, of the first yard (WRITTEN into the save: the yard's slip is too short to build her here). Her id, or null. */
export function writtenShip(st: Stage, kind: ShipKind): number | null {
  const yard = st.e.yards()[0];
  if (!yard) return null;
  const s = st.e.snapshot() as { ships: { id: number; kind: string; state: string; startedAt: number; yard: string; route: null }[]; nextShip: number };
  const id = s.nextShip++;
  s.ships.push({ id, kind, state: 'idle', startedAt: 0, yard: yard.key, route: null });
  st.e = st.fresh(s as unknown as Record<string, unknown>);
  st.look();
  return st.e.ships().some((x) => x.id === id) ? id : null;
}

/**
 * (Sea 22b) The sky put at mid-morning as the page comes up (a scene's `up`): the stage's sky runs on with every
 * second it plays, and a scene that builds a ship first opens in the night. The sky runs on from there as ever.
 */
export function byDay(lc: unknown): void {
  const day = partPhases().day;
  (lc as { signals?: { setPhase(p: number): void } }).signals?.setPhase(day.start + (day.end - day.start) * 0.3);
}
