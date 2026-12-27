// Every gun that would fire on a ship of hers, wherever it stands in the world (Sea 48): what a way home is laid round.
// The foes' own list (`foesOf`) has a tower's only while a ship of hers is near it. Pure. Owner: Fighting.

import { enemy, foesOf } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import type { Danger } from '@/empire/voyage/way-home';
import { SLOTS } from '@/world/big/chart';
import { fightOf } from '../wonder-fights/fights';
import { NAVY } from '../foes/grey-navy/grey-navy.rules';
import { FLEET as IRON } from '../foes/iron-fleet/iron-fleet.rules';
import { PAIRS } from '../foes/red-pair/red-pair.rules';
import { standingGuns, WGUN } from '../wonder-guns/wonder-guns.rules';

/** Columns she keeps outside a gun's reach. */
const ROOM = 3;

/** The patrols that sail the world's lanes: their bags, and how far their ships see. The foes' list has them only near her. */
const PATROLS = [
  { bag: 'red-pair', ships: 'brigs', of: 'pair', lanes: 'pairs', sight: PAIRS.sight },
  { bag: 'grey-navy', ships: 'ships', of: 'patrol', lanes: 'patrols', sight: NAVY.sight },
  { bag: 'iron-fleet', ships: 'ships', of: 'squadron', lanes: 'squadrons', sight: IRON.sight },
] as const;
/** Columns kept outside a patrol ship's sight; it moves while she does. */
const OFF = 8;
/** And as far on along their lane (columns): where they will be as she comes there. So she goes by behind them, not before them. */
const SOON = 100;
/** Columns between the rounds a lane is drawn with. */
const ALONG = 12;

/** Every patrol ship afloat, with the water it sees and will see soon; `lanes`: and the lanes they sail. */
export function patrolsKnown(ctx: Ctx, lanes = false): Danger[] {
  const out: Danger[] = [];
  for (const p of PATROLS) {
    const b = ctx.s.content[p.bag] as Record<string, Record<string, Record<string, unknown>> | undefined> | undefined, sail = new Set<string>();
    for (const s of Object.values(b?.[p.ships] ?? {}) as { x: number; z: number; sunk?: boolean }[]) {
      if (s.sunk) continue;
      const id = (s as unknown as Record<string, string>)[p.of]!, l = b?.[p.lanes]?.[id] as { route: { x: number; z: number }[]; leg: number } | undefined;
      out.push({ x: s.x, z: s.z, r: p.sight + OFF, by: 'patrol' });
      if (sail.has(id) || !l?.route.length) continue;
      sail.add(id);
      let a: { x: number; z: number } = s, left = SOON;
      for (let i = l.leg, n = 0; left > 0 && n < l.route.length; i++, n++) {
        const c = l.route[i % l.route.length]!, d = Math.hypot(c.x - a.x, c.z - a.z);
        for (let k = ALONG; k <= Math.min(d, left); k += ALONG) out.push({ x: a.x + ((c.x - a.x) * k) / d, z: a.z + ((c.z - a.z) * k) / d, r: p.sight, by: 'patrol' });
        [a, left] = [c, left - d];
      }
    }
    if (!lanes) continue;
    for (const [id, l] of Object.entries(b?.[p.lanes] ?? {}) as unknown as [string, { route: { x: number; z: number }[] }][]) {
      if (!sail.has(id)) continue;
      l.route.forEach((a, i) => {
        const c = l.route[(i + 1) % l.route.length]!, n = Math.max(1, Math.ceil(Math.hypot(c.x - a.x, c.z - a.z) / ALONG));
        for (let k = 0; k < n; k++) out.push({ x: a.x + ((c.x - a.x) * k) / n, z: a.z + ((c.z - a.z) * k) / n, r: p.sight, by: 'lane' });
      });
    }
  }
  return out;
}

/** A patrol ship sees the water she comes to next by this way (from `from`, `ahead` columns of it), and not her yet. */
export function patrolAhead(ctx: Ctx, from: { x: number; z: number }, legs: readonly { x: number; z: number }[], ahead: number): boolean {
  const near = patrolsKnown(ctx).filter((d) => Math.hypot(d.x - from.x, d.z - from.z) < d.r + ahead);
  if (!near.length || near.some((d) => Math.hypot(d.x - from.x, d.z - from.z) <= d.r)) return false;
  let a = from, left = ahead;
  for (const b of legs) {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    for (let k = 0; k <= d && k <= left; k += 2) {
      const x = a.x + ((b.x - a.x) * k) / (d || 1), z = a.z + ((b.z - a.z) * k) / (d || 1);
      if (near.some((q) => Math.hypot(q.x - x, q.z - z) < q.r)) return true;
    }
    if ((left -= d) <= 0) break;
    a = b;
  }
  return false;
}

export function gunsKnown(ctx: Ctx): Danger[] {
  const out: Danger[] = standingGuns(ctx).map((g) => ({ x: g.x, z: g.z, r: (g.arms?.reach ?? WGUN.reach) + ROOM }));
  // (A wonder with a fight of its own: the water it wakes in.)
  for (const s of SLOTS) {
    const f = fightOf(ctx, s.id);
    if (f && !f.won()) out.push({ x: s.x, z: s.z, r: s.across / 2 + WGUN.sight + ROOM });
  }
  for (const f of foesOf(ctx)) if (f.armed && enemy(f) && f.taken < f.hits) out.push({ x: f.x, z: f.z, r: f.armed.reach + ROOM });
  out.push(...patrolsKnown(ctx, true));
  return out;
}
