// Any ship of hers is hers to sail: point at her, she glows; click her, the helm is hers. Owner: Fighting (Sea 27).
//
// (Lighthouses 08c, Sea 22b, Slice 05b) Every ship of hers, the first boat too, wherever she lies (at a pier, lying off,
// following), can be taken from the builder's view. (Sea 27, Derek 2026-12-16, after the tag stood under the wrong
// ship and the outline lay on the water beside the hull: "Maybe it should make the ship glow a little bit to indicate
// that the one you're hovering over is the one you could take control of, and taking control shouldn't be a separate
// action: click to take control. That's all you really need.")
//
//   which      the ship under the pointer: her drawing as it is laid this frame (her hull's box from the waterline to
//              her rail, her masts and yards, the sails' room), each piece put on the screen through her own drawn
//              frame (`drawnHull`, the first boat's `hullOf`), so it is exactly the ship drawn there; where two are
//              under the pointer, the one nearer the eye. Never a guessed rectangle, never the neighbour's
//   the glow   a soft warm light on her hull and rig, the same pieces blurred and laid over her in the screen's
//              light (pier-helm.css): by day her timbers brighten, by night she is lit as by a lantern. It comes in
//              softly, and goes as the pointer leaves her
//   the hand   the pointer is a hand over her (the town's taps, ../../taps.ts `near`)
//   a click    takes her helm (the helm job's `askHelm`, then the sea's `takeHelm`), as E does while she glows; the
//              first boat, the voyage's own craft, is taken by the sea's own act (`setWheelAct`)
//
// Put away with the sea's pills, a job, an eye in the sky or the map. At most PIER_HELM.cap ships are looked at.

import { SEA_Y } from '@/core/grid';
import { askHelm } from '@/empire/jobs/helm';
import { drawingOf, hullMiddleOf } from '@/empire/voyage/sailing';
import type { Voyage } from '@/empire/voyage/voyage';
import type { ShipKind } from '@/empire/lights-api';
import type { LifeStage } from '@/life/api';
import { addTapTargets, type V3 } from '@/life/lights/taps';
import { appView, inJob } from '@/life/lights/view';
import { hullOf as boatHullOf, launchHull } from '@/life/lights/sea/boat.system';
import { RIG } from '@/life/lights/sea/meshes';
import { drawnHull } from '@/life/lights/ships/fleet.system';
import { rigOf, type ShipRig } from '@/parts/actors/ships/rig';
import { canvasBox, holds, under as pageUnder } from '../../boxes';
import type { FleetShipView } from './fleet.rules';
import './pier-helm.css';
import { seaLayer } from '@/life/page';

/** Ships looked at, at most; a pointer this many CSS pixels beside a mast or a yard is on it. */
export const PIER_HELM = { cap: 12, pad: 6 } as const;

/** A point on the screen (CSS pixels). */
export type P2 = readonly [number, number];
/** A point in the world, or in a drawing's own frame (bow +Z, the waterline y = 0). */
type P3 = readonly [number, number, number];

/**
 * The ships looked at (Slice 05b: every ship of hers, wherever she lies): afloat where she is known, not the one at
 * the helm, and not `wheel`, the voyage's craft (looked at apart: the first boat, or the ship she was last at the
 * helm of); none while she is at a helm.
 */
export function pierHelmShips(ships: readonly FleetShipView[], atHelm: boolean, wheel: 'first' | number = 'first'): FleetShipView[] {
  if (atHelm) return [];
  return ships.filter((s) => s.ship !== wheel && !s.helm && Number.isFinite(s.x) && Number.isFinite(s.z)).slice(0, PIER_HELM.cap);
}

/** A drawing's pieces in its own frame: its hull's corners, its masts and yards (segments), its sails' room (polygons). */
export interface ShipParts {
  hull: P3[];
  lines: [P3, P3][];
  room: P3[][];
}

/**
 * A hull's shape as points: from stern to bow at the waterline (`y0`, a little narrower) and at the rail (`y1`), her
 * beam `x` either side, narrowing to a point at the bow and rounding in at the stern, so her outline reads as a hull.
 * (Look 09) Her rail rises by `sheer` to bow and stern, and under both she is cut away: level and upright at her ends the
 * glow was a tub's, short of her bow and out over the water under it.
 */
