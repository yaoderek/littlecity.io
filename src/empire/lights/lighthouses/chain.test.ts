// The lights' rules (Lighthouses 10) on seed 7's world: win a place, light its light, get its power; six wonders lit
// wake the Great Lighthouse. A new game walked from Firstlight to the Great one with every rule of the game loaded, and
// saves from before this load with what they lit still lit.
import '@/life/lights/towns/grow';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { greatLighthouseReach } from '@/empire/light';
import { CHART_SIZE } from '@/world/big/chart';
import { EMPIRE_SIZE, generateEmpireWorld } from '@/world/big/empire-world';
import { createEmpire, type Empire } from '../../lights-api';
import { defineRules, foundRules, loadContentRules, type ContentRules } from '../shared/content';
import { standingLights, stepOf, wonderSlotOf } from './goals';
import { lightOfPower, POWERS, powerOf, type PowerId } from './powers';
import { newChain } from './state';
import { GREAT, LIGHTS, NEAR } from './tuning';

afterAll(() => setMapSize(48));
beforeAll(async () => {
  await loadContentRules();
});

const { plan } = generateEmpireWorld(7, { landing: 7 });
const lights = plan.lighthouses;
const wonders = lights.filter((l) => l.kind === 'wonder');
const old = lights.filter((l) => stepOf(l) === null && l.kind !== 'fort' && l.n !== 5);
const fixture = (name: string): Record<string, unknown> => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')) as Record<string, unknown>;
/** An empire on seed 7's world, opened from `saved`, handed the world as the shell does (src/app/lights.ts). */
function opened(saved: unknown, content: readonly ContentRules[] = []): Empire {
  const relit = ((saved as { relit?: { id: string }[] } | null)?.relit ?? []).map((r) => r.id);
  const p = standingLights(plan, relit);
  const e = createEmpire(7, saved, 1000, content);
  e.setFire(p.landing.fire.x, p.landing.fire.z);
  e.setFinds(p.finds);
  e.setLighthouses(p.lighthouses);
  e.setNations(p.nations.map((n) => ({ id: n.id, x: n.x, z: n.z })));
  return e;
}
const stateOf = (e: Empire, id: string) => e.lighthouses().find((l) => l.id === id)?.state;
const at = (id: string) => lights.find((l) => l.id === id)!;
const lit = (ids: readonly string[]) => ids.map((id) => ({ id, x: at(id).x, z: at(id).z }));
const saved = (ids: readonly string[], over: Record<string, unknown> = {}) => ({ ...fixture('save-neither'), relit: lit(ids), seen: lights.map((l) => l.id), ...over });

describe('which lights are goals', () => {
  test('the near three, the wonders, the Great one; the rest stand only where an old save lit them', () => {
    expect(LIGHTS.map).toBe(EMPIRE_SIZE);
    expect(EMPIRE_SIZE).toBe(CHART_SIZE);
    expect(lights.filter((l) => stepOf(l) === 'near').map((l) => l.n)).toEqual([...NEAR]);
    expect(wonders.length).toBeGreaterThanOrEqual(LIGHTS.wake);
    expect(old.map((l) => l.n)).toEqual([2, 7, 8, 9, 10]);
    const fresh = standingLights(plan, []);
    expect(fresh.lighthouses.some((l) => old.some((o) => o.id === l.id))).toBe(false);
    expect(fresh.finds.some((f) => old.some((o) => o.id === f.id))).toBe(false);
    expect(fresh.lighthouses.length).toBe(lights.length - old.length);
    // The world's own plan is left as it was made.
    expect(plan.lighthouses).toHaveLength(lights.length);
    expect(standingLights(plan, ['beacon-2']).lighthouses.map((l) => l.id)).toContain('beacon-2');
    const e = opened(saved([]));
    expect(e.lighthouses().find((l) => l.kind === 'fort')!.step).toBeNull();
  });
});

describe('the powers', () => {
  test('one table: every goal gives one, each its own; none is hers till its light is lit', () => {
    for (const l of lights.filter((q) => stepOf(q) !== null)) expect(POWERS[l.id], l.id).toBeDefined();
    const ids = Object.values(POWERS).map((p) => p.power);
    expect(new Set(ids).size).toBe(ids.length);
    const e = opened(saved([]));
    for (const p of ids) expect(e.lightPower(p)).toBeNull();
    for (const [id, p] of Object.entries(POWERS)) {
      expect(lightOfPower(p.power)).toBe(id);
      expect(powerOf({ relit: [{ id }] }, p.power)).toBe(p.n);
    }
  });
});

