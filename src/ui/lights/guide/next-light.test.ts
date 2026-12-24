// (Lighthouses 10) The Missions' one goal line: the nearest light still dark ("Light Firstlight") and what holds it,
// ticked when it is lit and the next comes; the Great one once it is awake; and an old save lists it.
import { describe, expect, test } from 'vitest';
import { createEmpire, type Empire, type Find } from '@/empire/lights-api';
import { defineRules } from '@/empire/lights/shared/content';
import { addLines } from '@/i18n';
import chainLines from '@/life/lights/lighthouses/chain.lines';
import rockLines from '@/life/lights/lighthouses/wreckers-rock/wreckers-rock.lines';
import lightLines from './next-light.lines';
import { lightDone, lightTodo, litLights, nextLight } from './next-light';
import { factsAt, STEPS, type Facts } from './steps';
import { lightStops, todoDone, todoRows } from './todo';

for (const l of [chainLines, rockLines, lightLines]) addLines(l.byLang);

/** The near sea's three and the Great one, as beacon finds (`beacon` is 1, `beacon-<n>` is n). */
const FINDS: Find[] = [
  { id: 'beacon', kind: 'beacon', x: 100, z: 100, landmass: 1 },
  { id: 'beacon-3', kind: 'beacon', x: 130, z: 100, landmass: 1 },
  { id: 'beacon-4', kind: 'beacon', x: 200, z: 100, landmass: 1 },
  { id: 'great', kind: 'beacon', x: 500, z: 300, landmass: 1 },
];
const held = { rock: true };
const guard = defineRules<object>({
  name: 'test-guard',
  read: () => ({}),
  install({ ctx }) {
    ctx.claimLighthouse({ n: 4, name: 'test-guard', won: () => !held.rock });
    return {};
  },
});

const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
/** Chapter `chapter`, the boat mended, no gold, `relit` lit. */
function game(o: { chapter?: number; relit?: readonly string[]; snap?: Record<string, unknown> } = {}): Empire {
  const relit = FINDS.filter((f) => o.relit?.includes(f.id)).map((f) => ({ id: f.id, x: f.x, z: f.z }));
  const e = createEmpire(1, { ...(o.snap ?? base), chapter: o.chapter ?? 4, gold: 0, boatRepaired: true, seen: FINDS.map((f) => f.id), relit }, 0, [guard]);
  e.setFire(90, 100);
  e.setFinds(FINDS);
  return e;
}
/** The guide's facts for this game (as ./index.ts reads them). */
const facts = (e: Empire, o: Partial<Facts> = {}): Facts => factsAt({ chapter: e.chapter, boat: { repaired: true, cost: 20, pier: true }, yards: 1, ships: 1, seen: new Set(['helm', 'ship-helm', 'sailed']), light: nextLight(e), lit: litLights(e), ...o });

describe('the goal line', () => {
  test('from chapter 4, or once she has lit one: "Light Firstlight", no price, in the first fold', () => {
    expect(nextLight(game({ chapter: 3 }))).toBeNull();
    expect(nextLight(game({ chapter: 3, relit: ['beacon'] }))?.text).toBe('Light The Fallen Tower');
    const e = game();
    expect(nextLight(e)).toMatchObject({ id: 'next-light-1', n: 1, at: { x: 100, z: 100 }, text: 'Light Firstlight', hint: lightLines.byLang.en['next-light.sail'] });
    const f = facts(e);
    const rows = todoRows(f);
    expect(rows.length).toBeLessThanOrEqual(3);
    expect(rows.at(-1)).toMatchObject({ id: 'next-light-1', text: 'Light Firstlight', cost: null, picture: { icon: 'lighthouse' } });
    // A tap on it: how, and the hand on the light, else her boat.
    const step = STEPS.find((s) => s.id === 'light')!;
    expect(step.text(f)).toContain('Firstlight');
    expect(step.point!(f)).toEqual([{ world: 'light' }, { world: 'boat' }]);
    // At the helm the same line, its hint under it, kept among the three.
    expect(lightTodo(e)).toMatchObject({ id: 'next-light-1', text: 'Light Firstlight', keep: true, at: { x: 100, z: 100 } });
  });

  test('lit: the line is done (ticked as it leaves) and the next one comes', () => {
    const e = game();
    const helm = lightTodo(e)!;
    expect(helm.isDone!()).toBe(false);
    expect(e.relight('beacon')).not.toBeNull();
    const f = facts(e);
    expect(f.light).toMatchObject({ id: 'next-light-3', text: 'Light The Fallen Tower' });
    expect(todoRows(f).some((r) => r.id === 'next-light-1')).toBe(false);
    expect([todoDone(f, 'next-light-1'), todoDone(f, 'next-light-3'), helm.isDone!()]).toEqual([true, false, true]);
    expect(lightDone('town-hale:hail', f.lit)).toBeNull();
  });

  test('what holds it, in plain words, till its place is won', () => {
    held.rock = true;
    const e = game({ relit: ['beacon', 'beacon-3'] });
    expect(nextLight(e)).toMatchObject({ n: 4, hint: 'Their ship guards it', how: 'Their ship guards it' });
    held.rock = false;
    expect(nextLight(e)!.hint).toBe(lightLines.byLang.en['next-light.sail']);
    held.rock = true;
  });

  test('all it asks lit: the Great one; that lit too, no line', () => {
    const near = ['beacon', 'beacon-3', 'beacon-4'];
    expect(nextLight(game({ relit: near }))).toMatchObject({ id: 'next-light-11', n: 11, text: 'Light The Great Lighthouse', at: { x: 500, z: 300 } });
    const all = game({ relit: [...near, 'great'] });
    expect(nextLight(all)).toBeNull();
    expect(todoDone(facts(all), 'next-light-11')).toBe(true);
  });

  test('an old save (no chain bag) loads and lists the line; a broken empire gives none', () => {
    const snap = { ...base };
    delete snap.chain;
    expect(nextLight(game({ snap }))?.text).toBe('Light Firstlight');
    expect(nextLight({ chapter: 4, nextLighthouse: () => { throw new Error('x'); } } as never)).toBeNull();
    expect(lightStops(factsAt({ chapter: 4 }))).toEqual([]);
    expect(todoDone(factsAt({ chapter: 4 }), 'next-light-3')).toBe(false);
  });
});
