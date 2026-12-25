// A town asked to join (Neighbours 05). Owner: Neighbours.
//
// At a friendly town's berth, not joined, her berth wears "Ask <name> to join you: 800 gold" (the neighbours' rules' `joinPrice`: 800 the first, 1,200
// after). E pays and calls `askToJoin`; short of gold the word stays and E says "Not enough gold yet", with no coin.
//
// The moment (./join.show.ts draws it, ./towns.system.ts runs the banners): her banner hauled down and the player's
// Flag's colours run up her pole; her people come out onto her pier and cheer; her light becomes the player's (the
// shell's `joined`); and once, over her pier, "Haverstock is yours". It is played for every `joined` the rules raise
// (./start.ts listens).

import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { num } from '@/i18n';
import { SEA_Y } from '@/core/grid';
import type { WorldTown } from '@/world/big/towns';
import { sayAtSea } from '../sea/show';
import type { ActTarget, ActWorld } from '../sea/acts/act';
import { ringOf, TOWN_REACH, townsAtSea } from './hail';
import lines from '../sea/acts/towns.lines';

/** Seconds her "is yours" is held over her pier. */
const YOURS_LIFE = 5;
/** Seconds after E before it is said (her banner is coming down first). */
export const YOURS_AFTER = 1.2;

/** Towns whose joining is to be played (./join.show.ts takes them), and lines waiting to be said. */
const moments: string[] = [];
let waiting: { town: string; t: number }[] = [];

const seenAt = (w: ActWorld, tw: WorldTown): boolean => w.mist(tw.berth.x, tw.berth.z) > 0 || w.mist(Math.round(tw.x), Math.round(tw.z)) > 0;

/** She may be asked: met, friendly, not joined (her price may still be short). */
export function askable(w: Pick<ActWorld, 'empire'>, id: string): boolean {
  const why = neighboursOf(w.empire).joinWhy(id);
  return why === null || why === 'gold';
}

/** Every friendly town in sight that may be asked to join: at her berth (its ring on the water by her pier, Sea 21). */
export function joinTargets(w: ActWorld): ActTarget[] {
  const n = neighboursOf(w.empire);
  // (Neighbours 10) Not in the breath after she said sorry there: a second press of E would pay for this too.
  const just = new Set(n.deeds().filter((d) => d.what === 'sorry').map((d) => d.town));
  return (townsAtSea()?.towns ?? [])
    .filter((tw) => n.hailed(tw.id) && !n.grudge(tw.id) && !just.has(tw.id) && askable(w, tw.id) && seenAt(w, tw))
    .map((tw) => ({ id: tw.id, ...ringOf(tw), reach: TOWN_REACH }));
}

/** "Ask Haverstock to join you: 800 gold". */
export function joinWord(w: Pick<ActWorld, 'empire'>, id: string): string {
  const tw = townsAtSea()?.towns.find((q) => q.id === id);
  const price = neighboursOf(w.empire).joinPrice(id);
  return lines.line('towns.join', { town: tw?.name ?? '', gold: num(price ?? 0) });
}

/** E on it: paid and joined (the moment follows the rules' `joined`), or, short of gold, told so. */
export function askToJoin(w: ActWorld, id: string): boolean {
  const n = neighboursOf(w.empire);
  if (n.joinWhy(id) === 'gold') {
    w.tell(lines.line('towns.join-short', {}));
    return false;
  }
  return w.empire.askToJoin(id);
}

/** (./start.ts, on the rules' `joined`) Play her joining: her people on her pier, and her line once. */
export function joined(id: string): void {
  if (!townsAtSea()?.towns.some((q) => q.id === id)) return;
  moments.push(id);
  waiting.push({ town: id, t: YOURS_AFTER });
}

/** The joinings asked since last taken (./join.show.ts). */
export function takeJoins(): string[] {
  return moments.splice(0);
}

/** Says "<name> is yours" over her pier when its moment comes (./start.ts calls it each frame). */
export function tickJoin(dt: number): void {
  if (!waiting.length) return;
  const s = townsAtSea();
  for (const j of waiting) j.t -= dt;
  for (const j of waiting.filter((q) => q.t <= 0)) {
    const tw = s?.towns.find((q) => q.id === j.town);
    if (!tw) continue;
    const p = s?.piers.get(tw.id);
    const at = p ? (p.up[1] ?? p.up[0] ?? p.head) : { x: tw.berth.x + 0.5, y: SEA_Y, z: tw.berth.z + 0.5 };
    sayAtSea({ ui: 'town-joined', text: lines.line('towns.yours', { town: tw.name }), x: at.x, y: at.y + 1.5, z: at.z, life: YOURS_LIFE });
  }
  waiting = waiting.filter((q) => q.t > 0);
}

/** Forgets what was waiting (the towns at sea handed in again). */
export function forgetJoins(): void {
  moments.length = 0;
  waiting = [];
}
