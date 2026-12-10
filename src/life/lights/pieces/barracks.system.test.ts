// The barracks' squads (barracks.system.ts), headless: recruits walking from their homes, armed at the porch and
// drilling in the yard; a trained squad's day (the gate, the drill) and night (indoors, two at the gate with
// torches); a squad going aboard; the raid seeing the squads at home; nothing in Free build.

import { describe, expect, test } from 'vitest';
import type { Barracks, Squad } from '@/empire/lights-api';
import { createSignals } from '@/life/signals';
import { garrisonsOf } from '@/life/people/garrison.system';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { TerrainBuilder, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { recordingStage } from '../../testing/stage';
import { useEmpire } from '../empire';
import { fakeEmpire } from '../testing/fake';
import { drillAt, reachOf, roundSecs } from './barracks';
import squads, { barracksOn, type SquadEmpire } from './barracks.system';

function town(flag = true) {
  const t = new TerrainBuilder(4);
  t.flat(1);
  const ground = t.build();
  const b = new TownBuilder(emptyWorld(4), ground);
  b.house(10, 30, { floors: 1, w: 4, d: 1, color: 2 });
  b.path(6, 29, 24, 29);
  for (let i = 10; i <= 13; i++) b.fenceEdge(i, 32, 'S');
  for (const z of [31, 32]) b.fenceEdge(10, z, 'W').fenceEdge(13, z, 'E');
  // The homes the recruits come from, along the lane.
  for (const x of [16, 19, 22]) b.house(x, 27, { floors: 1, w: 2, d: 2 });
  for (const x of [6, 16, 19]) b.house(x, 30, { floors: 1, w: 2, d: 2 });
  if (flag) b.plaza(30, 30, 32, 32).put('flag', 31, 31);
  const shape = resolveShape(b.world, ground);
  return { shape, dressing: resolveDressing(shape) };
}

function run(o: { squads: Squad[]; training?: number; flag?: boolean }) {
  const t = town(o.flag);
  const rec = recordingStage(t);
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const st = squads.create(ctx);
  squads.sync!(st, t, null, ctx);
  const key = barracksOn(rec.stage)!.places[0]?.key ?? 'none';
  const list = o.squads.map((q) => ({ ...q, barracks: key }));
  const progress = { v: o.training ?? 0 };
  const e = Object.assign(fakeEmpire({ blocks: 10 }), {
    squads: () => list,
    barracks: (): Barracks[] => {
      const on = list.find((q) => q.state === 'training');
      return [{ key, at: 0, town: 'landing', price: 4000, people: 8, training: on ? { squad: on.id, progress: progress.v } : null, can: !on }];
    },
  }) as ReturnType<typeof fakeEmpire> & SquadEmpire;
  useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) squads.update(st, signals.advance(1 / 20), signals, ctx);
  };
  return { e, list, step, progress, on: () => barracksOn(rec.stage)!, rec, signals };
}

describe('the drill', () => {
  test('a round: stand facing the hall, along the yard and back in step, turning about, home to the middle', () => {
    const reach = reachOf(4, 8);
    expect(reach).toBeGreaterThan(0.3);
    const secs = roundSecs(reach);
    expect(secs).toBeGreaterThan(10);
    expect(secs).toBeLessThan(40);
    const parts = new Set<string>();
    let most = 0, least = 0;
    for (let t = 0; t < secs; t += 0.05) {
      const m = drillAt(t, reach);
      parts.add(m.part);
      most = Math.max(most, m.off);
      least = Math.min(least, m.off);
    }
    expect([...parts].sort()).toEqual(['about', 'halt', 'march', 'stand', 'turn']);
    expect(most).toBeCloseTo(reach, 1);
    expect(least).toBeCloseTo(-reach, 1);
    // Back where it began, facing the hall again (a whole number of turns).
    const end = drillAt(secs - 0.001, reach);
    expect(Math.abs(end.off)).toBeLessThan(0.01);
    expect(Math.cos(end.turn)).toBeCloseTo(1, 2);
  });
});

describe('the barracks\' squads', () => {
  test('training: eight walk from their homes to the porch, are armed there, and drill in two ranks in the yard', () => {
    // The town open a while first; then `train` is called.
    const r = run({ squads: [], training: 0 });
    r.step(1);
    r.list.push({ id: 1, barracks: r.on().places[0]!.key, town: 'landing', state: 'training', ship: null });
    r.step(0.6);
    const first = r.on().squads[0]!;
    expect(first.men).toHaveLength(8);
    expect(first.men.every((m) => !m.armed)).toBe(true);
    // The first is out of his door and walking; the last still at home.
    expect(first.men[0]!.shown).toBe(true);
    expect(first.men[7]!.shown).toBe(false);
    r.step(60);
    const later = r.on().squads[0]!;
    expect(later.men.every((m) => m.armed), JSON.stringify(later.men)).toBe(true);
    expect(later.men.every((m) => m.where === 'yard' && m.steps === 1), JSON.stringify(later.men)).toBe(true);
    expect(later.drillT).toBeGreaterThan(0);
    // In the yard (x 10–14, z 31–33).
    for (const m of later.men) {
      expect(m.x).toBeGreaterThan(10);
      expect(m.x).toBeLessThan(14);
      expect(m.z).toBeGreaterThan(31);
      expect(m.z).toBeLessThan(33);
    }
  });

  test('trained, by day: two at the gate, the rest drilling; by night all indoors but the two at the gate, with torches', () => {
    const r = run({ squads: [{ id: 1, barracks: '', town: 'landing', state: 'ready', ship: null }] });
    r.step(40);
    const day = r.on().squads[0]!.men;
    expect(day.filter((m) => m.order.startsWith('post:gate')).length).toBe(2);
    expect(day.filter((m) => m.order === 'drill' && m.where === 'yard' && m.shown).length).toBe(6);
    // The raid sees them at home.
    expect(garrisonsOf(r.rec.stage).some((g) => g.key === 'squad-1')).toBe(true);
    // Night.
    for (let i = 0; i < 3000 && !r.signals.time.isNight; i++) r.signals.advance(0.1);
    r.step(40);
    const night = r.on().squads[0]!.men;
    expect(night.filter((m) => m.shown).map((m) => m.order).sort()).toEqual(['post:gate0:torch', 'post:gate1:torch']);
  });

  test('aboard: they go, and are not drawn in the town; the raid no longer counts them at home', () => {
    const r = run({ squads: [{ id: 1, barracks: '', town: 'landing', state: 'ready', ship: null }] });
    r.step(30);
    r.list[0]!.state = 'aboard';
    r.list[0]!.ship = 3;
    r.step(60);
    const men = r.on().squads[0]!.men;
    expect(men.every((m) => m.where === 'aboard' && !m.shown), JSON.stringify(men)).toBe(true);
    expect(garrisonsOf(r.rec.stage).some((g) => g.key === 'squad-1')).toBe(false);
  });

  test('Free build: no barracks, nobody drawn', () => {
    const r = run({ squads: [{ id: 1, barracks: '', town: 'landing', state: 'ready', ship: null }], flag: false });
    r.step(5);
    expect(r.on().places).toHaveLength(0);
    expect(r.on().squads).toHaveLength(0);
  });
});
