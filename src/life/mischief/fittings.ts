// What hung on a wall falls with it (Fighting 39): a town's signs, awnings, lamps, flags, laundry, vanes, bells and pots.
// Owner: Mischief.
//
// The dressing of a building in ruins is left out by the resolver (src/resolve/ruins.ts), and comes a moment after the
// blast: until then everything hung in the air, and then it was gone. Here, in the very step the town is told of its
// ruins, what goes with them is taken out of the picture and handed to ./drops.ts to fall. Lines between two walls swing
// down from the one that holds. Smoke, light and jets end at once. Whoever walks or flies is left to run off as ever.
//
// Empire only, as all of the rule is.

import { slice } from '@/core/slices';
import type { CellKey } from '@/core/grid';
import type { Actor, Anchor, DressingPlan, Prop, ShapePlan, StructureId } from '@/resolve/plan';
import { dressingParts, socketOf } from '@/resolve/parts';
import { goneWith, ruinedStructures } from '@/resolve/ruins';
import { footingCounts } from '@/world/stands';
import { ruinStage } from '@/world/damage';
import type { SystemContext, Town } from '../api';
import { dropsOf, type StandSpec, type Stood } from './drops';

/** Lies on the ground, grows there or walks: goes with the dressing, there is nothing to fall. */
const LIES: ReadonlySet<string> = new Set(['cobbles', 'worn-track', 'dirt-trail', 'paving', 'sward', 'stepping-stones', 'veg-patch', 'creeper', 'doorstep', 'slip-rail', 'grazer', 'tuft', 'lily-pads', 'reeds', 'boulder', 'beach-find', 'retaining-wall', 'ladder']);
const CLOTH: ReadonlySet<string> = new Set(['awning', 'bunting', 'laundry-line', 'drying-line', 'wall-banner', 'flag', 'bleaching-sheet', 'hammock', 'kite', 'picnic', 'festival-lights']);
/** Of the actors, those that are a thing and not a creature. */
const THINGS: ReadonlySet<string> = new Set(['weathervane', 'bell', 'mill-cap', 'windmill-sails', 'door-leaf', 'water-wheel', 'clock-hands', 'port-crane']);
/** Of the actors, those that end with the wall. */
const ENDS: ReadonlySet<string> = new Set(['smoke', 'window-light', 'lighthouse-beam', 'beam-glow', 'water-jet', 'insect', 'leaf']);
const BIG: ReadonlySet<string> = new Set(['mill-cap', 'windmill-sails', 'water-wheel', 'port-crane', 'barracks', 'work-yard', 'statue', 'street-tree', 'maypole']);

/** Milliseconds a frame spent taking them off their walls. */
const TAKE_MS = 1.5;

interface Line { stood: Stood; spec: StandSpec; holds: StructureId }

export class Fittings {
  private dressing: DressingPlan | null = null;
  private dressed: ShapePlan | null = null;
  private ruined: ReadonlySet<StructureId> | null = null;
  /** Swinging from one end: they fall when that goes too. */
  private lines: Line[] = [];
  private readonly waiting: (() => void)[] = [];
  constructor(private readonly ctx: SystemContext) {}

  /** Takes a few of them down each frame: hundreds in one were a frame of 60 ms. */
  step(): void {
    if (this.waiting.length === 0) return;
    const till = performance.now() + slice(TAKE_MS);
    let n = 0;
    while (n < this.waiting.length && (n === 0 || performance.now() < till)) this.waiting[n++]!();
    this.waiting.splice(0, n);
  }

  town(next: Town): void {
    if (!footingCounts()) return;
    const shape = next.shape, now = ruinedStructures(shape), was = this.ruined;
    this.ruined = now;
    if (was && this.dressing && this.dressed) {
      const fresh = new Set<StructureId>();
      for (const s of now) if (!was.has(s)) fresh.add(s);
      if (fresh.size > 0) this.take(shape, this.dressing, this.dressed, fresh);
    }
    if (next.dressing) {
      this.dressing = next.dressing;
      this.dressed = shape;
    }
  }