const box = (x: number, y0: number, y1: number, z0: number, z1: number, sheer = 0): P3[] => {
  const out: P3[] = [];
  for (let k = 0; k <= 12; k++) {
    const u = (k / 12) * 2 - 1, z = z0 + ((z1 - z0) * k) / 12;
    const half = x * Math.max(0.06, 1 - 0.9 * Math.max(0, u) ** 2.2 - 0.3 * Math.max(0, -u) ** 3);
    const under = z - (z1 - z0) * (u > 0 ? 0.13 : -0.05) * u * u;
    for (const [y, w, at] of [[y0, 0.75, under], [y1 + sheer * u * u, 1, z]] as const) for (const sx of [-1, 1]) out.push([sx * half * w, y, at]);
  }
  return out;
};

/** A ship's pieces from her rig (her drawing's frame, before her scale). */
export function shipParts(rig: Pick<ShipRig, 'stern' | 'bow' | 'halfBeam' | 'masts' | 'sails'>): ShipParts {
  const deck = rig.masts.length ? Math.max(...rig.masts.map((m) => m.foot)) : 1;
  const lines: [P3, P3][] = rig.masts.map((m) => [[0, m.foot, m.z], [0, m.head, m.z]]);
  const room: P3[][] = [];
  for (const s of rig.sails) {
    const [ax, ay, az] = s.at;
    if (s.kind === 'square') {
      lines.push([[ax - s.head / 2, ay, az], [ax + s.head / 2, ay, az]]);
      room.push([[ax - s.head / 2, ay, az], [ax + s.head / 2, ay, az], [ax + s.foot / 2, ay - s.drop, az], [ax - s.foot / 2, ay - s.drop, az]]);
    } else if (s.yardFore && s.yardAft) {
      const f: P3 = [ax + s.yardFore[0], ay + s.yardFore[1], az + s.yardFore[2]];
      const a: P3 = [ax + s.yardAft[0], ay + s.yardAft[1], az + s.yardAft[2]];
      // (Look 09: no line for a lateen's yard, which swings with the wind: the glow drew it where it hung last, a bar in the empty air. A click on it is in the sail's room.)
      room.push([f, a, [ax, Math.max(deck, ay - s.drop), az]]);
    }
  }
  return { hull: box(rig.halfBeam, -0.15, deck + 0.15, rig.stern, rig.bow, 0.4), lines, room };
}

/** The first boat's pieces (./../../sea/meshes.ts RIG: world units, her frame at scale 1). */
export function boatParts(): ShipParts {
  const head = RIG.headY || 2.2, yard = RIG.yardY || head - 0.1;
  return {
    hull: box(RIG.beam + 0.08, -0.1, RIG.free + 0.1, RIG.stern, RIG.bow, 0.14),
    lines: [[[0, 0.1, RIG.mastZ], [0, head, RIG.mastZ]], [[-RIG.half, yard, RIG.mastZ], [RIG.half, yard, RIG.mastZ]]],
    room: [[[-RIG.half, yard, RIG.mastZ], [RIG.half, yard, RIG.mastZ], [RIG.half, Math.max(0.3, yard - RIG.drop), RIG.mastZ], [-RIG.half, Math.max(0.3, yard - RIG.drop), RIG.mastZ]]],
  };
}

/** A point of a drawing's frame in the world, through its matrix (column-major, as the stage's). */
const apply = (m: ArrayLike<number>, p: P3): P3 => [m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!, m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!, m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]!];

/** A ship's drawing as it lies on the screen: her hull's outline, her rig's lines (with their widths), her sails' room. */
export interface OnScreen {
  hull: P2[];
  lines: { a: P2; b: P2; w: number }[];
  room: P2[][];
  /** Her middle in the world (how near the eye she is is measured to it). */
  mid: P3;
}

/** The convex outline of points (anticlockwise on the screen's axes). */
export function outline(pts: readonly P2[]): P2[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o: P2, a: P2, b: P2): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P2[] = [], hi: P2[] = [];
  for (const q of p) {
    while (lo.length >= 2 && cross(lo[lo.length - 2]!, lo[lo.length - 1]!, q) <= 0) lo.pop();
    lo.push(q);
  }
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i]!;
    while (hi.length >= 2 && cross(hi[hi.length - 2]!, hi[hi.length - 1]!, q) <= 0) hi.pop();
    hi.push(q);
  }
  return [...lo.slice(0, -1), ...hi.slice(0, -1)];
}

/** Whether a point is inside a polygon (either winding). */
export function inside(p: P2, poly: readonly P2[]): boolean {
  let on = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!, b = poly[j]!;
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1] || 1e-9) + a[0]) on = !on;
  }
  return on;
}

