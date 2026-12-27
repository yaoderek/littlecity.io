// The ships of an attack on her town as they are seen (Fighting 30), from their rules and nothing else (./town-attack.rules.ts):
//
//   brig    the Red Sails' own (../foes/red-pair)
//   great   the armada's great ship: the galleon in the Red Sails' livery, half as big again as any ship of hers
//   sloop   the wreckers' black sloop (../foes/sloop), its lanterns burning red in the fog (./fogbank.ts)
//
// Each rides the swell, its sails filling as it makes way, its wake behind it; holed it lies lower, sunk it settles by the
// stern, lists and goes under. Its hull is laid so its middle is where the rules have it.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { directionOf } from '@/empire/voyage/sailing';
import type { InstanceHandle, LifeStage, Signals } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { fly } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { canvasOfTown } from '@/parts/actors/ships/empire/canvas';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { RED_LOOK, rigOf } from '@/parts/actors/ships/rig';
import { canvasShape, newCanvas, trimCanvas, type Canvas } from '../../sea/canvas';
import { billowSails } from '../../ships/billow';
import { joltOf } from '../blast/hit';
import { SLOOP_DRAWN, SLOOP_MIDDLE } from '../foes/sloop/sloop.rules';
import { poseSloopSails, sloopMesh, SLOOP_RIG } from '../foes/sloop/sloop.show';
import { SHIPS, type Attacker } from './town-attack.rules';

export const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Seconds one takes to go under. */
export const DOWN = 4;
/** Seconds those that got away are still seen after it is over, sailing off. */
export const AWAY = 10;
const GREAT_LOOK = 21;
/** Drawings of the sloop by its holes. */
const HOLES = 5;
/** (Fighting 34) Where a chest stands on each deck, in its hull's own frame: abaft the main mast. */
const DECK = { x: 0, y: 0, z: 0, m: HIDDEN };
const SHAPE = { belly: 1, swing: 0 };

interface Hull {
  scale: number;
  mid: number;
  long: number;
}
const hulls = new Map<string, Hull>();
function hullOf(kind: 'brig' | 'great'): Hull {
  let h = hulls.get(kind);
  if (!h) {
    const rig = kind === 'brig' ? rigOf('frigate', RED_LOOK.brig) : rigOf('galleon', GREAT_LOOK);
    const long = rig.bow - rig.stern, scale = kind === 'brig' ? 1 : SHIPS.great.long / long;
    hulls.set(kind, (h = { scale, mid: ((rig.bow + rig.stern) / 2) * scale, long: long * scale }));
  }
  return h;
}

interface Drawn {
  body: ShipBody | null;
  hulls: InstanceHandle[];
  mains: InstanceHandle[];
  jibs: InstanceHandle[];
  canvas: Canvas;
  slot: number;
  yaw: number;
  way: number;
  wake: number;
  sink: number;
  swell: Swell;
  m: Mat4;
  split: boolean;
}

export class AttackShips {
  private readonly drawn = new Map<string, Drawn>();
  private readonly live = new Set<string>();
  private readonly m2: Mat4 = new Array<number>(16).fill(0);
  private readonly m3: Mat4 = new Array<number>(16).fill(0);
  private made = 0;
  constructor(private readonly stage: LifeStage) {}

  private make(s: Attacker): Drawn {
    const st = this.stage;
    const part = (p: 'hull' | 'main' | 'jib'): InstanceHandle[] => (s.kind === 'sloop' ? Array.from({ length: HOLES }, (_v, k) => st.spawnMesh(sloopMesh(k, false, p), HIDDEN)) : []);
    // (Neighbours 10) A town's own: the same hull in oiled wood, its canvas in the town's colours.
    const theirs = s.town !== undefined;
    const body = s.kind === 'brig' ? new ShipBody(st, 'frigate', RED_LOOK.brig, HIDDEN, 1, theirs ? { style: EMPIRE_STYLE.merchant } : {}) : s.kind === 'great' ? new ShipBody(st, 'galleon', GREAT_LOOK, HIDDEN, 1, { style: EMPIRE_STYLE.red, pennant: 1.6 }) : null;
    if (theirs) body?.recloth(canvasOfTown(s.town!));
    body?.setAll(1);
    const [fx, fz] = directionOf(s.heading);
    return { body, hulls: part('hull'), mains: part('main'), jibs: part('jib'), canvas: newCanvas(this.made), slot: this.made++, yaw: Math.atan2(fx, fz), way: 0, wake: 0, sink: 0, swell: { heave: 0, roll: 0, pitch: 0 }, m: new Array<number>(16).fill(0), split: false };
  }

  /** Every frame: `ships` now (none: all let go); `after`: seconds since it was over. */
  step(ships: readonly Attacker[], after: number, dt: number, signals: Signals): void {
    const t = signals.time.seconds;
    this.live.clear();
    for (const s of ships) {
      // (A landing's longship is the raiders' own hull: ./robbery.draw.ts.)
      if (s.kind === 'longship') continue;
      let d = this.drawn.get(s.id);
      if (s.mode === 'sunk' && (!d || d.sink >= 1)) continue;
      this.live.add(s.id);
      if (!d) this.drawn.set(s.id, (d = this.make(s)));
      this.pose(s, d, after, dt, t, signals);
    }
    for (const [id, d] of this.drawn) {
      if (this.live.has(id)) continue;
      drop(d);
      this.drawn.delete(id);
    }
  }

