// (Sea 28) Every order of building a shipyard up to its top tier, on the landings of seeds 7 and 12, by real edits as
// a player makes them (a part a click: ../../../../ui/interface.ts lays a part's pale squares at once), the rules
// looking after each: one yard from its slip on, the same key, its tier rising as each part's turn comes, and the guide
// never asking for a new yard. Also with a shore dock built first, Docks touching it and a house beside it.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene, type Stage } from '@/app/lights-ready';
import { defineScene } from '@/app/ready/scene';
import { mayBuild } from '@/empire/light';
import { loadContentRules } from '@/empire/lights/shared/content';
import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { HALF_HOUR } from '@/ui/lights/guide/half-hour';
import { factsAt } from '@/ui/lights/guide/steps';
import { setBuildGate } from '@/world/world';
import { buildTier, type TierSite } from './tiers';

const NOW = 1_700_000_000_000;
type Col = { x: number; z: number };
type Part = 'shed' | 'long' | 'quay' | 'loft';
const PIECE: Record<Part, { piece: 'dock' | 'house'; storeys: number }> = { shed: { piece: 'house', storeys: 1 }, long: { piece: 'dock', storeys: 1 }, quay: { piece: 'dock', storeys: 1 }, loft: { piece: 'house', storeys: 2 } };

beforeAll(async () => {
  await loadContentRules();
});

/** The yard step that asks for a new shipyard, as the guide reads it with `yards` standing. */
const asksNewYard = (yards: number): boolean =>
  HALF_HOUR.find((s) => s.id === 'yard-part')!.when(factsAt({ chapter: 3, yards, boat: { repaired: true, cost: 0, pier: true }, seen: new Set(['sailed']), yard: { part: 'slip', short: 0 } }));

/** A part laid as one click lays it: every column, the lower storeys first. */
function lay(st: Stage, part: Part, cols: readonly Col[], y: number): void {
  const { piece, storeys } = PIECE[part];
  for (let k = 0; k < storeys; k++)
    for (const c of cols) {
      try {
        st.b.block(piece, c.x, piece === 'dock' ? 0 : y + k, c.z, piece === 'house' ? { color: 0 } : {});
      } catch {
        // (Taken already: a storey that stands.)
      }
    }
  st.look();
}

interface Run {
  /** Each step's yards: their count, the first one's key and tier. */
  steps: { what: string; n: number; key: string | null; tier: number }[];
}

/** Plays a yard on one seed: the guided order first (recording where each part went), then each order asked for. */
function playSeed(seed: number, orders: readonly (readonly (Part | 'pier' | 'house')[])[]): { guided: Run; runs: Run[]; site: TierSite } {
  let out: { guided: Run; runs: Run[]; site: TierSite } | null = null;
  const scene = defineScene({
    id: 'sea28-orders',
    name: 'orders',
    sees: '',
    from: 'voyage',
    make({ st, look }) {
      tellSea(st);
      if (!st.e.boat.pier) herPier(st, seed);
      st.grant({ setGold: 50_000, setBlocks: 400 });
      const site = buildTier(st, 1) ?? buildTier(st, 1, 2);
      if (!site) throw new Error(`seed ${seed}: no place for a slip`);
      const slipWorld = st.b.world;
      setBuildGate((edit) => mayBuild(st.field, edit));
      try {
        const record = (r: Run, what: string): void => {
          const ys = st.e.yards();
          r.steps.push({ what, n: ys.length, key: ys[0]?.key ?? null, tier: ys[0]?.slip ?? 0 });
        };
        // The guided order: each part where the rules lay its squares (the guide's ghost), as she clicks it.
        const guided: Run = { steps: [] };
        record(guided, 'slip');
        const where: Partial<Record<Part, { cols: Col[]; y: number }>> = {};
        for (let i = 0; i < 4; i++) {
          const g = st.e.yards()[0]?.grow;
          if (!g || g.part === 'slip' || g.part === 'works' || !g.cols.length) break;
          where[g.part] = { cols: [...g.cols], y: g.y };
          lay(st, g.part, g.cols, g.y);
          record(guided, g.part);
        }
        // Every other order, from the slip again, with the parts where they went.
        const runs: Run[] = [];
        for (const order of orders) {
          st.b.world = slipWorld;
          st.look();
          const r: Run = { steps: [] };
          record(r, 'slip');
          for (const what of order) {
            if (what === 'pier') {
              // (Docks touching it: a run along the slip's far side and one against its head's corner.)
              const ax = site.ax, az = site.az;
              for (const i of [0, 1, 2]) lay(st, 'long', [{ x: site.x - ax + site.dx * i, z: site.z - az + site.dz * i }], 0);
            } else if (what === 'house') {
              // (A house of hers beside the yard: one House on the land beside the slip's head.)
              const ax = site.ax, az = site.az;
              const c = { x: site.x - ax * 2 - site.dx, z: site.z - az * 2 - site.dz };
              lay(st, 'shed', [c], Math.max(1, st.g.terrain.height[c.x + c.z * st.g.plan.size] ?? 1));
            } else {
              const w = where[what];
              if (w) lay(st, what, w.cols, w.y);
            }
            record(r, what);
          }
          runs.push(r);
        }
        out = { guided, runs, site };
      } finally {
        setBuildGate(null);
      }
      return look;
    },
  });
  readyScene(scene.from, seed, NOW, [], scene);
  return out!;
}

const ORDERS: readonly (readonly (Part | 'pier' | 'house')[])[] = [
  // (A shore dock first: the dock along the shore before the slip is run out.)
  ['shed', 'quay', 'long', 'loft'],
  ['quay', 'shed', 'long', 'loft'],
  ['loft', 'quay', 'long', 'shed'],
  ['long', 'loft', 'shed', 'quay'],
  // (Docks touching it, and a house beside it, between its parts.)
  ['pier', 'shed', 'house', 'long', 'pier', 'quay', 'loft'],
];

for (const seed of [7, 12])
  describe(`(Sea 28) a shipyard built in every order on seed ${seed}`, () => {
    test('one yard throughout, the same key, its tier rising, never asked for anew', { timeout: 240_000 }, () => {
      const { guided, runs } = playSeed(seed, ORDERS);
      // The guided order: a tier a part, to the top.
      expect(guided.steps.map((s) => s.tier)).toEqual([1, 2, 3, 4, 5]);
      const key = guided.steps[0]!.key;
      for (const r of [guided, ...runs]) {
        for (const s of r.steps) {
          expect(s.n, `${s.what} in ${r.steps.map((x) => x.what).join(',')}`).toBe(1);
          expect(s.key).toBe(key);
          expect(asksNewYard(s.n)).toBe(false);
        }
        const tiers = r.steps.map((s) => s.tier);
        for (let i = 1; i < tiers.length; i++) expect(tiers[i]).toBeGreaterThanOrEqual(tiers[i - 1]!);
        expect(tiers.at(-1)).toBe(5);
      }
    });
  });
