// (Sea 19f) Lanes from any pier: the player puts her pier wherever the guide allows, and her ships and the trader
// come and go on every lane from there. On seeds 7 and 12, the town as `boat-pier` opens it (no pier of hers yet),
// for each run of three squares `pierRuns` offers (the first twelve, in sight first, as the guide and the scenes take
// them): three Docks laid there, her berth alongside its head (`lieAt`, as the rules lay her), the trader's ways from
// that berth to the towns (`traderWay`), laid round what is solid for a cog (`SeaRoute.round`, keepoff.ts `layRound`).
// Then her cog on a route and the trader's cog sail each lane out and home as the game steps them (the Keeper,
// turned at 1.6 under way and 0.6 held, as solid-check.test.ts drives them). Every run comes to the far end, and
// no step lays a hull in anything solid. (Sea 19g) The lanes are pier-run.ts `pierLanes`, the very ones `pierRuns`
// refuses a run by: each lane's end at her pier lies within SHORT (one column) of her hull lying alongside it.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { key, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { Keeper, laneOf } from '@/empire/voyage/keepoff';
import { hullOf } from '@/empire/voyage/sailing';
import { depthIn, SOLID_TOL } from '@/empire/voyage/solid';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { columnTops, HOME_VIEW, lieAt, offLie, pierLanes, pierRuns, pierSea, SHORT } from './pier-run';
import boatPier from './boat-pier.scene';
import { FULL } from '../../../../tests/helpers/tier';

const NOW = 1_700_000_000_000;
/** The runs looked at on each seed (the guide marks the first; a player may take any). */
const RUNS = 12;

interface Lanes {
  runs: number;
  arrived: number;
  stops: string[];
  through: string[];
  /** (Sea 19g) How far each lane's end at her pier lies off her hull lying at her berth, and from her berth's middle;
   *  and its end at the town from the town's berth (columns). */
  short: { town: string; pier: number; centre: number; far: number }[];
}

function anyPier(seed: number): { pier: string; lanes: Lanes }[] {
  const r0 = readyScene(boatPier.from, seed, NOW, [], boatPier);
  const plan = r0.boot.plan, h = r0.boot.terrain.height, size = plan.size;
  const blocks = r0.boot.world.blocks;
  const inb = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size;
  const water = (x: number, z: number): boolean => inb(x, z) && h[x + z * size] === 0;
  const ground = { water, land: (x: number, z: number) => inb(x, z) && h[x + z * size]! > 0, block: (c: number) => blocks.has(c as never) };
  const wrecks = plan.finds.filter((f) => f.kind === 'wreck');
  const atSea: number[] = [];
  for (const c of blocks.keys()) {
    const x = keyX(c), z = keyZ(c);
    if (inb(x, z) && (keyY(c) === 0 || h[x + z * size] === 0)) atSea.push(x + z * size);
  }
  const wreck = layBeach(r0.boot.terrain, plan.landing, seed).wreck;
  const from = berthOf(plan, solidOf(size, h, atSea, wrecks).solid, wreck);
  const sea = pierSea({ size, height: h, blocks: blocks.keys(), wrecks, from, towns: plan.towns ?? [] });
  const runs = pierRuns(ground, wreck, { sea, max: RUNS, view: { ...HOME_VIEW, top: columnTops(size, h, blocks.keys()) } });
  const [cl, cb] = hullOf('cog');
  const out: { pier: string; lanes: Lanes }[] = [];
  for (const run of runs) {
    const pier = `${run[0]!.x},${run[0]!.z} to ${run[2]!.x},${run[2]!.z}`;
    const cells = run.map((q) => key(q.x, 0, q.z));
    const lie = lieAt(run, water, (c) => cells.includes(c) || blocks.has(c));
    expect(lie, `seed ${seed}, pier ${pier}: she lies alongside it`).not.toBeNull();
    // (Sea 19g) The lanes as pier-run.ts lays them to refuse a run: one source.
    const laid = pierLanes(sea, run, lie!);
    expect(laid, `seed ${seed}, pier ${pier}: lanes laid`).not.toBeNull();
    const solid = laid!.solid;
    const lanes: Lanes = { runs: 0, arrived: 0, stops: [], through: [], short: [] };
    for (const { town, way: r } of laid!.lanes) {
      const p0 = r.points[0]!, p1 = r.points[r.points.length - 1]!;
      lanes.short.push({ town: `${town.x},${town.z}`, pier: offLie(lie!, p0), centre: Math.hypot(p0.x - lie!.x, p0.z - lie!.z), far: Math.hypot(p1.x - town.x, p1.z - town.z) });
      for (const craft of ['ship', 'trader'] as const)
        for (const back of [false, true]) {
          // (As the game sails them: her ship 1.6 short of each end, the trader 1.6 short of the town's.)
          const ship = craft === 'ship';
          const lane = laneOf(r, ship ? 1.6 : 0, back);
          const length = r.length - (ship ? 3.2 : 1.6);
          const way1 = back ? (s: number) => lane(length - s) : lane;
          const k = new Keeper(cl, cb, way1, 0);
          let made = true, worst = 0, where = '';
          for (let s = 0; s < length / 1.8 + 30 && k.s < length - 1e-6; s += 0.1) {
            const at = k.step(way1, length, Math.min(length, k.s + 0.18), 0.1, [], solid, made ? 1.6 : 0.6);
            made = !at.held;
            const d = depthIn(solid, { x: at.x, z: at.z, heading: at.heading, long: cl, beam: cb });
            if (d > worst) [worst, where] = [d, `${at.x.toFixed(1)},${at.z.toFixed(1)}`];
          }
          const what = `pier ${pier}, ${craft} to the town at ${town.x},${town.z} ${back ? 'home' : 'out'}`;
          lanes.runs++;
          if (worst > SOLID_TOL) lanes.through.push(`${what}: ${worst.toFixed(2)} deep at ${where}`);
          if (k.s >= length - 0.5) lanes.arrived++;
          else lanes.stops.push(`${what}: held at ${k.s.toFixed(1)} of ${length.toFixed(1)}, ${k.x.toFixed(1)},${k.z.toFixed(1)}${r.walled ? ' (walled)' : ''}`);
        }
    }
    out.push({ pier, lanes });
  }
  return out;
}

