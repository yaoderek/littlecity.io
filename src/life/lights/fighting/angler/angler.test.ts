// The Angler (Fighting 50): what would hurt unseen. Its bag survives a save, it pays once, and its false light never stands by a true one.
import { expect, test } from 'vitest';
import { foesOf, strikeFoe } from '@/empire/lights/fighting/foes';
import rules, { BAIT } from './angler.rules';
import { anglerSea } from './angler.sea';

test('its bag is read back, and a broken or older one is a new one', () => {
  expect(rules.read(undefined)).toEqual({ met: 0, won: 0, last: null, clock: 0 });
  expect(rules.read({ met: 'x', won: -2, last: NaN, clock: null })).toEqual({ met: 0, won: 0, last: null, clock: 0 });
  const mine = { met: 2, won: 1, last: 940.5, clock: 12 };
  expect(rules.read(JSON.parse(JSON.stringify(mine)))).toEqual(mine);
});

test('its light is laid far from every true one, from home, and from where a mission leads', () => {
  const lights = [{ x: 420, z: 560 }, { x: 560, z: 480 }], to = { x: 470, z: 640 };
  let laid = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const s = anglerSea({ seed, lights, bag: { met: 0, won: 0, last: null, clock: BAIT.first } });
    s.a.tell(0.2, [to]);
    for (let i = 0; i < 400 && !s.a.bait; i++) s.step();
    const b = s.a.bait;
    if (!b) continue;
    laid++;
    for (const l of lights) expect(Math.hypot(b.x - l.x, b.z - l.z)).toBeGreaterThanOrEqual(BAIT.light);
    expect(Math.hypot(b.x - to.x, b.z - to.z)).toBeGreaterThanOrEqual(BAIT.keep);
  }
  expect(laid).toBeGreaterThan(0);
});

test('a weaker fleet is never shown one', () => {
  const s = anglerSea({ kinds: ['cog'], bag: { met: 0, won: 0, last: null, clock: 9999 } });
  s.a.tell(0.2, []);
  for (let i = 0; i < 400; i++) s.step();
  expect(s.a.bait).toBeNull();
});

test('it turns on her when its light is claimed; beaten, it pays its hoard once', () => {
  const s = anglerSea();
  s.helm.throttle = 0;
  s.a.prepare('turn');
  for (let i = 0; i < 1200 && s.a.now?.phase !== 'up'; i++) s.step();
  expect(s.a.now?.phase).toBe('up');
  let told = 0;
  for (let i = 0; i < 4000 && s.a.won === 0; i++) {
    s.step();
    const f = foesOf(s.ctx()).find((q) => q.owner === 'angler' && q.id.endsWith('-hide'));
    if (f) strikeFoe(s.ctx(), f.id);
  }
  for (let i = 0; i < 400; i++) {
    s.step();
    told = Math.max(told, s.a.told.filter((t) => t.what === 'won').length);
  }
  expect([s.a.won, told, s.a.now]).toEqual([1, 1, null]);
});
