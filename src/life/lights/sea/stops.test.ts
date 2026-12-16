// (Sea 25) The helm stops only against what is drawn: ./stops.ts sails her from open water all round home and out
// into the first region of seed 7 (the prepared scene `voyage`, as the shell opens it), straight on and turning, the
// first boat and a cog, and every stop is held against something drawn within NOTHING columns of her drawn hull, or
// is her lamp's end (told by the turn-back note). Before Sea 25: 23 stops against a wreck's ring of open water and 207
// against the world's unseen last columns.
import '@/life/lights/towns/grow';
import { describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { solidOf, WRECK_PAD } from '@/empire/voyage/voyage';
import { depthIn } from '@/empire/voyage/solid';
import { hullGap } from '@/empire/voyage/sailing';
import { wreckBox } from '@/empire/voyage/wreck';
import { NOTHING, sailStops, type Place } from './stops';

const NOW = 1_700_000_000_000;

function place(): Place {
  const r = readyScene('voyage', 7, NOW, []);
  return { name: 'voyage', seed: 7, plan: r.boot.plan, height: r.boot.terrain.height, material: r.boot.terrain.material, blocks: r.boot.world.blocks };
}

describe('the helm stops only against what is drawn (seed 7)', () => {
  test('no stop against nothing round home and out to the first region; stops at land, piers and wrecks are against them', () => {
    const out = sailStops(place(), { kinds: ['first', 'cog'], reach: 100, every: 10, headings: 8, turning: true });
    expect(out.runs).toBeGreaterThan(2000);
    // (The tool finds stops: against land, what is built, a wreck, and her lamp's end.)
    expect(out.stops.filter((s) => s.held === 'land').length).toBeGreaterThan(100);
    expect(out.stops.filter((s) => s.held === 'wreck').length).toBeGreaterThan(0);
    const nothing = out.stops.filter((s) => s.nothing);
    expect(nothing.map((s) => `${s.run}: ${s.held} ${s.at}, ${s.gap.toFixed(2)} off`)).toEqual([]);
    for (const s of out.stops) if (s.held !== 'lamp') expect(s.gap).toBeLessThanOrEqual(NOTHING);
    // (The world's last columns are never what holds her: her lamp gives out first.)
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
