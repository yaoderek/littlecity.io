// (Sea 16) The first boat's four steps in the guide: one asked at a time, each from the rules' own list.
import { describe, expect, test } from 'vitest';
import { boatSteps, type BoatFacts } from '@/empire/lights/sea/steps';
import { addLines } from '@/i18n';
import { setBringingIn } from '@/life/lights/sea/brought-in';
import { BOAT_STEP_IDS, boatLine, boatLog, boatNow } from './boat';
import boatsteps from './boatsteps.lines';
import { advance, factsAt, firstThing, STEPS, taughtBefore, type Facts, type Progress } from './steps';

addLines(boatsteps.byLang);

const RULES: BoatFacts = { chapter: 3, gold: 250, repaired: false, pier: false, oil: false, sailed: false, mendGold: 150, oilGold: 60 };
const at = (over: Partial<BoatFacts> = {}, more: Partial<Facts> = {}): Facts => {
  const r = { ...RULES, ...over };
  return factsAt({ chapter: r.chapter, gold: r.gold, boat: { repaired: r.repaired, cost: r.mendGold, oil: r.oil, pier: r.pier }, boatSteps: boatSteps(r), taught: new Set([...taughtBefore(STEPS, 3), 'chapter-3']), ...more });
};
const said = (f: Facts): string | null => {
  const p: Progress = { taught: new Set(f.taught), showing: null, shownFor: 0 };
  return advance(STEPS, f, p, 1).step?.id ?? null;
};
const step = (id: string) => STEPS.find((s) => s.id === id)!;

