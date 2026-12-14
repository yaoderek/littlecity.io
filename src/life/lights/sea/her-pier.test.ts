// (Sea 19h) The guide's pier and the scenes' are one search over one sea (pier-run.ts `herRuns`). On seeds 7 and 12,
// the town as `boat-pier` opens it: the run the guide marks, with what the guide is given in the game (the finds'
// list `findsFromPlan`, the voyage's berth `berthOf` as `createVoyage` lays it, the towns' own list, the wreck as the
// beach lays her), is the very run `herPier` builds in `boat-mend`.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { findsFromPlan } from '@/life/lights/finds/finds';
import { herRuns, type HerTown, type P2 } from './pier-run';
import boatMend from './boat-mend.scene';
import boatPier from './boat-pier.scene';

const NOW = 1_700_000_000_000;

/** The town of `boat-pier` on `seed` as the guide is given it in the game (src/ui/lights/guide `findPier`). */
export function guideTown(seed: number): HerTown {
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