describe('a new game to the Great Lighthouse', () => {
  test('Firstlight, the near sea, six wonders each won and lit for nothing; the Great one wakes and lights the map', () => {
    const won = new Set<string>();
    // The near sea's own places and the wonders' as one switch each: is it won?
    const claims = defineRules<object>({
      name: 'test-places',
      read: () => ({}),
      install({ ctx }) {
        for (const l of lights.filter((q) => stepOf(q) === 'near' || q.kind === 'wonder')) if (l.n !== 1) ctx.claimLighthouse({ n: l.n, name: l.id, won: () => won.has(l.id) });
        return {};
      },
    });
    const e = opened({ ...saved([]), gold: 0 }, [claims]);
    const order: string[] = [];
    const light = (): void => {
      const next = e.nextLighthouse()!;
      if (next.id !== 'beacon') {
        expect(e.relightBlock(next.id)).toBe('held');
        expect(e.relight(next.id)).toBeNull();
        won.add(next.id);
      }
      expect(e.placeWon(next.id)).toBe(true);
      expect(e.relight(next.id), next.id).not.toBeNull();
      expect(e.lightPower(POWERS[next.id]!.power)).toBe(POWERS[next.id]!.n);
      order.push(next.id);
    };
    for (let i = 0; i < NEAR.length; i++) light();
    expect(order[0]).toBe('beacon');
    expect([...order].sort()).toEqual(['beacon', 'beacon-3', 'beacon-4']);
    expect(e.lightsLit()).toEqual({ lit: 0, need: LIGHTS.wake, awake: false });
    expect(e.relightBlock(GREAT.id)).toBe('asleep');
    for (let i = 0; i < LIGHTS.wake; i++) {
      expect(e.nextLighthouse()!.id).toMatch(/^wonder-/);
      expect(e.lightsLit()).toMatchObject({ lit: i, awake: false });
      light();
    }
    // The sixth: awake, and the goal at once, whatever wonders are dark.
    expect(e.lightsLit()).toEqual({ lit: LIGHTS.wake, need: LIGHTS.wake, awake: true });
    expect(e.nextLighthouse()!.id).toBe(GREAT.id);
    expect(e.relightBlock(GREAT.id)).toBeNull();
    const great = e.relight(GREAT.id)!;
    expect(great.reach).toBe(greatLighthouseReach(EMPIRE_SIZE));
    expect(e.gold).toBe(0);
    expect(e.litWater().find((w) => w.id === `beacon:${GREAT.id}`)!.reach).toBeGreaterThanOrEqual(Math.hypot(EMPIRE_SIZE, EMPIRE_SIZE));
    // The wonders still dark are goals again.
    expect(e.nextLighthouse()!.id).toMatch(/^wonder-/);
    const again = opened(JSON.parse(JSON.stringify(e.snapshot())), [claims]);
    expect(stateOf(again, GREAT.id)).toBe('lit');
    expect(again.lights().find((l) => l.id === `beacon:${GREAT.id}`)?.reach).toBe(greatLighthouseReach(EMPIRE_SIZE));
    expect(again.lightsLit()).toMatchObject({ lit: LIGHTS.wake, awake: true });
  });

  test('any six wonders wake it, in any order, with the near sea dark', () => {
    const e = opened(saved(wonders.slice(-LIGHTS.wake).map((l) => l.id)));
    expect(e.lightsLit().awake).toBe(true);
    expect(e.nextLighthouse()!.id).toBe(GREAT.id);
    expect(opened(saved(wonders.slice(-LIGHTS.wake + 1).map((l) => l.id))).lightsLit().awake).toBe(false);
  });

  test("a wonder's light clears the whole wonder, from its foot", () => {
    const e = opened(saved(wonders.map((l) => l.id)));
    for (const l of wonders) expect(e.lights().find((q) => q.id === `beacon:${l.id}`)!.reach, l.id).toBeGreaterThanOrEqual(wonderSlotOf(l.id)!.across);
  });

  test("with every rule of the game loaded, each goal says whether its place is won", () => {
    const e = opened(saved([]), foundRules());
    expect(e.placeWon('beacon')).toBe(true);
    for (const id of ['beacon-3', 'beacon-4', GREAT.id]) expect(e.placeWon(id), id).toBe(false);
    // A wonder answers by its light's id and by its own.
    for (const l of wonders) expect(e.placeWon(l.id.slice(7)), l.id).toBe(e.placeWon(l.id));
    expect(e.placeWon('nowhere')).toBe(false);
  });
});

describe('the goal', () => {
  test('the one named stays named till it is lit, over a save too', () => {
    const far = wonders[wonders.length - 1]!.id;
    const e = opened(saved(['beacon', 'beacon-3', 'beacon-4'], { chain: { begun: [], goal: far } }));
    expect(e.nextLighthouse()!.id).toBe(far);
    expect(opened(JSON.parse(JSON.stringify(e.snapshot()))).nextLighthouse()!.id).toBe(far);
    const lit = opened(saved(['beacon', 'beacon-3', 'beacon-4', far], { chain: { begun: [], goal: far } }));
    expect(lit.nextLighthouse()!.id).not.toBe(far);
  });

  test('the nearest to her', () => {
    const e = opened(saved(['beacon', 'beacon-3', 'beacon-4']));
    const f = plan.landing.fire;
    const near = [...wonders].sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0]!;
    expect(e.nextLighthouse()).toEqual({ id: near.id, x: near.x, z: near.z });
    expect(e.nextLighthouse()!.id).toBe(near.id);
  });
});