/** How far a point lies from a segment. */
const toSegment = (p: P2, a: P2, b: P2): number => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - dx * k, p[1] - a[1] - dy * k);
};

/** Whether a ship as drawn is under the point: on her hull, on a mast or yard (within its width and PIER_HELM.pad), or in her sails' room. */
export function under(p: P2, s: OnScreen): boolean {
  if (inside(p, s.hull)) return true;
  if (s.lines.some((l) => toSegment(p, l.a, l.b) <= l.w / 2 + PIER_HELM.pad)) return true;
  return s.room.some((r) => inside(p, r));
}

/**
 * The ship under the pointer: of those drawn under it, the one nearer the eye (`depth`: how far along the view each
 * lies); -1: none (or no pointer).
 */
export function pointedAt(p: P2 | null, ships: readonly OnScreen[], depth: (s: OnScreen) => number): number {
  if (!p) return -1;
  let best = -1, bd = Infinity;
  ships.forEach((s, i) => {
    if (!under(p, s)) return;
    const d = depth(s);
    if (d < bd) [bd, best] = [d, i];
  });
  return best;
}

/** (Sea 27) What a click (or E) on the voyage's own craft does: the sea's act (src/life/lights/sea/start.ts). */
const wheelActs = new WeakMap<LifeStage, () => void>();
export function setWheelAct(stage: LifeStage, act: (() => void) | null): void {
  if (act) wheelActs.set(stage, act);
  else wheelActs.delete(stage);
}

/**
 * (Look 04) Under a finger there is no pointer to rest on her and no right click: a tap on a ship of hers opens her card,
 * with "Take the helm" at its foot (../../ships/start.ts gives the card). Null, or it answers false: a tap takes her helm, as a click does.
 */
const shipTaps = new WeakMap<LifeStage, (ship: 'first' | number, trading: boolean) => boolean | void>();
export function setShipTap(stage: LifeStage, tap: ((ship: 'first' | number, trading: boolean) => boolean | void) | null): void {
  if (tap) shipTaps.set(stage, tap);
  else shipTaps.delete(stage);
}
const finger = (): boolean => holds('(pointer: coarse)');

/** (Sea 29) The ship of hers glowing under the pointer now, by stage (the ship's card's hover card and right click). */
const hoveredBy = new WeakMap<LifeStage, 'first' | number>();
/** (Sea 29) The ship of hers glowing under the pointer in the builder's view (null: none). */
export function hoveredShip(stage: LifeStage): 'first' | number | null {
  return hoveredBy.get(stage) ?? null;
}

const sea = (): { takeHelm?(): boolean } | null | undefined => (globalThis as { __lc?: { sea?: { takeHelm?(): boolean } | null } }).__lc?.sea;
const takeTheHelm = (): void => void sea()?.takeHelm?.();

/** The parts of a ship kind's drawing, made once. */
const partsOf = new Map<string, ShipParts>();
const shipPartsOf = (kind: ShipKind, rig?: ShipRig): ShipParts => {
  let p = partsOf.get(kind);
  if (!p) partsOf.set(kind, (p = shipParts(rig ?? rigOf(drawingOf(kind).hull, 0))));
  return p;
};

/** One ship looked at: who (the voyage's craft, or a ship of hers), her drawing's frame and parts. */
interface Looked {
  who: 'wheel' | 'first' | number;
  m: ArrayLike<number>;
  parts: ShipParts;
}

/** A ship's frame where none is drawn this frame: from where the rules have her (her drawing laid so its hull's middle is there). */
function frameOf(s: Pick<FleetShipView, 'kind' | 'x' | 'z' | 'heading'>): number[] | null {
  if (s.kind === 'first' || s.kind === 'dinghy') return null;
  const kind = s.kind as ShipKind;
  return frameAt(s, drawingOf(kind).scale, hullMiddleOf(kind));
}
function frameAt(s: { x: number; z: number; heading: number }, k: number, mid: number): number[] {
  const yaw = ((s.heading - 180) * Math.PI) / 180, sn = Math.sin(yaw), cs = Math.cos(yaw);
  return [cs * k, 0, -sn * k, 0, 0, k, 0, 0, sn * k, 0, cs * k, 0, s.x - sn * mid, SEA_Y, s.z - cs * mid, 1];
}

