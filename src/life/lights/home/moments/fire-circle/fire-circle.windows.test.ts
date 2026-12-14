// (Home 08e) An Empire's windows by who is home: every home is lit through the night as before, unless its people
// are out (the fire circle says so with setOccupied), and lit again as they come in. Free build's windows keep
// their own hours (src/life/dusk/dusk.test.ts).
import { describe, expect, test } from 'vitest';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { buildScenario, scenarioResolveOptions } from '@/scenario';
import { findScenario } from '@/scenario/discover';
import { DUSKY } from '@/style/animation';
import { createLife } from '@/life/runtime';
import { createSignals } from '@/life/signals';
import { recordingStage, step } from '@/life/testing/stage';
import { houseGlowOf, setOccupied } from '@/life/dusk/occupancy';
import windowLight from '@/life/dusk/window-light.behaviour';
import { useEmpire } from '@/life/lights/empire';
import { fakeEmpire } from '@/life/lights/testing/fake';

function town(empire: boolean) {
  const scn = findScenario('L07.window-light')!;
  const built = buildScenario(scn);
  const opts = scenarioResolveOptions(scn);
  const shape = resolveShape(built.world, built.terrain, opts);
  const dressing = resolveDressing(shape, opts);
  const rec = recordingStage({ shape, dressing });
  if (empire) useEmpire(rec.stage, fakeEmpire({ chapter: 2 }) as never);
  const signals = createSignals(scn.seed);
  const life = createLife(rec.stage, signals, { behaviours: [windowLight], systems: [] });
  life.sync({ shape, dressing });
  const homes = dressing.actors.filter((a) => a.type === 'window-light' && !(a.params as { inn?: number; shop?: number } | undefined)?.inn && !(a.params as { shop?: number } | undefined)?.shop).map((a) => a.home!);
  return { rec, signals, life, homes };
}

describe('an Empire\'s windows by who is home', () => {
  test('every home lit through the night while nobody is out; dark while its people are out; lit as they come in', () => {
    const { rec, signals, life, homes } = town(true);
    expect(homes.length).toBeGreaterThan(2);
    signals.hold('night');
    step(life, signals, DUSKY.houseFade * 2);
    for (const h of homes) expect(houseGlowOf(rec.stage, h), `home ${h}`).toBe(1);
    // Two homes' people go out to the fire.
    setOccupied(rec.stage, homes[0]!, false);
    setOccupied(rec.stage, homes[1]!, false);
    step(life, signals, DUSKY.houseFade * 2);
    expect(houseGlowOf(rec.stage, homes[0]!)).toBe(0);
    expect(houseGlowOf(rec.stage, homes[1]!)).toBe(0);
    for (const h of homes.slice(2)) expect(houseGlowOf(rec.stage, h)).toBe(1);
    // One family comes home: its windows warm again; the other's stay dark.
    setOccupied(rec.stage, homes[0]!, true);
    step(life, signals, DUSKY.houseFade * 2);
    expect(houseGlowOf(rec.stage, homes[0]!)).toBe(1);
    expect(houseGlowOf(rec.stage, homes[1]!)).toBe(0);
    setOccupied(rec.stage, homes[1]!, true);
    step(life, signals, DUSKY.houseFade * 2);
    for (const h of homes) expect(houseGlowOf(rec.stage, h)).toBe(1);
  });
});
