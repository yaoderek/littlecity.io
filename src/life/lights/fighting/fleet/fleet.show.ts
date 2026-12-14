// Fleet command as it is seen and clicked (Fighting, order 06b), on the fleet's rules (./fleet.rules.ts) only.
//
//   picking        a click on one of her shipyard ships picks her, a soft pale ring on the water under her; with
//                  ships picked, a click on another adds her. A click on a picked ship is her card's (Ships').
//                  The first boat is not picked here: she is hers to helm (E).
//   All ships      the sea's pill at the home pier (only: the A key is the camera's): every shipyard ship afloat.
//   dropped        Esc, or a click on her own town's ground.
//   the word       with ships picked, by the pointer: over water a small flag and "Sail here"; over a foe the
//                  pencil ring round it and "Fire at her"; over a shore not hers, a squad aboard a picked ship,
//                  the landing mark and "Land here". A click gives that order.
//   the flag       planted where she clicked, standing until the ships sent there have come (or are sent on).
//   her shots      each ship firing by herself: smoke at her rail, the ball in the air, a splash or splinters
//                  (the duel's and the gun's own, ../duel/duel.show.ts, ../../sea/acts/gun.show.ts).
//   the squad      set down on the beach: three of them and their banner where the rules have them ashore.
//   her ships      drawn where the rules have them (Ships draws them: ../../battle/afloat.ts `useFleetPoses`);
//                  a ship with no order out lies at her berth, and back there she glides in by her lane.
//   raids held     from a fleet ball's first shot until no ball has flown for FIGHT_OVER seconds ('fleet').
//
// Nothing is offered while a job has the eye (a helm: the helm's own click), with the interface put away, or at
// map zoom. A click within 24 pixels of a ship never builds.
// Caps: eight rings, six planted flags, eight balls in the air, two squads ashore drawn (three each).

import { CELL_H, SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { cannonBallMesh } from '@/life/cannon/art';
import { useFleetPoses, type BattlePose } from '@/life/lights/battle/afloat';
import { empireOf } from '@/life/lights/empire';
import { findsOf } from '@/life/lights/finds/finds';
import gun from '@/life/lights/sea/acts/gun.rules';
import { smoke, splashAt, splintersAt } from '@/life/lights/sea/acts/gun.show';
import { readScale, ZoomedFx } from './readable';
import { underMist } from '@/life/lights/sea/landfall';
import { seaOf } from '@/life/lights/sea/show';
import { fleetOf, type FleetShip as DrawnShip } from '@/life/lights/ships/fleet.system';
import { drawnHullOf } from '@/empire/voyage/sailing';
import { addTapTargets, hitSphere, type TapTarget, type V3 } from '@/life/lights/taps';
import { appView, inJob, rough } from '@/life/lights/view';
import { arc } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { Trooper } from '@/life/lights/battle/figure';
import { soldierLook } from '@/parts/people/person';
import { flat, stick } from '@/parts/actors/boats/hull';
import { aimMesh, dustPuffMesh, powderSmokeMesh, splashMesh, timberMesh } from '@/parts/lights/battle';
import { cached } from '@/parts/lights/art';
import { groundY, isLand } from '@/life/lights/paths';
import type { ShapePlan } from '@/resolve/plan';
import { key, keyX, keyZ } from '@/core/grid';
import { FIGHT_OVER } from '../duel/duel.show';
import lines from './fleet.lines';
import fleet, { type Fleet, type FleetBall, type FleetFall, type FleetShip, type FleetShipView } from './fleet.rules';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Her own colour (the battle's OURS) and the pale of the sea's paper. */
const OURS = '#3f6aa8', PALE = '#fff1d6';
/** A click this many pixels from a ship's middle is about her (taps.ts adds its own NEAR_PX to `px`). */
const SHIP_PX = 4;
/** (06c) A click this many CSS pixels at most off a ship's hull as drawn (rail and waterline) picks her. */
export const PICK_PX = 24;

/** (06c) How many CSS pixels the click along (o, d) lies off ship `s`'s hull as drawn, rail to waterline (0 inside). */
function pxOffShip(o: V3, d: V3, s: Pick<DrawnShip, 'kind' | 'x' | 'z' | 'yaw'>): number {
  const toScreen = appView()?.worldToScreen;
  if (!toScreen) return Infinity;
  const click = toScreen([o.x + d.x * 5, o.y + d.y * 5, o.z + d.z * 5]);
  const [long, beam] = drawnHullOf(s.kind);
  const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
  const pts: [number, number][] = [];
  for (const y of [SEA_Y, SEA_Y + 1.4])
    for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) {
      const p = toScreen([s.x + (fx * a * long - fz * b * beam) / 2, y, s.z + (fz * a * long + fx * b * beam) / 2]);
      if (Number.isFinite(p[0]) && Number.isFinite(p[1])) pts.push([p[0], p[1]]);
    }
  return pxOffHull(click[0], click[1], pts);
}

/** Pixels from (x, y) to the convex hull of `pts` (0 inside). */
export function pxOffHull(x: number, y: number, pts: readonly (readonly [number, number])[]): number {
  if (!pts.length) return Infinity;
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: readonly number[], a: readonly number[], b: readonly number[]): number => (a[0]! - o[0]!) * (b[1]! - o[1]!) - (a[1]! - o[1]!) * (b[0]! - o[0]!);
  const lower: (readonly [number, number])[] = [], upper: (readonly [number, number])[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, q) <= 0) lower.pop();
    lower.push(q);
  }
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, q) <= 0) upper.pop();
    upper.push(q);
  }
  const ring = [...lower.slice(0, -1), ...upper.slice(0, -1)];
  if (ring.length >= 3 && ring.every((a, i) => cross(a, ring[(i + 1) % ring.length]!, [x, y]) >= 0)) return 0;
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
    const vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy;
    const u = l > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / l)) : 0;
    best = Math.min(best, Math.hypot(x - a[0] - vx * u, y - a[1] - vy * u));
  }
  return best;
}
/** The picked ring round a hull: how far clear of her ends and her sides (columns). */
const RING = { along: 0.55, across: 0.75 } as const;
/** Her own town's ground: within so many columns of one of her towns' flags, or of her home pier, or built on. */
const OWN = { town: 12, pier: 8 } as const;
/** Hull sizes as drawn (Sea 06b berths.ts): half her length. */
const HALF: Record<string, number> = { cog: 2.4, galleon: 4.3, skiff: 1.4 };
/** The ball's arc and size (the duel's). */
const ARC = { base: 0.5, by: 0.07 } as const, BALL = 0.8;
const CAP = { rings: 8, flags: 6, ashore: 2 } as const;

