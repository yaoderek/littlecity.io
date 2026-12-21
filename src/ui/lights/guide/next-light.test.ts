// (Neighbours 09b) The Missions always name the next lighthouse: from chapter 4 one line for the chain's next ("Relight
// Firstlight: 400 gold"), ticked when it is lit and the next comes; what guards it under it; never a name for one unknown
// under the mist; the Great Lighthouse's line after the ten; and an old save reads its chain and lists it.
import { describe, expect, test } from 'vitest';
import { createEmpire, type Empire, type Find } from '@/empire/lights-api';
import { defineRules, type ContentRules } from '@/empire/lights/shared/content';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import { addLines } from '@/i18n';
import chainLines from '@/life/lights/lighthouses/chain.lines';
import lightLines from './next-light.lines';
import { lightDone, lightTodo, litLights, nextLight } from './next-light';
import { factsAt, STEPS, type Facts } from './steps';
import { lightStops, todoDone, todoRows } from './todo';

addLines(chainLines.byLang);
addLines(lightLines.byLang);

/** The ten and the Great one, as beacon finds (the chain with no world: `beacon` is 1, `beacon-<n>` is n). */
const FINDS: Find[] = [
  { id: 'beacon', kind: 'beacon', x: 100, z: 100, landmass: 1 },
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n): Find => ({ id: `beacon-${n}`, kind: 'beacon', x: 100 + n * 30, z: 100, landmass: 1 })),
  { id: 'great', kind: 'beacon', x: 500, z: 300, landmass: 1 },
];

/** Number 4 guarded by a ship of its own (Wreckers' Rock's number): its guard is `spy.guarded`. */
function guarded() {
  const spy = { guarded: true };
  const rules = defineRules<object>({
    name: 'test-guard',
    read: () => ({}),
    install({ ctx }) {
      ctx.claimLighthouse({ n: 4, name: 'test-guard', ready: () => !spy.guarded, gift: () => {} });
      return {};
    },
  });
  return { rules, spy };
}

const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
/** Chapter `chapter`, the boat mended, the finds `seen` seen, `gold`. */
function game(o: { chapter?: number; gold?: number; seen?: readonly string[]; relit?: readonly string[]; content?: readonly ContentRules[]; snap?: Record<string, unknown> } = {}): Empire {
  const relit = (o.relit ?? []).map((id) => FINDS.find((f) => f.id === id)!).map((f) => ({ id: f.id, x: f.x, z: f.z }));
  const e = createEmpire(1, { ...(o.snap ?? base), chapter: o.chapter ?? 4, gold: o.gold ?? 50_000, boatRepaired: true, seen: [...(o.seen ?? FINDS.map((f) => f.id))], relit }, 0, o.content ?? []);
  e.setFinds(FINDS);
  return e;
}
/** The guide's facts for this game (as ./index.ts reads them). */
const facts = (e: Empire, o: Partial<Facts> = {}): Facts => factsAt({ chapter: e.chapter, boat: { repaired: true, cost: 20, pier: true }, yards: 1, ships: 1, seen: new Set(['helm', 'sailed']), light: nextLight(e), lit: litLights(e), ...o });