describe('saves from before', () => {
  test('all kinds of lit and dead lights: what was lit stays lit, and gives its power; the dead ones that are no goal are gone', () => {
    const e = opened(saved(['beacon', 'beacon-2', 'beacon-5', 'beacon-9', 'wonder-world-tree'], { chain: { begun: ['beacon-4', 'beacon-7', 'beacon'], given: { 'beacon-3': { blocks: 40 } } } }), foundRules());
    expect(e.lighthouses().filter((l) => l.state === 'lit').map((l) => l.id)).toEqual(['beacon', 'beacon-2', 'beacon-5', 'beacon-9', 'wonder-world-tree']);
    expect(e.lighthouses().map((l) => l.n).filter((n) => n < 11)).toEqual([1, 2, 3, 4, 5, 6, 9]);
    expect(stateOf(e, 'beacon-4')).toBe('contested');
    expect(e.lights().some((l) => l.id === 'beacon:beacon-9')).toBe(true);
    expect([e.lightPower('chart'), e.lightPower('mend')]).toEqual([POWERS.beacon!.n, POWERS['wonder-world-tree']!.n]);
    expect(e.lightsLit().lit).toBe(1);
    expect(['beacon-3', 'beacon-4']).toContain(e.nextLighthouse()!.id);
    const again = opened(JSON.parse(JSON.stringify(e.snapshot())), foundRules());
    expect(again.lighthouses().map((l) => [l.id, l.state])).toEqual(e.lighthouses().map((l) => [l.id, l.state]));
  });

  test('the Great one lit in an old save (all ten, no wonder): lit, awake, and the wonders are the goals', () => {
    const e = opened(saved([...lights.filter((l) => l.n <= 11 && l.kind !== 'fort').map((l) => l.id)]));
    expect(stateOf(e, GREAT.id)).toBe('lit');
    expect(e.lightsLit().awake).toBe(true);
    expect(e.nextLighthouse()!.id).toMatch(/^wonder-/);
  });

  test("today's fixtures: the beacon lit; the Red Sails beaten; neither", () => {
    expect(stateOf(opened(fixture('save-beacon-lit')), 'beacon')).toBe('lit');
    expect(opened(fixture('save-beacon-lit')).finds().relit).toEqual(['beacon']);
    const sails = opened(fixture('save-red-sails-beaten'));
    expect(stateOf(sails, 'fort:red-sails')).toBe('lit');
    expect(sails.litWater().some((w) => w.id === 'fort:red-sails')).toBe(true);
    const neither = opened(fixture('save-neither'));
    expect(neither.lighthouses().every((l) => l.state === 'dead')).toBe(true);
    expect(neither.nextLighthouse()?.id).toBe('beacon');
    expect((neither.snapshot() as { chain: unknown }).chain).toEqual(newChain());
  });

  test('a save whose chain is broken loads with what was lit still lit', () => {
    const bad = fixture('save-chain-broken');
    expect(stateOf(opened(bad), 'beacon')).toBe('lit');
    for (const chain of [null, 5, [], { begun: 'x' }, { begun: [1, 'beacon-3', 'beacon-3'] }]) {
      const o = opened({ ...bad, chain });
      expect(o.lighthouses().filter((l) => l.state === 'contested').map((l) => l.id)).toEqual(Array.isArray((chain as { begun?: unknown })?.begun) ? ['beacon-3'] : []);
    }
  });

  test('an old world with no wonders: its near lights wake its Great one', () => {
    const e = createEmpire(1, null, 0);
    e.setFinds([
      { id: 'b1', kind: 'beacon', x: 120, z: 100, landmass: 1 },
      { id: 'beacon-3', kind: 'beacon', x: 150, z: 100, landmass: 1 },
      { id: 'w', kind: 'wreck', x: 1, z: 1, landmass: 0 },
      { id: 'great', kind: 'beacon', x: 160, z: 140, landmass: 1 },
    ]);
    expect(e.lighthouses().map((l) => [l.id, l.n])).toEqual([['b1', 1], ['beacon-3', 3], ['great', 11]]);
    expect(e.nextLighthouse()?.id).toBe('b1');
    expect(e.lightsLit()).toEqual({ lit: 0, need: 2, awake: false });
    const p: PowerId = 'chart';
    expect(e.lightPower(p)).toBeNull();
  });
});