  private take(shape: ShapePlan, dressing: DressingPlan, dressed: ShapePlan, fresh: ReadonlySet<StructureId>): void {
    const { stage, letGo } = this.ctx, drops = dropsOf(stage);
    if (!stage.detach) return;
    const cellsOf = (id: StructureId | undefined): CellKey[] =>
      (id === undefined ? [] : (shape.structures.get(id)?.cells ?? [])).filter((c) => ruinStage(shape.world.blocks.get(c)?.ruin) > 0);
    this.lines = this.lines.filter((l) => {
      if (!fresh.has(l.holds)) return true;
      const at = l.stood.frame();
      l.stood.release();
      drops.fall({ mesh: l.spec.mesh, at, on: cellsOf(l.holds), cloth: true, small: true });
      return false;
    });
    const cells = [...fresh].flatMap((id) => [...(shape.structures.get(id)?.cells ?? [])]);
    const ended = new Set<Prop | Actor>();
    const falls: { item: Prop | Actor; line?: { holds: StructureId | undefined; end: 0 | 1 } }[] = [];
    for (const part of dressingParts(dressing, dressed)) {
      if (!cells.some((c) => part.shape.structureAt.has(c))) continue;
      const { gone, anchorGone, socketGone } = goneWith(part.shape, part.dressing, fresh);
      const holder = (id: string): StructureId | undefined => (socketOf(part.shape, id) ?? part.dressing.sockets.find((s) => s.id === id))?.structure;
      const line = (at: Anchor): { holds: StructureId | undefined; end: 0 | 1 } | undefined => {
        if (!('from' in at)) return undefined;
        const a = socketGone(at.from), b = socketGone(at.to);
        return a === b ? undefined : a ? { holds: holder(at.to), end: 1 } : { holds: holder(at.from), end: 0 };
      };
      for (const p of part.dressing.props) if (gone.has(p.id) && !LIES.has(p.type) && !stage.detached?.(p)) falls.push({ item: p, line: line(p.at) });
      for (const a of part.dressing.actors) {
        if (stage.detached?.(a) || !(anchorGone(a.at) || (a.home !== undefined && fresh.has(a.home)))) continue;
        if (THINGS.has(a.type)) falls.push({ item: a });
        else if (ENDS.has(a.type)) ended.add(a);
      }
    }
    for (const f of falls) ended.add(f.item);
    if (ended.size === 0) return;
    letGo?.(ended);
    // (Those that only end: out of the picture too, not left standing without their behaviour.)
    for (const i of ended) if (ENDS.has(i.type)) stage.detach(i);
    for (const { item, line } of falls) this.waiting.push(() => {
      const had = stage.detach?.(item);
      if (!had) return;
      const mesh = had.mesh, type = item.type;
      const spec: StandSpec = { mesh: () => mesh, at: had.at, on: this.under(item, shape, fresh, cellsOf), cloth: CLOTH.has(type), small: !BIG.has(type), ...(type === 'barracks' || type === 'work-yard' ? { lengths: 0.9, halves: true } : {}) };
      if (line) {
        let span = 0;
        for (let i = 0; i < mesh.position.length; i += 3) span = Math.max(span, mesh.position[i]!);
        if (span > 0.3) {
          const swung: StandSpec = { ...spec, line: { span, end: line.end } };
          const stood = drops.fall(swung);
          if (line.holds !== undefined) this.lines.push({ stood, spec: swung, holds: line.holds });
          return;
        }
      }
      drops.fall(spec);
    });
  }

  /** The ruined blocks it goes with: its wreck lies for as long as they do. */
  private under(item: Prop | Actor, shape: ShapePlan, fresh: ReadonlySet<StructureId>, cellsOf: (id: StructureId | undefined) => CellKey[]): CellKey[] {
    const at = item.at;
    const by = (id: string): StructureId | undefined => {
      const s = socketOf(shape, id);
      return s && (s.structure ?? shape.structureAt.get(s.cell));
    };
    const mine = [
      'home' in item ? item.home : undefined,
      ...(!at ? [] : 'cell' in at ? [shape.structureAt.get(at.cell)] : 'socket' in at ? [by(at.socket)] : [by(at.from), by(at.to)]),
    ].find((id) => id !== undefined && fresh.has(id));
    // (Hung on something that hung on it: any of the fallen will do.)
    return cellsOf(mine ?? fresh.values().next().value);
  }
}
