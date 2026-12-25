// The opening film's places, built off the page's thread (Slice 07): the wonders by their own recipes, drawn by the town's own
// generators and packed small. The game's world is never touched: this worker has a map of its own. Owner: Slice.

import { allChunks, CELL_H, key, type CellKey } from '@/core/grid';
import type { Terrain, World } from '@/core/world';
import { allGenerators, allParts } from '@/gen/discover';
import type { MeshData } from '@/gen/mesh';
import { resolveShape } from '@/resolve/index';
import { emptyWorld } from '@/world/world';
import type { Wonder } from '@/world/big/wonders';
import { newFrames, PARTS, REST, stand } from '../../fighting/wonder-fights/colossus/bones';
import { unpack } from '../../fighting/wonder-fights/colossus/giant';
import url from '../../fighting/wonder-fights/colossus/giant.bin?url';
import { pack, type Packed } from '../../films/ink/pack';
import { giantCells, makeColossus } from '../../wonders/colossus';
import { islesFalls, makeFloatingIsles } from '../../wonders/floating-isles';
import { makeGreatLighthouse } from '../../wonders/great-lighthouse';
import { onOwnMap } from '../../wonders/kit';
import { makeSkyVillage } from '../../wonders/sky-village';
import { makeWorldTree } from '../../wonders/world-tree';

export type SetName = 'great' | 'colossus' | 'village' | 'tree' | 'isles' | 'giant';
export interface SetOut {
  name: SetName;
  parts: { packed: Packed; at: number[] }[];
  /** Its light, about its middle. */
  light: [number, number, number];
  marks?: number[][];
}

/** The sea's own sheet and its foam: the film has a sea of its own. */
const SEA = new Set([11, 24, 40]);
const post = (self as unknown as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage.bind(self);

function draw(w: Wonder, without: ReadonlySet<CellKey> = new Set()): MeshData[] {
  const terrain: Terrain = { seed: 1, height: w.height, material: w.material };
  const world: World = { ...emptyWorld(1, 2), blocks: new Map(w.blocks.filter(([c]) => !without.has(c))), floors: new Map(w.floors), edges: new Map(w.edges) } as World;
  const shape = resolveShape(world, terrain), gen = allGenerators(), parts = allParts(), out: MeshData[] = [];
  for (const s of shape.structures.values()) out.push(gen.build(s, shape, parts).mesh);
  for (const l of gen.layers()) for (const c of allChunks()) out.push(l.build(c, shape, parts).mesh);
  return out;
}
function wonder(name: SetName, make: () => Wonder, without?: () => ReadonlySet<CellKey>, marks?: number[][]): void {
  const w = make(), half = w.across / 2;
  const packed = pack(onOwnMap(w.across, () => draw(w, without?.())), SEA);
  const at = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -half, 0, -half, 1];
  send({ name, parts: [{ packed, at }], light: [w.light.x + 0.5 - half, (w.light.y + 0.6) * CELL_H, w.light.z + 0.5 - half], ...(marks ? { marks } : {}) });
}
const send = (o: SetOut): void => post(o, o.parts.map((p) => p.packed.bytes));

async function giant(): Promise<void> {
  const r = await fetch(url);
  if (!r.ok || !r.body) return;
  const it = unpack(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
  let step = it.next();
  while (!step.done) step = it.next();
  // (Its head turned up a little and its eyes wide: it is awake, and proud, while the lights burn.)
  const frames = stand({ ...REST, lids: 1, wrath: -0.1, nod: 0.06 }, newFrames());
  send({ name: 'giant', parts: PARTS.flatMap((p) => (step.value as { near: Map<string, MeshData> }).near.has(p) ? [{ packed: pack([(step.value as { near: Map<string, MeshData> }).near.get(p)!]), at: [...frames[p]] }] : []), light: [14, 50, 0] });
}

const MAKE: Record<SetName, () => void | Promise<void>> = {
  great: () => wonder('great', makeGreatLighthouse),
  colossus: () => wonder('colossus', makeColossus, () => new Set(giantCells().map(([x, y, z]) => key(x, y, z)))),
  village: () => wonder('village', makeSkyVillage),
  tree: () => wonder('tree', makeWorldTree),
  isles: () => wonder('isles', makeFloatingIsles, undefined, islesFalls().map((f) => [f.x - 28 + 0.5, f.y * CELL_H, f.z - 28 + 0.5, f.dx, f.dz])),
  giant,
};
self.addEventListener('message', (e: MessageEvent<SetName[]>) => {
  void (async () => {
    for (const n of e.data) {
      try {
        await MAKE[n]();
      } catch (error) {
        console.error(`the opening's '${n}' could not be built`, error);
      }
    }
    post('done');
  })();
});