describe('the next lighthouse in the Missions', () => {
  test('from chapter 4: "Relight Firstlight: 400 gold", its price, in the first fold; none before', () => {
    expect(nextLight(game({ chapter: 3 }))).toBeNull();
    const e = game();
    const l = nextLight(e)!;
    expect(l).toMatchObject({ id: 'next-light-1', n: 1, act: 'relight', gold: CHAIN.gold[0], block: null, at: { x: 100, z: 100 } });
    expect(l.text).toBe('Relight Firstlight: 400 gold');
    expect(l.hint).toBe('Sail to it and press E.');
    const f = facts(e);
    const stop = lightStops(f)[0]!;
    expect(stop.cost?.(f)).toEqual({ gold: 400 });
    expect(stop.picture(f)).toEqual({ icon: 'lighthouse' });
    const rows = todoRows(f);
    expect(rows.length).toBeLessThanOrEqual(3);
    // Ashore its price is the line's own coin beside it.
    expect(rows.at(-1)).toMatchObject({ id: 'next-light-1', text: 'Relight Firstlight', cost: { gold: 400 } });
    // A tap on it: how, and the hand on the lighthouse, else her boat.
    const step = STEPS.find((s) => s.id === 'light')!;
    expect(step.text(f)).toBe('Take the helm, sail to Firstlight and press E to relight it.');
    expect(step.point!(f)).toEqual([{ world: 'light' }, { world: 'boat' }]);
    // At the helm the same line, its hint under it, kept among the three.
    expect(lightTodo(e)).toMatchObject({ id: 'next-light-1', text: 'Relight Firstlight: 400 gold', hint: 'Sail to it and press E.', keep: true, at: { x: 100, z: 100 } });
  });

  test('lit: the line is done (ticked as it leaves) and the next one comes', () => {
    const e = game();
    const helm = lightTodo(e)!;
    expect(helm.isDone!()).toBe(false);
    expect(todoDone(facts(e), 'next-light-1')).toBe(false);
    expect(e.relight('beacon')).not.toBeNull();
    const f = facts(e);
    expect(f.light).toMatchObject({ id: 'next-light-2', text: 'Relight The Dry Lamp: 600 gold' });
    expect(todoRows(f).some((r) => r.id === 'next-light-1')).toBe(false);
    expect(todoDone(f, 'next-light-1')).toBe(true);
    expect(todoDone(f, 'next-light-2')).toBe(false);
    expect(helm.isDone!()).toBe(true);
    expect(lightDone('town-hale:hail', f.lit)).toBeNull();
  });

  test('what stands in the way, in plain words: its guard, then the gold still wanted', () => {
    const { rules, spy } = guarded();
    const e = game({ relit: ['beacon', 'beacon-2', 'beacon-3'], content: [rules], gold: 1000 });
    expect(nextLight(e)).toMatchObject({ n: 4, act: 'relight', block: 'guarded', hint: 'Their ship guards it: beat it first.' });
    expect(STEPS.find((s) => s.id === 'light')!.text(facts(e))).toBe('Their ship guards it: beat it first.');
    spy.guarded = false;
    expect(nextLight(e)).toMatchObject({ block: 'gold', hint: 'Needs 200 more gold.' });
    expect(nextLight(game({ relit: ['beacon', 'beacon-2', 'beacon-3'], content: [guarded().rules], gold: 0 }))?.block).toBe('guarded');
  });

  test('never names one unknown under the mist: "Find the next lighthouse", the tap on her boat', () => {
    const e = game({ seen: [] });
    const l = nextLight(e)!;
    expect(l).toMatchObject({ id: 'next-light-1', act: 'seek', at: null, text: 'Find the next lighthouse' });
    expect(l.text).not.toContain('Firstlight');
    expect(l.hint).not.toContain('Firstlight');
    expect(STEPS.find((s) => s.id === 'light')!.point!(facts(e))).toEqual([{ world: 'boat' }]);
    expect(lightStops(facts(e))[0]!.cost).toBeUndefined();
  });

  test('all ten lit: the Great Lighthouse\'s line (asleep while another light of the chart is dark, "Find" while unseen); all lit, none', () => {
    const ten = FINDS.filter((f) => f.id !== 'great').map((f) => f.id);
    const e = game({ relit: ten });
    expect(nextLight(e)).toMatchObject({ id: 'next-light-11', n: 11, act: 'relight', text: 'Relight The Great Lighthouse: 8,000 gold' });
    // Unseen, the Great one is still named (its ten beams meet on it): "Find" it.
    expect(nextLight(game({ relit: ten, seen: ten }))).toMatchObject({ act: 'find', text: 'Find The Great Lighthouse', hint: 'Marked on the map: sail toward it.', at: { x: 500, z: 300 } });
    expect(nextLight(game({ relit: [...ten, 'great'] }))).toBeNull();
    expect(todoDone(facts(game({ relit: [...ten, 'great'] })), 'next-light-11')).toBe(true);
  });

  test('an old save (no chain bag, no guide facts for it) loads and lists the line; a broken empire gives none', () => {
    const snap = { ...base } as Record<string, unknown>;
    delete snap.chain;
    const e = game({ snap });
    expect(nextLight(e)?.text).toBe('Relight Firstlight: 400 gold');
    expect(nextLight({ chapter: 4, gold: 0, nextLighthouse: () => { throw new Error('x'); } } as never)).toBeNull();
    expect(lightStops(factsAt({ chapter: 4 }))).toEqual([]);
    expect(todoDone(factsAt({ chapter: 4 }), 'next-light-3')).toBe(false);
  });
});
