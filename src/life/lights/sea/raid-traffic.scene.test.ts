// (Sea 37) `raid-traffic` opens as the shell opens it, seed 7: her cog, two of hers in the roads, a sloop and two
// longships; and played on, the raiders make for her round every hull, in none at any tick.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { foesOf, tellHer } from '@/empire/lights/fighting/foes';
import { hullsOf } from '@/empire/lights/fighting/hulls';
import { contentOf, defineRules, loadContentRules, type ContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { drawnHullOf, hullGap, type Afloat } from '@/empire/voyage/sailing';
import duel, { boxOfFoe } from '@/life/lights/fighting/duel/duel.rules';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import scene from './raid-traffic.scene';

let rules: readonly ContentRules[] = [];
beforeAll(async () => void (rules = await loadContentRules()));
afterAll(() => setMapSize(48));

test('raid-traffic: three raiders come at her past her ships in the roads, through none', { timeout: 120_000 }, () => {
  const now = 1_700_000_000_000, r = readyScene(scene.from, 7, now, [], scene);
  const { terrain, plan, state } = r.boot;
  let kept: Ctx | null = null;
  const probe = defineRules<Record<string, never>, null>({ name: 'probe', read: () => ({}), install: ({ ctx }) => ((kept = ctx), { api: null }) });
  const e = createEmpire(7, JSON.parse(JSON.stringify(state.empire)), now, [...rules, probe]);
  e.setFire(plan.landing.fire.x, plan.landing.fire.z);
  e.setWater((x, z) => x >= 0 && z >= 0 && x < plan.size && z < plan.size && terrain.height[x + z * plan.size] === 0);
  const ctx = kept!, me = state.voyage as unknown as { craft: number; ships: Record<string, { x: number; z: number; heading: number }> };
  const her = me.ships[String(me.craft)]!, [long, beam] = drawnHullOf('cog');
  const hers = (): Afloat[] => contentOf(e, fleet)!.ships().filter((s) => s.kind === 'cog' && Number.isFinite(s.x)).map((s) => (s.ship === me.craft ? { what: `ship:${s.ship}`, ...her, long, beam } : { what: `ship:${s.ship}`, x: s.x, z: s.z, heading: s.heading, long, beam }));
  contentOf(e, duel)!.hulls(hers);
  const raiders = () => foesOf(ctx).filter((f) => f.afloat && /traffic/.test(f.id));
  expect(raiders()).toHaveLength(3);
  const start = new Map(raiders().map((f) => [f.id, { x: f.x, z: f.z }]));
  const t0 = ctx.s.played;
  let worst = 0, where = '';
  for (let t = 0.1; t < 40; t += 0.1) {
    tellHer(ctx, { ...her, craft: { kind: 'cog', ship: me.craft } });
    e.tick(now + t * 1000, t0 + t);
    for (const f of raiders())
      for (const h of hullsOf(ctx)) {
        if (h.what === `foe:${f.id}`) continue;
        const g = hullGap(boxOfFoe(f), h);
        if (-g > worst + 1e-3) [worst, where] = [-g, `${f.id} in ${h.what} at ${t.toFixed(1)} s`];
      }
  }
  expect(worst, where).toBe(0);
  for (const f of raiders()) expect(Math.hypot(f.x - start.get(f.id)!.x, f.z - start.get(f.id)!.z), f.id).toBeGreaterThan(3);
});
