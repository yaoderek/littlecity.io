// The Great Lighthouse for the opening film, built off the page's thread (Slice 07): by its own recipe, drawn by the town's own
// generators and packed small. The game's world is never touched: this worker has a map of its own. Owner: Slice.

import { allChunks, CELL_H } from '@/core/grid';
import type { Terrain, World } from '@/core/world';
import { allGenerators, allParts } from '@/gen/discover';
import type { MeshData } from '@/gen/mesh';
import { resolveShape } from '@/resolve/index';
import { emptyWorld } from '@/world/world';
import type { Wonder } from '@/world/big/wonders';
import { pack, type Packed } from '../../films/ink/pack';
import { makeGreatLighthouse } from '../../wonders/great-lighthouse';
import { onOwnMap } from '../../wonders/kit';

export interface SetOut {
  name: string;
  parts: { packed: Packed; at: number[] }[];
  /** Its light, about its middle. */
  light: [number, number, number];
}

/** The sea's own sheet and its foam: the film has a sea of its own. */
const SEA = new Set([11, 24, 40]);
const post = (self as unknown as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage.bind(self);

function draw(w: Wonder): MeshData[] {
  const terrain: Terrain = { seed: 1, height: w.height, material: w.material };
  const world: World = { ...emptyWorld(1, 2), blocks: new Map(w.blocks), floors: new Map(w.floors), edges: new Map(w.edges) } as World;
  const shape = resolveShape(world, terrain), gen = allGenerators(), parts = allParts(), out: MeshData[] = [];
  for (const s of shape.structures.values()) out.push(gen.build(s, shape, parts).mesh);
  for (const l of gen.layers()) for (const c of allChunks()) out.push(l.build(c, shape, parts).mesh);
  return out;
}
function wonder(name: string, make: () => Wonder): void {
  const w = make(), half = w.across / 2;
  const packed = pack(onOwnMap(w.across, () => draw(w)), SEA);
  const at = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -half, 0, -half, 1];
  send({ name, parts: [{ packed, at }], light: [w.light.x + 0.5 - half, (w.light.y + 0.6) * CELL_H, w.light.z + 0.5 - half] });
}
const send = (o: SetOut): void => post(o, o.parts.map((p) => p.packed.bytes));

self.addEventListener('message', () => wonder('great', makeGreatLighthouse));