const FLAG_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4"/><path d="M6 5h11l-2.5 3.5L17 12H6"/></svg>';

/** A soft ring lying on the water, 1 across each way (scaled to her hull), y = 0 the water. */
function ringMesh(): MeshData {
  return cached('fleet-ring', () => {
    const b = new MeshBuilder({ ink: 'fleet-ring' });
    b.setColor(PALE).setPattern(airborne(PATTERN.none)).setInk('ring');
    b.lathe([[1, 0], [0.9, 0]], { segments: 40 });
    return b.build();
  });
}

/** Her order's flag: a short staff on a little float, her blue pennant streaming; the float's foot at y = 0. */
function flagMesh(): MeshData {
  return cached('fleet-flag', () => {
    const b = new MeshBuilder({ ink: 'fleet-flag' });
    b.setColor('#6b4a2b').setPattern(PATTERN.planks).setInk('staff');
    stick(b, [0, -0.05, 0], [0, 1.15, 0], 0.035);
    b.setColor(PALE).setPattern(PATTERN.none).setInk('float');
    b.lathe([[0.2, -0.04], [0.22, 0.04], [0.14, 0.1], [0, 0.11]], { segments: 12 });
    b.setColor(OURS).setPattern(PATTERN.cloth).setInk('cloth');
    const cloth = (z: number): Vec3[] => [[0, 1.12, z], [0, 0.72, z], [0.32, 0.8, z + 0.04], [0.56, 0.92, z], [0.32, 1.05, z + 0.04]];
    flat(b, cloth(0.006), [0, 0, 1]);
    flat(b, cloth(-0.006).reverse(), [0, 0, -1]);
    return b.build();
  });
}

interface Flight {
  ball: FleetBall;
  age: number;
  from: { x: number; y: number; z: number };
  h: InstanceHandle;
}

/** An order's flag, planted where she clicked: the ships sent there, and how long it has stood. */
interface Planted {
  x: number;
  z: number;
  y: number;
  keys: string[];
  kind: 'sail' | 'land';
  age: number;
  h: InstanceHandle;
}

/** What the pointer is over, with ships picked. */
type Over =
  | { what: 'water'; x: number; z: number; t: number }
  | { what: 'foe'; id: string; x: number; z: number; r: number; t: number }
  | { what: 'land'; x: number; z: number; y: number; t: number }
  | { what: 'own'; t: number }
  | { what: 'ship'; t: number };

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  /** (06c) Shots and falls grown to read at the camera's zoom (./readable.ts). */
  fx: ZoomedFx;
  n: number;
  time: number;
  /** The rules' ships as last read, and each one's pose as given to Ships (with her way, from the last frame). */
  ships: FleetShipView[];
  poses: Map<number, BattlePose>;
  rings: InstanceHandle[];
  planted: Planted[];
  hoverFlag: InstanceHandle | null;
  landMark: InstanceHandle | null;
  flights: Flight[];
  spare: InstanceHandle[];
  seenBalls: WeakSet<FleetBall>;
  seenFalls: WeakSet<FleetFall>;
  ashore: Map<string, Trooper[]>;
  holds: { fight: boolean; quiet: number };
  raids: Pick<Empire, 'holdRaids'> | null;
  moored: string;
  pointer: { x: number; y: number; on: boolean };
  over: Over | null;
  dom: { all: HTMLButtonElement; word: HTMLElement; ring: SVGSVGElement; under: SVGPathElement; line: SVGPathElement; layer: HTMLElement } | null;
  warmed: boolean;
  /** The pier's other pills as last read (screen boxes). */
  tags: { at: number; rects: DOMRect[] };
  off: (() => void)[];
  m: number[];
}

