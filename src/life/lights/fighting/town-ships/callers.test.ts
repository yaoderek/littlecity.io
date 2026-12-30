// What Derek met: a ship on the water that no ball could hit. And what would hurt unseen: one the harbour's own hull list has twice.
import { expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { enemy, foesOf } from '@/empire/lights/fighting/foes';
import { hullsOf } from '@/empire/lights/fighting/hulls';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import gun from '@/life/lights/sea/acts/gun.rules';
import callers from './callers.rules';

it("a caller is no enemy and no second hull, and an ironclad's broadside sinks her", () => {
  let ctx: Ctx | null = null;
  const peek = defineRules({ name: 'peek', read: () => ({}), install: (o) => ((ctx = o.ctx), {}) });
  const all = [gun, callers, peek], base = createEmpire(3, null, 0, all).snapshot() as Record<string, unknown>;
  const e = createEmpire(3, { ...base, chapter: 3, boatRepaired: true }, 0, all), g = contentOf(e, gun)!, c = contentOf(e, callers)!;
  c.tell([{ id: 'caller-1', x: 110, z: 100, heading: 0, long: 6.4, beam: 1.5, hits: 6 }]);
  const f = foesOf(ctx!).find((q) => q.id === 'caller-1')!;
  expect(f.afloat && !enemy(f)).toBe(true);
  expect(hullsOf(ctx!).some((h) => h.what.includes('caller-1'))).toBe(false);
  g.her({ x: 100, z: 100, heading: 0, craft: { kind: 'ironclad', ship: 4 } });
  expect(g.fireAt({ x: 110, z: 100 })).toBe(true);
  for (let t = 1; t <= 30; t++) e.tick(t * 100, t / 10);
  expect(c.struck('caller-1')).toBe(6);
});