// (Platform 32) The full run's (minutes of sailing). KNOWN RED for the Sea owner on lights/main a552a7bf: on seed 7 a ship
// or the trader is held partway along a lane to the first town (about (350,407) and (310,356)); cause not found, World 12
// suspected. A player may see a cog or the trader stop on its way: look with a picture.
describe.runIf(FULL)('Sea 19f: lanes from any pier', () => {
  beforeAll(async () => void (await loadContentRules()));
  afterAll(() => setMapSize(48));
  for (const seed of [7, 12])
    test(`seed ${seed}: from each pier the guide may mark, her ship and the trader come and go on every lane`, () => {
      const all = anyPier(seed);
      process.stderr.write(`seed ${seed}: ${all.length} piers, ${all.map((p) => `${p.pier}: ${p.lanes.arrived} of ${p.lanes.runs}`).join('; ')}\n`);
      for (const p of all)
        process.stderr.write(`seed ${seed}, pier ${p.pier}: lane ends off her hull ${p.lanes.short.map((l) => l.pier.toFixed(2)).join(' ')}, from her middle ${p.lanes.short.map((l) => l.centre.toFixed(2)).join(' ')}; from the town's ${p.lanes.short.map((l) => l.far.toFixed(2)).join(' ')}\n`);
      expect(all.length).toBeGreaterThan(3);
      for (const p of all) expect(p.lanes.runs, `pier ${p.pier}: lanes`).toBeGreaterThan(3);
      expect(all.flatMap((p) => p.lanes.stops)).toEqual([]);
      expect(all.flatMap((p) => p.lanes.through)).toEqual([]);
      // (Sea 19g) Every run offered: each lane comes right in to her pier, never more than SHORT off her hull.
      expect(all.flatMap((p) => p.lanes.short.filter((l) => l.pier > SHORT).map((l) => `pier ${p.pier}, to ${l.town}: ${l.pier.toFixed(2)} off`))).toEqual([]);
    }, 230_000);
});
