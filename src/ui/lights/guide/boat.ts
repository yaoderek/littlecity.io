// (Sea 16) The first boat, step by step: a pier, the mend, the lamp oil, the helm. The guide's four steps for
// them, read from the rules' own list alone (`Empire.boatSteps()`, src/empire/lights/sea/steps.ts: each step
// done or not, its gold, what stops it now and how much gold is short): no second copy of the rules' stops.
// One is asked at a time, the first not done. Their lines: ./boatsteps.lines.ts. The logbook lists all four
// with `boatLog`. Owner: Sea (the guide's file by the order's word; the Home owner's logbook reads it).

import type { BoatStep, BoatStepName } from '@/empire/lights/sea/steps';
import { bringingIn } from '@/life/lights/sea/brought-in';
import lines from './boatsteps.lines';
import type { Facts, Step, Target } from './steps';

/** The guide's step for each of the rules' four, in order. */
export const BOAT_STEP_IDS: Readonly<Record<BoatStepName, string>> = { pier: 'boat-pier', mend: 'boat-mend', oil: 'boat-oil', 'cast-off': 'boat-cast-off' };

const list = (f: Facts): readonly BoatStep[] => f.boatSteps ?? [];
/** The one asked now: the first not done; null before chapter 3 and once she has cast off. */
export const boatNow = (f: Facts): BoatStep | null => list(f).find((s) => !s.done) ?? null;
const asked = (f: Facts, step: BoatStepName): BoatStep | null => {
  const s = boatNow(f);
  return s && s.step === step ? s : null;
};
/** Done by the rules' word: its own entry done, or (from chapter 3) the list empty: she has cast off. */
const done = (f: Facts, step: BoatStepName): boolean => f.chapter >= 3 && f.boatSteps !== undefined && (f.boatSteps.length === 0 || f.boatSteps.find((s) => s.step === step)?.done === true);

/** A step's short name, for the logbook. */
export function boatStepName(step: BoatStepName): string {
  return lines.line(`boatsteps.name-${step}`);
}

/** The four as the logbook lists them: its name, done or not, and which is asked now. */
export function boatLog(f: Facts): { id: string; step: BoatStepName; name: string; done: boolean; now: boolean }[] {
  const now = boatNow(f);
  return list(f).map((s) => ({ id: BOAT_STEP_IDS[s.step], step: s.step, name: boatStepName(s.step), done: s.done, now: s === now }));
}

/** What the note says for the step asked now. */
export function boatLine(s: BoatStep): string {
  const short = Math.ceil(s.short);
  switch (s.step) {
    case 'pier':
      return lines.line('boatsteps.pier');
    case 'mend':
      // (Sea 16b) "She lies at your pier" only once she does: while she is brought in to it, that.
      if (s.stop === 'gold') return lines.line('boatsteps.mend-short', { gold: s.gold, short });
      return bringingIn() ? lines.line('boatsteps.towing') : lines.line('boatsteps.mend', { gold: s.gold });
    case 'oil':
      return s.stop === 'gold' ? lines.line('boatsteps.oil-short', { short }) : lines.line('boatsteps.oil');
    case 'cast-off':
      return lines.line('boatsteps.helm');
  }
}

const GOLD: Target = { ui: '[data-ui="gold-open"]' };

/**
 * The guide's four steps. `quiet`: nothing of the boat is asked yet (the hush after the Flag's moment).
 * `dock`: the tray's Dock, ringed while the pier is asked. An old save that has taken the helm before (its
 * `helm` taught) is not asked to again.
 */
export function boatGuide(quiet: (f: Facts) => boolean, dock: Target): Step[] {
  const step = (name: BoatStepName, more: Pick<Step, 'point'> & Partial<Step>): Step => ({
    id: BOAT_STEP_IDS[name],
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => asked(f, name) !== null && !quiet(f) && !f.atHelm,
    done: (f) => done(f, name),
    text: (f) => {
      const s = asked(f, name);
      return s ? boatLine(s) : '';
    },
    ...more,
  });
  return [
    // (Asked again if her pier is taken up before the mend: never taught for good, so it has no `done`.)
    { ...step('pier', { again: true, point: () => [{ world: 'pier' }, dock], look: dock as { ui: string } }), when: (f) => asked(f, 'pier') !== null && f.chapter === 3 && !quiet(f) && !f.atHelm, done: undefined },
    { ...step('mend', { point: (f) => (asked(f, 'mend')?.stop === 'gold' ? [GOLD] : [{ over: '[data-ui="sea-repair"]' }]) }), when: (f) => asked(f, 'mend') !== null && f.chapter === 3 && !quiet(f) && !f.atHelm },
    step('oil', { point: (f) => (asked(f, 'oil')?.stop === 'gold' ? [GOLD] : [{ over: '[data-ui="sea-kit-oil"]' }]) }),
    {
      // (Sea 27) At her: she glows under the pointer and a click takes her helm (no wheel over her any more).
      ...step('cast-off', { point: () => [{ world: 'boat' }] }),
      when: (f) => asked(f, 'cast-off') !== null && f.chapter === 3 && !f.atHelm && !f.taught.has('helm') && !f.seen.has('helm') && !f.seen.has('relit'),
      done: (f) => done(f, 'cast-off') || f.seen.has('helm'),
    },
  ];
}
