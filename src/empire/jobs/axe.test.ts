import { describe, expect, it } from 'vitest';
import { AXE, createAxe, cutAt, fellQuality, stepAxe, treeTilt, type Axe, type AxeEvent } from './axe';
import { felledOf, REGROW, treeState } from './felled';
import { standInEmpire } from './standin';
import type { JobInput } from './types';

const DT = 1 / 60;
const idle: JobInput = { held: false, pressed: false, released: false, dx: 0, dy: 0, moveX: 0, moveY: 0 };

function run(a: Axe, seconds: number, input: Partial<JobInput> = {}): AxeEvent[] {
  const all: AxeEvent[] = [];
  for (let t = 0; t < seconds - 1e-9; t += DT) all.push(...stepAxe(a, { ...idle, ...input }, DT));
  return all;
}
/** A press now, then `after` seconds of nothing (or until the tree stops taking cuts). */
function swing(a: Axe, after: number): AxeEvent[] {
  const ev = stepAxe(a, { ...idle, pressed: true, held: true }, DT);
  for (let t = 0; t < after - 1e-9 && a.phase === 'chop'; t += DT) ev.push(...stepAxe(a, idle, DT));
  return ev;
}
/** Presses a beat and `off` seconds apart, so each bite after the first lands `off` from the beat. */
function chopOnBeat(a: Axe, off: number, cuts: number): AxeEvent[] {
  const ev: AxeEvent[] = [];
  for (let i = 0; i < cuts && a.phase === 'chop'; i++) ev.push(...swing(a, AXE.back + off - DT));
  return ev;
}
const cutsOf = (ev: AxeEvent[]): string[] => ev.flatMap((e) => (e.type === 'cut' ? [e.cut] : []));

describe('the beat', () => {
  it('a bite as the tree sways back is deep, near it fair, off it a glance', () => {
    expect(cutAt(AXE.back)).toBe('deep');
    expect(cutAt(AXE.back - AXE.deep + 0.01)).toBe('deep');
    expect(cutAt(AXE.back + AXE.deep + 0.05)).toBe('fair');
    expect(cutAt(AXE.back - AXE.fair - 0.05)).toBe('glance');
    expect(cutAt(0.4)).toBe('glance');
  });
  it('the first bite, and one after the tree has settled, start the rhythm and are fair', () => {
    expect(cutAt(Infinity)).toBe('fair');
    expect(cutAt(AXE.back + AXE.settle + 0.1)).toBe('fair');
  });
  it('the bite comes a moment after the press, and creak and back follow it on the beat', () => {
    const a = createAxe();
    const ev = swing(a, AXE.back + 0.2);
    const types = ev.map((e) => e.type);
    expect(types).toEqual(['swing', 'cut', 'creak', 'back']);
  });
  it('the axe cannot be swung again before it is back over the shoulder', () => {
    const a = createAxe();
    swing(a, 0.2);
    const again = stepAxe(a, { ...idle, pressed: true }, DT);
    expect(again.some((e) => e.type === 'swing')).toBe(false);
    run(a, AXE.recover);
    expect(stepAxe(a, { ...idle, pressed: true }, DT).some((e) => e.type === 'swing')).toBe(true);
  });
  it('the tree sways away a beat after a bite and is back upright on the beat', () => {
    const a = createAxe();
    swing(a, AXE.impact);
    expect(a.cuts.length).toBe(1);
    expect(treeTilt(a).sway).toBe(0);
    run(a, (AXE.creak + AXE.back) / 2 - a.sinceCut);
    expect(treeTilt(a).sway).toBeGreaterThan(0.005);
    run(a, AXE.back - a.sinceCut);
    expect(Math.abs(treeTilt(a).sway)).toBeLessThan(0.002);
  });
});

describe('the count of cuts', () => {
  it('on the beat, five deep cuts fell it (the first fair)', () => {
    const a = createAxe();
    const ev = chopOnBeat(a, 0, 20);
    const cuts = cutsOf(ev);
    expect(cuts[0]).toBe('fair');
    expect(cuts.slice(1).every((c) => c === 'deep')).toBe(true);
    // fair (0.5) + 5 deep reach 5: six bites
    expect(cuts.length).toBe(6);
    expect(a.phase).toBe('groan');
  });
  it('off the beat it takes many more', () => {
    const a = createAxe();
    const cuts = cutsOf(chopOnBeat(a, -0.5, 60));
    expect(cuts.slice(1).every((c) => c === 'glance')).toBe(true);
    expect(cuts.length).toBeGreaterThan(20);
  });
  it('a clean fell is worth more than a ragged one', () => {
    const clean = createAxe();
    chopOnBeat(clean, 0, 20);
    run(clean, AXE.groan + 0.1);
    run(clean, 0.3, { moveX: 1 });
    run(clean, AXE.lean + AXE.fall);
    const ragged = createAxe();
    chopOnBeat(ragged, 0.2, 40);
    run(ragged, AXE.groan + 0.1);
    run(ragged, 0.3, { moveX: -1 });
    run(ragged, AXE.lean + AXE.fall);
    expect(clean.phase).toBe('down');
    expect(ragged.phase).toBe('down');
    expect(fellQuality(clean)).toBeGreaterThan(0.9);
    expect(fellQuality(ragged)).toBeLessThan(fellQuality(clean) - 0.2);
  });
});

