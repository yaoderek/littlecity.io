// (Fighting 44) What would hurt unseen: her rack empties, fills and is saved; an older save has it full; in the fleet she fires by herself.
import { expect, test } from 'vitest';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import { fleetSea } from '@/life/lights/fighting/fleet/fleet.sea';
import { boatOf } from '@/empire/lights/sea/boats';
import firework from '../firework/firework.rules';
import { rankOf } from './fan';
import rack from './rack.rules';

const TUBES = boatOf('firecracker')!.tubes!;
const sea = () => fleetSea({ ships: [{ id: 4, kind: 'firecracker' }, { id: 5, kind: 'cog' }], more: [rack, firework], cast: true });

test('her rack empties one by one, fills again in its time, and is kept over a save', () => {
  const q = sea(), r = contentOf(q.e, rack)!;
  expect([r.most(4), r.left(4), r.most(5)]).toEqual([TUBES.rack, TUBES.rack, 0]);
  for (let i = 0; i < TUBES.rack; i++) expect(r.take(4)).toBe(true);
  expect(r.take(4)).toBe(false);
  q.run(TUBES.every * 1.5);
  expect(r.left(4)).toBe(1);
  const again = fleetSea({ ships: [{ id: 4, kind: 'firecracker' }], more: [rack, firework], saved: q.e.snapshot() as Record<string, unknown> });
  expect(contentOf(again.e, rack)!.left(4)).toBeLessThan(TUBES.rack);
  q.run(TUBES.every * TUBES.rack);
  expect(r.left(4)).toBe(TUBES.rack);
});

test('what is left stands together, from the middle out', () => {
  for (const n of [5, 6, 7, 8]) expect(Array.from({ length: n }, (_, i) => rankOf(i, n)).sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i));
});

test('in the fleet she sends rockets by herself at a foe in reach, from her rack', () => {
  let taken = 0;
  const mark = defineRules<Record<string, never>, null>({
    name: 'mark',
    read: () => ({}),
    install({ ctx }) {
      ctx.claimFoes('mark', () => [{ id: 'mark-1', x: 100.5, z: 100.5, heading: 0, hits: 90, taken, afloat: true, boards: false, moves: 'hold', home: { x: 100.5, z: 100.5, r: 30 }, speed: 0 }], () => void taken++);
      return { api: null };
    },
  });
  const q = fleetSea({ ships: [{ id: 4, kind: 'firecracker' }], more: [rack, firework, mark] }), r = contentOf(q.e, rack)!;
  expect(q.f.lay(4, 100.5, 114.5, 90)).toBe(true);
  q.run(14);
  const sent = contentOf(q.e, firework)!.flown;
  expect(sent).toBeGreaterThan(1);
  expect(r.left(4)).toBeLessThan(TUBES.rack);
  expect(q.f.falls.some((f) => f.rocket && f.hit)).toBe(true);
  expect(taken).toBeGreaterThan(0);
});
