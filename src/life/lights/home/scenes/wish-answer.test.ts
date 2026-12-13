// (Home 06d) On the world `ready=wish` makes (./wish.scene.ts), opened as the shell opens it: every wish has an
// answer the player can act on (`Empire.wishAnswer`), and grain made but sold too far comes back as a field nearer.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { key, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

function open(scene: string, seed: number) {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${scene}&seed=${seed}`), NOW, []);
  let clock = NOW + 300;
  const resolver = createDistrictResolver(boot.terrain);
  const shape = resolver.update(boot.world);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolver.poll()!.dressing);
  let phase = (boot.state.sky as { phase: number }).phase;
  const play = (seconds: number, until?: () => boolean): number => {
    let t = 0;
    for (; t < seconds && !until?.(); t += 0.25) {
      clock += 250;
      phase = (phase + 0.25 / 480) % 1;
      const k = skyNow(phase);
      run.empire.sky(k.part, k.progress);
      run.frame(0.25);
    }
    return t;
  };
  play(0.5);
  const taught = ((boot.state as { guide?: { taught?: string[] } }).guide?.taught ?? []) as string[];
  return { e: run.empire, play, taught };
}

describe.each([7, 12])('ready=wish, seed %i: what answers each wish', (seed) => {
  test('every wish has an answer; a far good names a piece and the squares it must stand in', () => {
    const { e, play } = open('wish', seed);
    play(2);
    const w = e.wishes();
    const answers = w.map((x) => ({ wish: { home: x.home, good: x.good, why: x.why, seller: x.seller?.kind ?? null }, answer: e.wishAnswer(x) }));
    const why = JSON.stringify({ people: e.people, producers: e.producers().map((p) => `${p.kind}${p.staffed ? '' : '(shut)'}`), answers });
    expect(w.length, why).toBeGreaterThan(0);
    for (const { wish, answer } of answers) {
      expect(answer, why).not.toBeNull();
      if (wish.why === 'far') expect(['nearer', 'hands'], why).toContain(answer!.kind);
      // The nearest standing is counted on foot, and (being nearest and still not reaching) lies beyond the range.
      if (answer!.kind === 'nearer' && answer!.nearest?.onFoot) expect(answer!.nearest.steps, why).toBeGreaterThan(answer!.within.steps);
      // Grain is held by no seller: what answers it is a wheat field nearer, or hands on one.
      if (wish.good === 'grain' && answer!.kind !== 'hands') expect(answer, why).toMatchObject({ kind: 'nearer', piece: 'wheat-field', from: null });
    }
  });
});

// (Home 06e, line 5) Would a piece standing on a square answer a wish? Steps on foot from the door, as the rules
// count them: a square near the door along the grid may be far on foot, and is then no answer.
describe('ready=wish, seed 7: would this piece on this square answer the wish?', () => {
  test('the maker by the door answers; far off, or near on the grid but far on foot, it does not; a piece that neither makes nor sells never does', () => {
    const { e, play } = open('wish', 7);
    play(2);
    const w = e.wishes()[0]!;
    const maker = ({ apples: 'orchard', fish: 'pier', loaves: 'bakery', wool: 'paddock', herbs: 'herb-garden', honey: 'hives', grain: 'wheat-field', flour: 'windmill' } as const)[w.good];
    const x0 = keyX(w.at), z0 = keyZ(w.at);
    let near = 0, farOnFoot = 0;
    for (let dz = -10; dz <= 10; dz++)
      for (let dx = -10; dx <= 10; dx++) {
        if (Math.abs(dx) + Math.abs(dz) > 10) continue;
        const a = e.wouldAnswer(w, maker, key(x0 + dx, keyY(w.at), z0 + dz));
        if (!a) continue;
        if (a.answers) near++;
        else if (a.onFoot) farOnFoot++;
      }
    // Seed 7 (06e): the first wish is a home's wish for apples; an orchard's ten steps cover 163 squares on foot,
    // and 58 more squares within ten along the grid are farther on foot (or not reached): those are no answer.
    expect(w.good).toBe('apples');
    expect(near).toBeGreaterThan(0);
    expect(farOnFoot).toBeGreaterThan(0);
    expect(e.wouldAnswer(w, maker, w.at)).toEqual({ answers: true, steps: 0, within: 10, onFoot: true, fed: null });
    expect(e.wouldAnswer(w, maker, key(x0 + 25, keyY(w.at), z0))).toMatchObject({ answers: false, within: 10 });
    // A Stall by the door holds apples, fed by the staffed orchard within a carry.
    expect(e.wouldAnswer(w, 'stall', w.at)).toMatchObject({ answers: true, within: 16, fed: true });
    // A Windmill neither makes nor sells apples; and nobody wishes for grain.
    expect(e.wouldAnswer(w, 'windmill', w.at)).toMatchObject({ answers: false, within: 0 });
    expect(e.wouldAnswer({ home: w.home, good: 'grain' }, 'wheat-field', w.at)).toBeNull();
    expect(e.wouldAnswer({ home: -1, good: 'apples' }, 'orchard', w.at)).toBeNull();
  });
});