const fleetOfStage = (stage: LifeStage): Fleet | null => {
  const e = empireOf(stage);
  return e ? contentOf(e, fleet) : null;
};

/** A ship of hers this view picks: a shipyard ship (the first boat is hers to helm). */
const yardShip = (s: FleetShipView): s is FleetShipView & { ship: number } => s.ship !== 'first';

/** Her heading in degrees from a drawn yaw (Ships' yaw is the heading turned half round). */
const headingOfYaw = (yaw: number): number => ((((yaw - Math.PI) * 180) / Math.PI) % 360 + 360) % 360;

/** Where the ray (o, unit d) first meets the water or the land, or null. */
function surfaceAt(shape: ShapePlan | null, o: V3, d: V3): { x: number; y: number; z: number; t: number; land: boolean } | null {
  if (d.y >= -1e-4) return null;
  const top = SEA_Y + 10 * CELL_H;
  let t = Math.max(0, (o.y - top) / -d.y);
  const end = (o.y - SEA_Y) / -d.y;
  const step = 0.2;
  for (let k = 0; k < 4000 && t <= end + step; k++, t += step) {
    const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
    const land = !!shape && isLand(shape, x, z);
    const g = land ? groundY(shape, x, z) : SEA_Y;
    if (y <= g) return { x, y: g, z, t, land };
  }
  const x = o.x + d.x * end, z = o.z + d.z * end;
  return { x, y: SEA_Y, z, t: end, land: !!shape && isLand(shape, x, z) };
}

/** Her own town's ground: near one of her towns' flags or her home pier, or built on (or by something built). */
function ownGround(st: State, x: number, z: number): boolean {
  const e = empireOf(st.stage) as Partial<Pick<Empire, 'homeTowns'>> | null;
  const towns = typeof e?.homeTowns === 'function' ? e.homeTowns() : [];
  if (towns.some((t) => Math.hypot(keyX(t.flag) + 0.5 - x, keyZ(t.flag) + 0.5 - z) <= OWN.town)) return true;
  const home = seaOf(st.stage)?.voyage.berth;
  if (home && Math.hypot(home.x - x, home.z - z) <= OWN.pier) return true;
  const shape = st.shape;
  if (!shape) return false;
  for (let dz = -2; dz <= 2; dz++)
    for (let dx = -2; dx <= 2; dx++) {
      const cx = Math.floor(x) + dx, cz = Math.floor(z) + dz;
      const h = Math.round(groundY(shape, cx + 0.5, cz + 0.5) / CELL_H);
      for (let y = Math.max(0, h - 1); y <= h + 1; y++) if (shape.kinds.has(key(cx, y, cz))) return true;
    }
  return false;
}

/** What a ray meets, with ships picked (null: nothing picked, or nothing to do there). */
function overOf(st: State, f: Fleet, o: V3, d: V3): Over | null {
  const mine = st.ships.filter(yardShip);
  if (!mine.some((s) => s.picked)) return null;
  // A ship of hers: hers to pick (or her card), never an order.
  const drawn = fleetOf(st.stage);
  let best: Over | null = null;
  for (const s of drawn) {
    let t = hitSphere(o, d, { x: s.x, y: SEA_Y + 1, z: s.z }, s.kind === 'galleon' ? 2.4 : 2.0);
    // (06c) Or within PICK_PX of her hull as drawn.
    if (t === null && pxOffShip(o, d, s) <= PICK_PX) t = Math.max(0, (s.x - o.x) * d.x + (SEA_Y + 1 - o.y) * d.y + (s.z - o.z) * d.z);
    if (t !== null && (!best || t < best.t)) best = { what: 'ship', t };
  }
  if (best) return best;
  // A foe afloat.
  const e = empireOf(st.stage);
  for (const foe of (e ? contentOf(e, gun)?.foes() : null) ?? []) {
    if (!foe.afloat) continue;
    const r = Math.max(1.4, (foe.long ?? 3) / 2 + 0.3);
    const t = hitSphere(o, d, { x: foe.x, y: SEA_Y + 0.7, z: foe.z }, r);
    if (t !== null && (!best || t < best.t)) best = { what: 'foe', id: foe.id, x: foe.x, z: foe.z, r: (foe.long ?? 3) / 2 + 0.9, t };
  }
  if (best) return best;
  const p = surfaceAt(st.shape, o, d);
  if (!p) return null;
  if (!p.land) return { what: 'water', x: p.x, z: p.z, t: p.t };
  if (ownGround(st, p.x, p.z)) return { what: 'own', t: p.t };
  // Ground under the mist is the mist's to answer ("Light it first"), never a landing.
  if (underMist(findsOf(st.stage)?.mist(Math.floor(p.x), Math.floor(p.z)) ?? 2)) return null;
  if (mine.some((s) => s.picked && s.squads > 0) && f.canLand(p.x, p.z)) return { what: 'land', x: p.x, z: p.z, y: p.y, t: p.t };
  return null;
}

