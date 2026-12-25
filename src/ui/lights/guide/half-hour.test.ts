// (Slice 04) The first half hour as the guide says it: one plain thing at a time, from the roof to the open sea.
import { describe, expect, test } from 'vitest';
import { advance, factsAt, firstStep, firstThing, outOfSight, STEPS, type Facts, type Progress } from './steps';
import { todoRows } from './todo';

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
    // (Slice 04f) Told plainly: the trees go one square apart on the pale squares, six of them; the Tree before the tab.
    const orchard = STEPS.find((s) => s.id === 'stall-empty')!;
    expect(orchard.text(factsAt({ ...base, chapter: 2, stall: stall(1, 0) }))).toMatch(/orchard\.how|one square apart/);
    expect(orchard.text(factsAt({ ...base, chapter: 2, stall: stall(1, 0), inHand: 'tree', plot: 'orchard' }))).toMatch(/orchard\.plant|one square apart/);
    expect((orchard.look as (f: Facts) => { ui: string } | null)(factsAt({ ...base, chapter: 2 }))!.ui).toMatch(/^\.lc-item\[data-item="tree"\], /);
  });

  test('(Home 32) once the orchard sells: the mend and nothing else; home from her first sail, the Almanac, then a tree', () => {
    const base = { chapter: 3, inHand: null, stall: stall(1, 1), orchards: 1, boat: boat(false, false), gold: 40 };
    expect(said(base)).toBe('boat-mend');
    const home = { ...base, blocks: 2, boat: boat(true, false), sailTo: 'wreck' as const, seen: new Set(['sailed', 'brought'] as const) };
    expect(said(home)).toBe('more');
    expect(STEPS.find((s) => s.id === 'more')!.text(factsAt(home))).toMatch(/start\.more|Almanac shows/);
    expect(STEPS.find((s) => s.id === 'more')!.point!(factsAt(home))).toEqual([{ ui: '[data-ui="almanac-open"]' }]);
    const read = { ...home, seen: new Set(['sailed', 'brought', 'almanac-more'] as const) };
    expect(said(read)).toBe('fell');
    // (Home 17) A tree under the pointer wears the axe; a left-click chops it down. The hand on the nearest tree.
    expect(STEPS.find((s) => s.id === 'fell')!.text(factsAt(read))).toMatch(/fell\.hint|Hover a tree and click it to chop it down/);
    expect(STEPS.find((s) => s.id === 'fell')!.point!(factsAt(read))).toEqual([{ world: 'tree' }]);
    // Blocks enough for her dock and shipyard: no felling asked.
    expect(said({ ...read, blocks: 7 })).toBe('dock');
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
    // All three stand: the mend's gold is what is left; the first loaves at her stall are told once.
    expect(said({ ...base, ...bread(null) })).toBe('boat-mend');
    expect(said({ ...base, ...bread(null, 0, true) })).toBe('bread-sold');
    // Never over the mend: the gold there, the mend leads.
    expect(said({ ...base, ...bread('mill'), gold: 200 })).toBe('boat-mend');
    // Nor after it: the sea comes first (Home 32).
    expect(said({ ...base, ...bread('mill'), gold: 200, boat: boat(true, false) })).toBe('set-sail');
  });

  test('(Home 32) the boat: mended (short of gold, how much), then the helm at once; something brought home, then dock and shipyard', () => {
    const base = { chapter: 3, inHand: null, stall: stall(1, 1), orchards: 1, blocks: 8, sailTo: 'wreck' as const, seen: new Set(['almanac-more'] as const) };
    expect(said({ ...base, gold: 40, boat: boat(false, false) })).toBe('boat-mend');
    expect(firstThing(STEPS, factsAt({ ...base, gold: 40, boat: boat(false, false) }))).toMatch(/mend-short/);
    // Mended, whatever else could be asked for, in chapter 3 or before it: take the helm, no dock first.
    const mended = { ...base, gold: 200, boat: boat(true, false), yard: { part: 'slip' as const, short: 0 } };
    for (const blocks of [0, 8]) expect(said({ ...mended, blocks })).toBe('set-sail');
    expect(firstThing(STEPS, factsAt(mended))).toMatch(/Set sail|setsail\.note/);
    expect(STEPS.find((s) => s.id === 'set-sail')!.point!(factsAt(mended))).toEqual([{ world: 'boat' }]);
    // Out and home with nothing: the nearest wreck, by name.
    const out = { ...mended, seen: new Set(['almanac-more', 'sailed'] as const) };
    expect(said(out)).toBe('bring-home');
    expect(firstThing(STEPS, factsAt(out))).toMatch(/sail-wreck/);
    // What lies out there not known yet: nothing is asked in its place; nothing out there at all: straight on.
    expect(said({ ...out, sailTo: undefined })).toBeNull();
    expect(said({ ...out, sailTo: null })).toBe('dock');
    // Something brought home: her dock, then the shipyard.
    const home = { ...mended, seen: new Set(['almanac-more', 'sailed', 'brought'] as const) };
    expect(said(home)).toBe('dock');
    expect(STEPS.find((s) => s.id === 'dock')!.point!(factsAt({ ...home, inHand: 'dock' }))).toEqual([{ world: 'pier' }]);
    expect(said({ ...home, boat: boat(true, true) })).toBe('yard-part');
  });

  test('(Slice 04f) her dock built, then taken up: never asked for again; the shipyard, as usual', () => {
    const p = fresh();
    // (The game's facts read the guide's own memory: ./index.ts `taught: progress.taught`.)
    const base = { chapter: 3, inHand: null, stall: stall(1, 1), orchards: 1, blocks: 8, gold: 200, taught: p.taught, sailTo: 'wreck' as const, seen: new Set(['almanac-more', 'sailed', 'brought'] as const) };
    expect(said({ ...base, boat: boat(true, false) }, p)).toBe('dock');
    // Built: the step is done for good.
    said({ ...base, boat: boat(true, true) }, p);
    expect(p.taught.has('dock')).toBe(true);
    // Taken up again (her boat afloat where she lies): no dock asked, no ghost at the old spot; the shipyard still.
    expect(said({ ...base, boat: boat(true, false), yard: { part: 'slip', short: 0 } }, p)).toBe('yard-part');
  });

  test('(Sea 24) the first shipyard: four Docks, their squares on the water; Blocks short, where to buy them', () => {
    const base = { chapter: 3, inHand: null, stall: stall(1, 1), orchards: 1, boat: boat(true, true), seen: new Set(['sailed', 'brought', 'almanac-more', 'felled'] as const) };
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
    expect(said({ ...base, yards: 1, ships: 0, yard: { part: null, short: 0, tier: 1 } })).toBe('yard-ship');
    const ship = STEPS.find((s) => s.id === 'yard-ship')!;
    expect(ship.text(factsAt({ ...base, yards: 1, gold: 149.5 }))).toBe('half.ship-short');
    expect(ship.text(factsAt({ ...base, yards: 1, gold: 150 }))).toBe('half.ship');
    expect(said({ ...base, yards: 1, ships: 1, yard: { part: null, short: 0, tier: 1 } })).toBe('fleet-helm');
    // (Sea 34) Her ship still on the slip: not "Take the helm" yet (it pointed at the first boat); once she is afloat.
    expect(said({ ...base, yards: 1, ships: 1, afloat: 0, yard: { part: null, short: 0, tier: 1 } })).not.toBe('fleet-helm');
    expect(said({ ...base, yards: 1, ships: 1, afloat: 1, yard: { part: null, short: 0, tier: 1 } })).toBe('fleet-helm');
    // (Home 30) Gold short for her, and something that would earn it: that is offered first, what it adds said; with the gold, the ship.
    const oven = { ...base, yards: 1, gold: 60, bakeries: 1, earn: { kind: 'bakery' as const, gain: 0.21, short: 0 } };
    expect(said(oven)).toBe('earn-bakery');
    expect(said({ ...oven, gold: 150 })).toBe('yard-ship');
    expect(said({ ...oven, bakeries: 2 })).toBe('yard-ship');
    const helmed = { ...base, yards: 1, ships: 1, sailTo: 'wreck' as const, seen: new Set(['sailed', 'helm', 'ship-helm'] as const) };
    // (Home 30) The first boat's helm is not the new ship's: hers is still asked for, before the yard.
    expect(said({ ...helmed, seen: new Set(['sailed', 'helm'] as const), yard: { part: null, short: 0, tier: 1 } })).toBe('fleet-helm');
    expect(said({ ...helmed, yard: { part: null, short: 0 } })).toBe('sail-out');
  });

  test('once a yard stands no other is asked for; only a Dock gone from its slip is', () => {
    const base = { chapter: 3, inHand: null, boat: boat(true, true), sailTo: 'wreck' as const, seen: new Set(['sailed', 'helm', 'ship-helm'] as const) };
    expect(said({ ...base, yards: 1, ships: 1, yard: { part: null, short: 0, tier: 1 } })).toBe('sail-out');
    expect(said({ ...base, yards: 1, ships: 0, yard: { part: 'slip', short: 0, tier: 0 } })).toBe('yard-next');
    // Taken up: said once.
    expect(said({ ...base, yards: 0, yardGone: true, taught: new Set(['yard-part']), yard: { part: 'slip', short: 0 } })).toBe('yard-gone');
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