/** A ship's pieces on the screen, laid by her frame. */
function onScreen(parts: ShipParts, m: ArrayLike<number>, on: (p: P3) => P2): OnScreen {
  const hullW = parts.hull.map((p) => apply(m, p)), n = hullW.length;
  const mid: P3 = [hullW.reduce((a, p) => a + p[0], 0) / n, hullW.reduce((a, p) => a + p[1], 0) / n, hullW.reduce((a, p) => a + p[2], 0) / n];
  // A mast's width on the screen: its world width (a fifth of a column) where it stands, never under 3 pixels.
  const a = on(mid), b = on([mid[0], mid[1] + 1, mid[2]]), w = Math.max(3, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.2);
  return {
    hull: outline(hullW.map(on)),
    lines: parts.lines.map(([p, q]) => ({ a: on(apply(m, p)), b: on(apply(m, q)), w })),
    room: parts.room.map((r) => r.map((p) => on(apply(m, p)))),
    mid,
  };
}

/** The glow's drawing: her hull, and her masts and yards. */
function glowDrawn(s: OnScreen): string {
  let html = `<path class="lc-ship-glow-hull" d="${s.hull.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('')}Z"/>`;
  for (const l of s.lines) html += `<path class="lc-ship-glow-rig" style="stroke-width:${(l.w + 3).toFixed(1)}px" d="M${l.a[0].toFixed(1)} ${l.a[1].toFixed(1)}L${l.b[0].toFixed(1)} ${l.b[1].toFixed(1)}"/>`;
  return html;
}

/**
 * (Look 09) The same glow for a ship somebody else points out (the fleet's lesson, a raider under a tool): never a tent over
 * hull and mast. A ship of another's kind is given by her `long` and `beam` alone.
 */
export function glowFor(s: { x: number; z: number; heading: number; kind?: string; long?: number; beam?: number }, screen: (p: [number, number, number]) => readonly [number, number]): string {
  const on = (p: P3): P2 => screen([p[0], p[1], p[2]]);
  if (s.kind === 'first') return glowDrawn(onScreen(boatParts(), frameAt(s, 1, 0), on));
  const m = s.kind ? frameOf({ kind: s.kind as ShipKind, x: s.x, z: s.z, heading: s.heading }) : null;
  if (m) return glowDrawn(onScreen(shipPartsOf(s.kind as ShipKind), m, on));
  const half = (s.long ?? 3) / 2;
  const parts: ShipParts = { hull: box((s.beam ?? 1) / 2, -0.1, 0.75, -half, half, 0.3), lines: [[[0, 0.6, half * 0.15], [0, 2.6, half * 0.15]]], room: [] };
  return glowDrawn(onScreen(parts, frameAt(s, 1, 0), on));
}

/** (Home 41) How far (px) the pointer goes before it is on to something else than the ship she just left. */
const MOVED_ON = 60;

/**
 * The glow over the ship under the pointer, made in the sea's layer; and the hand and the click through the town's
 * taps. One a stage (src/life/lights/fighting/fleet/fleet.show.ts calls `update` each frame).
 */
export class PierHelms {
  /** Where the pointer is (client pixels), and the listener that keeps it. */
  private pointer: { x: number; y: number } | null = null;
  private onMove: ((e: PointerEvent) => void) | null = null;
  private onKey: ((e: KeyboardEvent) => void) | null = null;
  /** What E (and a click) does now: take the helm of the ship that glows; null none. */
  private hovered: (() => void) | null = null;
  /**
   * (Home 41) The helm just let go: she stays pointed at (her glow, her card, E takes her helm again) till the pointer moves
   * on from where it was (`from`; null: not known yet) or she is out of the view. `helm`: at the helm as last seen.
   */
  private left: { from: { x: number; y: number } | null } | null = null;
  private helm = false;
  /** The ships as drawn on the screen this frame, who each is, and what taking her does. */
  private drawn: { s: OnScreen; who: Looked['who']; take: () => void }[] = [];
  private glow: { svg: SVGSVGElement; g: SVGGElement } | null = null;
  /** Who glows now ('' none), and what was drawn for her last. */
  private glowing = '';
  private painted = '';
  private offTaps: (() => void) | null = null;
  private tapsOn: LifeStage | null = null;

  /** The ship a ray from the eye points at (a click's, the hover's), by where it meets the screen. */
  private at(o: V3, d: V3): { i: number; depth: number } | null {
    const view = appView();
    if (!view?.worldToScreen || !this.drawn.length) return null;
    const p = view.worldToScreen([o.x + d.x * 5, o.y + d.y * 5, o.z + d.z * 5]);
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
    const along = (s: OnScreen): number => (s.mid[0] - o.x) * d.x + (s.mid[1] - o.y) * d.y + (s.mid[2] - o.z) * d.z;
    const i = pointedAt([p[0], p[1]], this.drawn.map((x) => x.s), along);
    return i < 0 ? null : { i, depth: along(this.drawn[i]!.s) };
  }