describe('the first boat, step by step (Sea 16)', () => {
  test('one step is asked at a time: a pier, the mend, the lamp oil, the helm, then nothing of the boat', () => {
    expect(said(at())).toBe('boat-pier');
    expect(said(at({ pier: true }))).toBe('boat-mend');
    expect(said(at({ pier: true, repaired: true }))).toBe('boat-oil');
    expect(said(at({ pier: true, repaired: true, oil: true }))).toBe('boat-cast-off');
    const off = at({ pier: true, repaired: true, oil: true, sailed: true });
    expect(off.boatSteps).toEqual([]);
    for (const id of Object.values(BOAT_STEP_IDS)) expect(step(id).when(off), id).toBe(false);
  });

  test("the steps are read from the rules' list alone: the boat's own facts, said otherwise, change nothing", () => {
    // The facts' boat says unmended, no pier, no oil; the rules' list says the mend is done: the oil is asked.
    const list = boatSteps({ ...RULES, pier: true, repaired: true });
    const f = factsAt({ chapter: 3, gold: 250, boat: { repaired: false, cost: 150, oil: false, pier: false }, boatSteps: list, taught: new Set([...taughtBefore(STEPS, 3), 'chapter-3']) });
    expect(said(f)).toBe('boat-oil');
    // And the other way round: the boat's facts say all done, the list says a pier is wanted.
    const g = factsAt({ chapter: 3, gold: 250, boat: { repaired: true, cost: 150, oil: true, pier: true }, boatSteps: boatSteps(RULES), taught: new Set([...taughtBefore(STEPS, 3), 'chapter-3']) });
    expect(said(g)).toBe('boat-pier');
  });

  test('the pier: the note names three Docks out from the shore, the squares in the water are marked and Dock is ringed; the mend is not pointed at', () => {
    const f = at();
    expect(step('boat-pier').text(f)).toBe('Your boat needs a pier: three Docks in a row, out from the shore.');
    expect(step('boat-pier').point?.(f)).toEqual([{ world: 'pier' }, { ui: '.lc-item[data-item="dock"]' }]);
    expect(step('boat-pier').look).toEqual({ ui: '.lc-item[data-item="dock"]' });
    expect(step('boat-mend').when(f)).toBe(false);
    // Her pier taken up again before the mend: asked again, though it was done once.
    const p: Progress = { taught: new Set(f.taught), showing: null, shownFor: 0 };
    expect(advance(STEPS, f, p, 1).step?.id).toBe('boat-pier');
    for (let i = 0; i < 10; i++) advance(STEPS, at({ pier: true }), p, 1);
    expect(p.taught.has('boat-pier')).toBe(false);
    for (let i = 0; i < 4; i++) advance(STEPS, f, p, 1);
    expect(p.showing).toBe('boat-pier');
  });

  test('the mend: its price in the note; short of gold the note says how much to earn and points at the gold', () => {
    const f = at({ pier: true });
    expect(step('boat-mend').text(f)).toBe('She lies at your pier. Tap the hammer to mend her for 150 gold.');
    expect(step('boat-mend').point?.(f)).toEqual([{ over: '[data-ui="sea-repair"]' }]);
    const short = at({ pier: true, gold: 90 });
    expect(step('boat-mend').text(short)).toBe('Mending her costs 150 gold. Earn 60 more: the town brings it in.');
    expect(step('boat-mend').point?.(short)).toEqual([{ ui: '[data-ui="gold-open"]' }]);
  });

  test('(Sea 16b) while she is brought in to her pier the note says so, never that she lies there yet', () => {
    const f = at({ pier: true });
    setBringingIn(true);
    try {
      expect(step('boat-mend').text(f)).toBe('She is being brought in to your pier.');
      expect(step('boat-mend').text(f)).not.toContain('lies at your pier');
    } finally {
      setBringingIn(false);
    }
    expect(step('boat-mend').text(f)).toBe('She lies at your pier. Tap the hammer to mend her for 150 gold.');
  });

  test('the lamp oil: she cannot leave the light without it; its crate is the one thing pointed at', () => {
    const f = at({ pier: true, repaired: true, gold: 100 });
    expect(step('boat-oil').text(f)).toBe('She cannot leave the light without lamp oil. Tap its crate on the pier.');
    expect(step('boat-oil').point?.(f)).toEqual([{ over: '[data-ui="sea-kit-oil"]' }]);
    expect(step('boat-oil').text(at({ pier: true, repaired: true, gold: 10 }))).toContain('Earn 50 more gold');
  });

  test('the helm: the wheel is pointed at; taken once, no boat step is asked again', () => {
    const f = at({ pier: true, repaired: true, oil: true });
    expect(step('boat-cast-off').text(f)).toBe('She is ready. Tap the wheel over her to take the helm.');
    expect(step('boat-cast-off').point?.(f)).toEqual([{ over: '[data-ui="sea-helm"]' }]);
    expect(step('boat-cast-off').when({ ...f, atHelm: true })).toBe(false);
    expect(step('boat-cast-off').done?.(at({ pier: true, repaired: true, oil: true, sailed: true }))).toBe(true);
  });

  test('old saves: a boat mended before there were steps is asked for no pier and no mend; one that has taken the helm is asked nothing', () => {
    // Mended with no pier of hers, the oil aboard, the helm taught (the old step's name): nothing of the boat.
    const old = at({ repaired: true, oil: true, pier: false }, { taught: new Set([...taughtBefore(STEPS, 3), 'chapter-3', 'repair', 'fit-out', 'helm']) });
    for (const id of Object.values(BOAT_STEP_IDS)) expect(step(id).when(old), id).toBe(false);
    expect(said(old)).toBe('beacon');
    // Mended, no pier, no oil yet: the oil alone (as before), never the pier or the mend.
    const noOil = at({ repaired: true, oil: false, pier: false });
    expect(said(noOil)).toBe('boat-oil');
    expect(boatNow(noOil)?.step).toBe('oil');
  });

  test('the goal card shows the one asked now, and the logbook can list all four', () => {
    const f = at({ pier: true, gold: 90 });
    expect(firstThing(STEPS, f)).toContain('Mending her costs 150 gold');
    expect(firstThing(STEPS, at())).toContain('three Docks in a row');
    expect(boatLog(f).map((s) => [s.id, s.name, s.done, s.now])).toEqual([
      ['boat-pier', 'Build her a pier', true, false],
      ['boat-mend', 'Mend the boat', false, true],
      ['boat-oil', 'Buy lamp oil', false, false],
      ['boat-cast-off', 'Take the helm', false, false],
    ]);
    expect(boatLog(at({ chapter: 2 }))).toEqual([]);
    for (const s of boatSteps({ ...RULES, pier: true })) expect(boatLine(s).length).toBeGreaterThan(10);
  });
});
