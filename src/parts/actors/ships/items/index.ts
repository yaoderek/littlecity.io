// The beaten giants' items as they change a ship's drawing (Fighting 33): one file each beside this one. Owner: Fighting.
// A ship is spawned with `item` (its place here, 0 or none: a plain ship); her parts ask `itemLivery` for her paint and give their
// finished mesh to `wearItem`, which paints what the livery did not reach and joins on what grows on her.
// While the change goes over her as it is fitted (`turn`, 1 to TURNS - 1; 0: it is done) she is part one ship and part the other.
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { Rgb } from '@/parts/ground/kit';
import type { Livery } from '../empire/livery';
import type { SailDef, ShipRig } from '../rig';
import type { ItemDrawing } from './define';
import { anglersLamp } from './anglers-lamp';
import { bronzeFist } from './bronze-fist';
import { drownedBell } from './drowned-bell';
import { krakensArm } from './krakens-arm';
import { livingHeart } from './living-heart';
import { serpentsCrest } from './serpents-crest';
import { sirensShell } from './sirens-shell';
import { skyAnchor } from './sky-anchor';

/** By id, in the order they are numbered by (a new one goes last). */
export const ITEMS_DRAWN = { 'living-heart': livingHeart, 'drowned-bell': drownedBell, 'sky-anchor': skyAnchor, 'bronze-fist': bronzeFist, 'krakens-arm': krakensArm, 'serpents-crest': serpentsCrest, 'anglers-lamp': anglersLamp, 'sirens-shell': sirensShell } as const satisfies Record<string, ItemDrawing>;
export type DrawnItem = keyof typeof ITEMS_DRAWN;
const LIST = Object.values(ITEMS_DRAWN) as readonly ItemDrawing[];

/** The number a ship's spawn carries for an item (0: none, or one with no drawing of its own). */
export const itemIndex = (id: string | null | undefined): number => (id ? Object.keys(ITEMS_DRAWN).indexOf(id) + 1 : 0);
type Params = Readonly<Record<string, number>> | undefined;
export const itemOf = (params: Params): ItemDrawing | null => LIST[Math.round(params?.item ?? 0) - 1] ?? null;
export const itemDrawn = (index: number): ItemDrawing | null => LIST[index - 1] ?? null;

/** The steps the change goes over her in, and where on her it is at a step (her frame: a place it has `passed` is the item's). */
export const TURNS = 9;
export function passed(item: ItemDrawing, rig: ShipRig, turn: number, y: number, z: number): boolean {
  if (turn <= 0) return true;
  const u = turn / TURNS;
  if (item.sweep === 'aft') return z > rig.bow + 0.9 - u * (rig.bow - rig.stern + 1.5);
  return y < -0.3 + u * (Math.max(...rig.masts.map((m) => m.head)) + 1.2);
}
const turnOf = (params: Params): number => Math.round(params?.turn ?? 0);

/** Her side's livery as her item paints it (half changed, her own: `wearItem` paints the part that is). */
export const itemLivery = (hers: Livery, params: Params): Livery => (turnOf(params) ? hers : (itemOf(params)?.livery(hers) ?? hers));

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
  const own = tinted(mesh, item, String(params!.item)), more = b.build(), turn = turnOf(params);
  return turn ? partly(mesh, own, more, item, rig, turn) : joined(own, more);
}

/** Half changed: her triangles in the item's paint where the change has passed, and what grows on her there. */
function partly(plain: MeshData, own: MeshData, more: MeshData, item: ItemDrawing, rig: ShipRig, turn: number): MeshData {
  const at = (m: MeshData, i: number, k: 1 | 2): number => (m.position[9 * i + k]! + m.position[9 * i + 3 + k]! + m.position[9 * i + 6 + k]!) / 3;
  const color = new Uint8Array(plain.color), n = color.length / 9;
  for (let i = 0; i < n; i++) if (passed(item, rig, turn, at(plain, i, 1), at(plain, i, 2))) color.set(own.color.subarray(9 * i, 9 * i + 9), 9 * i);
  const keep: number[] = [];
  for (let i = 0; i < more.position.length / 9; i++) if (passed(item, rig, turn, at(more, i, 1), at(more, i, 2))) keep.push(i);
  const some = <T extends Float32Array | Uint8Array | Uint16Array>(all: T): T => {
    const each = all.length / (more.position.length / 9), out = new (all.constructor as new (n: number) => T)(keep.length * each);
    keep.forEach((i, j) => out.set(all.subarray(i * each, (i + 1) * each), j * each));
    return out;
  };
  return joined({ ...plain, color }, {
    position: some(more.position), normal: some(more.normal), color: some(more.color), pattern: some(more.pattern), inkId: some(more.inkId), edge: some(more.edge), sway: some(more.sway),
  });
}

/** What her item hangs on a yard (into the yard's own mesh). */
export function itemYard(b: MeshBuilder, params: Params, sail: SailDef, along: 'x' | 'z', from: number, to: number): void {
  itemOf(params)?.yard?.(b, sail, along, from, to);
}
