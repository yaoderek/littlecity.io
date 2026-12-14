// The lamplighter's rules (alone through createEmpire), the lamps by hand (lamps.system.ts, an Empire's only),
// her round, and her scene opened as the shell opens a prepared scene (see fire-circle.test.ts).
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { createEmpire } from '@/empire/lights/empire';
import { SKY_DAY } from '@/empire/lights/sky';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { buildScenario, scenarioResolveOptions } from '@/scenario';
import { findScenario } from '@/scenario/discover';
import { createLife } from '@/life/runtime';
import { createSignals, partPhases } from '@/life/signals';
import { recordingStage, step } from '@/life/testing/stage';
import { glowOf } from '@/life/dusk/glow';
import lamps, { byHand, lampsOf, lightLamp, putOutLamp } from '@/life/dusk/lamps.system';
import { homeDoors } from '@/life/lights/doorlight.system';
import { DUSKY } from '@/style/animation';
import { setBuildGate } from '@/world/world';
import lamplighter, { LAMPLIGHTER } from './lamplighter.rules';
import { roundOf } from './lamplighter.show';

const phases = partPhases();
const into = (part: 'day' | 'dusk' | 'night' | 'dawn', k: number) => phases[part].start + (phases[part].end - phases[part].start) * k;

function town(saved: Record<string, unknown> = {}) {
  const base = createEmpire(1, null, 0, [lamplighter]).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, ...saved }, 0, [lamplighter]);
  return { e, m: contentOf(e, lamplighter)! };
}

describe('lamplighter rules', () => {
  test('at dusk, on the paths; not before the Flag', () => {
    const { m } = town({ people: 6 });
    expect(m.hour).toBe('dusk');
    expect(m.place).toBe('paths');
    expect(m.ready()).toBe(false);
    expect(m.people()).toBe(6);
  });

  test('the day number turns with each town day of play', () => {
    expect(town({ people: 5, played: 10 }).m.day()).toBe(0);
    expect(town({ people: 5, played: 2 * SKY_DAY + 5 }).m.day()).toBe(2);
  });

  test('saves nothing and changes nothing: the snapshot is the same with it as without', () => {
    const { e } = town({ people: 6 });
    const without = createEmpire(1, { ...(createEmpire(1, null, 0, []).snapshot() as object), people: 6 }, 0, []);
    for (let i = 0; i < 30; i++) {
      e.tick(i * 1000, i);
      without.tick(i * 1000, i);
    }
    const a = e.snapshot() as { content?: Record<string, unknown> };
    const b = without.snapshot() as { content?: Record<string, unknown> };
    expect({ ...a, content: undefined }).toEqual({ ...b, content: undefined });
    expect(a.content?.lamplighter ?? {}).toEqual({});
  });
});

function lit() {
  const scn = findScenario('L07.window-light')!;
  const built = buildScenario(scn);
  const opts = scenarioResolveOptions(scn);
  const shape = resolveShape(built.world, built.terrain, opts);
  const dressing = resolveDressing(shape, opts);
  const rec = recordingStage({ shape, dressing });
  const signals = createSignals(scn.seed);
  const life = createLife(rec.stage, signals, { behaviours: [], systems: [lamps] });
  life.sync({ shape, dressing });
  const ids = dressing.props.filter((p) => p.type === 'lamp').map((p) => p.id);
  const on = (id: string): boolean => rec.of(id).params[0]! * glowOf(signals.time) > 0.99;
  return { rec, signals, life, shape, dressing, ids, on };
}

