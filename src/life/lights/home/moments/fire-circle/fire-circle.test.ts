// The fire circle's rules (alone through createEmpire), the moments' deck with two moments and with none, and
// its two scenes opened as the shell opens a prepared scene.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { createEmpire } from '@/empire/lights/empire';
import { SKY_DAY } from '@/empire/lights/sky';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import { MomentDeck } from '../moments.system';
import fireCircle, { CIRCLE } from './fire-circle.rules';

function town(saved: Record<string, unknown> = {}, fire = true) {
  const base = createEmpire(1, null, 0, [fireCircle]).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, ...saved }, 0, [fireCircle]);
  if (fire) e.setFire(60, 60);
  return { e, m: contentOf(e, fireCircle)! };
}

describe('fire-circle rules', () => {
  test('at dusk, at the fire; ready with the fire placed and two people', () => {
    const { m } = town({ people: 2 });
    expect(m.hour).toBe('dusk');
    expect(m.place).toBe('fire');
    expect(m.ready()).toBe(true);
    expect(m.people()).toBe(2);
    expect(town({ people: 1 }).m.ready()).toBe(false);
    expect(town({ people: 2 }, false).m.ready()).toBe(false);
    expect(CIRCLE.least).toBe(2);
  });

  test('the day number turns with each town day of play (who comes and where they sit differ by it)', () => {
    expect(town({ people: 5, played: 10 }).m.day()).toBe(0);
    expect(town({ people: 5, played: SKY_DAY + 1 }).m.day()).toBe(1);
    expect(town({ people: 5, played: 3 * SKY_DAY + 5 }).m.day()).toBe(3);
  });

  test('saves nothing and changes nothing: the snapshot is the same with it as without', () => {
    const { e } = town({ people: 6 });
    const without = createEmpire(1, { ...(createEmpire(1, null, 0, []).snapshot() as object), people: 6 }, 0, []);
    without.setFire(60, 60);
    for (let i = 0; i < 30; i++) {
      e.tick(i * 1000, i);
      without.tick(i * 1000, i);
    }
    const a = e.snapshot() as { content?: Record<string, unknown> };
    const b = without.snapshot() as { content?: Record<string, unknown> };
    expect({ ...a, content: undefined }).toEqual({ ...b, content: undefined });
    expect(a.content?.['fire-circle'] ?? {}).toEqual({});
  });
});

describe('moments deck', () => {
  test('two moments at one place: one at a time; a visitor joins the one on', () => {
    const d = new MomentDeck();
    expect(d.claim('fire-circle', 'fire')).toBe(true);
    expect(d.claim('fire-circle', 'fire')).toBe(true);
    expect(d.claim('songs', 'fire')).toBe(false);
    expect(d.claim('lamplighter', 'paths')).toBe(true);
    expect(d.join('fire', 'storyteller')).toBe('fire-circle');
    expect(d.guestsAt('fire')).toEqual(['storyteller']);
    d.release('fire-circle');
    expect(d.at('fire')).toBeNull();
    expect(d.guestsAt('fire')).toEqual([]);
    expect(d.claim('songs', 'fire')).toBe(true);
    expect(d.at('paths')).toBe('lamplighter');
  });

  test('with none: nothing on anywhere, a visitor has nothing to join', () => {
    const d = new MomentDeck();
    expect(d.at('fire')).toBeNull();
    expect(d.join('fire', 'storyteller')).toBeNull();
    d.release('fire-circle');
    expect(d.guestsAt('fire')).toEqual([]);
  });
});

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;
function open(id: string, seed: number) {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${id}&seed=${seed}`), NOW, []);
  let clock = NOW + 300;
  const shape = resolveShape(boot.world, boot.terrain);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolveDressing(shape));
  let phase = (boot.state.sky as { phase: number }).phase;
  for (let i = 0; i < 2; i++) {
    clock += 250;
    phase = (phase + 0.25 / 480) % 1;
    const k = skyNow(phase);
    run.empire.sky(k.part, k.progress);
    run.frame(0.25);
  }
  return { e: run.empire, part: skyNow(phase).part };
}

describe('scenes', () => {
  test('ready=fire-circle: the first night, two people, the circle ready', () => {
    const { e, part } = open('fire-circle', 7);
    expect(part).toBe('night');
    expect(e.chapter).toBe(1);
    const m = contentOf(e, fireCircle)!;
    expect(m.people()).toBe(2);
    expect(m.ready()).toBe(true);
  });

  test('ready=fire-circle-town: the chapter 2 town just after nightfall, the circle ready', () => {
    const { e, part } = open('fire-circle-town', 7);
    expect(part).toBe('night');
    const m = contentOf(e, fireCircle)!;
    expect(m.ready()).toBe(true);
    expect(m.people(), `people ${m.people()}`).toBeGreaterThanOrEqual(8);
  }, 60_000);
});
