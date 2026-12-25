// The beaten giants' items as they change a ship's drawing (Fighting 33): one file each beside this one. Owner: Fighting.
// A ship is spawned with `item` (its place here, 0 or none: a plain ship); her parts ask `itemLivery` for her paint and give their
// finished mesh to `wearItem`, which paints what the livery did not reach and joins on what grows on her.
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { Rgb } from '@/parts/ground/kit';
import type { Livery } from '../empire/livery';
import type { SailDef, ShipRig } from '../rig';
import type { ItemDrawing } from './define';
import { drownedBell } from './drowned-bell';
import { livingHeart } from './living-heart';

/** By id, in the order they are numbered by (a new one goes last). */
export const ITEMS_DRAWN = { 'living-heart': livingHeart, 'drowned-bell': drownedBell } as const satisfies Record<string, ItemDrawing>;
export type DrawnItem = keyof typeof ITEMS_DRAWN;
const LIST = Object.values(ITEMS_DRAWN) as readonly ItemDrawing[];

/** The number a ship's spawn carries for an item (0: none, or one with no drawing of its own). */
export const itemIndex = (id: string | null | undefined): number => (id ? Object.keys(ITEMS_DRAWN).indexOf(id) + 1 : 0);
type Params = Readonly<Record<string, number>> | undefined;
export const itemOf = (params: Params): ItemDrawing | null => LIST[Math.round(params?.item ?? 0) - 1] ?? null;
export const itemDrawn = (index: number): ItemDrawing | null => LIST[index - 1] ?? null;

/** Her side's livery as her item paints it. */
export const itemLivery = (hers: Livery, params: Params): Livery => itemOf(params)?.livery(hers) ?? hers;

const GLOWS: ReadonlySet<number> = new Set([PATTERN.glow, PATTERN.glow | 128]);
const memo = new Map<string, Rgb>();

function joined(a: MeshData, b: MeshData): MeshData {
  const cat = <T extends Float32Array | Uint8Array | Uint16Array>(p: T, q: T): T => {
    const all = new (p.constructor as new (n: number) => T)(p.length + q.length);
    all.set(p);
    all.set(q, p.length);
    return all;
  };
  return {
    position: cat(a.position, b.position), normal: cat(a.normal, b.normal), color: cat(a.color, b.color), pattern: cat(a.pattern, b.pattern),
    inkId: cat(a.inkId, b.inkId), edge: cat(a.edge, b.edge), sway: cat(a.sway, b.sway),
  };
}

function tinted(mesh: MeshData, item: ItemDrawing, name: string): MeshData {
  const color = new Uint8Array(mesh.color);
  for (let i = 0, v = 0; i < color.length; i += 3, v++) {
    const glow = GLOWS.has(mesh.pattern[v]!), k = `${name}:${glow ? 1 : 0}:${(color[i]! << 16) | (color[i + 1]! << 8) | color[i + 2]!}`;
    let c = memo.get(k);
    if (!c) memo.set(k, (c = item.tint([color[i]!, color[i + 1]!, color[i + 2]!], glow)));
    [color[i], color[i + 1], color[i + 2]] = c;
  }
  return { ...mesh, color };
}

/** Her hull's finished mesh, as her item has it (the very mesh when she has none). */
export function wearItem(mesh: MeshData, params: Params, rig: ShipRig): MeshData {
  const item = itemOf(params);
  if (!item) return mesh;
  const b = new MeshBuilder({ ink: `ship-item-${Math.round(params!.item!)}` });
  item.hull(b, rig);
  return joined(tinted(mesh, item, String(params!.item)), b.build());
}

/** What her item hangs on a yard (into the yard's own mesh). */
export function itemYard(b: MeshBuilder, params: Params, sail: SailDef, along: 'x' | 'z', from: number, to: number): void {
  itemOf(params)?.yard?.(b, sail, along, from, to);
}
