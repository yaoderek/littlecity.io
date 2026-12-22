// The Colossus's fight (Fighting 25), by the game's own sailing (../fight.sea.ts) and a plain good player who answers what is
// drawn half a second late: won by a cog and two consorts in a few minutes; every attack is signed first and may be sailed
// out of; nothing is ever stuck; what is broken stays broken.
import { describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { foesOf, strikeFoe } from '@/empire/lights/fighting/foes';
import { fightSea, steerTo, type FightSea, type FightSeaOptions } from '../fight.sea';
import colossus, { offEndOn, type Colossus } from './colossus.rules';
import { PLACE } from './place';

const M = PLACE.middle, S = PLACE.shoulder;
type Sea = FightSea<Colossus>;
const sea = (o: Partial<FightSeaOptions> = {}): Sea => fightSea<Colossus>(colossus, { slot: 'colossus', at: { x: M.x + 2, z: M.z - 28, heading: 180 }, ...o });

/** Her helm: answers what is drawn; between, lies off the mouth till the wrist's chain is gone, then sails in under it. */
export function sailWell(s: Sea, late = 0.5): void {
  steer(s, late);
  // (Her bow against a shore: she backs off it, as anyone does.)
  const b = s.boat, c = backs.get(s) ?? { still: 0, back: 0 };
  backs.set(s, c);
  c.still = Math.abs(b.speed) < 0.15 && s.helm.throttle > 0 ? c.still + 1 : 0;
  if (c.still > 16) c.back = 36;
  if (c.back-- > 0) [s.helm.steer, s.helm.throttle] = [0, -1];
}
const backs = new WeakMap<Sea, { still: number; back: number }>();
function steer(s: Sea, late: number): void {
  const k = s.api.now, b = s.boat;
  const wave = k.waves[0];
  if (k.phase === 'sweep' || (k.phase === 'sweep-sign' && k.pt > late)) {
    const l = k.lane!, r = Math.hypot(b.x - S.x, b.z - S.z), out = r >= l.r ? 1 : -1;
    // (Along, out of the lane on the side her bow is on already.)
    const h = (b.heading * Math.PI) / 180, toward = (-Math.sin(h) * (b.x - S.x) - Math.cos(h) * (b.z - S.z)) / r;
    const way = Math.abs(r - l.r) > 1.2 ? out : toward > 0 ? 1 : -1;
    steerTo(s, b.x + ((b.x - S.x) / r) * way * 5, b.z + ((b.z - S.z) / r) * way * 5);
  } else if (k.phase === 'slam' || (k.phase === 'slam-sign' && k.pt > late)) {
    const q = k.slam!, h = (b.heading * Math.PI) / 180;
    const ahead = -Math.sin(h) * (q.x - b.x) - Math.cos(h) * (q.z - b.z);
    if (ahead > 1.5) steerTo(s, b.x + (b.x - q.x) * 4 + 0.1, b.z + (b.z - q.z) * 4);
    else [s.helm.steer, s.helm.throttle] = [0, 1];
  } else if ((k.phase === 'stamp-sign' && k.pt > late) || (wave && wave.r < Math.hypot(b.x - M.x, b.z - M.z) + 1)) {
    // End on, whichever end is nearer.
    const inside = Math.abs(b.x - M.x) < 6 && Math.abs(b.z - M.z) < 8;
    const h = (b.heading * Math.PI) / 180, ux = inside ? 0 : b.x - M.x, uz = inside ? (b.z > M.z ? 1 : -1) : b.z - M.z, out = -Math.sin(h) * ux - Math.cos(h) * uz >= 0 ? 1 : -1;
    steerTo(s, b.x + ux * out * 5, b.z + uz * out * 5, offEndOn(b.x, b.z, b.heading) > 20 ? 1 : 0);
  } else if (k.chains.wrist < 1) {
    // Up and down off the mouth, within her gun's reach of the ball.
    const t = (s.played() / 9) % 2 < 1 ? 1 : -1;
    steerTo(s, M.x - 5 + t * 7, M.z - 16);
  } else {
    // In by the middle of the channel, then she lies in the harbour's near half and shoots.
    if (b.z < M.z - 7 && Math.abs(b.x - M.x) > 2) steerTo(s, M.x, M.z - 13);
    else if (b.z < M.z + 9) steerTo(s, M.x, M.z + 15);
    else if (Math.hypot(b.x - M.x, b.z - M.z - 14) > 4) steerTo(s, M.x, M.z + 13);
    else [s.helm.steer, s.helm.throttle] = [0, 0];
  }
}
export function shootWell(s: Sea, miss: () => boolean = () => false): void {
  const b = s.boat;
  let best: { x: number; z: number } | null = null, d = 14;
  for (const f of foesOf(s.ctx())) {
    if (!f.id.startsWith('fight-')) continue;
    const dd = Math.hypot(f.x - b.x, f.z - b.z);
    if (dd < d) [best, d] = [f, dd];
  }
  if (!best) return;
  const a = s.g.aim(best);
  if (!a || a.loaded > 0 || !a.gun) return;
  s.g.fireAt(miss() ? { x: best.x + 3, z: best.z + 3 } : { x: best.x, z: best.z });
}

function fight(o: Partial<FightSeaOptions>, seconds = 600) {
  const s = sea(o);
  let n = 0, hits = 0, most = 0, still = 0, stuck = 0;
  const bites: string[] = [];
  const seen = new Set<object>();
  const won = s.run(seconds, (dt) => {
    sailWell(s);
    shootWell(s, () => rand(o.seed ?? 3, 'miss', n++) < 0.25);
    for (const t of s.api.told) if (!seen.has(t)) {
      seen.add(t);
      if (t.what === 'bite' && t.helm) bites.push(t.attack!);
    }
    hits = s.hits();
    most = Math.max(most, hits);
    still = Math.abs(s.boat.speed) < 0.05 && s.helm.throttle > 0 ? still + dt : 0;
    stuck = Math.max(stuck, still);
  }, () => s.api.won || s.du.hull(s.craft).sunk);
  return { s, won: won && s.api.won, time: s.played(), bites, most, stuck };
}

const signedFor = { sweep: 'sweep-sign', slam: 'slam-sign', stamp: 'stamp-sign' } as const;

describe('the Colossus', () => {
  test.each([1, 2, 3, 4, 5])('a cog and two consorts free it in a few minutes (seed %i)', (seed) => {
    const r = fight({ seed, consorts: ['cog', 'cog'] });
    expect(r.won).toBe(true);
    expect(r.time).toBeGreaterThan(150);
    expect(r.time).toBeLessThan(480);
    // (Answered half a second late it hardly ever strikes her; she is never held fast.)
    expect(r.bites.length).toBeLessThanOrEqual(2);
    expect(r.stuck).toBeLessThan(3);
  });

  test.each(['frigate', 'galleon'] as const)('a %s with a cog frees it too', (kind) => {
    const r = fight({ seed: 2, kind, consorts: ['cog'] }, 700);
    expect(r.won).toBe(true);
    expect(r.stuck).toBeLessThan(3);
  });

  test('every blow is signed 1.6 seconds and more before it falls, to a ship lying still as well, and all three come', () => {
    const s = sea({ seed: 7, consorts: ['cog', 'cog'], at: { x: M.x + 2, z: M.z - 25, heading: 176 } });
    const came = new Set<string>();
    let sign = { of: '', stood: 0 }, was = '';
    s.run(120, () => {
      const k = s.api.now;
      if (k.phase.endsWith('-sign')) sign = { of: k.phase, stood: k.pt };
      if (k.phase !== was && k.phase in signedFor) {
        came.add(k.phase);
        expect(sign.of).toBe(signedFor[k.phase as keyof typeof signedFor]);
        expect(sign.stood).toBeGreaterThan(1.55);
      }
      was = k.phase;
    }, () => s.du.hull(s.craft).sunk);
    expect([...came].sort()).toEqual(['slam', 'stamp', 'sweep']);
    // (Lying still is no answer.)
    expect(s.hits()).toBeGreaterThan(0);
  });

  test('a wave met bow on harms nobody; broadside it strikes her and carries her off', () => {
    const lie = (heading: number): Sea => {
      const s = sea({ at: { x: M.x, z: M.z - 20, heading } });
      s.api.lay({ wrist: 1 });
      s.api.next('stamp');
      s.run(14, undefined, () => s.api.told.some((t) => t.what === 'rode' || t.what === 'bite'));
      s.run(1);
      return s;
    };
    const bow = lie(180), side = lie(90);
    expect(bow.hits()).toBe(0);
    expect(side.hits()).toBeGreaterThan(0);
    expect(side.boat.z).toBeLessThan(M.z - 21);
  });

  test('sailed away from, it sleeps, and what she broke stays broken', () => {
    const s = sea({ consorts: ['cog'] });
    s.run(2);
    expect(s.api.now.phase).not.toBe('asleep');
    s.api.lay({ wrist: 1, west: 0.5 });
    s.boat.z = M.z - 60;
    s.run(5);
    expect(s.api.now.phase).toBe('asleep');
    expect(foesOf(s.ctx()).filter((f) => f.id.startsWith('fight-'))).toEqual([]);
    const content = (JSON.parse(JSON.stringify(s.e.snapshot())) as { content: Record<string, unknown> }).content;
    const again = sea({ content });
    expect(again.api.now.chains).toEqual({ west: 0.5, east: 0, wrist: 1 });
    again.run(2);
    expect(again.api.now.phase).not.toBe('asleep');
  });

  test('won, it is conquered and stays free; before, its guns of blocks are quiet', () => {
    const s = sea({ consorts: ['cog'] });
    s.run(3);
    expect(foesOf(s.ctx()).every((f) => f.id.startsWith('fight-'))).toBe(true);
    // (Its light asks the same: chained it cannot be lit, free it can.)
    expect(s.e.placeWon('colossus')).toBe(false);
    s.api.lay({ west: 1, east: 1, wrist: 0.999 });
    s.api.next('slam');
    s.run(40, undefined, () => {
      if (s.api.now.phase === 'lies') strikeFoe(s.ctx(), s.api.foe('wrist'));
      return s.api.won;
    });
    expect(s.api.won).toBe(true);
    expect(s.e.placeWon('colossus')).toBe(true);
    s.run(8);
    expect(s.api.now.phase).toBe('won');
    expect((s.ctx().s.content.conquest as { won: string[] }).won).toContain('colossus');
    expect(foesOf(s.ctx())).toEqual([]);
  });

  test('an old save that had conquered it has it free; a broken bag never throws', () => {
    const old = sea({ content: { conquest: { won: ['colossus'] } } });
    old.run(1);
    expect(old.api.won).toBe(true);
    for (const bag of [null, 7, [], { won: 'yes', chains: { west: 'x', east: -4, wrist: NaN }, known: 3 }]) {
      const s = sea({ content: { 'colossus-fight': bag } });
      s.run(1);
      expect(s.api.won).toBe(false);
      expect(s.api.now.chains).toEqual({ west: 0, east: 0, wrist: 0 });
    }
  });
});