describe('the lean and the step aside', () => {
  const felledReady = (): Axe => {
    const a = createAxe();
    chopOnBeat(a, 0, 20);
    return a;
  };
  it('groans, then leans; a press to the side steps out of the way', () => {
    const a = felledReady();
    expect(a.phase).toBe('groan');
    // Pressing aside while it only groans does nothing yet.
    run(a, AXE.groan / 2, { moveX: 1 });
    expect(a.stepped).toBe(0);
    const ev = run(a, AXE.groan / 2 + 0.05);
    expect(ev.some((e) => e.type === 'lean')).toBe(true);
    const step = run(a, 0.1, { moveX: -0.9 });
    expect(step).toContainEqual({ type: 'stepped', side: -1 });
    const fall = run(a, AXE.lean + AXE.fall);
    expect(fall).toContainEqual({ type: 'crash', stood: false });
    expect(a.phase).toBe('down');
  });
  it('a small nudge of the stick is not a step', () => {
    const a = felledReady();
    run(a, AXE.groan + 0.05);
    run(a, 0.3, { moveX: 0.3 });
    expect(a.stepped).toBe(0);
  });
  it('standing where it falls still fells it, for less', () => {
    const a = felledReady();
    const ev = run(a, AXE.groan + AXE.lean + AXE.fall + 0.1);
    expect(ev).toContainEqual({ type: 'crash', stood: true });
    const q = fellQuality(a);
    const b = felledReady();
    run(b, AXE.groan + 0.05);
    run(b, AXE.lean + AXE.fall + 0.1, { moveX: 1 });
    expect(q).toBeCloseTo(fellQuality(b) * AXE.stood, 5);
  });
  it('the crown leans further as it falls, quicker at the end', () => {
    const a = felledReady();
    run(a, AXE.groan + AXE.lean + 0.02);
    expect(a.phase).toBe('fall');
    const k1 = treeTilt(a).fall;
    run(a, AXE.fall / 2);
    const k2 = treeTilt(a).fall;
    run(a, AXE.fall / 2 - 0.05);
    const k3 = treeTilt(a).fall;
    expect(k2).toBeGreaterThan(k1);
    expect(k3 - k2).toBeGreaterThan(k2 - k1);
  });
  it('the whole fell on the beat takes well under a minute', () => {
    const a = felledReady();
    run(a, AXE.groan + AXE.lean + AXE.fall + 0.1, { moveX: 1 });
    expect(a.phase).toBe('down');
    expect(6 * AXE.back + AXE.groan + AXE.lean + AXE.fall).toBeLessThan(15);
  });
});

describe('the stump and the sapling', () => {
  it('a stump, then a sapling growing over minutes, then the tree again', () => {
    expect(treeState(0, 1000)).toEqual({ phase: 'stump' });
    const early = treeState(0, REGROW.stump + 1000);
    const late = treeState(0, REGROW.stump + REGROW.grow * 0.8);
    expect(early.phase).toBe('sapling');
    expect(late.phase).toBe('sapling');
    if (early.phase === 'sapling' && late.phase === 'sapling') {
      expect(early.size).toBeGreaterThanOrEqual(REGROW.least);
      expect(late.size).toBeGreaterThan(early.size);
      expect(late.size).toBeLessThan(1);
    }
    expect(treeState(0, REGROW.stump + REGROW.grow)).toEqual({ phase: 'grown' });
    expect(REGROW.stump + REGROW.grow).toBeGreaterThanOrEqual(3 * 60_000);
  });
  it('is kept in the empire\'s place by cell, read back on load, and dropped once grown', () => {
    const store: Record<string, unknown> = {};
    const f = felledOf(store);
    f.fell(1234, 5000);
    expect(f.at(1234)).toBe(5000);
    // Saved as plain data and read back.
    const again = felledOf(JSON.parse(JSON.stringify(store)) as Record<string, unknown>);
    expect(again.at(1234)).toBe(5000);
    expect(again.cells()).toEqual([1234]);
    expect(again.sweep(5000 + REGROW.stump)).toEqual([]);
    expect(again.sweep(5000 + REGROW.stump + REGROW.grow)).toEqual([1234]);
    expect(again.at(1234)).toBeNull();
  });
  it('a hand-edited record is read without throwing', () => {
    const f = felledOf({ felled: { '12': 'x', nope: 4, '7': 9 } });
    expect(f.cells()).toEqual([7]);
    expect(felledOf({ felled: 'junk' }).cells()).toEqual([]);
  });
});

describe('the pay', () => {
  it('felling asks the empire for blocks by the fell\'s quality, and shows what came back', () => {
    const e = standInEmpire();
    const good = e.jobPaid('felling', 1, 99);
    const poor = e.jobPaid('felling', 0.2, 99);
    expect(good.blocks).toBeGreaterThan(poor.blocks);
    expect(good.gold).toBe(0);
    expect(e.blocks).toBe(good.blocks + poor.blocks);
  });
});
