// The prepared scene of the working yards (./pieces.ts): opened as the shell opens it, it shows what its card
// promises: a sawpit and a quarry at work, a second of each beside an empty house at work too (Home 12: every
// place works the moment it stands), 12 blocks.
import { afterAll, describe, expect, test } from 'vitest';
import { keyX, keyZ, setMapSize } from '@/core/grid';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { NEAR_SIZE } from '@/world/big/chart';
import { setBuildGate } from '@/world/world';
import { isShut } from '@/life/lights/work/shut';
import { readyBoot } from '../lights-ready';
import { runLights, skyNow } from '../lights';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

describe('ready=works', () => {
  test('a sawpit and a quarry at work, a second of each built after at work too, an empty house, 12 blocks in hand', () => {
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
    // (Home 12) All four work, the second pair too, beside the empty house; none shut.
    for (const kind of ['sawpit', 'quarry'] as const) {
      const mine = yards.filter((p) => p.kind === kind);
      expect(mine.length, why).toBe(2);
      for (const y of mine) {
        expect(y.staffed, `${kind} staffed: ${why}`).toBe(true);
        expect(y.worker, `${kind} has its hand: ${why}`).not.toBeNull();
        expect(isShut(y), `${kind} not shut: ${why}`).toBe(false); // a yard makes blocks, not gold: no rate
      }
    }
    // The yards are drawn: the saw shed, the cut face and the stone cart. (On the near sea, the player's: since
    // Slice 03e a yard needs no Flag, so the wonders' own cottages with a patch of path have theirs too.)
    const near = (c: number): boolean => keyX(c) < NEAR_SIZE && keyZ(c) < NEAR_SIZE;
    const variants = dressing.props.filter((p) => p.type === 'work-yard' && 'cell' in p.at && near((p.at as { cell: number }).cell)).map((p) => p.variant).sort();
    expect(variants).toEqual(['cut-face', 'cut-face', 'saw-shed', 'saw-shed', 'stone-cart', 'stone-cart']);
    // An empty house: more homes than people.
    expect(e.homes, why).toBeGreaterThan(e.people);
  });
});
