// The wonders' gifts in the same fights as a galleon (Fighting 31, 33): a galleon with each item on her beside the same galleon without,
// and the isle ship, each fighting by herself as a ship of her fleet does; and the fist at the helm. Tests only (./alone.test.ts, ./beside.test.ts, ./fist.test.ts).
// GIFT_TABLE=<file> writes the table there, GIFT_SEEDS fights a cell.
import { appendFileSync } from 'node:fs';
import { foesOf, tellHer } from '@/empire/lights/fighting/foes';
import { isItem, type ItemId } from '@/empire/lights/sea/items';
import { CRAFT } from '@/empire/lights/sea/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, drawnHullOf } from '@/empire/voyage/sailing';
import gun from '@/life/lights/sea/acts/gun.rules';
import duel from '../../duel/duel.rules';
import { fleetSea } from '../../fleet/fleet.sea';
import longship from '../../foes/longship/longship.rules';
import warship from '../../foes/warship/warship.rules';
import gifts from '../wonder-gifts.rules';

export type Kind = 'galleon' | ItemId | 'isleship';
export const KINDS: readonly Kind[] = ['galleon', 'living-heart', 'drowned-bell', 'isleship'];
const DT = 0.25, LONG = 240;
/** GIFT_TABLE: a file the table is written to (GIFT_SEEDS fights a cell). */
const SHOW = process.env.GIFT_TABLE;
export const SEEDS = Number(process.env.GIFT_SEEDS ?? 6);
export const print = (line: string): void => void (SHOW && appendFileSync(SHOW, line + '\n'));
const HOME = { x: 72, z: 100, r: 45 };

/** How it ended: won, seconds, and the share of the tried ship's hull left (0: lost). */
export interface Ended {
  won: boolean;
  seconds: number;
  left: number;
}
export interface Fight {
  /** Ships of hers besides the one tried. */
  with?: readonly string[];
  warships?: number;
  longships?: number;
}

export function fight(kind: Kind, f: Fight, seed: number): Ended {
  const item = isItem(kind) ? kind : null, hull = item ? 'galleon' : kind;
  const all = [hull, ...(f.with ?? [])];
  const w = fleetSea({ ships: all.map((k, i) => ({ id: i + 1, kind: k })), seed, more: [warship, longship, gifts] as never[], dt: DT, saved: { content: { gun: { fitted: false }, 'wonder-gifts': { given: ['cathedral', 'floating-isles', 'world-tree'], on: item ? { [item]: 1 } : {} } } } });
  const m = contentOf(w.e, warship)!, l = contentOf(w.e, longship)!, ctx = w.ctx();
  w.f.moor(10.5, 100.5);
  all.forEach((_, i) => w.f.lay(i + 1, 60.5 - (i % 2) * 7, 100.5 + (i ? (i % 2 ? 5 : -7) : 0), 270));
  for (let i = 0; i < (f.warships ?? 0); i++) m.lay(`foe${i}`, 80.5 + (i % 2) * 3, 100.5 + ((seed % 5) - 2) + (i % 2 ? 8 : -8) * Math.ceil(i / 2), 90, HOME);
  if (f.longships) l.lay('band', Array.from({ length: f.longships }, (_, i) => ({ x: 82.5 + (i % 2) * 4, z: 100.5 + ((seed % 5) - 2) + (i - (f.longships! - 1) / 2) * 5, heading: 90 })), HOME);
  const her = { x: 48.5, z: 100.5, heading: 270, craft: { kind: 'first' as const, ship: null } };
  const foes = () => foesOf(ctx).filter((q) => q.taken < q.hits);
  while (w.now() < LONG) {
    const left = foes(), mine = w.f.ships().filter((s) => s.ship !== 'first');
    if (!left.length || !mine.length) break;
    const near = left.reduce((a, b) => (Math.hypot(a.x - her.x, a.z - her.z) < Math.hypot(b.x - her.x, b.z - her.z) ? a : b));
    w.f.mark(near.id);
    if (Math.hypot(near.x - her.x, near.z - her.z) > 20) her.x += 1.2 * DT;
    tellHer(ctx, her);
    w.run(DT);
  }
  const h = contentOf(w.e, duel)!.hull({ kind: hull as 'galleon', ship: 1 });
  return { won: !foes().length, seconds: w.now(), left: w.f.ships().some((s) => s.ship === 1) ? 1 - h.hits / h.of : 0 };
}

