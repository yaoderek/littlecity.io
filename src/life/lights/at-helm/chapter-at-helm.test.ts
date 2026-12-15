// `ready=chapter-at-helm` (./chapter-at-helm.scene.ts) opens as the shell opens it (src/app/lights-ready.ts
// `readyScene`), seed 7: off the dead beacon with the helm taken, the guide past chapter 3; relit there, chapter
// 4 turns at the helm and nothing is said there. (Slice 01b: no chapter card is said after either.)

import { describe, expect, it } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { FIND_REACH } from '@/world/big/finds';
import { advance, factsAt, outOfSight, progressFrom, STEPS, type Facts, type Progress } from '@/ui/lights/guide/steps';
import scene from './chapter-at-helm.scene';

const NOW = 1_700_000_000_000;

/** One turn of the guide (0.2 s) as its frame takes it, at a helm or not. */
const turn = (p: Progress, f: Partial<Facts>, helm: boolean): string | null =>
  advance(STEPS, factsAt({ ...f, taught: p.taught, atHelm: helm }), p, 0.2, { paused: outOfSight({ map: false, hud: helm, helm }) }).step?.id ?? null;

describe('ready=chapter-at-helm', () => {
  it('opens off the dead beacon, Relight offered and paid for, the helm taken, the guide past chapter 3', () => {
    const r = readyScene(scene.from, 7, NOW, [], scene);
    const state = r.boot.state;
    const lying = state.voyage as { x: number; z: number };
    const beacon = r.boot.plan.finds.find((f) => f.id === 'beacon')!;
    expect(lying).toBeTruthy();
    expect(Math.hypot(lying.x - (beacon.x + 0.5), lying.z - (beacon.z + 0.5))).toBeLessThanOrEqual(FIND_REACH);
    expect(r.look).toMatchObject({ on: 'boat' });
    // (The shell makes the Empire from the record's saved state, through JSON as a save is read.)
    const e = createEmpire(7, JSON.parse(JSON.stringify(state.empire)), NOW);
    expect(e.chapter).toBe(3);
    expect(e.boat.repaired).toBe(true);
    expect(e.gold).toBeGreaterThanOrEqual(e.beaconPrice);
    const kept = progressFrom(JSON.parse(JSON.stringify(state.guide)), false, e.chapter);
    expect(kept.had).toBe(true);
    expect(kept.progress.taught.has('beacon')).toBe(true);
    expect(kept.progress.taught.has('chapter-4')).toBe(false);
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });

  it('relit at the helm, chapter 4 turns; nothing is said until she is left, and no chapter card then (Slice 01b)', () => {
    const r = readyScene(scene.from, 7, NOW, [], scene);
    const { plan } = r.boot;
    const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
    // (As the shell tells the rules of the world.)
    e.setFire(plan.landing.fire.x, plan.landing.fire.z);
    e.setFinds(plan.finds);
    e.setLighthouses(plan.lighthouses ?? []);
    const p = progressFrom(JSON.parse(JSON.stringify(r.boot.state.guide)), false, e.chapter).progress;
    const facts = (): Partial<Facts> => ({ chapter: e.chapter, goalDone: e.goal.done, gold: e.gold, night: 1, boat: { repaired: true, cost: 20 }, beaconPrice: e.beaconPrice });
    for (let i = 0; i < 25; i++) expect(turn(p, facts(), true)).toBeNull();
    expect(e.relight('beacon')).not.toBeNull();
    expect(e.chapter).toBe(4);
    for (let i = 0; i < 300; i++) expect(turn(p, facts(), true)).toBeNull();
    expect(turn(p, facts(), false)).not.toBe('chapter-4');
  });
});
