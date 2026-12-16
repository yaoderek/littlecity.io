// (Slice 04) The first half hour as the guide says it: one plain thing at a time, from the roof to the open sea.
import { describe, expect, test } from 'vitest';
import { advance, factsAt, firstThing, outOfSight, STEPS, type Facts, type Progress } from './steps';

const fresh = (): Progress => ({ taught: new Set(), showing: null, shownFor: 0 });
/** The step said for these facts, after a few seconds of them. */
function said(over: Partial<Facts>, p: Progress = fresh()): string | null {
  const f = factsAt(over);
  let id: string | null = null;
  for (let i = 0; i < 8; i++) id = advance(STEPS, f, p, 1).step?.id ?? null;
  return id;
}
const stall = (built: number, earning: number) => ({ price: 60, blocks: 1, held: 0, built, earning });
const boat = (repaired: boolean, pier: boolean) => ({ repaired, cost: 150, pier, oil: repaired });

describe('the first half hour, one step at a time', () => {
  test('(Slice 04b) a house, another, the Almanac, the mend asked, a stall anywhere, then something for it to sell', () => {
    const base = { inHand: null, stall: stall(0, 0), boat: boat(false, false) };
    expect(said({ chapter: 1, inHand: 'house' })).toBe('roof');
    expect(said({ ...base, chapter: 2, houses: 1 })).toBe('house-2');
    expect(STEPS.find((s) => s.id === 'house-2')!.point!(factsAt({ chapter: 2, houses: 1, inHand: 'house' }))).toEqual([{ world: 'second' }]);
    expect(said({ ...base, chapter: 2, houses: 2 })).toBe('almanac');
    expect(said({ ...base, chapter: 2, shapes: 1, houses: 1 })).toBe('almanac');
    const looked = new Set(['almanac'] as const);
    expect(said({ ...base, chapter: 2, houses: 2, seen: looked })).toBe('missions');
    // The mission clicked (or the hammer over her) with no gold: a stall, anywhere: no square is marked for it.
    const asked = new Set(['almanac', 'mend'] as const);
    expect(said({ ...base, chapter: 2, houses: 2, seen: asked })).toBe('stall');
    expect(STEPS.find((s) => s.id === 'stall')!.text(factsAt({ ...base, chapter: 2, seen: asked }))).toMatch(/start\.stall|anywhere/);
    expect(STEPS.find((s) => s.id === 'stall')!.point!(factsAt({ ...base, chapter: 2, seen: asked, inHand: 'stall' }))).toEqual([]);
    expect(said({ ...base, chapter: 2, houses: 2, seen: asked, stall: stall(1, 0) })).toBe('stall-empty');
    // A stall placed before the mission was clicked: straight on to the orchard.
    expect(said({ ...base, chapter: 2, houses: 2, seen: looked, stall: stall(1, 0) })).toBe('stall-empty');
    expect(STEPS.find((s) => s.id === 'stall-empty')!.point!(factsAt({ inHand: 'tree', plot: 'orchard' }))).toEqual([{ world: 'plot' }]);
  });

  test('(Slice 04c) once the orchard sells: build what the Almanac shows, or explore; then fell a tree while the gold comes', () => {
    const base = { chapter: 3, inHand: null, stall: stall(1, 1), orchards: 1, boat: boat(false, false), gold: 40 };
    expect(said(base)).toBe('more');
    expect(STEPS.find((s) => s.id === 'more')!.text(factsAt(base))).toMatch(/start\.more|Almanac shows/);
    expect(STEPS.find((s) => s.id === 'more')!.point!(factsAt(base))).toEqual([{ ui: '[data-ui="almanac-open"]' }]);
    // (Not before it sells.)
    expect(said({ ...base, chapter: 2, stall: stall(1, 0) })).not.toBe('more');
    const more = new Set(['almanac-more'] as const);
    expect(said({ ...base, seen: more })).toBe('fell');
    expect(STEPS.find((s) => s.id === 'fell')!.text(factsAt(base))).toMatch(/axe\.pick|Pick the Axe in Tools/);
    // (Slice 04d) The Axe in Tools first, then the tree.
    expect(STEPS.find((s) => s.id === 'fell')!.point!(factsAt(base))[0]).toEqual({ ui: '.lc-item[data-item="axe"]' });
    expect(STEPS.find((s) => s.id === 'fell')!.point!(factsAt({ ...base, inHand: 'axe' }))).toEqual([{ world: 'tree' }]);
    // Somebody sent to fell one: on to the mend's countdown.
    expect(said({ ...base, seen: new Set(['almanac-more', 'felled'] as const) })).toBe('boat-mend');
    // The gold there already: no felling asked.
    expect(said({ ...base, gold: 200, seen: more })).toBe('boat-mend');
  });

  test('(Slice 04e) bread for the stall: the field, the Windmill, the bakery, one at a time, in the wait for the mend', () => {
    const more = new Set(['almanac-more'] as const);
    const base = { chapter: 3, inHand: null, stall: stall(1, 1), orchards: 1, boat: boat(false, false), gold: 40, seen: more };
    const bread = (part: 'field' | 'mill' | 'bakery' | null, short = 0, sold = false) => ({ bread: { part, short, sold } });
    expect(said({ ...base, ...bread('field') })).toBe('bread-field');
    const field = STEPS.find((s) => s.id === 'bread-field')!;
    expect(field.text(factsAt({ ...base, ...bread('field') }))).toMatch(/bread\.field$|Plant a field/);
    expect(field.point!(factsAt({ ...base, ...bread('field') }))).toEqual([{ world: 'bread' }]);
    expect(field.look).toBeTypeOf('function');
    expect((field.look as (f: Facts) => { ui: string } | null)(factsAt({ ...base, ...bread('field') }))!.ui).toMatch(/data-item="garden"/);
    // In hand: where it goes; short of Blocks: the Blocks count.
    expect(field.text(factsAt({ ...base, ...bread('field'), inHand: 'garden' }))).toMatch(/field-put|pale squares/);
    expect(field.point!(factsAt({ ...base, ...bread('field', 1), inHand: 'garden' }))).toEqual([{ ui: '[data-ui="buy-blocks-1"]' }, { ui: '[data-ui="blocks-open"]' }]);
    expect(said({ ...base, ...bread('mill') })).toBe('bread-mill');
    expect(said({ ...base, ...bread('bakery') })).toBe('bread-bakery');
    // All three stand: the felling, as before; the first loaves at her stall are told once.
    expect(said({ ...base, ...bread(null) })).toBe('fell');
    expect(said({ ...base, ...bread(null, 0, true) })).toBe('bread-sold');
    // Never over the mend: the gold there, the mend leads.
    expect(said({ ...base, ...bread('mill'), gold: 200 })).toBe('boat-mend');
    // Nor after it: her dock comes first; the mission waits in the Missions.
    expect(said({ ...base, ...bread('mill'), gold: 200, boat: boat(true, false) })).toBe('dock');
  });

  test('the boat: mended at the wreck (short of gold, how much), then her dock, then set sail and explore', () => {
    const base = { chapter: 3, inHand: null, stall: stall(1, 1), orchards: 1, seen: new Set(['almanac-more', 'felled'] as const) };
    expect(said({ ...base, gold: 40, boat: boat(false, false) })).toBe('boat-mend');
    expect(firstThing(STEPS, factsAt({ ...base, gold: 40, boat: boat(false, false) }))).toMatch(/mend-short/);
    expect(said({ ...base, gold: 200, boat: boat(true, false) })).toBe('dock');
    expect(STEPS.find((s) => s.id === 'dock')!.point!(factsAt({ ...base, inHand: 'dock', blocks: 3, gold: 50, dockGold: 10, boat: boat(true, false) }))).toEqual([{ world: 'pier' }]);
    expect(said({ ...base, boat: boat(true, true), seen: new Set() })).toBe('set-sail');
    expect(firstThing(STEPS, factsAt({ ...base, boat: boat(true, true), seen: new Set() }))).toMatch(/Set sail|setsail\.note/);
    // Sailed out some way (or something found): the shipyard is next.
    expect(said({ ...base, boat: boat(true, true), seen: new Set(['sailed'] as const), yard: { part: 'slip', short: 0 } })).toBe('yard-part');
  });

  test('(Sea 24) the first shipyard: four Docks, their squares on the water; Blocks short, where to buy them', () => {
    const base = { chapter: 3, inHand: null, stall: stall(1, 1), orchards: 1, boat: boat(true, true), seen: new Set(['sailed'] as const) };
    expect(said({ ...base, yard: { part: 'slip', short: 0 } })).toBe('yard-part');
    const step = STEPS.find((s) => s.id === 'yard-part')!;
    expect(step.point!(factsAt({ ...base, yard: { part: 'slip', short: 0 } }))).toEqual([{ world: 'part' }]);
    expect((step.look as (f: Facts) => { ui: string } | null)(factsAt({ ...base, yard: { part: 'slip', short: 0 } }))!.ui).toMatch(/data-item="dock"/);
    expect(step.text(factsAt({ ...base, yard: { part: 'slip', short: 0 } }))).toBe('yard.slip');
    expect(step.point!(factsAt({ ...base, inHand: 'dock', yard: { part: 'slip', short: 2 } }))[0]).toEqual({ ui: '[data-ui="buy-blocks-1"]' });
    expect(step.text(factsAt({ ...base, inHand: 'dock', yard: { part: 'slip', short: 2 } }))).toMatch(/blocks/);
  });

  test('a yard: build a ship; a ship: take the helm; then grow the yard; then out to the nearest thing in the mist', () => {
    const base = { chapter: 3, inHand: null, stall: stall(1, 1), orchards: 1, boat: boat(true, true), seen: new Set(['sailed'] as const) };
    expect(said({ ...base, yards: 1, ships: 0, yard: { part: 'shed', short: 0 } })).toBe('yard-ship');
    expect(said({ ...base, yards: 1, ships: 1, yard: { part: 'shed', short: 0 } })).toBe('fleet-helm');
    const helmed = { ...base, yards: 1, ships: 1, sailTo: 'wreck' as const, seen: new Set(['sailed', 'helm'] as const) };
    // (Sea 24) "Grow your shipyard": the small house behind its slip, its squares on the ground, the House pointed at.
    expect(said({ ...helmed, yard: { part: 'shed', short: 0 } })).toBe('yard-grow');
    const grow = STEPS.find((s) => s.id === 'yard-grow')!;
    expect(grow.text(factsAt({ ...helmed, yard: { part: 'shed', short: 0 } }))).toBe('yard.grow-shed');
    expect(grow.point!(factsAt({ ...helmed, yard: { part: 'shed', short: 0 } }))).toEqual([{ world: 'part' }]);
    expect((grow.look as (f: Facts) => { ui: string } | null)(factsAt({ ...helmed, yard: { part: 'shed', short: 0 } }))!.ui).toMatch(/data-item="house"/);
    expect(grow.point!(factsAt({ ...helmed, inHand: 'house', yard: { part: 'shed', short: 3 } }))[0]).toEqual({ ui: '[data-ui="buy-blocks-1"]' });
    // Grown (its next part the long slip, or none): out to sea.
    expect(grow.done!(factsAt({ ...helmed, yard: { part: 'long', short: 0 } }))).toBe(true);
    expect(said({ ...helmed, yard: { part: 'long', short: 0 } })).toBe('sail-out');
    expect(said({ ...helmed, yard: { part: null, short: 0 } })).toBe('sail-out');
  });

  test('at a helm nothing is said and nothing moves on', () => {
    expect(outOfSight({ map: false, hud: false, helm: true })).toBe(true);
    const p = fresh();
    const r = advance(STEPS, factsAt({ chapter: 3, atHelm: true, boat: boat(true, true), yards: 1, ships: 1 }), p, 120, { paused: true });
    expect(r.step).toBeNull();
    expect(p.showing).toBeNull();
    expect(p.taught.has('fleet-helm')).toBe(false);
  });
});
