// The scene of Home 18's routes as it opens (it holds the charter scene's second town too): the town with its charter still to
// choose, a cog trading between its pier and home, a frigate free to go with her, a raider due.
import { beforeAll, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { loadContentRules } from '@/empire/lights/shared/content';
import { pairsFor, traderFor } from '@/ui/lights/works/routes-tab';
import raided from './route-raided.scene';

const NOW = 1_800_000_000_000;

beforeAll(async () => {
  await loadContentRules();
});

test('a second town, a route to it, and a raider on its way', () => {
  const r = readyScene(raided.from, 7, NOW, [], raided);
  const saved = r.boot.state.empire as unknown as { content: Record<string, { next: number }> };
  const e = createEmpire(7, saved as never, NOW);
  const [town] = e.realm.settlements();
  expect(town).toBeDefined();
  expect(e.realm.charterAt(town!.id)).toBeNull();
  expect(e.realm.routes()).toMatchObject([{ from: 'home', to: town!.id, escort: null, robbed: 0 }]);
  const frigate = e.ships().find((s) => s.kind === 'frigate')!;
  expect(e.realm.escort(e.realm.routes()[0]!.ship, frigate.id)).toBe(true);
  expect(saved.content['route-raid']!.next).toBeGreaterThan(0);
  // The other cog is the one the Trade tab sends, and only where a harbour still has a route to give.
  const free = traderFor(e, frigate.id)!;
  expect(free.kind).toBe('cog');
  for (const p of pairsFor(e, free.id)) expect(e.realm.whyNot(free.id, p.from, p.to)).toBeNull();
}, 60_000);
