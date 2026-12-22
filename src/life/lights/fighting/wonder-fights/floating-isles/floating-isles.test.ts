// The Floating Isles' fight (Fighting 25), by the game's own sailing and a plain good player who answers half a second late.
import { describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { foesOf, strikeFoe } from '@/empire/lights/fighting/foes';
import { hullFrom, sailOn } from '../../serpent/dodge';
import { fightSea, steerTo, type FightSea, type FightSeaOptions } from '../fight.sea';
import isles, { ISLE_FIGHT, offEnd, type Isles } from './floating-isles.rules';
import { HUNG, MIDDLE, RING } from './place';

type Sea = FightSea<Isles>;
const sea = (o: Partial<FightSeaOptions> = {}): Sea => fightSea<Isles>(isles, { slot: 'floating-isles', at: { x: MIDDLE.x - 12, z: MIDDLE.z - 38, heading: 180 }, ...o });
const clean = (s: Sea): void => void (s.helm.steer = s.helm.throttle = 0);

/** The plain order that keeps her clear of the bombs drawn, tried as anyone sees it. */
function dodge(s: Sea): void {
  const k = s.api.now, b = s.boat, kind = s.craft.kind;
  let best = [0, 1], worst = Infinity;
  for (const [steer, sail] of [[0, 1], [1, 1], [-1, 1], [0, -1], [0.5, 1], [-0.5, 1]] as const) {
    const q = { x: b.x, z: b.z, heading: b.heading, v: b.speed };
    let n = 0;
    for (let t = k.pt; t < k.ends + 0.2; t += 0.1) {
      sailOn(q, kind, { steer, sail }, 0.1);
      for (const d of k.drops) if (!d.fell && Math.abs(t - d.at) < 0.16) n += Math.max(0, d.r + 0.7 - hullFrom(kind, q.x, q.z, q.heading, d.x, d.z));
      for (const h of HUNG) n += Math.max(0, 3.4 - Math.hypot(q.x - h.x, q.z - h.z)) * 0.1;
    }
    if (n < worst - 1e-6) [best, worst] = [[steer, sail], n];
  }
  [s.helm.steer, s.helm.throttle] = best as [number, number];
}
function play(s: Sea, late = 0.5): void {
  const k = s.api.now, b = s.boat;
  const wave = k.waves[0], falls = k.phase === 'creak' || (k.phase === 'crash' && !wave) ? HUNG[k.falling!]! : null;
  const from = wave && wave.r < Math.hypot(b.x - wave.x, b.z - wave.z) + 1 ? wave : falls;
  if (from && (wave || k.pt > late)) {
    const h = (b.heading * Math.PI) / 180, ux = b.x - from.x, uz = b.z - from.z, out = -Math.sin(h) * ux - Math.cos(h) * uz >= 0 ? 1 : -1;
    steerTo(s, b.x + ux * out * 5, b.z + uz * out * 5, offEnd(from.x, from.z, b.x, b.z, b.heading) > 20 ? 1 : 0);
  } else if (k.phase === 'raid' && k.pt > late) dodge(s);
  else {
    // To the nearest chain that stands, and round it.
    const up = RING.filter((h) => k.chains[h.i]! < 1).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
    if (!up) return clean(s);
    const a = Math.atan2(b.x - up.x, b.z - up.z) + 0.5;
    steerTo(s, up.x + Math.sin(a) * 9, up.z + Math.cos(a) * 9);
  }
}
function shoot(s: Sea, miss: () => boolean): void {
  const b = s.boat, foes = foesOf(s.ctx()).filter((f) => f.id.startsWith('fight-') && Math.hypot(f.x - b.x, f.z - b.z) < 14);
  const f = foes.find((q) => q.id.includes('glider')) ?? foes.sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
  if (!f) return;
  const a = s.g.aim(f);
  if (!a || a.loaded > 0 || !a.gun) return;
  s.g.fireAt(miss() ? { x: f.x + 3, z: f.z + 3 } : { x: f.x, z: f.z });
}
function fight(o: Partial<FightSeaOptions>, seconds = 600) {
  const s = sea(o), seen = new Set<object>(), count: Record<string, number> = {};
  let n = 0, still = 0, stuck = 0;
  s.run(seconds, (dt) => {
    play(s);
    shoot(s, () => rand(o.seed ?? 3, 'miss', n++) < 0.25);
    for (const t of s.api.told) if (!seen.has(t)) {
      seen.add(t);
      const w = t.what === 'bite' && !t.helm ? 'bite-fleet' : t.what;
      count[w] = (count[w] ?? 0) + 1;
    }
    still = Math.abs(s.boat.speed) < 0.05 && s.helm.throttle > 0 ? still + dt : 0;
    stuck = Math.max(stuck, still);
  }, () => s.api.won || s.du.hull(s.craft).sunk);
  return { s, won: s.api.won, time: s.played(), count, stuck };
}
describe('the Floating Isles', () => {
  test('sim', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const r = fight({ seed, consorts: ['cog', 'cog'] });
      console.log(seed, r.won, Math.round(r.time), 'stuck', r.stuck.toFixed(1), JSON.stringify(r.count), r.s.api.now.phase, JSON.stringify(r.s.api.now.chains));
    }
  });
});
void expect; void strikeFoe; void ISLE_FIGHT;