describe('lamps by hand (an Empire\'s lamplighter)', () => {
  test('hers are dark until she lights each; at dawn each burns until she puts it out; the rest keep their hours', () => {
    const { rec, signals, life, ids, on } = lit();
    expect(ids.length).toBeGreaterThan(3);
    const hers = new Set(ids.slice(0, 3));
    const rest = ids.slice(3);
    signals.hold('run');
    signals.setPhase(into('dusk', 0.3));
    step(life, signals, 0.1);
    byHand(rec.stage, hers);
    step(life, signals, 30);
    for (const id of hers) expect(on(id), id).toBe(false);
    for (const id of rest) expect(on(id), id).toBe(true);
    // She lights one: it catches.
    const first = [...hers][0]!;
    expect(lightLamp(rec.stage, first)).toBe(true);
    step(life, signals, DUSKY.lampCatch + 0.2);
    expect(on(first)).toBe(true);
    for (const id of [...hers].slice(1)) expect(on(id)).toBe(false);
    expect(lampsOf(rec.stage).find((l) => l.id === first)!.lit).toBe(true);
    for (const id of hers) lightLamp(rec.stage, id);
    // Dawn: hers burn on (the rest go out on their own) until she puts each out.
    signals.setPhase(into('dawn', 0.5));
    step(life, signals, 0.5);
    for (const id of hers) expect(on(id), id).toBe(true);
    for (const id of rest) expect(on(id), id).toBe(false);
    expect(putOutLamp(rec.stage, first)).toBe(true);
    step(life, signals, 0.2);
    expect(on(first)).toBe(false);
    expect(on([...hers][1]!)).toBe(true);
    expect(putOutLamp(rec.stage, 'no-such-lamp')).toBe(false);
    // Back to their own hours (nobody's round): the next evening they light by themselves.
    byHand(rec.stage, null);
    signals.setPhase(into('day', 0.5));
    step(life, signals, 0.5);
    signals.setPhase(into('dusk', 0.3));
    step(life, signals, 30);
    for (const id of ids) expect(on(id), id).toBe(true);
  });
});

describe('her round', () => {
  test('the lamps near her door, the nearest next; a lantern by each door where there are no lamps', () => {
    const { rec, shape, dressing } = lit();
    const all = lampsOf(rec.stage);
    const mid = { x: all.reduce((a, l) => a + l.x, 0) / all.length, z: all.reduce((a, l) => a + l.z, 0) / all.length };
    const r = roundOf(shape, dressing, all, 7, mid)!;
    expect(r.stops.length).toBeGreaterThan(0);
    expect(r.stops.length).toBeLessThanOrEqual(LAMPLIGHTER.most);
    for (const s of r.stops) expect(Math.hypot(s.x - mid.x, s.z - mid.z)).toBeLessThanOrEqual(LAMPLIGHTER.reach);
    expect(roundOf(shape, dressing, all, 7, { x: mid.x + 500, z: mid.z })).toBeNull();
    // Nearest next: from each stop, none of those after it is nearer than the next.
    for (let i = 0; i + 2 < r.stops.length; i++) {
      const a = r.stops[i]!, d = Math.hypot(r.stops[i + 1]!.x - a.x, r.stops[i + 1]!.z - a.z);
      for (const b of r.stops.slice(i + 2)) expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThanOrEqual(d - 1e-9);
    }
    // No lamps: a lantern on a post by each door, its head above the post.
    const doors = homeDoors(shape, dressing);
    const none = roundOf(shape, dressing, [], 7, mid)!;
    expect(none.stops.every((s) => s.lamp === null)).toBe(true);
    expect(none.stops.length).toBeGreaterThan(0);
    expect(none.stops.length).toBeLessThanOrEqual(doors.length);
    for (const s of none.stops) expect(s.head.y).toBeGreaterThan(s.y + LAMPLIGHTER.post);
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

describe('scene', () => {
  test('ready=lamplighter: the town after the Flag, at dusk, the lamplighter ready', () => {
    const boot = readyBoot(new URLSearchParams('empire=new&ready=lamplighter&seed=7'), NOW, []);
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
    expect(skyNow(phase).part).toBe('dusk');
    expect(contentOf(run.empire, lamplighter)!.ready()).toBe(true);
  }, 60_000);
});