/** Each picked ship lying at her berth is laid out where she is drawn, so she casts off from there. */
function castOff(st: State, f: Fleet): void {
  const drawn = fleetOf(st.stage);
  for (const s of f.ships()) {
    if (!yardShip(s) || !s.picked || s.out || s.helm) continue;
    const d = drawn.find((x) => x.id === s.ship);
    if (d) f.lay(s.ship, d.x, d.z, headingOfYaw(d.yaw));
  }
}

/** Every shipyard ship that may be picked (not the first boat): how many. */
function pickAll(st: State, f: Fleet): number {
  f.drop();
  let n = 0;
  for (const s of f.ships()) if (yardShip(s) && f.add(s.ship)) n++;
  st.ships = f.ships();
  return n;
}

function plant(st: State, x: number, y: number, z: number, keys: string[], kind: Planted['kind']): void {
  // A new order to these ships takes them from any flag they were sent to.
  for (const p of st.planted) p.keys = p.keys.filter((k) => !keys.includes(k));
  if (st.planted.length >= CAP.flags) {
    const old = st.planted.shift()!;
    old.h.release();
  }
  st.planted.push({ x, y, z, keys, kind, age: 0, h: st.stage.spawnMesh(flagMesh(), HIDDEN) });
}

/** A click with ships picked: the order for what it is over. */
function command(st: State, f: Fleet, over: Over): void {
  const keys = st.ships.filter((s) => yardShip(s) && s.picked && !s.helm).map((s) => s.key);
  switch (over.what) {
    case 'water':
      castOff(st, f);
      if (f.sailTo(over.x, over.z) > 0) plant(st, over.x, SEA_Y, over.z, keys, 'sail');
      break;
    case 'foe':
      castOff(st, f);
      f.fireAt(over.id);
      break;
    case 'land':
      castOff(st, f);
      if (f.landAt(over.x, over.z) > 0) plant(st, over.x, over.y, over.z, keys, 'land');
      break;
    case 'own':
      f.drop();
      break;
    case 'ship':
      break;
  }
  st.ships = f.ships();
}

/** The things a click may be about: her ships (to pick), and with ships picked, whatever the ray meets. */
function targets(st: State): readonly TapTarget[] {
  const f = fleetOfStage(st.stage);
  const show = seaOf(st.stage);
  if (!f || inJob() || show?.hidden?.()) return [];
  const out: TapTarget[] = [];
  const views = new Map(st.ships.filter(yardShip).map((s) => [s.ship, s]));
  const any = st.ships.some((s) => yardShip(s) && s.picked);
  for (const d of fleetOf(st.stage)) {
    const s = views.get(d.id);
    if (!s || !f.pickable(s.ship)) continue;
    const at = { x: d.x, y: SEA_Y + 1, z: d.z };
    const r = d.kind === 'galleon' ? 2.4 : 2.0;
    out.push({
      // Picked already: the click is her card's (Ships', a sphere a little smaller); near her, it builds nothing.
      // (06c) Or within PICK_PX of her hull as drawn: as far along the ray as her middle.
      hit: (o, dir) => {
        if (s.picked) return null;
        const t = hitSphere(o, dir, at, r);
        if (t !== null) return t;
        return pxOffShip(o, dir, d) <= PICK_PX ? Math.max(0, (at.x - o.x) * dir.x + (at.y - o.y) * dir.y + (at.z - o.z) * dir.z) : null;
      },
      act: () => {
        if (s.picked) return;
        if (any) f.add(s.ship);
        else f.pick(s.ship);
        st.ships = f.ships();
      },
      near: { at, r: (HALF[d.kind] ?? 2.4) * 0.5, px: SHIP_PX },
    });
  }
  if (any) {
    let over: Over | null = null;
    out.push({
      hit: (o, dir) => {
        over = overOf(st, f, o, dir);
        // (Over one of her ships the ship's own target takes it.)
        return over && over.what !== 'ship' ? over.t : null;
      },
      act: () => {
        if (over) command(st, f, over);
      },
      // Said to be drawn (far under the world, so never a near miss): where it takes the click, the pointer's
      // preview of the piece in hand is not drawn, for the click gives an order there and builds nothing.
      near: { at: { x: 0, y: -1e4, z: 0 }, r: 0 },
    });
  }
  return out;
}

