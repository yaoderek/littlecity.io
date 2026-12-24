// The treasure hunt's prepared scenes open as the shell opens them, and E does at each X what it says (Sea 42).

import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import act from '../acts/treasure.act';
import type { ActWorld } from '../acts/act';
import { GREAT, MAPS } from './maps';
import found from './treasure-found.scene';
import great from './treasure-great.scene';
import moonpool from './treasure-moonpool.scene';
import route from './treasure-route.scene';
import x from './treasure-x.scene';
import lines from './treasure.lines';
import treasure from './treasure.rules';

function opened(scene: typeof found) {
  const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
  const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), 1_700_000_000_000);
  return { boat: r.boot.state.voyage as { x: number; z: number }, t: contentOf(e, treasure)!, e };
}

describe('the scenes', () => {
  beforeAll(async () => void (await loadContentRules()));
  test('treasure-found: the first map lies within her reach', () => {
    const { t, boat } = opened(found);
    expect(t.lead?.id).toBe(MAPS[0]!.id);
    expect(t.sail(boat.x, boat.z)).toBe('colours');
  });
  test('treasure-route: the fourth in hand, laid, and what it goes by still ahead', () => {
    const { t } = opened(route);
    expect(t.up?.id).toBe('parrot');
    expect(t.spot('parrot')).not.toBeNull();
    expect(t.leg).toBe(0);
    expect(t.worn()).toEqual(['colours', 'fireflies', 'stripes']);
  });
  test.each([[x, 'stripes', 'fireflies'], [moonpool, 'moonpool', 'goldhead'], [great, 'great', 'kite']] as const)('%#: at the X the act hauls it up', (scene, id, last) => {
    const { t, boat, e } = opened(scene);
    expect(t.up?.id).toBe(id);
    expect(t.dug.at(-1)).toBe(last);
    const s = t.spot(id)!;
    expect(Math.hypot(boat.x - s.lie.x, boat.z - s.lie.z)).toBeLessThan(9);
    const w = { empire: e, voyage: { boat: { x: s.lie.x, z: s.lie.z, heading: 0 } } } as unknown as ActWorld;
    const [target] = act.targets(w);
    expect(target).toBeTruthy();
    expect(act.word(w, target!)).toBe(lines.line(id === GREAT.id ? 'treasure.call' : 'treasure.dig'));
    expect(act.do(w, target!)).toBe(true);
    expect(t.dug.at(-1)).toBe(id);
    expect(act.targets(w)).toEqual([]);
  });
});
