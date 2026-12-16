// (Sea 23) Her boat comes to her new dock and lies still alongside it. The guide's dock step as a player has it
// (`ready=dock-guide`: mended, afloat at the landing's berth, no dock): her pier built where the guide marks it, of
// the shortest run the guide takes (its three squares) and the longest (that run carried on out to sea while it is
// still one pier), on seeds 7 and 12. She comes round over the water (the voyage's `coming`, ./alongside.ts), lies
// alongside it, clear of every dock's cells, and stays put for 20 s once moored.
//
// Before: her berth's move reused the beach launch's way, which ends only with her bow turned to the berth's
// heading; lying a hand's width off the pier she could not swing there, so the way never ended and her heading was
// set back every frame: the jitter, and her hull in the planks (Derek, 2026-12-15).
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { key, setMapSize } from '@/core/grid';
import { readyScene, type Stage } from '@/app/lights-ready';
import { defineScene } from '@/app/ready/scene';
import dockGuide from '@/app/ready/half-hour/dock-guide.scene';
import { loadContentRules } from '@/empire/lights/shared/content';
import { builtOnWater, depthIn } from '@/empire/voyage/solid';
import { hullOf } from '@/empire/voyage/sailing';
import { createVoyage, type Voyage } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { herPier, tellSea } from '../scenes';
import type { P2 } from '../pier-run';

const NOW = 1_700_000_000_000;
const CALM = { dirX: 1, dirZ: 0, strength: 0.8 };
const DT = 1 / 30;
const [LONG, BEAM] = hullOf('first');

beforeAll(async () => void (await loadContentRules()));
afterAll(() => setMapSize(48));

/** The dock-guide scene as the shell opens it, its stage kept, and her voyage made as sea/start.ts makes it. */
function open(seed: number): { st: Stage; v: Voyage; atSea: () => number[] } {
  let st!: Stage;
  const keep = defineScene({ id: 'moor-probe', name: 'moor', sees: 'moor', from: 'voyage', make: (kit) => ((st = kit.st), dockGuide.make(kit)) });
  const r = readyScene('voyage', seed, NOW, [], keep);
  tellSea(st);
  st.look();
  const plan = st.g.plan, height = st.g.terrain.height;
  const atSea = (): number[] => builtOnWater(st.b.world.blocks.keys(), height, plan.size, st.b.world.blocks);
  const field = { look: () => false, seen: () => true, version: 0 };
  const wreck = layBeach(st.g.terrain, plan.landing, seed).wreck;
  const v = createVoyage({ plan, height, material: st.g.terrain.material, atSea: atSea(), field, rules: st.e, saved: r.boot.state.voyage ?? null, wreck });
  return { st, v, atSea };
}

/** The guide's run carried on out to sea, a square at a time, while the water is open and it is still her pier. */
function carryOn(st: Stage, run: readonly P2[]): P2[] {
  const size = st.g.plan.size, h = st.g.terrain.height;
  const a = run[0]!, b = run[run.length - 1]!;
  const dx = Math.sign(b.x - a.x), dz = Math.sign(b.z - a.z);
  const out: P2[] = [];
  // Seaward is the end with water past it (her pier's head).
  for (const [end, sx, sz] of [[b, dx, dz], [a, -dx, -dz]] as const) {
    for (let k = 1; k <= 8; k++) {
      const x = end.x + sx * k, z = end.z + sz * k;
      if (h[x + z * size] !== 0 || st.b.world.blocks.has(key(x, 0, z))) break;
      st.b.block('dock', x, 0, z);
      st.look();
      if (!st.e.pierBerth()) {
        st.b.erase(x, 0, z);
        st.look();
        break;
      }
      out.push({ x, z });
    }
    if (out.length) break;
  }
  return out;
}

const depth = (v: Voyage): number => depthIn(v.solid, { x: v.first.x, z: v.first.z, heading: v.first.heading, long: LONG, beam: BEAM });

describe('her boat lies still alongside her new dock (Sea 23)', () => {
  for (const seed of [7, 12])
    for (const length of ['shortest', 'longest'] as const)
      test(`seed ${seed}, the ${length} pier the guide takes: she comes round, lies alongside clear of the docks, and stays put`, () => {
        const { st, v, atSea } = open(seed);
        for (let t = 0; t < 3; t += DT) v.step(DT, CALM);
        expect(v.repaired).toBe(true);
        const run = herPier(st, seed);
        expect(run, `seed ${seed}: the guide marks a pier`).toBeTruthy();
        const more = length === 'longest' ? carryOn(st, run!) : [];
        if (length === 'longest') expect(more.length, `seed ${seed}: the run goes on out to sea`).toBeGreaterThan(0);
        v.world(atSea());
        const pb = st.e.pierBerth()!;
        expect(pb).toBeTruthy();
        // On her way: never deeper in a dock than a hair, and she is moored within 40 s.
        let worst = 0, t = 0;
        for (; t < 40 && (t < 0.2 || v.coming || v.launching || v.mooring); t += DT) {
          v.step(DT, CALM);
          worst = Math.max(worst, depth(v));
        }
        expect(v.coming || v.launching || v.mooring, `seed ${seed}: moored within 40 s`).toBeFalsy();
        expect(worst, `seed ${seed}: never in a dock on her way`).toBeLessThanOrEqual(0.05);
        // Alongside: at her berth by the pier (either way round), her hull clear of every dock's cells.
        expect(Math.hypot(v.first.x - pb.x, v.first.z - pb.z), `seed ${seed}: at her berth`).toBeLessThan(0.3);
        const along = (((v.first.heading - pb.heading) % 180) + 180) % 180;
        expect(Math.min(along, 180 - along), `seed ${seed}: her bow along the pier, either way`).toBeLessThan(10);
        expect(depth(v)).toBeLessThanOrEqual(0.02);
        const docks = [...run!, ...more];
        const near = Math.min(...docks.map((q) => Math.hypot(q.x + 0.5 - v.first.x, q.z + 0.5 - v.first.z)));
        expect(near, `seed ${seed}: alongside, not off it`).toBeLessThan(1.5);
        // Still: no change over 20 s.
        const at = { x: v.first.x, z: v.first.z, heading: v.first.heading };
        for (let s = 0; s < 20; s += DT) {
          v.step(DT, CALM);
          expect(v.first.x).toBe(at.x);
          expect(v.first.z).toBe(at.z);
          expect(v.first.heading).toBe(at.heading);
        }
      }, 120_000);
});
