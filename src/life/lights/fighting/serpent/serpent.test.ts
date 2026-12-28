// The sea serpent (Fighting 24): dealt only in deep water, far from home and any lighthouse, to a sound
// ship with a gun and a strong enough fleet, rested, and never near a kraken's time. Its body is one line of joints that
// follows its head, never stretched, in order; it slips down under a keel. Every attack has its sign (1.5 s and more),
// is one at a time, and can be sailed out of by the plain answer; a ring's gap is always reached. A plain good player in
// any ship beats it unhurt, a cog in a minute to a hundred seconds; one who lies still is struck, never for over a quarter
// of a sound hull. Caught in its coil, three balls loose her. Its hoard floats; the first gives the scale, for good.
import { beforeAll, describe, expect, test } from 'vitest';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { foesOf, strikeFoe } from '@/empire/lights/fighting/foes';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { directionOf } from '@/empire/voyage/sailing';
import wreckage from '../wreckage/wreckage.rules';
import { BODY, girth, halfGap, JOINTS, lieOut, loopsOf, pose, Trail, type Lie, type Loop } from './body';
import { hasScale, SCALE, scaleTurn } from './scale';
import serpent, { SERPENT, serpentHead, slowness, type SerpentAttack, type SerpentPhase } from './serpent.rules';
import { HOME, sailWell, serpentSea, shootWell, SOUTH, type SerpentSea } from './serpent.sea';

beforeAll(async () => {
  await loadContentRules();
});

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
/** Up, and a while into its circle. */
function up(o: Parameters<typeof serpentSea>[0] = {}): SerpentSea {
  const s = serpentSea(o);
  s.helm.throttle = 1;
  s.run(2);
  s.d.prepare('serpent');
  s.run(0.1);
  expect(s.k.now).toBeTruthy();
  return s;
}
const lie = (o: Partial<Lie> = {}): Lie => ({ size: 1, trail: new Trail(BODY.long * 1.05), rise: 0.55, sunk: 0, out: 99, gone: 0, arch: 1, coil: null, tail: null, keels: [], over: 0, give: 1, ...o });

describe('its body', () => {
  test('follows the way its head came, joint after joint, none stretched', () => {
    const l = lie(), p = pose();
    let x = 0, z = 0, yaw = 0;
    l.trail.reset(0, 0, 0);
    for (let i = 0; i < 400; i++) {
      yaw += 0.09 * Math.sin(i / 25);
      x += Math.sin(yaw) * 0.2;
      z += Math.cos(yaw) * 0.2;
      l.trail.move(x, z);
      if (i % 20) continue;
      lieOut(l, p);
      expect(Math.hypot(p[0]! - x, p[2]! - z)).toBeLessThan(1e-6);
      for (let j = 1; j < JOINTS; j++) {
        const d = Math.hypot(p[j * 3]! - p[j * 3 - 3]!, p[j * 3 + 1]! - p[j * 3 - 2]!, p[j * 3 + 2]! - p[j * 3 - 1]!);
        expect(d, `joint ${j}`).toBeGreaterThan(BODY.gap * 0.7);
        expect(d, `joint ${j}`).toBeLessThan(BODY.gap * 1.3);
      }
    }
  });
  test('its loops are told apart, from its neck back, and stand still on the water as it glides through them', () => {
    const l = lie(), p = pose(), out: Loop[] = [];
    l.trail.reset(0, 0, 0);
    const mids = new Map<number, number[]>();
    for (let i = 1; i <= 40; i++) {
      l.trail.move(0, i * 0.15);
      lieOut(l, p);
      const n = loopsOf(l, p, out);
      expect(n).toBeGreaterThanOrEqual(3);
      for (let k = 0; k < n; k++) {
        if (k) {
          expect(out[k]!.from).toBeGreaterThan(out[k - 1]!.to);
          expect(out[k]!.n).toBeLessThan(out[k - 1]!.n);
        }
        const m = mids.get(out[k]!.n) ?? mids.set(out[k]!.n, []).get(out[k]!.n)!;
        if (k > 0 && k < n - 1) m.push((p[out[k]!.from * 3 + 2]! + p[out[k]!.to * 3 + 2]!) / 2);
      }
    }
    for (const m of mids.values()) if (m.length > 5) expect(Math.max(...m) - Math.min(...m)).toBeLessThan(1.2);
  });
  test('it slips down under a keel, and stands clear of it on both sides', () => {
    const l = lie({ keels: [{ x: 0, z: -9, fx: 1, fz: 0, half: 2, beam: 0.8 }], over: 1 }), p = pose();
    l.trail.reset(0, 0, 0);
    lieOut(l, p);
    for (let j = 0; j < JOINTS; j++) if (Math.abs(p[j * 3 + 2]! + 9) < 1.2) expect(p[j * 3 + 1]! + girth(j / BODY.joints)).toBeLessThan(-0.3);
    l.give = 0;
    lieOut(l, p);
    expect(Math.max(...Array.from({ length: JOINTS }, (_, j) => (Math.abs(p[j * 3 + 2]! + 9) < 4 ? p[j * 3 + 1]! : -9)))).toBeGreaterThan(0.3);
  });
  test('round its ring it leaves one gap a galleon could sail through', () => {
    for (const z of [1, 1.05, 1.12, 1.2]) expect(2 * halfGap(BODY.long * z, SERPENT.ring * z) * SERPENT.ring * z).toBeGreaterThan(6);
  });
});