  private paint(layer: HTMLElement, s: OnScreen | null, who: string): void {
    if (!this.glow && s) {
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'lc-ship-glow');
      svg.dataset.ui = 'ship-glow';
      const g = document.createElementNS(NS, 'g');
      svg.appendChild(g);
      layer.appendChild(svg);
      this.glow = { svg, g };
    }
    const gl = this.glow;
    if (!gl) return;
    if (gl.svg.parentElement !== layer) layer.appendChild(gl.svg);
    gl.svg.classList.toggle('lc-ship-glow-on', !!s);
    if (!s) {
      this.glowing = '';
      return;
    }
    const html = glowDrawn(s);
    // (Drawn again only when she moved on the screen: a ship lying still under a still view writes nothing.)
    if (html !== this.painted) gl.g.innerHTML = this.painted = html;
    gl.svg.dataset.ship = who;
    this.glowing = who;
  }

  /** Each frame, on the fleet's stage. `all`: every ship of hers as the fleet's rules see them; `hidden`: the sea's pills are put away. */
  update(stage: LifeStage | null, voyage: Voyage | null, all: readonly FleetShipView[], hidden: boolean, traders: readonly FleetShipView[] = []): void {
    const view = appView();
    const w = view?.canvas?.clientWidth ?? 0, h = view?.canvas?.clientHeight ?? 0;
    const off = !voyage || hidden || inJob() || !view?.worldToScreen || !!view.getEyeCamera?.() || !w || !h || voyage.helm;
    if (!this.onMove && typeof window !== 'undefined') {
      // (Look 04: a finger rests on nothing: no glow is left where it last was.)
      this.onMove = (e) => void (e.pointerType !== 'touch' && (this.pointer = { x: e.clientX, y: e.clientY }));
      window.addEventListener('pointermove', this.onMove, { passive: true });
      this.onKey = (e) => {
        if (!this.hovered || e.repeat || e.metaKey || e.ctrlKey || e.altKey || (e.key !== 'e' && e.key !== 'E')) return;
        const t = e.target as HTMLElement | null;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        e.preventDefault();
        const act = this.hovered;
        this.hovered = null;
        act();
      };
      window.addEventListener('keydown', this.onKey);
    }
    if (stage && this.tapsOn !== stage) {
      this.offTaps?.();
      this.tapsOn = stage;
      // The hand over her and the click on her: the town's taps (the nearest thing along the ray wins).
      this.offTaps = addTapTargets(stage, () =>
        this.drawn.map((x, i) => ({
          hit: (o: V3, d: V3) => {
            const a = this.at(o, d);
            // (A little nearer than her middle: a click on her is hers, not the dock's square under her.)
            return a && a.i === i ? Math.max(0, a.depth - 2) : null;
          },
          act: x.take,
          // (With a piece in hand the click is the piece's: Slice 04f.)
          // (Look 04: a finger tapping her means her, whatever was left in hand; nothing is built on a ship.)
          card: !finger(),
          near: { at: { x: x.s.mid[0], y: x.s.mid[1], z: x.s.mid[2] } },
        })),
      );
    }
    if (voyage?.helm) this.helm = true;
    else if (this.helm && !off) {
      this.helm = false;
      this.left = { from: this.pointer };
    }
    const layer = seaLayer();
    if (stage) hoveredBy.delete(stage);
    if (off || !voyage || !layer || !stage) {
      this.drawn = [];
      this.hovered = null;
      if (layer) this.paint(layer, null, '');
      return;
    }
    const looked: Looked[] = [];
    // The voyage's own craft (taken by the sea's own act). (Sea 46) From the click that pays for her mend: worked on, sliding, afloat.
    if (voyage.repaired) {
      if (voyage.craft.kind === 'first' || voyage.craft.ship === null) {
        const b = boatHullOf(stage) ?? launchHull(stage);
        if (b) looked.push({ who: 'wheel', m: b.m, parts: boatParts() });
      } else {
        const d = drawnHull(stage, voyage.craft.ship);
        if (d) looked.push({ who: 'wheel', m: d.m, parts: shipPartsOf(voyage.craft.kind as ShipKind, d.rig) });
      }
    }
    const wheel: 'first' | number = voyage.craft.kind === 'first' || voyage.craft.ship === null ? 'first' : voyage.craft.ship;
    // (Sea 48: and those out trading, to be sent home; a click on one opens her card, for her helm is not to be had.)
    for (const s of [...pierHelmShips(all, voyage.helm, wheel), ...traders]) {
      const d = typeof s.ship === 'number' ? drawnHull(stage, s.ship) : null;
      const m = d?.m ?? frameOf(s);
      if (m) looked.push({ who: s.ship, m, parts: shipPartsOf(s.kind as ShipKind, d?.rig) });
    }
    const on = (p: P3): P2 => view!.worldToScreen!([p[0], p[1], p[2]]) as unknown as P2;
    const take = (who: Looked['who']): (() => void) => {
      const trading = traders.some((s) => s.ship === who), tap = finger() || trading ? shipTaps.get(stage) : undefined;
      // (The first boat, when another craft is the voyage's: asked for as the helm job's `true`, src/empire/jobs/helm.ts.)
      const helm = who === 'wheel' ? () => (wheelActs.get(stage) ?? takeTheHelm)() : () => void (askHelm(voyage, who === 'first' ? (true as unknown as number) : who) && takeTheHelm());
      // (Home 41: while the guide's hand says "Take the helm" over her, a finger's tap does that.)
      return tap ? () => void (tap(who === 'wheel' ? wheel : who, trading) === false && helm()) : helm;
    };
    this.drawn = looked.map((l) => ({ s: onScreen(l.parts, l.m, on), who: l.who, take: take(l.who) }));
    // The ship under the pointer (over the page's own buttons, or off the canvas: none).
    const rect = this.pointer && (view!.canvas as { getBoundingClientRect?(): DOMRect } | undefined)?.getBoundingClientRect ? canvasBox(view!.canvas as Element) : null;
    const p = this.pointer && rect ? ([this.pointer.x - rect.left, this.pointer.y - rect.top] as P2) : null;
    const overPage = p && this.pointer ? pageUnder(this.pointer.x, this.pointer.y) : null;
    const free = !overPage || overPage === view!.canvas || !!overPage.closest?.('[data-ui="sea"]');
    const ray = p && free ? view!.screenToRay?.(p[0], p[1]) : null;
    const hit = ray ? this.at({ x: ray.origin[0], y: ray.origin[1], z: ray.origin[2] }, { x: ray.dir[0], y: ray.dir[1], z: ray.dir[2] }) : null;
    const pointed = (hit ? this.drawn[hit.i] : this.justLeft(on, w, h)) ?? null;
    this.hovered = pointed?.take ?? null;
    // (Sea 29) Who she is, for her hover card and a right click: the voyage's own craft is the first boat or her ship.
    if (pointed) hoveredBy.set(stage, pointed.who === 'wheel' ? (voyage.craft.kind === 'first' || voyage.craft.ship === null ? 'first' : voyage.craft.ship) : pointed.who);
    this.paint(layer, pointed?.s ?? null, pointed ? String(pointed.who) : '');
  }

  /** (Home 41) The ship whose helm she just let go, while the pointer rests and she is in the view. */
  private justLeft(on: (p: P3) => P2, w: number, h: number): PierHelms['drawn'][number] | null {
    if (!this.left) return null;
    const she = this.drawn.find((x) => x.who === 'wheel'), q = she && on(she.s.mid);
    this.left.from ??= this.pointer;
    const { from } = this.left;
    const moved = !!from && !!this.pointer && Math.hypot(this.pointer.x - from.x, this.pointer.y - from.y) > MOVED_ON;
    if (she && q && !moved && !finger() && q[0] > 0 && q[1] > 0 && q[0] < w && q[1] < h) return she;
    this.left = null;
    return null;
  }

  /** (For tests and pictures) Who glows now: 'wheel' (the voyage's craft), a ship's id, or '' none. */
  shown(): string {
    return this.glowing;
  }

  release(): void {
    this.glow?.svg.remove();
    this.glow = null;
    this.glowing = '';
    this.offTaps?.();
    this.offTaps = null;
    this.tapsOn = null;
    this.drawn = [];
    if (this.onMove && typeof window !== 'undefined') window.removeEventListener('pointermove', this.onMove);
    if (this.onKey && typeof window !== 'undefined') window.removeEventListener('keydown', this.onKey);
    this.onMove = null;
    this.onKey = null;
    this.hovered = null;
    this.pointer = null;
  }
}
