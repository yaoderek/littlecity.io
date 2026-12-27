// (Sea 48) Every ship of hers mends by herself: in harbour, at sea, after a hit; her pumps in a fight too; an old save's hurt ship.
import { expect, test } from 'vitest';
import { contentOf } from '@/empire/lights/shared/content';
import { GEAR_FX } from '@/empire/lights/sea/gear';
import duel from '../duel/duel.rules';
import { fleetSea } from '../fleet/fleet.sea';
import shop from '../../sea/shop/shop.rules';
import mends, { MENDS } from './mends.rules';

const COG = { kind: 'cog', ship: 1 } as const;
function sea(o: { far?: boolean; kind?: string; pumps?: boolean; hits?: number } = {}) {
  const kind = o.kind ?? 'cog', content = { gun: { fitted: true }, ...(o.pumps ? { shop: { open: ['pumps'], on: { '1': ['pumps'] } } } : {}) };
  const s = fleetSea({ ships: [{ id: 1, kind }], more: [mends, shop], saved: { content } }), d = contentOf(s.e, duel)!, craft = { ...COG, kind: kind as 'cog' };
  s.f.moor(40.5, 100.5);
  if (o.far) s.f.lay(1, 150, 60, 0);
  s.run(0.5);
  d.wounded(craft, o.hits ?? d.hull(craft).of - 1);
  s.run(0.2);
  return { ...s, d, m: contentOf(s.e, mends)!, hits: () => d.hull(craft).hits, wound: () => d.wounded(craft, 1) };
}

test('in harbour: whole about ten seconds after the quiet', () => {
  const s = sea();
  s.run(MENDS.quiet - 1);
  expect(s.m.how(1)).toBeNull();
  s.run(2);
  expect(s.m.how(1)).toBe('port');
  s.run(MENDS.port);
  expect(s.hits()).toBe(0);
});

test('at sea: slowly, whole in two minutes; a hit stops it for ten seconds; the explorer twice as fast', () => {
  const s = sea({ far: true, hits: 2 }), was = s.hits();
  s.run(MENDS.quiet + 2);
  expect(s.m.how(1)).toBe('sea');
  s.wound();
  s.run(MENDS.quiet - 1);
  expect(s.m.how(1)).toBeNull();
  expect(s.hits()).toBe(was + 1);
  s.run(MENDS.sea / 3);
  expect(s.hits()).toBeGreaterThan(0);
  s.run((MENDS.sea * 2) / 3 + 2);
  expect(s.hits()).toBe(0);
  const x = sea({ far: true, kind: 'explorer' });
  x.run(MENDS.quiet + MENDS.sea / 2 + 1);
  expect(x.hits()).toBe(0);
});

test('her pumps mend while she is still being hit', () => {
  const s = sea({ far: true, pumps: true, hits: 2 });
  for (let i = 0; i < GEAR_FX.pumps / 5 + 1; i++) {
    s.wound();
    s.run(5);
  }
  expect(s.m.how(1)).toBeNull();
  expect(s.hits()).toBeLessThan(2 + GEAR_FX.pumps / 5 + 1);
});

test('a save with a hurt ship opens hurt, and she mends at once', () => {
  const s = sea({ far: true }), saved = JSON.parse(JSON.stringify(s.e.snapshot())) as Record<string, unknown>;
  const n = fleetSea({ more: [mends], saved }), d = contentOf(n.e, duel)!;
  expect(d.hull(COG).hits).toBe(s.hits());
  n.run(2);
  expect(contentOf(n.e, mends)!.how(1)).not.toBeNull();
});
