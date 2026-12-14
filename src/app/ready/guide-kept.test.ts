// (Platform 08.) The guide's memory through a prepared scene's door. The shell hands the guide the boot's own
// state (src/app/main.ts `guideSource`: `kept: boot.state`), so what a scene writes in `state.guide` is what
// the guide opens on, and a scene that writes none opens as an empire saved before the guide does: every
// earlier chapter taught, its own chapter's card first. Opened as the address opens them (`readyBoot`).
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { keptOf, progressFrom, STEPS, taughtBefore } from '@/ui/lights/guide/steps';
import { readyBoot } from '../lights-ready';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;
const open = (address: string) => readyBoot(new URLSearchParams(address), NOW, []);
/** The record's state as a save is read back: through JSON. */
const read = (state: Record<string, unknown>): Record<string, unknown> => JSON.parse(JSON.stringify(state)) as Record<string, unknown>;

describe('a prepared scene and the guide', () => {
  test('a scene that sets the guide’s step opens on it: nothing of it is dropped at the door', () => {
    const boot = open('empire=new&ready=chapter-at-helm');
    expect(boot.fresh).toBe(false);
    const state = read(boot.state);
    const chapter = (state.empire as { chapter: number }).chapter;
    expect(chapter).toBe(3);
    // What the scene wrote, whole: every step before chapter 4, the tips not hidden.
    expect(state.guide).toEqual(keptOf({ taught: new Set(taughtBefore(STEPS, 4)), showing: null, shownFor: 0 }, false));
    const kept = progressFrom(state.guide, boot.fresh, chapter);
    expect(kept.had).toBe(true);
    expect(kept.off).toBe(false);
    // Chapter 3's own steps count as taught (a scene without a memory would say them again), chapter 4's card does not.
    for (const s of STEPS.filter((x) => x.chapter === 3)) expect(kept.progress.taught.has(s.id)).toBe(true);
    expect(kept.progress.taught.has('chapter-4')).toBe(false);
  });

  test('a scene that sets none opens on its chapter’s first step, the earlier chapters taught', () => {
    const boot = open('empire=new&ready=away');
    const state = read(boot.state);
    expect(state.guide).toBeUndefined();
    const chapter = (state.empire as { chapter: number }).chapter;
    const kept = progressFrom(state.guide, boot.fresh, chapter);
    expect(kept.had).toBe(false);
    expect([...kept.progress.taught].sort()).toEqual(taughtBefore(STEPS, chapter).sort());
    expect(STEPS.some((s) => s.chapter === chapter && !kept.progress.taught.has(s.id))).toBe(true);
  });

  test('the jobs’ own bag comes through the door too', () => {
    expect(typeof read(open('empire=new&ready=town').state).jobs).toBe('object');
  });
});