// ── the page ──

function makeDom(st: State): State['dom'] {
  const layer = document.querySelector<HTMLElement>('[data-ui="sea"]');
  if (!layer) return null;
  const all = document.createElement('button');
  all.type = 'button';
  all.className = 'lc-sea-bubble';
  all.dataset.ui = 'fleet-all';
  all.hidden = true;
  all.innerHTML = FLAG_SVG;
  const b = document.createElement('b');
  all.appendChild(b);
  all.addEventListener('pointerdown', (e) => e.stopPropagation());
  all.addEventListener('click', (e) => {
    e.stopPropagation();
    const f = fleetOfStage(st.stage);
    if (f) pickAll(st, f);
  });
  layer.appendChild(all);
  const word = document.createElement('div');
  word.className = 'lc-sea-bubble lc-sea-word';
  word.dataset.ui = 'fleet-word';
  word.hidden = true;
  word.style.pointerEvents = 'none';
  layer.appendChild(word);
  const NS = 'http://www.w3.org/2000/svg';
  const ring = document.createElementNS(NS, 'svg');
  ring.setAttribute('class', 'lc-sea-ring');
  ring.dataset.ui = 'fleet-ring';
  const under = document.createElementNS(NS, 'path');
  under.setAttribute('class', 'lc-sea-ring-under');
  const line = document.createElementNS(NS, 'path');
  line.setAttribute('class', 'lc-sea-ring-line');
  ring.append(under, line);
  layer.appendChild(ring);
  return { all, word, ring, under, line, layer };
}

function setText(el: HTMLElement, text: string, icon = false): void {
  if (el.dataset.k === text) return;
  el.dataset.k = text;
  el.innerHTML = icon ? FLAG_SVG : '';
  const b = document.createElement('b');
  b.textContent = text;
  el.appendChild(b);
}

/**
 * Where "All ships" stands: on the quay of her home pier, stepped inland from it (against the pier's seaward way)
 * until it is clear of every ship of hers as drawn and of the pier's other pills (the yard's and the trader's price
 * tags), never over a ship or a tag.
 */
function allAt(st: State, pier: { x: number; z: number; seaward: { x: number; z: number }; quay?: { x: number; z: number } | null } | null, drawn: readonly { x: number; z: number }[]): [number, number] | null {
  if (!pier || !st.dom) return null;
  const q = pier.quay ?? pier;
  const boats = drawn.map((d) => toScreen([d.x, SEA_Y + 1.4, d.z])).filter((p): p is [number, number] => p !== null);
  // The other pills in the sea's layer, read twice a second (a layout read).
  if (st.time - st.tags.at > 0.5) {
    st.tags.at = st.time;
    const mine = new Set<Element>([st.dom.all, st.dom.word]);
    st.tags.rects = [...st.dom.layer.querySelectorAll<HTMLElement>('.lc-sea-bubble')].filter((e) => !mine.has(e) && !e.hidden && e.offsetParent).map((e) => e.getBoundingClientRect());
  }
  const w = st.dom.all.offsetWidth || 96, h = st.dom.all.offsetHeight || 28;
  const box = st.dom.layer.getBoundingClientRect();
  const clear = (p: [number, number]): boolean => {
    const l = box.left + p[0] - w / 2 - 6, r = box.left + p[0] + w / 2 + 6, t = box.top + p[1] - h - 14, b = box.top + p[1] + 4;
    return boats.every((o) => Math.abs(o[0] - p[0]) > w / 2 + 40 || Math.abs(o[1] - p[1]) > 70) && st.tags.rects.every((o) => o.right < l || o.left > r || o.bottom < t || o.top > b);
  };
  let first: [number, number] | null = null;
  for (const k of [2, 3.5, 5, 6.5, 8, 9.5]) {
    const x = q.x - pier.seaward.x * k, z = q.z - pier.seaward.z * k;
    const y = (st.shape && isLand(st.shape, x, z) ? groundY(st.shape, x, z) : SEA_Y) + 1.6;
    const p = toScreen([x, y, z]);
    if (!p) continue;
    first ??= p;
    if (clear(p)) return p;
  }
  return first;
}

function toScreen(p: [number, number, number]): [number, number] | null {
  const v = appView();
  const s = v?.worldToScreen?.(p);
  return s && Number.isFinite(s[0]) && Number.isFinite(s[1]) ? [s[0], s[1]] : null;
}

