// The lights' prepared scenes past the near sea (Lighthouses 10), opened as the shell opens them (`readyScene`, seed 7)
// with every rule of the game loaded: lying off a wonder won and dark; the sixth wonder, that wakes the Great one; the
// map with four lit. (The near three's own are tested in their folders.)
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import type { FoundScene } from '@/app/ready/scene';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights-api';
import { standingLights } from '@/empire/lights/lighthouses/goals';
import { foundRules, loadContentRules } from '@/empire/lights/shared/content';
import { hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import greatWakes from './great-wakes.scene';
import lightMap from './light-map.scene';
import lightWonder, { TREE } from './light-wonder.scene';

const NOW = 1_700_000_000_000;
beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => setMapSize(48));

function open(scene: FoundScene) {
  const { boot } = readyScene(scene.from, 7, NOW, [], scene);
  const saved = boot.state.empire as { relit: { id: string }[] };
  const plan = standingLights(boot.plan, saved.relit.map((r) => r.id));
  const e = createEmpire(7, saved, NOW, foundRules());
  e.setFire(plan.landing.fire.x, plan.landing.fire.z);
  e.setFinds(plan.finds);
  e.setLighthouses(plan.lighthouses);
  const at = boot.state.voyage as { x: number; z: number; heading: number };
  return { e, at, afloat: hullFits(solidOf(EMPIRE_SIZE, boot.terrain.height, []).solid, at.x, at.z, at.heading) };
}

describe("the lights' scenes", () => {
  test('light-wonder: afloat at the World Tree\'s foot, won and dark; E lights it', () => {
    const { e, at, afloat } = open(lightWonder);
    const tree = e.lighthouses().find((l) => l.n === TREE)!;
    expect(afloat).toBe(true);
    expect(Math.hypot(at.x - tree.x, at.z - tree.z)).toBeLessThan(8);
    expect([tree.state, e.placeWon(tree.id), e.nextLighthouse()!.id]).toEqual(['dead', true, tree.id]);
    expect(e.relight(tree.id)).not.toBeNull();
  });

  test('great-wakes: five wonders lit; the sixth wakes the Great one, the goal at once', () => {
    const { e, afloat } = open(greatWakes);
    expect(afloat).toBe(true);
    expect(e.lightsLit()).toEqual({ lit: 5, need: 6, awake: false });
    expect(e.relight(e.lighthouses().find((l) => l.n === TREE)!.id)).not.toBeNull();
    expect(e.lightsLit().awake).toBe(true);
    expect(e.nextLighthouse()!.id).toBe('great');
  });

  test("light-map: four lit, two of them wonders; Wreckers' Rock the goal; travel hers", () => {
    const { e } = open(lightMap);
    expect(e.lighthouses().filter((l) => l.state === 'lit')).toHaveLength(4);
    expect(e.lightsLit().lit).toBe(2);
    expect(e.nextLighthouse()!.id).toBe('beacon-4');
    expect(e.lightPower('travel')).not.toBeNull();
  });
});