  private pose(s: Attacker, d: Drawn, after: number, dt: number, t: number, signals: Signals): void {
    const spec = SHIPS[s.kind];
    const [fx, fz] = directionOf(s.heading);
    // (Over: the rules sail it no further; it goes on, and is lost in the haze.)
    const on = s.mode === 'leaves' ? after * spec.pace * 1.4 : s.mode === 'runs' ? after * spec.pace : 0, x = s.x + fx * on, z = s.z + fz * on;
    const size = s.mode === 'leaves' ? Math.max(0.02, 1 - Math.max(0, after - AWAY * 0.5) / (AWAY * 0.5)) : 1;
    const turn = Math.atan2(fx, fz) - d.yaw;
    d.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 4);
    d.way += (Math.min(1, s.way / spec.pace) - d.way) * Math.min(1, dt * 1.8);
    if (s.mode === 'sunk') d.sink = Math.min(1, d.sink + dt / (s.kind === 'great' ? DOWN * 1.6 : DOWN));
    d.wake -= dt;
    if (d.way > 0.2 && d.wake <= 0 && s.mode !== 'sunk') {
      wakeRing(this.stage, x - fx * spec.long * 0.45, z - fz * spec.long * 0.45, 0.4, s.kind === 'great' ? 3.6 : 2.4, 1.6);
      d.wake = 0.55;
    }
    const w = signals.wind(x, z), sin = Math.sin(d.yaw), cos = Math.cos(d.yaw);
    const along = w.dirX * sin + w.dirZ * cos;
    swellAt(t, (d.slot * 0.37 + 0.11) % 1, spec.long * 0.35, w.strength * (1 + d.way), d.swell);
    joltOf(this.stage, x, z, t, d.swell);
    // Holed it lies lower; sunk, by the stern and over.
    const k = d.sink, low = 0.1 * Math.min(1, s.taken / s.hits);
    const y = SEA_Y + d.swell.heave * 0.5 - low - k * k * (spec.long * 0.8);
    const pitch = d.swell.pitch * 0.5 - k * 0.42, roll = d.swell.roll * 0.5 + d.way * 0.05 + k * 0.5;
    if (d.body) {
      const h = hullOf(s.kind === 'great' ? 'great' : 'brig');
      fly(x - sin * h.mid * size, y, z - cos * h.mid * size, d.yaw, pitch, roll, h.scale * size, d.m);
      // (Lying to fire it takes in half its canvas.)
      if (s.split && !d.split) {
        // (Fighting 37) Lightning took a mast: its yards and sails are gone from it.
        d.split = true;
        d.body.damage({ mast: Math.min(1, d.body.rig.masts.length - 1) });
      }
      d.body.setAll(s.mode === 'sunk' ? 0 : s.mode === 'fires' || s.mode === 'waits' ? 0.55 : 1);
      d.body.trim(dt, { lee: w.dirX * cos - w.dirZ * sin, along, strength: w.strength }, 1.2);
      d.body.pose(d.m, Math.atan2(w.dirX, w.dirZ), h.scale * size);
      billowSails(d.body, d.m, 1, along, w.strength, d.way, dt, t, 147 + d.slot);
      return;
    }
    const m = fly(x - sin * SLOOP_MIDDLE, y - 0.03, z - cos * SLOOP_MIDDLE, d.yaw, pitch, roll, SLOOP_DRAWN * size, d.m);
    const which = Math.min(HOLES - 1, Math.floor((s.taken / s.hits) * HOLES));
    trimCanvas(d.canvas, dt, along, w.strength, d.way);
    const belly = canvasShape(d.canvas, t, SHAPE).belly;
    for (let i = 0; i < HOLES; i++) {
      d.hulls[i]!.setMatrix(i === which ? m : HIDDEN);
      if (i === which) poseSloopSails(d.mains[i]!, d.jibs[i]!, m, belly, this.m2, this.m3);
      else {
        d.mains[i]!.setMatrix(HIDDEN);
        d.jibs[i]!.setMatrix(HIDDEN);
      }
    }
  }

  /** (Fighting 34) A ship's deck, abaft her main mast: her hull's matrix and the spot in it. Null: not drawn. */
  deckOf(id: string): { m: Mat4; x: number; y: number; z: number } | null {
    const d = this.drawn.get(id);
    if (!d) return null;
    DECK.m = d.m;
    if (d.body) {
      const rig = d.body.rig, main = rig.masts[Math.min(1, rig.masts.length - 1)], aft = rig.masts[2];
      [DECK.y, DECK.z] = [main?.foot ?? 0.3, aft && main ? (main.z + aft.z) / 2 : (main?.z ?? 0) - 0.5];
    } else [DECK.y, DECK.z] = [SLOOP_RIG.deckY, SLOOP_RIG.mastZ - 0.55];
    return DECK;
  }

  /** The height of a ship's lantern (world units): its masthead. */
  lantern(s: Attacker): number {
    return s.kind === 'sloop' ? SLOOP_RIG.headY * 0.8 + SEA_Y : 2;
  }

  release(): void {
    for (const d of this.drawn.values()) drop(d);
    this.drawn.clear();
  }
}

function drop(d: Drawn): void {
  d.body?.release();
  for (const h of d.hulls) h.release();
  for (const h of d.mains) h.release();
  for (const h of d.jibs) h.release();
}