/** Warms what a ship's shot draws (a drawing's first use costs a long frame: spent as her ships first sail). */
function warm(st: State): void {
  if (st.warmed) return;
  st.warmed = true;
  for (let i = 0; i < 3; i++) st.spare.push(st.stage.spawnMesh(cannonBallMesh(), HIDDEN));
  for (let look = 0; look < 4; look++) st.fx.warm(`smoke${look}`, () => powderSmokeMesh(look));
  for (let look = 0; look < 3; look++) st.fx.warm(`timber${look}`, () => timberMesh(look));
  st.fx.warm('splash', splashMesh);
  st.fx.warm('dust', dustPuffMesh);
}

function drawShots(st: State, f: Fleet, signals: Signals, dt: number): boolean {
  let shot = false;
  for (const b of f.balls) {
    if (st.seenBalls.has(b)) continue;
    st.seenBalls.add(b);
    shot = true;
    warm(st);
    // From her rail on the side toward the foe.
    const dx = b.x - b.fromX, dz = b.z - b.fromZ, far = Math.hypot(dx, dz) || 1;
    const from = { x: b.fromX + (dx / far) * 0.8, y: SEA_Y + 0.75, z: b.fromZ + (dz / far) * 0.8 };
    st.flights.push({ ball: b, age: 0, from, h: st.spare.pop() ?? st.stage.spawnMesh(cannonBallMesh(), HIDDEN) });
    st.fx.grown(from.x, from.y, from.z, () => smoke(st, from, dx / far, dz / far, signals));
  }
  for (let i = st.flights.length - 1; i >= 0; i--) {
    const fl = st.flights[i]!;
    fl.age += dt;
    const b = fl.ball;
    const u = fl.age / Math.max(0.1, b.lands - b.fired);
    if (u >= 1) {
      fl.h.setMatrix(HIDDEN);
      st.spare.push(fl.h);
      st.flights.splice(i, 1);
      continue;
    }
    const dx = b.x - fl.from.x, dz = b.z - fl.from.z, dy = SEA_Y + 0.35 - fl.from.y;
    const high = ARC.base + Math.hypot(dx, dz) * ARC.by;
    const ball = BALL * readScale();
    fl.h.setMatrix(place(fl.from.x + dx * u, fl.from.y + dy * u + arc(u) * high, fl.from.z + dz * u, 0, ball, ball, ball, st.m));
  }
  for (const fall of f.falls) {
    if (st.seenFalls.has(fall)) continue;
    st.seenFalls.add(fall);
    warm(st);
    st.fx.grown(fall.x, SEA_Y + (fall.hit ? 0.6 : 0), fall.z, () => {
      if (fall.hit) splintersAt(st.fx, fall.x, fall.z, rough() ? 3 : 5, SEA_Y + 0.6);
      else splashAt(st.fx, st.stage, fall.x, fall.z);
    });
  }
  return shot || st.flights.length > 0;
}

/** The squads set ashore: three of each, the first with her banner, standing where the rules put them. */
function drawAshore(st: State, f: Fleet): void {
  const live = new Set<string>();
  for (const [squad, a] of Object.entries(f.ashore)) {
    if (live.size >= CAP.ashore) break;
    live.add(squad);
    let men = st.ashore.get(squad);
    if (!men) st.ashore.set(squad, (men = [0, 1, 2].map((i) => new Trooper(st.stage, soldierLook(900 + Number(squad) * 7 + i, OURS), `fleet-squad-${squad}-${i}`))));
    const home = seaOf(st.stage)?.voyage.berth;
    // Facing inland, away from the water they came from.
    const face = home ? Math.atan2(a.x - home.x, a.z - home.z) : 0;
    men.forEach((m, i) => {
      const ox = Math.cos(face) * (i - 1) * 0.55, oz = -Math.sin(face) * (i - 1) * 0.55;
      const x = a.x + ox, z = a.z + oz;
      const y = st.shape && isLand(st.shape, x, z) ? groundY(st.shape, x, z) : SEA_Y;
      m.draw({ x, y, z, heading: face, pose: 'stand', phase: st.time + i }, i === 1 ? { tool: null, banner: OURS } : { tool: 'pike' });
    });
  }
  for (const [k, men] of st.ashore) {
    if (live.has(k)) continue;
    for (const m of men) m.release();
    st.ashore.delete(k);
  }
}