describe('where and when', () => {
  const may = (o: Parameters<typeof serpentSea>[0], prepared = false): boolean => {
    const s = serpentSea({ ...o, saved: { play: 5000, ...o?.saved } });
    s.run(1);
    return s.k.may(s.her, prepared);
  };
  test('in any deep water far from home, the cold north too, never near it', () => {
    expect(may({})).toBe(true);
    expect(may({ at: { x: HOME.x + 40, z: HOME.z - 200 } })).toBe(true);
    for (const at of [HOME, { x: HOME.x + 60, z: HOME.z }, { x: HOME.x, z: HOME.z + SERPENT.home - 5 }]) expect(may({ at }, true), JSON.stringify(at)).toBe(false);
  });
  test('never by a lighthouse, nor to a ship with no gun', () => {
    const s = serpentSea();
    s.run(1);
    s.e.setLighthouses([{ n: 2, id: 'l', x: SOUTH.x + 20, z: SOUTH.z, kind: 'headland', off: { x: SOUTH.x + 24, z: SOUTH.z } }] as never);
    expect(s.k.may(s.her, true)).toBe(false);
    expect(may({ kind: 'skiff' }, true)).toBe(false);
    expect(may({ kind: 'first' }, true)).toBe(true);
  });
  test('not before its rest is past, nor soon after a kraken, nor to a small fleet', () => {
    expect(may({ bags: { gun: { fitted: true }, serpent: { last: 0 } } })).toBe(false);
    expect(may({ bags: { gun: { fitted: true }, serpent: { last: 0 } } }, true)).toBe(true);
    expect(may({ bags: { gun: { fitted: true }, kraken: { last: 0, sails: 3 } } })).toBe(false);
    expect(may({ kind: 'first', ships: [] })).toBe(false);
  });
});