/** Her galleon at the helm against a man-o'-war, her hand firing (one ball in three wide): side on, or with the fist, bow on whenever it is cold. */
export function helm(fist: boolean, seed: number, foes = 1): Ended {
  const w = fleetSea({ ships: [{ id: 1, kind: 'galleon' }], seed, more: [warship, gifts] as never[], dt: 0.1, saved: { content: { gun: { fitted: true }, 'wonder-gifts': { given: ['colossus'], fist: { on: fist ? 1 : null, lost: false } } } } });
  const m = contentOf(w.e, warship)!, g = contentOf(w.e, gun)!, gi = contentOf(w.e, gifts)!, ctx = w.ctx(), craft = { kind: 'galleon' as const, ship: 1 };
  w.f.moor(10.5, 100.5);
  for (let i = 0; i < foes; i++) m.lay(`foe${i}`, 80.5 + 3 * i, 100.5 + ((seed % 5) - 2) + 9 * i, 90, HOME);
  const [long, beam] = drawnHullOf('galleon'), her = { x: 62.5, z: 100.5, heading: 270, craft };
  let shots = seed;
  while (w.now() < LONG) {
    const f = foesOf(ctx).filter((q) => q.taken < q.hits).sort((a, b) => Math.hypot(a.x - her.x, a.z - her.z) - Math.hypot(b.x - her.x, b.z - her.z))[0];
    if (!f || !w.f.ships().some((s) => s.ship === 1)) break;
    const d = Math.hypot(f.x - her.x, f.z - her.z), to = (Math.atan2(-(f.x - her.x), -(f.z - her.z)) * 180) / Math.PI;
    const charge = fist && gi.fist().heat === 0;
    const want = charge || d > 11 ? to : to + 90;
    const off = ((((want - her.heading) % 360) + 540) % 360) - 180;
    her.heading += Math.max(-CRAFT.galleon.turn * 0.1, Math.min(CRAFT.galleon.turn * 0.1, off));
    const [fx, fz] = directionOf(her.heading), step = CRAFT.galleon.top * 0.1;
    // (Stopped by its hull: its beam's half and hers past the bow.)
    const clear = Math.hypot(f.x - her.x - fx * step, f.z - her.z - fz * step) > long / 2 + beam / 2 + 0.05 || Math.abs(off) > 60;
    if (clear) [her.x, her.z] = [her.x + fx * step, her.z + fz * step];
    tellHer(ctx, her);
    g.her(her);
    g.fireAt(shots % 3 ? { x: f.x, z: f.z } : { x: f.x + 4, z: f.z + 4 });
    if (g.balls.length) shots = Math.floor(w.now() / 1.3) + seed;
    w.run(0.1);
  }
  const h = contentOf(w.e, duel)!.hull(craft);
  return { won: !foesOf(ctx).some((q) => q.taken < q.hits), seconds: w.now(), left: w.f.ships().some((s) => s.ship === 1) ? 1 - h.hits / h.of : 0 };
}

export function tally(one: (seed: number) => Ended): { won: number; seconds: number; left: number } {
  let won = 0, seconds = 0, left = 0;
  for (let i = 1; i <= SEEDS; i++) {
    const r = one(i);
    won += +r.won / SEEDS;
    seconds += r.seconds / SEEDS;
    left += r.left / SEEDS;
  }
  return { won, seconds, left };
}
/** One fight's row: every kind's tally. */
export function row(name: string, f: Fight): Record<Kind, ReturnType<typeof tally>> {
  const got = Object.fromEntries(KINDS.map((k) => [k, tally((s) => fight(k, f, s))])) as Record<Kind, ReturnType<typeof tally>>;
  print(`| ${name} | ${KINDS.map((k) => say(got[k])).join(' | ')} |`);
  return got;
}
export const say = (r: ReturnType<typeof tally>): string => `${Math.round(r.won * 100)}%, ${Math.round(r.seconds)} s, ${Math.round(r.left * 100)}% hull`;
