// (Sea 25) The helm stops only against what is drawn: ./stops.ts sails her from open water all round home and out
// into the first region of seed 7 (the prepared scene `voyage`, as the shell opens it), straight on and turning, the
// first boat and a cog, and every stop is held against something drawn within NOTHING columns of her drawn hull, or
// is the chart's soft line (Sea 33: told plainly; the dark holds her nowhere). Before Sea 25: 23 stops against a wreck's ring of open water and 207
// against the world's unseen last columns.
import '@/life/lights/towns/grow';
import { describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { EDGE, EDGE_SOFT, solidOf, WRECK_PAD } from '@/empire/voyage/voyage';
import { depthIn } from '@/empire/voyage/solid';
import { hullGap } from '@/empire/voyage/sailing';
import { wreckBox } from '@/empire/voyage/wreck';
import { NOTHING, sailStops, type Place } from './stops';
import explored from './explored.scene';
import farGulls from './far-gulls.scene';
import wreckSide, { WRECK_SIDE_GAP } from './wreck-side.scene';

const NOW = 1_700_000_000_000;

function place(): Place {
  const r = readyScene('voyage', 7, NOW, []);
  return { name: 'voyage', seed: 7, plan: r.boot.plan, height: r.boot.terrain.height, material: r.boot.terrain.material, blocks: r.boot.world.blocks };
}

describe('the helm stops only against what is drawn (seed 7)', () => {
  test('no stop against nothing round home and out to the first region; stops at land, piers and wrecks are against them', () => {
    const out = sailStops(place(), { kinds: ['first', 'cog'], reach: 100, every: 10, headings: 8, turning: true });
    expect(out.runs).toBeGreaterThan(2000);
    // (The tool finds stops: against land, what is built, a wreck, and the chart's soft line. Sea 33: never her lamp's end.)
    expect(out.stops.filter((s) => s.held === 'lamp')).toEqual([]);
    expect(out.stops.filter((s) => s.held === 'land').length).toBeGreaterThan(100);
    expect(out.stops.filter((s) => s.held === 'wreck').length).toBeGreaterThan(0);
    const nothing = out.stops.filter((s) => s.nothing);
    expect(nothing.map((s) => `${s.run}: ${s.held} ${s.at}, ${s.gap.toFixed(2)} off`)).toEqual([]);
    for (const s of out.stops) if (s.held !== 'chart') expect(s.gap).toBeLessThanOrEqual(NOTHING);
    // (The world's last columns are never what holds her: the chart's soft line holds her first, short of them.)
    const size = place().plan.size;
    for (const s of out.stops.filter((q) => q.held === 'chart')) expect(Math.min(s.x, s.z, size - s.x, size - s.z)).toBeLessThan(EDGE + EDGE_SOFT.off + 0.5);
    expect(out.stops.filter((s) => s.held === 'edge')).toEqual([]);
  });

  test('a wreck is solid as it is drawn, a rectangle, not a ring of open water round it', () => {
    const p = place();
    const size = p.plan.size;
    const wrecks = p.plan.finds.filter((f) => f.kind === 'wreck');
    const { solid } = solidOf(size, p.height, [], wrecks);
    for (const f of wrecks) {
      const w = wreckBox(p.height, size, f, 7);
      // Her hull beside the wreck's side, a fifth of a column off it: clear; laid over its middle: deep in it.
      const her = { x: w.x, z: w.z, heading: w.heading, long: 3.1, beam: 1.25 };
      const [fx, fz] = [-Math.sin((w.heading * Math.PI) / 180), -Math.cos((w.heading * Math.PI) / 180)];
      const off = w.beam / 2 + WRECK_PAD + her.beam / 2 + 0.2;
      for (const side of [1, -1]) {
        const beside = { ...her, x: w.x - fz * off * side, z: w.z + fx * off * side };
        if (p.height[Math.floor(beside.x) + Math.floor(beside.z) * size]! > 0) continue;
        expect(hullGap(beside, w)).toBeGreaterThan(0.2);
        const land = depthIn((x, z) => p.height[Math.floor(x) + Math.floor(z) * size]! > 0, beside);
        if (land === 0) expect(depthIn(solid, beside), `${f.id} beside its ${side > 0 ? 'port' : 'starboard'} side`).toBe(0);
      }
      expect(depthIn(solid, her)).toBeGreaterThan(1);
    }
  });
});

describe("Sea 25's prepared scenes open as the shell opens them", () => {
  test('wreck-side: the first boat clear of everything, a third of a column off the wreck as drawn; held W she sails on past it', () => {
    const r = readyScene(wreckSide.from, 7, NOW, [], wreckSide);
    const lying = r.boot.state.voyage as { x: number; z: number; heading: number };
    expect(lying).toBeTruthy();
    const size = r.boot.plan.size;
    const wrecks = r.boot.plan.finds.filter((f) => f.kind === 'wreck');
    const { solid } = solidOf(size, r.boot.terrain.height, [], wrecks);
    const her = { ...lying, long: 3.1, beam: 1.25 };
    expect(depthIn(solid, her)).toBe(0);
    const gap = Math.min(...wrecks.map((f) => hullGap(her, wreckBox(r.boot.terrain.height, size, f, 7))));
    expect(gap).toBeGreaterThan(WRECK_SIDE_GAP - 0.05);
    expect(gap).toBeLessThan(WRECK_SIDE_GAP + WRECK_PAD + 0.05);
    expect(r.look).toMatchObject({ on: 'boat', x: lying.x, z: lying.z });
  });

  test('explored: her track explored past lit water, the view far back over it', () => {
    const r = readyScene(explored.from, 7, NOW, [], explored);
    const seen = r.boot.seen;
    const size = r.boot.plan.size;
    let n = 0;
    for (let i = 0; i < seen.length; i++) if (seen[i]) n++;
    // (More than the voyage scene's own: a swath 32 wide along about a hundred columns.)
    const base = readyScene('voyage', 7, NOW, []).boot.seen.reduce((a, v) => a + (v ? 1 : 0), 0);
    expect(n - base).toBeGreaterThan(1500);
    expect(r.look.zoom).toBeLessThan(0.6);
    expect(size).toBeGreaterThan(0);
  });

  test('far-gulls: the nearest survivor town seen, the view on its harbour', () => {
    const r = readyScene(farGulls.from, 7, NOW, [], farGulls);
    const town = r.boot.plan.towns.find((t) => Math.hypot(t.berth.x - r.look.x, t.berth.z - r.look.z) < 1);
    expect(town).toBeTruthy();
    expect(r.boot.seen[Math.floor(town!.berth.x) + Math.floor(town!.berth.z) * r.boot.plan.size]).toBeTruthy();
  });
});
