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
const stall = (built: number, earning: number) => ({ price: 60, blocks: 2, held: 0, built, earning });
const boat = (repaired: boolean, pier: boolean) => ({ repaired, cost: 150, pier, oil: repaired });

describe('the first half hour, one step at a time', () => {
  test('a roof, then the stall, then something for it to sell', () => {
    expect(said({ chapter: 1, inHand: 'house' })).toBe('roof');
    expect(said({ chapter: 2, goalDone: 0, inHand: null, stall: stall(0, 0) })).toBe('stall');
    expect(said({ chapter: 2, inHand: null, stall: stall(1, 0) })).toBe('stall-empty');
    expect(STEPS.find((s) => s.id === 'stall-empty')!.point!(factsAt({ inHand: 'tree', plot: 'orchard' }))).toEqual([{ world: 'plot' }]);
  });

  test('the boat: mended at the wreck (short of gold, how much), then her dock, then a click on it', () => {
    const base = { chapter: 3, inHand: null, stall: stall(1, 1), orchards: 1 };
    expect(said({ ...base, gold: 40, boat: boat(false, false) })).toBe('boat-mend');
    expect(firstThing(STEPS, factsAt({ ...base, gold: 40, boat: boat(false, false) }))).toMatch(/mend-short/);
    expect(said({ ...base, gold: 200, boat: boat(true, false) })).toBe('dock');
    expect(STEPS.find((s) => s.id === 'dock')!.point!(factsAt({ ...base, inHand: 'dock', blocks: 3, gold: 50, dockGold: 10, boat: boat(true, false) }))).toEqual([{ world: 'pier' }]);
    expect(said({ ...base, boat: boat(true, true) })).toBe('dock-click');
  });

  test('the shipyard part by part, its squares on the ground; Blocks short, where to buy them', () => {
    const base = { chapter: 3, inHand: null, stall: stall(1, 1), orchards: 1, boat: boat(true, true), seen: new Set(['dock'] as const) };
    expect(said({ ...base, yard: { part: 'slip', short: 0 } })).toBe('yard-part');
    const step = STEPS.find((s) => s.id === 'yard-part')!;
    expect(step.point!(factsAt({ ...base, yard: { part: 'slip', short: 0 } }))).toEqual([{ world: 'part' }]);
    expect((step.look as (f: Facts) => { ui: string } | null)(factsAt({ ...base, yard: { part: 'slip', short: 0 } }))!.ui).toMatch(/data-item="dock"/);
    expect(step.point!(factsAt({ ...base, inHand: 'dock', gold: 500, dockGold: 10, yard: { part: 'quay', short: 0 } }))).toEqual([{ world: 'part' }]);
    expect(step.point!(factsAt({ ...base, inHand: 'house', yard: { part: 'loft', short: 5 } }))[0]).toEqual({ ui: '[data-ui="buy-blocks-1"]' });
    expect(step.text(factsAt({ ...base, inHand: 'house', yard: { part: 'loft', short: 5 } }))).toMatch(/blocks/);
    expect(step.text(factsAt({ ...base, yard: { part: 'shed', short: 0 } }))).toMatch(/shed/);
  });

  test('a yard: build a ship; a ship: take the helm; then out to the nearest thing in the mist', () => {
    const base = { chapter: 3, inHand: null, stall: stall(1, 1), orchards: 1, boat: boat(true, true), seen: new Set(['dock'] as const) };
    expect(said({ ...base, yards: 1, ships: 0 })).toBe('yard-ship');
    expect(said({ ...base, yards: 1, ships: 1 })).toBe('fleet-helm');
    expect(said({ ...base, yards: 1, ships: 1, sailTo: 'wreck', seen: new Set(['dock', 'helm'] as const) })).toBe('sail-out');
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