/** Sails and shoots a whole fight as a plain good player; what it saw. */
function fight(kind: CraftKind, seed: number): { s: SerpentSea; signs: Map<SerpentAttack, number>; secs: number } {
  const s = up({ kind, seed });
  const k = s.k.now!;
  const signs = new Map<SerpentAttack, number>();
  let ph: SerpentPhase = k.phase, began = 0, struck = 0;
  const strikes: Partial<Record<SerpentPhase, SerpentAttack>> = { lunge: 'lunge', burst: 'dive', sweep: 'tail', shut: 'coil' };
  s.run(260, () => {
    sailWell(s);
    shootWell(s);
    // Never two at once.
    expect([k.lane, k.coiling, k.shade, k.sweeping].filter(Boolean).length).toBeLessThanOrEqual(1);
    if (k.phase === ph) return;
    if (['aim', 'ring', 'mark', 'tail'].includes(k.phase)) began = k.t;
    const a = strikes[k.phase];
    if (a) signs.set(a, Math.min(signs.get(a) ?? Infinity, k.t - began));
    ph = k.phase;
    struck++;
  }, () => !!k.ending);
  expect(struck).toBeGreaterThan(5);
  return { s, signs, secs: k.t };
}

describe('the fight', () => {
  for (const kind of ['cog', 'first', 'pathfinder', 'frigate', 'galleon'] as const) {
    test(`a plain good player beats it unhurt: ${kind}`, () => {
      const secs: number[] = [], tails: boolean[] = [];
      for (const seed of SEEDS) {
        const f = fight(kind, seed);
        expect(f.s.k.now?.ending, `seed ${seed}`).toBe('won');
        expect(f.s.hits(), `seed ${seed}`).toBe(0);
        for (const [a, t] of f.signs) expect(t, a).toBeGreaterThanOrEqual(1.5 - 1e-6);
        secs.push(f.secs);
        tails.push(f.signs.has('tail'));
      }
      secs.sort((a, b) => a - b);
      const mid = (secs[3]! + secs[4]!) / 2;
      expect(mid).toBeGreaterThan(55);
      expect(mid).toBeLessThan(kind === 'cog' || kind === 'frigate' ? 100 : 115);
      expect(tails.some(Boolean)).toBe(true);
    });
  }
  test('a ring laid round a cog, however she lies, has a gap she sails out of', () => {
    let laid = 0;
    for (let seed = 1; seed <= 14; seed++) {
      const s = up({ seed, at: { x: SOUTH.x, z: SOUTH.z } });
      const k = s.k.now!;
      s.helm.throttle = seed % 3 ? 1 : 0;
      s.helm.steer = ((seed % 5) - 2) / 2;
      s.k.next('coil');
      if (!s.run(20, undefined, () => k.phase === 'ring')) continue;
      laid++;
      s.run(12, () => sailWell(s), () => k.phase === 'up' || k.phase === 'shut');
      expect(k.phase, `seed ${seed}`).toBe('up');
      expect(s.hits()).toBe(0);
    }
    expect(laid).toBeGreaterThan(10);
  });
  test('lying still she is struck, never for over a quarter of a sound hull', () => {
    for (const kind of ['cog', 'first', 'frigate', 'galleon'] as const) for (const a of ['lunge', 'dive', 'tail'] as const) {
      const s = up({ kind });
      const k = s.k.now!, of = s.du.hull(s.craft).of;
      s.helm.throttle = 0;
      let most = 0, was = 0;
      s.k.next(a);
      s.run(28, () => {
        most = Math.max(most, s.hits() - was);
        was = s.hits();
      }, () => k.last === a);
      most = Math.max(most, s.hits() - was);
      expect(most / of, `${kind} ${a}`).toBeLessThanOrEqual(0.25);
      if (a === 'dive') expect(most, `${kind} ${a}`).toBeGreaterThan(0);
    }
  });
  test('caught in its coil she is held; three balls loose her', () => {
    const s = up();
    const k = s.k.now!;
    s.helm.throttle = 0;
    s.k.next('coil');
    expect(s.run(30, undefined, () => k.phase === 'hold')).toBe(true);
    s.run(3, () => (s.helm.throttle = 1));
    expect(Math.hypot(s.boat.x - k.coil!.x, s.boat.z - k.coil!.z)).toBeLessThan(2.5);
    expect(s.hits()).toBe(0);
    for (let i = 0; i < 3; i++) {
      expect(k.phase).toBe('hold');
      strikeFoe(s.ctx(), foesOf(s.ctx()).find((f) => f.owner === 'serpent' && !f.id.endsWith('head'))!.id);
    }
    expect(k.phase).toBe('up');
    expect(s.k.told.some((t) => t.what === 'loose')).toBe(true);
    // Left alone it squeezes, and tires at last: it never sinks a sound cog by itself.
    const q = up();
    q.helm.throttle = 0;
    q.k.next('coil');
    q.run(30, undefined, () => q.k.now!.phase === 'hold');
    q.run(25, undefined, () => q.k.now!.phase !== 'hold');
    expect(q.k.now!.phase).toBe('up');
    expect(q.hits()).toBeGreaterThan(0);
    expect(q.hits()).toBeLessThan(q.du.hull(q.craft).of);
  });
  test('its head off her screen, it never lunges', () => {
    const s = up();
    s.k.seen(false);
    const k = s.k.now!;
    s.run(90, () => sailWell(s), () => k.phase === 'aim' || !!k.ending);
    expect(k.phase).not.toBe('aim');
  });
  test('its body never pins her: a ship drives straight on through its loops', () => {
    const s = up();
    s.run(5);
    const l = foesOf(s.ctx()).filter((f) => f.owner === 'serpent');
    expect(l.length).toBeGreaterThan(1);
    expect(l.every((f) => f.passes)).toBe(true);
  });
  test('slower ships are given longer signs', () => {
    expect(slowness('cog')).toBe(1);
    expect(slowness('galleon')).toBeGreaterThanOrEqual(1);
  });
});

