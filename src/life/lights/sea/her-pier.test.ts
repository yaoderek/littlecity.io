// (Sea 19h) The guide's pier and the scenes' are one search over one sea (pier-run.ts `herRuns`). On seeds 7 and 12,
// the town as `boat-pier` opens it: the run the guide marks, with what the guide is given in the game (the finds'
// list `findsFromPlan`, the voyage's berth `berthOf` as `createVoyage` lays it, the towns' own list, the wreck as the
// beach lays her), is the very run `herPier` builds in `boat-mend`. And it is looked for after the frame
// (`pierSearch`, on a fake clock): the frame a block is placed in returns before the search runs; the squares follow.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { key, keyX, keyY, keyZ, setMapSize, type CellKey } from '@/core/grid';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { findsFromPlan } from '@/life/lights/finds/finds';
import { herRuns, pierSearch, pierTown, type HerTown, type P2 } from './pier-run';
import boatMend from './boat-mend.scene';
import boatPier from './boat-pier.scene';

const NOW = 1_700_000_000_000;

/** The town of `boat-pier` on `seed` as the guide is given it in the game (src/ui/lights/guide `findPier`). */
function guideTown(seed: number): HerTown {
  const r = readyScene(boatPier.from, seed, NOW, [], boatPier);
  const plan = r.boot.plan, height = r.boot.terrain.height, size = plan.size, blocks = r.boot.world.blocks;
  const finds = findsFromPlan(plan);
  // (The voyage's berth: createVoyage's, the blocks at the water's level and the wrecks solid; sea/start.ts `atSeaOf`.)
  const atSea: number[] = [];
  for (const c of blocks.keys()) if (keyY(c) === 0) atSea.push(keyX(c) + keyZ(c) * size);
  const wreck = layBeach(r.boot.terrain, plan.landing, seed).wreck;
  const from = berthOf(plan, solidOf(size, height, atSea, plan.finds.filter((f) => f.kind === 'wreck')).solid, wreck);
  return { height, blocks, finds, from, towns: plan.towns ?? [], wreck };
}

/** The Docks `herPier` built in `boat-mend` on `seed`. */
function scenePier(seed: number): P2[] {
  const r = readyScene(boatMend.from, seed, NOW, [], boatMend);
  const out: P2[] = [];
  for (const [c, b] of r.boot.world.blocks) if ((b as { kind?: string }).kind === 'dock') out.push({ x: keyX(c), z: keyZ(c) });
  return out;
}

const cols = (run: readonly P2[]): string[] => run.map((q) => `${q.x},${q.z}`).sort();

describe("her pier: the guide's search is the scenes' (Sea 19h)", () => {
  beforeAll(async () => void (await loadContentRules()));
  afterAll(() => setMapSize(48));
  for (const seed of [7, 12])
    test(`seed ${seed}: the run the guide marks is the one boat-mend builds`, () => {
      const town = guideTown(seed);
      const guide = herRuns(town, 10)[0];
      expect(guide, `seed ${seed}: the guide marks a run`).toBeTruthy();
      expect(town.finds.some((f) => f.kind === 'wreck'), `seed ${seed}: the wrecks at sea are in the guide's sea`).toBe(true);
      expect(cols(guide!)).toEqual(cols(scenePier(seed)));
    }, 120_000);
});

describe('her pier is looked for after the frame, never inside an edit (Sea 19h)', () => {
  beforeAll(async () => void (await loadContentRules()));
  afterAll(() => setMapSize(48));
  for (const seed of [7, 12])
    test(`seed ${seed}: placing a block returns before the search runs; the squares follow; a town looked at already is answered at once`, () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      try {
        const town0 = guideTown(seed);
        const blocks = new Map(town0.blocks as Map<CellKey, unknown>);
        const town = { ...town0, blocks };
        let finds = 0;
        const ms = { frame: [] as number[], search: [] as number[] };
        const search = pierSearch({
          town: () => pierTown(blocks.keys(), town.from),
          find: () => {
            finds++;
            const t0 = performance.now();
            const run = herRuns(town, 10)[0] ?? null;
            ms.search.push(performance.now() - t0);
            return run;
          },
        });
        // (The guide's frame: it asks for the run the frame the town has changed in.)
        const frame = (): P2[] | null | undefined => {
          const t0 = performance.now();
          const run = search.ask();
          ms.frame.push(performance.now() - t0);
          return run;
        };
        // The pier step comes on: nothing marked in its frame; the search runs after it, and the squares follow.
        expect(frame()).toBeUndefined();
        expect(finds).toBe(0);
        expect(search.waiting()).toBe(true);
        expect(frame()).toBeUndefined();
        vi.runAllTimers();
        expect(finds).toBe(1);
        const first = frame();
        expect(first, `seed ${seed}: her run found`).toBeTruthy();
        // She places a House on land by the wreck: the frame of the edit returns before the search runs.
        const w = town.wreck, h = town.height, size = Math.round(Math.sqrt(h.length));
        let house: CellKey | null = null;
        for (let r = 2; r < 12 && house === null; r++)
          for (let dz = -r; dz <= r && house === null; dz++)
            for (let dx = -r; dx <= r && house === null; dx++) {
              const x = Math.floor(w.x) + dx, z = Math.floor(w.z) + dz, y = h[x + z * size] ?? 0;
              if (y > 0 && !blocks.has(key(x, y, z))) house = key(x, y, z);
            }
        expect(house).not.toBeNull();
        blocks.set(house!, { kind: 'house' });
        expect(frame()).toBeUndefined();
        expect(finds).toBe(1);
        vi.runAllTimers();
        expect(finds).toBe(2);
        const again = frame();
        expect(again && cols(again)).toEqual(cols(first!));
        // Taken down again: that town was looked at, and is answered in the frame itself.
        blocks.delete(house!);
        expect(frame()).toEqual(first);
        expect(finds).toBe(2);
        // An answer found for a town that has changed since is dropped, and looked for again.
        blocks.set(house!, { kind: 'house' });
        blocks.set(key(Math.floor(w.x), 9, Math.floor(w.z)), { kind: 'house' });
        expect(frame()).toBeUndefined();
        blocks.delete(key(Math.floor(w.x), 9, Math.floor(w.z)));
        vi.runAllTimers();
        expect(finds).toBe(2);
        console.log(`seed ${seed}: the frame asking ${ms.frame.map((t) => t.toFixed(2)).join(', ')} ms; the search after it ${ms.search.map((t) => t.toFixed(0)).join(', ')} ms`);
        expect(Math.max(...ms.frame)).toBeLessThan(20);
      } finally {
        vi.useRealTimers();
      }
    }, 120_000);
});
