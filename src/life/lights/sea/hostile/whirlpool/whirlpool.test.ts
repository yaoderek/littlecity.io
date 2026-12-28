// The whirlpools (Sea 30): each laid in open water on the chart, clear of every place, lighthouse and wonder and far
// from home; the current runs round and in, harder toward the eye; under full sail straight out a sound ship escapes
// from its outer half while a slow or crippled one is lost; her ship at the eye is dragged under (the duel sinks it),
// a ship of her fleet within the catch is held and carried in, let go outside it; a broken bag never throws; the scene
// opens as the shell opens it.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { claimShips, tellHer } from '@/empire/lights/fighting/foes';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { CRAFT } from '@/empire/lights/sea/tuning';
import { generateEmpireWorld, LANDING } from '@/world/big/empire-world';
import duel from '../../../fighting/duel/duel.rules';
import { heldOf } from '../../../fighting/kraken/held';
import scene from './whirlpool.scene';
import whirlpool, { eyeOf, flowOf, POOL, throwOut, THROWN, WHIRLPOOLS, type Whirlpool } from './whirlpool.rules';
import { FULL } from '../../../../../../tests/helpers/tier';

/** Sails her straight away from the eye at `speed` from `u` (0 rim, 1 eye) for up to a minute: out, or lost. */
function escapes(p: Whirlpool, u: number, speed: number): boolean {
  let x = p.x + p.r * (1 - u), z = p.z;
  for (let t = 0; t < 60; t += 0.05) {
    const f = flowOf(p, x, z);
    if (!f) return true;
    if (f.eye) return false;
    const d = Math.hypot(x - p.x, z - p.z);
    x += (((x - p.x) / d) * speed + f.vx) * 0.05;
    z += (((z - p.z) / d) * speed + f.vz) * 0.05;
  }
  return false;
}

function sea() {
  let ctx: Ctx | null = null;
  const spy = { ...whirlpool, install: (kit: Parameters<typeof whirlpool.install>[0]) => ((ctx = kit.ctx), whirlpool.install(kit)) } as typeof whirlpool;
  const content = [duel, spy];
  const base = createEmpire(3, null, 0, content).snapshot() as Record<string, unknown>;
  const e = createEmpire(3, { ...base, chapter: 3, boatRepaired: true }, 0, content);
  e.setWater(() => true);
  e.setLighthouses([]);
  const w = contentOf(e, spy)!;
  let play = 0;
  const run = (seconds: number, each?: () => void): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      each?.();
      play = Math.round((play + 0.1) * 10) / 10;
      e.tick(play * 1000, play);
    }
  };
  const snap = () => e.snapshot() as { content: { duel?: { hits?: Record<string, number>; sinking?: unknown }; whirlpool?: { taken: number; seen: string[] } } };
  return { e, w, run, ctx: () => ctx!, snap };
}