describe('its end', () => {
  const beat = (s: SerpentSea): void => {
    const k = s.k.now!;
    s.run(4);
    while (!k.ending) strikeFoe(s.ctx(), serpentHead(k.n));
  };
  test('its hoard floats, more the first time, and the scale is hers once, for good', () => {
    const s = up();
    beat(s);
    const floats = (): number => contentOf(s.e, wreckage)!.afloat.length;
    expect(floats()).toBe(SERPENT.firstHoard.pieces);
    expect(s.k.scale).toBe(true);
    expect(s.k.told.filter((t) => t.what === 'scale').length).toBe(1);
    s.run(6);
    expect(s.k.now).toBeNull();
    s.d.prepare('serpent');
    s.run(1);
    beat(s);
    expect(s.k.told.filter((t) => t.what === 'scale').length).toBeLessThanOrEqual(1);
    expect(s.k.won).toBe(2);
    const bag = (s.e.snapshot() as { content: Record<string, unknown> }).content.serpent;
    expect(hasScale(bag)).toBe(true);
    expect(scaleTurn(bag)).toBe(SCALE.turn);
    expect(SCALE.turn).toBeCloseTo(1.1);
    expect(scaleTurn(undefined)).toBe(1);
  });
  test('she sails far enough off: it goes under, nothing won', () => {
    const s = up();
    const k = s.k.now!;
    s.k.seen(false);
    const [fx, fz] = directionOf(s.boat.heading);
    s.run(40, (dt) => {
      s.boat.x += fx * 9 * dt;
      s.boat.z += fz * 9 * dt;
    }, () => !!k.ending);
    expect(k.ending).toBe('fled');
    s.run(4);
    expect(s.k.now).toBeNull();
    expect(s.k.won).toBe(0);
    expect(s.k.last).not.toBeNull();
    expect(foesOf(s.ctx()).some((f) => f.owner === 'serpent')).toBe(false);
  });
  test('a broken bag never throws', () => {
    for (const bag of [null, 'serpent', 7, [], { met: {}, won: 'x', last: Infinity, scale: 1, known: 4, prep: 'zz' }]) {
      const s = serpentSea({ bags: { gun: { fitted: true }, serpent: bag } });
      s.run(1);
      expect(s.k.won).toBe(0);
      expect(s.k.scale).toBe(false);
    }
    expect(serpent.name).toBe('serpent');
  });
});
