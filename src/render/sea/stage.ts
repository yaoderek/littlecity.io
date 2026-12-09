// The stage of an awake region other than the focus (design 9.5, "Awake and asleep"; CONTRACTS 3.6
// `stageFor`): the region the player has just left keeps its people on a desktop, and on a phone its
// people get ten seconds to walk indoors. Life runs on this stage as it does on the view's own: every
// prop and actor of the region's dressing has a slot it can move, light and hide, and what it spawns
// is drawn in the region's own pool. Everything is in the region's own space; its materials put it at
// its place on the sea, so the people move with it when the focus moves again.
//
// While a region is awake its props are drawn here (with slots) and its baked props pool is hidden.

import { identity, type Mat4Like } from '@/core/mat4';
import { createLayout, type Layout } from '@/gen/layout';
import type { MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage, SpawnSpec } from '@/life/api';
import type { Actor, Prop } from '@/resolve/plan';
import { itemKind, meshInAir } from '../item-kind';
import type { PoolMesh } from '../poolmesh';
import { SLOT_AIR, type SlotTable } from '../slots';
import type { FullDrawing } from './region';

interface Item {
  slot: number;
  base: Mat4Like;
  item: Prop | Actor;
  span: number;
  drawn: boolean;
  alive: boolean;
  /** Life has asked for it: until then an actor is hidden (the smoke and water rings life would hide). */
  claimed: boolean;
  shows: boolean;
}

export interface RegionStage {
  readonly stage: LifeStage;
  /** Once a frame: draws the actors life has shown since. */
  frame(): void;
  dispose(): void;
}

export function createRegionStage(full: FullDrawing, pool: PoolMesh, slots: SlotTable): RegionStage {
  const { shape, dressing, registries } = full;
  const parts = registries.parts;
  const anchors = new Map<string, Mat4Like>();
  for (const s of full.structures.values()) for (const k in s.anchors) anchors.set(k, s.anchors[k]!);
  for (const l of full.layers.values()) for (const k in l.anchors) anchors.set(k, l.anchors[k]!);
  const output = (item: Prop | Actor, category: 'prop' | 'actor', span: number): MeshData => {
    const k = `${category}:${item.id}:${item.hash}:${span.toFixed(3)}`;
    let o = full.partOutputs.get(k);
    if (!o) {
      o = category === 'prop' ? parts.prop(item as Prop, { plan: shape, span }) : parts.actor(item as Actor, { plan: shape, span });
      full.partOutputs.set(k, o);
    }
    return o.mesh;
  };
  const layout: Layout = createLayout({ shape, dressing, anchors, propOutput: (p, span) => ({ mesh: output(p, 'prop', span) }) });
  const items = new Map<string, Item>();
  const actors = new Set<Prop | Actor>(dressing?.actors ?? []);
  const draw = (id: string, it: Item): void => {
    const mesh = output(it.item, actors.has(it.item) ? 'actor' : 'prop', it.span);
    pool.pool.put(`i:${id}`, 0, mesh, it.slot);
    slots.setKind(it.slot, itemKind(it.item.type, mesh));
    it.drawn = true;
  };
  for (const item of [...(dressing?.props ?? []), ...(dressing?.actors ?? [])]) {
    const placed = layout.item(item.id);
    const actor = actors.has(item);
    const slot = slots.alloc(actor);
    const base = placed?.frame ?? identity();
    slots.setMatrix(slot, base);
    const shows = placed !== null || item.at === null;
    // A prop shows where it stands; an actor waits for life to claim it.
    slots.setVisible(slot, shows && !actor);
    const it: Item = { slot, base, item, span: placed?.span ?? 0, drawn: false, alive: true, claimed: !actor, shows };
    items.set(item.id, it);
    // Props are drawn at once; actors once life shows them (as the view's own stage does).
    if (!actor) draw(item.id, it);
  }
  const spawned = new Map<string, number>();
  let counter = 0;
  const handle = (slot: () => number, base: () => Mat4Like, release: () => void): InstanceHandle => ({
    get base() {
      return base();
    },
    setMatrix(m) {
      const s = slot();
      if (s > 0) slots.setMatrix(s, m);
    },
    setVisible(v) {
      const s = slot();
      if (s > 0) slots.setVisible(s, v);
    },
    setParams(a, b, c, d) {
      const s = slot();
      if (s > 0) slots.setParams(s, a, b, c, d);
    },
    release,
  });
  const spawnMesh = (mesh: MeshData, at: Mat4Like): InstanceHandle => {
    const key = `x:${counter++}`;
    let slot = slots.alloc(true);
    if (meshInAir(mesh)) slots.setKind(slot, SLOT_AIR);
    slots.setMatrix(slot, at);
    pool.pool.put(key, 0, mesh, slot);
    spawned.set(key, slot);
    return handle(
      () => slot,
      () => at,
      () => {
        if (slot === 0) return;
        pool.pool.remove(key);
        spawned.delete(key);
        slots.release(slot);
        slot = 0;
      },
    );
  };
  const noRelease = (): void => {};
  const handles = new Map<string, InstanceHandle>();
  const stage: LifeStage = {
    instance(id) {
      const it = items.get(id);
      if (!it) return null;
      if (!it.claimed) {
        it.claimed = true;
        slots.setVisible(it.slot, it.shows);
      }
      let h = handles.get(id);
      if (!h) handles.set(id, (h = handle(() => (it.alive ? it.slot : 0), () => it.base, noRelease)));
      return h;
    },
    spawn(part: SpawnSpec, at) {
      const fake = { id: `spawn:${JSON.stringify(part)}`, at: null, rule: 'spawn', hash: 0, variant: part.variant, params: part.params };
      const out = 'prop' in part ? parts.prop({ ...fake, type: part.prop, at: { cell: 0, pos: 'c' } } as Prop, { plan: shape }) : parts.actor({ ...fake, type: part.actor } as Actor, { plan: shape });
      return spawnMesh(out.mesh, at);
    },
    spawnMesh,
    liftStructure: () => null,
    socket: (id) => layout.socket(id),
  };
  return {
    stage,
    frame() {
      for (const [id, it] of items) if (!it.drawn && slots.isVisible(it.slot)) draw(id, it);
    },
    dispose() {
      for (const [id, it] of items) {
        it.alive = false;
        pool.pool.remove(`i:${id}`);
        slots.release(it.slot);
      }
      items.clear();
      for (const [key, slot] of spawned) {
        pool.pool.remove(key);
        slots.release(slot);
      }
      spawned.clear();
    },
  };
}