describe('whirlpools', () => {
  beforeAll(async () => {
    await loadContentRules();
  });

  test('each lies in open water, clear of every place, lighthouse and wonder, far from home', () => {
    const g = generateEmpireWorld(7, { landing: LANDING });
    const size = g.plan.size, h = g.terrain.height;
    // (A wonder counts by its whole size: the Iron City is 120 across, and the Maw first sat at its gate.)
    const marks = [...g.plan.lighthouses, ...(g.plan.places ?? [])].map((m) => ({ x: m.x, z: m.z, r: 0 }))
      .concat(g.plan.wonders.map((w) => ({ x: w.x, z: w.z, r: ((w as { across?: number }).across ?? 0) / 2 })));
    for (const p of WHIRLPOOLS) {
      for (let dz = -p.r - 2; dz <= p.r + 2; dz++)
        for (let dx = -p.r - 2; dx <= p.r + 2; dx++) {
          if (Math.hypot(dx, dz) > p.r + 2) continue;
          expect(h[p.x + dx + (p.z + dz) * size], `${p.id} land at ${p.x + dx},${p.z + dz}`).toBe(0);
        }
      for (const m of marks) expect(Math.hypot(m.x - p.x, m.z - p.z), p.id).toBeGreaterThan(p.r + 18 + m.r);
      expect(Math.hypot(g.plan.landing.x - p.x, g.plan.landing.z - p.z)).toBeGreaterThan(250);
    }
  }, 60_000);

  test('the current runs round and in, harder toward the eye, and nothing outside its reach', () => {
    const p = WHIRLPOOLS[0]!;
    expect(flowOf(p, p.x + p.r + 0.1, p.z)).toBeNull();
    const out = flowOf(p, p.x + p.r * 0.8, p.z)!, mid = flowOf(p, p.x + p.r * 0.5, p.z)!, near = flowOf(p, p.x + p.r * 0.15, p.z)!;
    const inward = (f: typeof out): number => -f.vx; // (east of the eye: in is west)
    expect(inward(out)).toBeGreaterThan(0);
    expect(inward(mid)).toBeGreaterThan(inward(out));
    expect(inward(near)).toBeGreaterThan(inward(mid));
    expect(Math.abs(mid.vz)).toBeGreaterThan(inward(mid)); // (more round than in)
    expect(near.turn).toBeGreaterThan(mid.turn);
    expect(flowOf(p, p.x + eyeOf(p) * 0.5, p.z)!.eye).toBe(true);
  });

  test('under full sail straight out a sound ship escapes its outer half; a slow or crippled one struggles', () => {
    for (const p of WHIRLPOOLS) {
      expect(escapes(p, 0.5, CRAFT.first.top), p.id).toBe(true);
      expect(escapes(p, 0.5, CRAFT.galleon.top), p.id).toBe(true);
      expect(escapes(p, 0.85, CRAFT.galleon.top), p.id).toBe(false);
      // (A crippled ship limps at a third of her pace: the duel's.)
      expect(escapes(p, 0.5, CRAFT.galleon.top / 3), p.id).toBe(false);
    }
  });

  test('her ship at the eye is dragged under; seen once, counted', () => {
    const s = sea();
    const p = WHIRLPOOLS[1]!;
    s.run(0.5, () => tellHer(s.ctx(), { x: p.x + p.r + 10, z: p.z, heading: 0, craft: { kind: 'first', ship: null } }));
    expect(s.w.seen).toEqual([p.id]);
    s.run(0.5, () => tellHer(s.ctx(), { x: p.x + 0.3, z: p.z, heading: 0, craft: { kind: 'cog', ship: 1 } }));
    expect(s.w.taken).toBe(1);
    expect(s.w.told.some((t) => t.what === 'lost' && t.helm && t.pool === p.id)).toBe(true);
    expect(s.snap().content.duel?.sinking).toBeTruthy();
    expect(s.snap().content.whirlpool?.seen).toEqual([p.id]);
  });

  test('any ship under full sail toward the eye that turns away once told she is held gets out; the first boat is thrown out whatever it does', () => {
    for (const way of [1, -1]) for (const p of WHIRLPOOLS) for (const [kind, c] of Object.entries(CRAFT)) {
      if (kind === 'dinghy') continue;
      let round = false, x = p.x + p.r + THROWN.tells, z = p.z, h = Math.PI, end = '';
      for (let t = 0; t < 90 && !end; t += 0.05) {
        const f = flowOf(p, x, z);
        if (f && kind === 'first') throwOut(f, x, z, p);
        if (f?.eye) end = 'lost';
        if (!f && t > 9) end = 'out';
        // (A second to take it in; then hard over, away from the eye. The first boat never turns.)
        if (t > 1 && kind !== 'first') {
          const to = Math.atan2(z - p.z, x - p.x), turn = Math.atan2(Math.sin(to - h), Math.cos(to - h));
          round ||= Math.abs(turn) < 1.5;
          const off = round ? turn : Math.abs(turn) * way, most = (c.turn * Math.PI) / 180 * 0.05;
          h += Math.max(-most, Math.min(most, off));
        } else if (kind === 'first') h = Math.atan2(p.z - z, p.x - x);
        x += (Math.cos(h) * c.top + (f?.vx ?? 0)) * 0.05;
        z += (Math.sin(h) * c.top + (f?.vz ?? 0)) * 0.05;
      }
      if (kind === 'first') expect(end, `first ${p.id}`).not.toBe('lost');
      else expect(end, `${kind} ${p.id}`).toBe('out');
    }
    const s = sea(), p = WHIRLPOOLS[0]!;
    s.run(60, () => tellHer(s.ctx(), { x: p.x + 0.3, z: p.z, heading: 0, craft: { kind: 'first', ship: null } }));
    expect([s.w.taken, s.snap().content.duel?.sinking ?? null]).toEqual([0, null]);
  });

  test('a ship of her fleet in the catch is held and carried round and in; out of it, let go; at the eye, lost', () => {
    const s = sea();
    const p = WHIRLPOOLS[0]!;
    const cog = { craft: { kind: 'cog', ship: 4 }, x: p.x + p.r * 0.5, z: p.z, heading: 0 };
    claimShips(s.ctx(), 'test', () => [cog]);
    const her = { x: p.x + p.r + 12, z: p.z, heading: 0, craft: { kind: 'frigate', ship: 1 } };
    s.run(0.3, () => tellHer(s.ctx(), her));
    const g = heldOf(s.ctx(), 'cog-4');
    expect(g).not.toBeNull();
    // Carried round (anticlockwise from above: north from her east side) and in, the pull a third of a second ahead.
    expect(g!.x).toBeLessThan(cog.x + 0.2);
    expect(Math.abs(g!.z - cog.z)).toBeGreaterThan(0.2);
    cog.x = p.x + p.r * 0.9;
    s.run(0.3, () => tellHer(s.ctx(), her));
    expect(heldOf(s.ctx(), 'cog-4')).toBeNull();
    cog.x = p.x + 0.2;
    s.run(0.3, () => tellHer(s.ctx(), her));
    expect(s.w.told.some((t) => t.what === 'lost' && !t.helm)).toBe(true);
  });

  test('a broken bag never throws', () => {
    for (const bad of [null, 3, 'x', { seen: 'maw', taken: 'many' }, { seen: [1, 'nowhere', 'maw', 'maw'], taken: -3 }])
      expect(() => whirlpool.read(bad)).not.toThrow();
    expect(whirlpool.read({ seen: [1, 'nowhere', 'maw', 'maw'] }).seen).toEqual(['maw']);
  });

  test.runIf(FULL)('its scene opens as the shell opens it: her frigate at the helm, the Maw off her bow', () => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    const v = r.boot.state.voyage as { craft?: number; ships?: Record<string, { x: number; z: number }> };
    expect(r.look).toMatchObject({ on: 'boat' });
    const at = Object.values(v.ships ?? {})[0]!;
    const maw = WHIRLPOOLS.find((w) => w.id === 'maw')!;
    const d = Math.hypot(at.x - maw.x, at.z - maw.z);
    expect(d).toBeGreaterThan(maw.r);
    expect(d).toBeLessThan(maw.r + POOL.sees);
  }, 60_000);
});
