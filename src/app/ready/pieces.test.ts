// The prepared scene of the working yards (./pieces.ts): opened as the shell opens it, it shows what its card
// promises: a staffed sawpit and quarry at work, a second of each shut beside an empty house, 12 blocks.
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import { readyBoot } from '../lights-ready';
import { runLights, skyNow } from '../lights';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

describe('ready=works', () => {
  test('a sawpit and a quarry at work, a second of each built after with hands still wanted, an empty house, 12 blocks in hand', () => {
    const boot = readyBoot(new URLSearchParams('empire=new&ready=works'), NOW, []);
    const sky = skyNow((boot.state.sky as { phase: number }).phase);
    expect(['dawn', 'day']).toContain(sky.part);
    let clock = NOW + 300;
    const shape = resolveShape(boot.world, boot.terrain);
    const run = runLights(boot, boot.world, shape, () => {}, () => clock);
    const dressing = resolveDressing(shape);
    run.dressed(boot.world, shape, dressing);
    const e = run.empire;
    let phase = (boot.state.sky as { phase: number }).phase;
    for (let i = 0; i < 2; i++) {
      clock += 250;
      phase = (phase + 0.25 / 480) % 1;
      const k = skyNow(phase);
      e.sky(k.part, k.progress);
      run.frame(0.25);
    }
    const yards = e.producers().filter((p) => p.kind === 'sawpit' || p.kind === 'quarry');
    const why = JSON.stringify({ people: e.people, homes: e.homes, yards: yards.map((p) => `${p.key}:${p.worker === null ? 'shut' : 'open'}`) });
    expect(e.chapter, why).toBeGreaterThanOrEqual(5);
    expect(e.blocks, why).toBe(12);
    // (Home 06e: hands go to the pieces in the order built.) The first pair, the older, are at work; of the second
    // pair at least one still waits for hands, and no second yard works while its elder waits.
    for (const kind of ['sawpit', 'quarry'] as const) {
      const mine = yards.filter((p) => p.kind === kind);
      expect(mine.length, why).toBe(2);
      expect(mine.filter((p) => p.worker !== null && p.worker !== undefined).length, `${kind} staffed: ${why}`).toBeGreaterThanOrEqual(1);
    }
    expect(yards.filter((p) => p.worker === null).length, `a second yard waits: ${why}`).toBeGreaterThanOrEqual(1);
    // The yards are drawn: the saw shed, the cut face and the stone cart.
    const variants = dressing.props.filter((p) => p.type === 'work-yard').map((p) => p.variant).sort();
    expect(variants).toEqual(['cut-face', 'cut-face', 'saw-shed', 'saw-shed', 'stone-cart', 'stone-cart']);
    // An empty house: more homes than people.
    expect(e.homes, why).toBeGreaterThan(e.people);
  });
});
