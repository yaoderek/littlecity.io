// (Platform 44) What every new Empire starts from, written down (src/app/baked-world.ts reads it). Run by tools/build-empire-beta.mjs.
import '@/life/lights/towns/grow';
import { allPorts } from '@/world/big/ports';
import { loadContentRules } from '@/empire/lights/shared/content';
import { loadContentShows } from '@/life/discover';
import type { BakedPlans } from '@/app/baked-world';
import { cutCity, FIRST_SHAPES, readied, THE_WORLD } from '@/app/lights';
import { columnIndex, keyX, keyZ } from '@/core/grid';
import { fromPlain, toPlain } from '@/core/plain';
import type { Block, World } from '@/core/world';
import { lightsOf } from '@/empire/light';
import { BUILDINGS, levelsOf } from '@/life/lights/fighting/last-battle/city';
import { allStretches, rowColumns, wallColumns } from '@/life/lights/wonders/walled-city/whole';
import { cutResult } from '@/resolve/district-pieces';
import { districtJob, planOf, runDistrict } from '@/resolve/district-work';
import { districtsOf, keyOf, SHAPE_NEAR } from '@/resolve/districts';
import { ownLand } from '@/resolve/own-land';
import { sumOf, type ReadyDistrict } from '@/resolve/ready-made';
import { packRuns, packWorld, unpackRuns, unpackWorld } from '@/world/big/baked';
import { EMPIRE_SIZE, generateEmpireWorldSoon, LANDING, type EmpireWorld } from '@/world/big/empire-world';

/** As words, whatever order its fields were written in: to compare. */
const plain = (_: string, v: unknown): unknown =>
  v instanceof Map ? [...(v as Map<unknown, unknown>)]
  : ArrayBuffer.isView(v) ? Buffer.from(v.buffer as ArrayBuffer, v.byteOffset, v.byteLength).toString('base64')
  : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v;

/** Made as the page makes it (src/app/lights.ts bootOf): its content there first. */
export async function bake(): Promise<Uint8Array> {
  await Promise.all([loadContentRules(), loadContentShows()]);
  cutCity();
  const g = await generateEmpireWorldSoon(THE_WORLD, { landing: LANDING }, Promise.resolve()), world = packWorld(g, LANDING);
  // (Never shipped unread: the page opens what is read here.)
  const read = unpackWorld(world.slice().buffer, THE_WORLD, LANDING);
  for (const k of ['world', 'terrain', 'plan', 'ports'] as const) if (JSON.stringify(read?.[k], plain) !== JSON.stringify(g[k], plain)) throw new Error(`the world read back is not the world made: its ${k}`);
  const plans: BakedPlans = { ...districts(g), walls: wallColumns(), rows: rowColumns(), levels: BUILDINGS.map((b) => [b.id, levelsOf(b).map((l) => [...l])]) };
  const file = packRuns([world, allStretches(), new TextEncoder().encode(toPlain(plans))]);
  const said = unpackRuns(file.buffer)![2];
  if (toPlain(fromPlain(new TextDecoder().decode(said))) !== toPlain(plans)) throw new Error('the plans read back are not those worked out');
  return file;
}

/** The districts a new Empire's first shape has (FIRST_SHAPES round the fire), the dressing of the one she lands on, and the lights of the rest she starts by. */
function districts(g: EmpireWorld): Pick<BakedPlans, 'districts' | 'lights'> {
  const boot = readied({ ...g, seen: new Uint8Array(0), state: { landing: LANDING, ports: allPorts(g) }, say: [], keeps: false, shelf: null, fresh: true });
  const { list, owner } = districtsOf(boot.world, boot.terrain), { fire } = boot.plan.landing, w = boot.world;
  const lights: BakedPlans['lights'] = [];
  const near = list.flatMap((spec, i): ReadyDistrict[] => {
    const [x0, z0, x1, z1] = spec.box, far = Math.hypot(Math.max(x0 - fire.x, 0, fire.x - x1), Math.max(z0 - fire.z, 0, fire.z - z1));
    if (far > SHAPE_NEAR) return [];
    const here = (c: number): boolean => owner[columnIndex(keyX(c), keyZ(c))] === i;
    const world: World = { ...w, blocks: new Map<number, Block>([...w.blocks].filter(([c]) => here(c))), floors: new Map([...w.floors].filter(([c]) => here(c))), edges: new Map([...w.edges].filter(([e]) => here(e >> 1))) };
    const land = ownLand(boot.terrain, spec.own), job = districtJob(0, false, EMPIRE_SIZE, { no: 0, spec, world, terrain: land }, {}), plan = planOf(job);
    if (far > FIRST_SHAPES) {
      for (const l of lightsOf(world, plan, [], boot.plan.towns ?? [])) if (/^(s|lh):/.test(l.id)) lights.push([plan.structures.get(Number(l.id.split(':')[1]))!.cells[0]!, l]);
      return [];
    }
    const shape = runDistrict(job, plan), dressed = far === 0 ? runDistrict({ ...job, dress: true }, plan) : null;
    // (`trace`: what each rule did, for the scenario checks alone.)
    const all = { ...shape, shape: { ...shape.shape!, trace: [] }, dressing: dressed && { ...dressed.dressing!, trace: [] }, facts: dressed?.facts ?? shape.facts };
    return [{ key: keyOf(spec), sum: sumOf(world, land), ...cutResult(all) }];
  });
  return { districts: near, lights };
}