export default defineSystem<State>({
  id: 'lights.fighting.fleet',
  order: 46,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, shape: null, fx: new ZoomedFx(ctx.stage), n: 0, time: 0, ships: [], poses: new Map(), rings: [], planted: [], hoverFlag: null, landMark: null,
      flights: [], spare: [], seenBalls: new WeakSet(), seenFalls: new WeakSet(), ashore: new Map(), holds: { fight: false, quiet: 0 }, raids: null, moored: '',
      pointer: { x: 0, y: 0, on: false }, over: null, dom: null, warmed: false, tags: { at: -1, rects: [] }, off: [], m: new Array<number>(16).fill(0),
    };
    st.off.push(addTapTargets(ctx.stage, () => targets(st)));
    useFleetPoses(ctx.stage, (id) => st.poses.get(id) ?? null);
    st.off.push(() => useFleetPoses(ctx.stage, null));
    if (typeof document !== 'undefined') {
      const move = (e: PointerEvent): void => {
        const c = appView()?.canvas as HTMLCanvasElement | undefined;
        if (!c) return;
        const r = c.getBoundingClientRect();
        st.pointer = { x: e.clientX - r.left, y: e.clientY - r.top, on: e.target === c };
      };
      const leave = (): void => void (st.pointer.on = false);
      const key = (e: KeyboardEvent): void => {
        const t = e.target as HTMLElement | null;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable) || e.metaKey || e.ctrlKey || e.altKey || inJob()) return;
        const f = fleetOfStage(st.stage);
        if (!f) return;
        // (06c: "All ships" by its pill only; the A key is the camera's.)
        if (e.key !== 'Escape' || !f.picked.length) return;
        f.drop();
        st.ships = f.ships();
      };
      document.addEventListener('pointermove', move, { passive: true });
      document.addEventListener('pointerleave', leave);
      document.addEventListener('keydown', key);
      st.off.push(() => {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerleave', leave);
        document.removeEventListener('keydown', key);
      });
    }
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals) {
    st.time += dt;
    st.fx.step(dt);
    const empire = empireOf(st.stage);
    const f = fleetOfStage(st.stage);
    const show = seaOf(st.stage);
    if (!empire || !f || !show) {
      hideAll(st);
      return;
    }
    // The home pier, told once it is known: the first boat's berth.
    const berth = show.voyage.berth;
    const mk = `${berth.x},${berth.z}`;
    if (mk !== st.moored) {
      st.moored = mk;
      f.moor(berth.x, berth.z);
    }
    // The first boat is never picked here (she is hers to helm with E).
    if (f.picked.includes('first' as FleetShip)) {
      const rest = f.picked.filter((s) => s !== 'first');
      f.drop();
      for (const s of rest) f.add(s);
    }
    st.ships = f.ships();
    // ── her ships out: where Ships draws them ──
    const seen = new Set<number>();
    for (const s of st.ships) {
      if (!yardShip(s) || s.helm || !s.out || !Number.isFinite(s.x)) continue;
      seen.add(s.ship);
      const was = st.poses.get(s.ship);
      const speed = was && dt > 0 ? Math.hypot(s.x - was.x, s.z - was.z) / dt : 0;
      st.poses.set(s.ship, { x: s.x, z: s.z, heading: s.heading, speed: was ? was.speed + (speed - was.speed) * Math.min(1, dt * 4) : 0, throttle: speed > 0.05 ? 1 : 0, sink: 0, list: s.ship % 2 ? 1 : -1 });
    }
    for (const id of [...st.poses.keys()]) if (!seen.has(id)) st.poses.delete(id);

    const busy = inJob() || (show.hidden?.() ?? false) || !!appView()?.getEyeCamera?.();
    st.dom ??= typeof document !== 'undefined' ? makeDom(st) : null;
    const dom = st.dom;

    // ── the picked: a soft ring on the water under each ──
    const drawn = fleetOf(st.stage);
    let ri = 0;
    for (const s of st.ships) {
      if (!yardShip(s) || !s.picked || ri >= CAP.rings) continue;
      const d = drawn.find((x) => x.id === s.ship);
      if (!d) continue;
      const h = (st.rings[ri] ??= st.stage.spawnMesh(ringMesh(), HIDDEN));
      ri++;
      const half = HALF[d.kind] ?? 2.4;
      const breathe = 1 + 0.025 * Math.sin(st.time * 2.4);
      h.setMatrix(place(d.x, SEA_Y + 0.04, d.z, d.yaw, (0.8 + RING.across) * breathe, 1, (half + RING.along) * breathe, st.m));
    }
    for (let i = ri; i < st.rings.length; i++) st.rings[i]!.setMatrix(HIDDEN);

    // ── All ships: the pill at the home pier ──
    if (dom) {
      const many = st.ships.filter((s) => yardShip(s) && f.pickable(s.ship)).length >= 2;
      const at = many && !busy ? allAt(st, show.pier ?? null, drawn) : null;
      setText(dom.all, lines.line('fleet.all'), true);
      if (at) {
        dom.all.hidden = false;
        dom.all.style.transform = `translate(${Math.round(at[0])}px, ${Math.round(at[1])}px)`;
      } else dom.all.hidden = true;
    }

    // ── the word by the pointer ──
    let over: Over | null = null;
    const view = appView();
    if (dom && !busy && st.pointer.on && view?.screenToRay) {
      const r = view.screenToRay(st.pointer.x, st.pointer.y);
      const o = { x: r.origin[0]!, y: r.origin[1]!, z: r.origin[2]! }, d0 = { x: r.dir[0]!, y: r.dir[1]!, z: r.dir[2]! };
      const l = Math.hypot(d0.x, d0.y, d0.z) || 1;
      over = overOf(st, f, o, { x: d0.x / l, y: d0.y / l, z: d0.z / l });
    }
    st.over = over;
    const word = over?.what === 'water' ? lines.line('fleet.sail') : over?.what === 'foe' ? lines.line('fleet.fire') : over?.what === 'land' ? lines.line('fleet.land') : null;
    if (dom) {
      if (word) {
        setText(dom.word, word);
        dom.word.hidden = false;
        dom.word.style.transform = `translate(${Math.round(st.pointer.x)}px, ${Math.round(st.pointer.y - 22)}px)`;
      } else dom.word.hidden = true;
      // Over a foe: the pencil ring round it on the water.
      if (over?.what === 'foe') {
        const pts: string[] = [];
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          const p = toScreen([over.x + Math.cos(a) * over.r, SEA_Y + 0.05, over.z + Math.sin(a) * over.r]);
          if (p) pts.push(`${p[0].toFixed(1)} ${p[1].toFixed(1)}`);
        }
        const path = pts.length > 2 ? `M${pts.join('L')}Z` : '';
        dom.under.setAttribute('d', path);
        dom.line.setAttribute('d', path);
        dom.ring.style.display = 'block';
      } else dom.ring.style.display = '';
    }
    const bob = 0.03 * Math.sin(st.time * 2.2);
    if (over?.what === 'water') {
      st.hoverFlag ??= st.stage.spawnMesh(flagMesh(), HIDDEN);
      st.hoverFlag.setMatrix(place(over.x, SEA_Y - 0.02 + bob, over.z, 0.6, 0.8, 0.8, 0.8, st.m));
    } else st.hoverFlag?.setMatrix(HIDDEN);
    if (over?.what === 'land') {
      st.landMark ??= st.stage.spawnMesh(aimMesh(true), HIDDEN);
      const s = 1.6 * (1 + 0.05 * Math.sin(st.time * 3));
      st.landMark.setMatrix(place(over.x, over.y + 0.03, over.z, 0, s, 1, s, st.m));
    } else st.landMark?.setMatrix(HIDDEN);

    // ── the flags planted: until the ships sent there have come, or are sent on ──
    for (let i = st.planted.length - 1; i >= 0; i--) {
      const p = st.planted[i]!;
      p.age += dt;
      p.keys = p.keys.filter((k) => {
        const s = st.ships.find((x) => x.key === k);
        return !!s && s.order !== null && (s.order.kind === p.kind) && !s.crippled;
      });
      if (!p.keys.length && p.age > 0.5) {
        p.h.release();
        st.planted.splice(i, 1);
        continue;
      }
      const rise = Math.min(1, p.age / 0.35);
      const y = p.kind === 'land' ? p.y : SEA_Y - 0.02 + 0.03 * Math.sin(st.time * 2 + i);
      p.h.setMatrix(place(p.x, y - (1 - rise) * 0.8, p.z, 0.6 + i, 1, 1, 1, st.m));
    }

    // ── her shots, and raids held while her fleet fights ──
    const firing = drawShots(st, f, signals, dt);
    const raids = empire as Partial<Pick<Empire, 'holdRaids'>>;
    st.raids = typeof raids.holdRaids === 'function' ? (raids as Pick<Empire, 'holdRaids'>) : null;
    const h = st.holds;
    h.quiet = firing ? 0 : h.quiet + dt;
    if (firing && !h.fight) st.raids?.holdRaids('fleet', (h.fight = true));
    else if (h.fight && h.quiet >= FIGHT_OVER) st.raids?.holdRaids('fleet', (h.fight = false));

    drawAshore(st, f);
  },
  dispose(st) {
    for (const off of st.off) off();
    for (const r of st.rings) r.release();
    for (const p of st.planted) p.h.release();
    st.hoverFlag?.release();
    st.landMark?.release();
    for (const fl of st.flights) fl.h.release();
    for (const h of st.spare) h.release();
    for (const men of st.ashore.values()) for (const m of men) m.release();
    st.fx.release();
    if (st.holds.fight) st.raids?.holdRaids('fleet', false);
    if (st.dom) {
      st.dom.all.remove();
      st.dom.word.remove();
      st.dom.ring.remove();
    }
  },
});

function hideAll(st: State): void {
  for (const r of st.rings) r.setMatrix(HIDDEN);
  st.hoverFlag?.setMatrix(HIDDEN);
  st.landMark?.setMatrix(HIDDEN);
  st.poses.clear();
  if (st.dom) {
    st.dom.all.hidden = true;
    st.dom.word.hidden = true;
    st.dom.ring.style.display = '';
  }
}
