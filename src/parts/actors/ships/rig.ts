// The big ships' rigs (L38–L41): each ship's hull numbers, where its masts
// stand, where each sail's yard hangs, where its flags fly, where its oars
// work, where the gangplank meets the rail. Shared by the hull parts, the
// sail, flag and oar parts and the harbour system, so a yard meets its mast
// and an oar its thole by construction.
//
// Frame: afloat. +Z the bow, +Y up, y = 0 the waterline.
//
// Seeded variety comes in with `look`: the rake of the masts, a little in
// the size of the sails. Everything else about a ship is the same each visit.

import type { Vec3 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { freighterRig } from './freighter-rig';
import { BOATS_DRAWN, isBoatHull, type BoatHull } from './boats';
import { GIFTS_DRAWN, isGiftHull } from './gifts';
import { shipShape, smooth, type ShipHull, type ShipHullSpec } from './hull';

// (Sea 22) The pathfinder and the frigate, Little Empire's yard ships, come last: the parts carry a kind as its index.
export const SHIP_KINDS = ['galleon', 'cog', 'galley', 'barge', 'freighter', 'pathfinder', 'frigate', 'ironclad', 'bellship', 'isleship', 'greenship', 'sloop', 'smack', 'catamaran', 'whaler', 'explorer', 'steamer', 'towboat', 'salvager', 'fireship', 'submersible'] as const;
export type ShipKind = Exclude<(typeof SHIP_KINDS)[number], BoatHull> | BoatHull;

export interface Mast {
  /** Fore-and-aft place of its foot on deck, the deck it stands on, and its head. */
  z: number;
  foot: number;
  head: number;
  r0: number;
  r1: number;
  /** Lean aft (radians). */
  rake: number;
  /** Height of its top (the round platform), if it has one. */
  top: number | null;
}

export interface SailDef {
  /** square: hangs from a yard across the ship and fills forward; lateen: fore-and-aft on a slanting yard. */
  kind: 'square' | 'lateen';
  mast: number;
  /** The middle of the yard (square), or the point where the yard crosses the mast (lateen). */
  at: Vec3;
  /** Square: width at the head (the yard is a little longer) and at the foot, and the drop. */
  head: number;
  foot: number;
  drop: number;
  /** How far the full cloth bellies out, at its deepest. */
  belly: number;
  /** Lateen: the yard's two ends relative to `at` (fore, aft), and how low the clew comes. */
  yardFore?: Vec3;
  yardAft?: Vec3;
  /**
   * (Sea 43) A fore-and-aft sail cut to its corners (./boats/cut.ts), from `at` in the ship's frame: up the mast from the
   * tack to the head, along its foot to the clew, `peak` its head's after corner, its leech bowed out by `roach`. `stay`:
   * set on a stay, so it does not swing. Left out: a lateen on its yard.
   */
  cut?: { tack: Vec3; head: Vec3; peak: Vec3; clew: Vec3; roach: number; stay?: boolean };
  /** Which sail is set first (0) leaving, and so furled last arriving. */
  order: number;
}

export interface Flag {
  at: Vec3;
  length: number;
}

export interface Oars {
  /** Oars a side, the first and last thole (z), the thole's distance out and height, the oar's length. */
  count: number;
  z0: number;
  z1: number;
  x: number;
  y: number;
  length: number;
}

export interface ShipRig {
  kind: ShipKind;
  spec: ShipHullSpec;
  hull: ShipHull;
  /** The hull's extent along its length at the water (stern, bow incl. any beak or ram), and half its beam. */
  stern: number;
  bow: number;
  halfBeam: number;
  masts: Mast[];
  sails: SailDef[];
  pennant: Flag | null;
  ensign: Flag | null;
  /** Where the gangplank comes over the rail (on the +X side: the side that lies against the quay), and the deck there. */
  gangway: Vec3;
  /** Stern lanterns. */
  lanterns: Vec3[];
  oars: Oars | null;
  /** Spots on deck where the crew stand and work. */
  crew: Vec3[];
  /** A cargo ship's containers (L38-F): where each can stand on deck, and the columns they stack in, bottom first. */
  cargo?: { slots: Vec3[]; columns: number[][] };
  /** (Sea 43) Two hulls (`spec` is one of them), each this far off her middle line. */
  twin?: number;
  /** A steamer's funnel top, where its smoke comes out. */
  funnel?: Vec3;
}

/** The rail: `waist` amidships, rising to `aft` over the stern and `fore` over the bow, with an extra `poop` right aft. */
function railOf(waist: number, aft: number, aftAt: number, fore: number, foreAt: number, poop = 0, poopAt = 0.12): (t: number) => number {
  return (t) => waist + (aft - waist) * smooth((aftAt - t) / 0.055) + poop * smooth((poopAt - t) / 0.05) + (fore - waist) * smooth((t - foreAt) / 0.05);
}

/** A mast standing on deck at station t. */
function mast(hull: ShipHull, t: number, head: number, r0: number, top: number | null, rake: number): Mast {
  const foot = hull.deck(t);
  return { z: hull.z(t, foot), foot, head, r0, r1: r0 * 0.5, rake, top };
}

/** A point on a raked mast at height y (the mast leans aft from its foot). */
export function onMast(m: Mast, y: number): Vec3 {
  return [0, y, m.z - Math.tan(m.rake) * (y - m.foot)];
}

function galleon(look: number): ShipRig {
  const r = (what: string): number => rand(look, 'galleon-rig', what);
  const spec: ShipHullSpec = {
    length: 5.5,
    beam: 1.5,
    draft: 0.36,
    widest: 0.46,
    widestY: 0.3,
    transom: 0.66,
    bowPoint: 0.72,
    stemRake: 0.34,
    transomRake: 0.1,
    round: 0.32,
    vee: 0.7,
    tumble: 0.17,
    rail: railOf(0.66, 1.3, 0.31, 0.98, 0.79, 0.17, 0.12),
    decks: [
      { t0: 0, t1: 0.1, y: 1.3 },
      { t0: 0.1, t1: 0.29, y: 1.13 },
      { t0: 0.29, t1: 0.78, y: 0.5 },
      { t0: 0.78, t1: 1, y: 0.8 },
    ],
    skin: 0.05,
    stations: [0, 0.04, 0.1, 0.16, 0.22, 0.255, 0.29, 0.33, 0.4, 0.48, 0.56, 0.64, 0.71, 0.74, 0.78, 0.83, 0.87, 0.91, 0.945, 0.975, 1],
  };
  const hull = shipShape(spec);
  const rake = 0.04 + 0.03 * r('rake');
  const masts = [
    mast(hull, 0.73, 3.9, 0.07, 2.42, rake * 0.6),
    mast(hull, 0.49, 4.55, 0.085, 2.78, rake),
    mast(hull, 0.19, 3.2, 0.055, 2.3, rake * 1.3),
  ];
  const [fore, main, miz] = masts as [Mast, Mast, Mast];
  const k = 1 + (r('sails') - 0.5) * 0.08;
  const sails: SailDef[] = [
    // Courses and topsails on the fore and main, a lateen on the mizzen.
    { kind: 'square', mast: 0, at: onMast(fore, 2.28), head: 1.55 * k, foot: 1.8 * k, drop: 1.22, belly: 0.3, order: 2 },
    { kind: 'square', mast: 0, at: onMast(fore, 3.48), head: 1.0 * k, foot: 1.38 * k, drop: 0.98, belly: 0.22, order: 0 },
    { kind: 'square', mast: 1, at: onMast(main, 2.64), head: 1.82 * k, foot: 2.1 * k, drop: 1.6, belly: 0.36, order: 3 },
    { kind: 'square', mast: 1, at: onMast(main, 4.05), head: 1.18 * k, foot: 1.62 * k, drop: 1.12, belly: 0.26, order: 1 },
    { kind: 'lateen', mast: 2, at: onMast(miz, 2.0), head: 0, foot: 0, drop: 0, belly: 0.2, yardFore: [0, -0.62, 0.95], yardAft: [0, 1.0, -1.55], order: 4 },
  ];
  const sternZ = hull.z(0, spec.rail(0));
  return {
    kind: 'galleon',
    spec,
    hull,
    stern: hull.z(0, 0) - 0.05,
    bow: hull.z(1, 0.5) + 0.8,
    halfBeam: spec.beam / 2,
    masts,
    sails,
    pennant: { at: onMast(main, main.head - 0.02), length: 1.7 },
    ensign: { at: [0, spec.rail(0) + 0.62, sternZ - 0.14], length: 0.62 },
    gangway: [hull.outer(0.55, spec.rail(0.55)), spec.rail(0.55), hull.z(0.55, 0.5)],
    lanterns: [[0, spec.rail(0) + 0.2, sternZ + 0.02], [-0.42, spec.rail(0) + 0.14, sternZ + 0.04], [0.42, spec.rail(0) + 0.14, sternZ + 0.04]],
    oars: null,
    crew: [[0.3, 0.5, hull.z(0.6, 0.5)], [-0.25, 0.5, hull.z(0.42, 0.5)], [0.1, 1.13, hull.z(0.22, 1.13)], [-0.2, 0.8, hull.z(0.85, 0.8)]],
  };
}

function cog(look: number): ShipRig {
  const r = (what: string): number => rand(look, 'cog-rig', what);
  const spec: ShipHullSpec = {
    length: 3.9,
    beam: 1.5,
    draft: 0.32,
    widest: 0.5,
    widestY: 0.24,
    transom: 0.34,
    bowPoint: 0.95,
    stemRake: 0.62,
    transomRake: 0.36,
    round: 0.28,
    vee: 0.6,
    tumble: 0.06,
    rail: railOf(0.68, 0.98, 0.2, 0.96, 0.83, 0.05, 0.06),
    decks: [
      { t0: 0, t1: 0.21, y: 0.98 },
      { t0: 0.21, t1: 0.82, y: 0.52 },
      { t0: 0.82, t1: 1, y: 0.9 },
    ],
    skin: 0.05,
    stations: [0, 0.05, 0.11, 0.17, 0.21, 0.25, 0.32, 0.4, 0.5, 0.6, 0.68, 0.75, 0.82, 0.86, 0.9, 0.94, 0.97, 1],
  };
  const hull = shipShape(spec);
  const main = mast(hull, 0.53, 3.75, 0.085, 3.05, 0.02 + 0.03 * r('rake'));
  const k = 1 + (r('sails') - 0.5) * 0.08;
  return {
    kind: 'cog',
    spec,
    hull,
    stern: hull.z(0, 0) - 0.12,
    bow: hull.z(1, 0.3) + 0.1,
    halfBeam: spec.beam / 2,
    masts: [main],
    sails: [{ kind: 'square', mast: 0, at: onMast(main, 2.86), head: 2.2 * k, foot: 2.35 * k, drop: 1.95, belly: 0.4, order: 0 }],
    pennant: { at: onMast(main, main.head - 0.02), length: 1.3 },
    ensign: { at: [0, spec.rail(0) + 0.72, hull.z(0, spec.rail(0)) + 0.08], length: 0.5 },
    gangway: [hull.outer(0.5, spec.rail(0.5)), spec.rail(0.5), hull.z(0.42, 0.52)],
    lanterns: [[0, spec.rail(0) + 0.3, hull.z(0, spec.rail(0)) + 0.12]],
    oars: null,
    crew: [[0.3, 0.52, hull.z(0.62, 0.52)], [-0.3, 0.52, hull.z(0.36, 0.52)], [0, 0.98, hull.z(0.1, 0.98)]],
  };
}

function galley(look: number): ShipRig {
  const r = (what: string): number => rand(look, 'galley-rig', what);
  const spec: ShipHullSpec = {
    length: 5.8,
    beam: 0.95,
    draft: 0.2,
    widest: 0.48,
    widestY: 0.2,
    transom: 0.32,
    bowPoint: 1.25,
    stemRake: 0.3,
    transomRake: 0.6,
    round: 0.4,
    vee: 0.85,
    tumble: 0.05,
    rail: railOf(0.36, 0.62, 0.1, 0.52, 0.9),
    decks: [
      { t0: 0, t1: 0.12, y: 0.5 },
      { t0: 0.12, t1: 0.9, y: 0.26 },
      { t0: 0.9, t1: 1, y: 0.4 },
    ],
    skin: 0.04,
    stations: [0, 0.04, 0.08, 0.12, 0.16, 0.22, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78, 0.86, 0.9, 0.94, 0.97, 1],
  };
  const hull = shipShape(spec);
  const main = mast(hull, 0.6, 3.0, 0.065, null, 0.01 + 0.02 * r('rake'));
  return {
    kind: 'galley',
    spec,
    hull,
    stern: hull.z(0, 0) - 0.2,
    bow: hull.z(1, 0) + 0.62,
    halfBeam: spec.beam / 2 + 0.16,
    masts: [main],
    sails: [{ kind: 'square', mast: 0, at: onMast(main, 2.82), head: 2.1, foot: 2.2, drop: 1.7, belly: 0.34, order: 0 }],
    pennant: { at: onMast(main, main.head - 0.02), length: 1.1 },
    ensign: null,
    gangway: [hull.outer(0.5, spec.rail(0.5)) + 0.14, spec.rail(0.5), hull.z(0.5, 0.26)],
    lanterns: [],
    oars: { count: 10, z0: hull.z(0.22, 0.4), z1: hull.z(0.84, 0.4), x: spec.beam / 2 + 0.12, y: 0.42, length: 1.55 },
    crew: [[0.2, 0.5, hull.z(0.05, 0.5)], [-0.2, 0.26, hull.z(0.5, 0.26)], [0.0, 0.4, hull.z(0.95, 0.4)]],
  };
}

function barge(look: number): ShipRig {
  void look;
  const spec: ShipHullSpec = {
    length: 3.0,
    beam: 1.05,
    draft: 0.14,
    widest: 0.5,
    widestY: 0.14,
    transom: 0.82,
    bowPoint: 0.35,
    stemRake: 0.9,
    transomRake: 0.7,
    round: 0.22,
    vee: 0.3,
    tumble: 0.02,
    rail: railOf(0.27, 0.32, 0.08, 0.34, 0.92),
    decks: [{ t0: 0, t1: 1, y: 0.2 }],
    skin: 0.04,
    stations: [0, 0.04, 0.1, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.9, 0.96, 1],
  };
  const hull = shipShape(spec);
  const main = mast(hull, 0.74, 1.55, 0.04, null, 0);
  return {
    kind: 'barge',
    spec,
    hull,
    stern: hull.z(0, 0) - 0.12,
    bow: hull.z(1, 0) + 0.1,
    halfBeam: spec.beam / 2,
    masts: [main],
    sails: [{ kind: 'square', mast: 0, at: onMast(main, 1.45), head: 0.8, foot: 0.95, drop: 0.95, belly: 0.16, order: 0 }],
    // No pennant: the mast comes down under bridges.
    pennant: null,
    ensign: null,
    gangway: [hull.outer(0.5, spec.rail(0.5)), spec.rail(0.5), 0],
    lanterns: [[0.3, spec.rail(0.95) + 0.25, hull.z(0.95, 0.3)]],
    oars: null,
    crew: [[0, 0.2, hull.z(0.12, 0.2)]],
  };
}

/**
 * (Sea 22) The pathfinder: Little Empire's explorer. Long and light, low in the water, one tall mast carrying a
 * course and a topsail, and a lantern on a post at the bow. Read at a glance: half again a cog's length, half her
 * beam, her mast the tallest single stick on the sea.
 */
function pathfinder(look: number): ShipRig {
  const r = (what: string): number => rand(look, 'pathfinder-rig', what);
  const spec: ShipHullSpec = {
    length: 5.0,
    beam: 1.08,
    draft: 0.24,
    widest: 0.48,
    widestY: 0.2,
    transom: 0.36,
    bowPoint: 1.15,
    stemRake: 0.42,
    transomRake: 0.3,
    round: 0.34,
    vee: 0.8,
    tumble: 0.04,
    rail: railOf(0.46, 0.66, 0.15, 0.64, 0.86),
    decks: [
      { t0: 0, t1: 0.15, y: 0.66 },
      { t0: 0.15, t1: 0.86, y: 0.36 },
      { t0: 0.86, t1: 1, y: 0.56 },
    ],
    skin: 0.045,
    stations: [0, 0.04, 0.09, 0.15, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.68, 0.76, 0.82, 0.86, 0.9, 0.94, 0.97, 1],
  };
  const hull = shipShape(spec);
  const main = mast(hull, 0.56, 5.4, 0.08, 4.05, 0.03 + 0.02 * r('rake'));
  const k = 1 + (r('sails') - 0.5) * 0.06;
  const bowY = spec.rail(1) + 0.55;
  return {
    kind: 'pathfinder',
    spec,
    hull,
    stern: hull.z(0, 0) - 0.12,
    bow: hull.z(1, 0.3) + 0.1,
    halfBeam: spec.beam / 2,
    masts: [main],
    sails: [
      { kind: 'square', mast: 0, at: onMast(main, 2.55), head: 1.85 * k, foot: 2.05 * k, drop: 1.85, belly: 0.36, order: 1 },
      { kind: 'square', mast: 0, at: onMast(main, 4.35), head: 1.2 * k, foot: 1.6 * k, drop: 1.4, belly: 0.26, order: 0 },
    ],
    pennant: { at: onMast(main, main.head - 0.02), length: 1.6 },
    ensign: { at: [0, spec.rail(0) + 0.6, hull.z(0, spec.rail(0)) + 0.06], length: 0.45 },
    gangway: [hull.outer(0.5, spec.rail(0.5)), spec.rail(0.5), hull.z(0.5, 0.36)],
    // Her lantern on its post over the stem (the part draws the post), and a small one astern.
    lanterns: [[0, bowY, hull.z(1, spec.rail(1)) + 0.02], [0, spec.rail(0) + 0.22, hull.z(0, spec.rail(0)) + 0.1]],
    oars: null,
    crew: [[0.2, 0.36, hull.z(0.66, 0.36)], [-0.2, 0.36, hull.z(0.34, 0.36)], [0, 0.66, hull.z(0.08, 0.66)]],
  };
}

/**
 * (Sea 22) The frigate: Little Empire's fighting ship. Low, broad and dark, her sheer nearly flat (no tall castle),
 * two rows of gun ports down each side, three shorter masts than the galleon's. Built to come about fast and fire.
 */
function frigate(look: number): ShipRig {
  const r = (what: string): number => rand(look, 'frigate-rig', what);
  const spec: ShipHullSpec = {
    length: 5.3,
    beam: 1.78,
    draft: 0.34,
    widest: 0.47,
    widestY: 0.3,
    transom: 0.6,
    bowPoint: 0.8,
    stemRake: 0.4,
    transomRake: 0.14,
    round: 0.3,
    vee: 0.66,
    tumble: 0.12,
    rail: railOf(0.7, 0.92, 0.2, 0.8, 0.85),
    decks: [
      { t0: 0, t1: 0.2, y: 0.9 },
      { t0: 0.2, t1: 0.85, y: 0.6 },
      { t0: 0.85, t1: 1, y: 0.76 },
    ],
    skin: 0.05,
    stations: [0, 0.04, 0.1, 0.16, 0.2, 0.24, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78, 0.85, 0.89, 0.93, 0.97, 1],
  };
  const hull = shipShape(spec);
  const rake = 0.03 + 0.03 * r('rake');
  const masts = [
    mast(hull, 0.74, 3.7, 0.07, 2.3, rake * 0.6),
    mast(hull, 0.5, 4.2, 0.08, 2.6, rake),
    mast(hull, 0.24, 3.1, 0.055, 2.1, rake * 1.3),
  ];
  const [fore, main, miz] = masts as [Mast, Mast, Mast];
  const k = 1 + (r('sails') - 0.5) * 0.06;
  const sternZ = hull.z(0, spec.rail(0));
  return {
    kind: 'frigate',
    spec,
    hull,
    stern: hull.z(0, 0) - 0.05,
    bow: hull.z(1, 0.5) + 0.55,
    halfBeam: spec.beam / 2,
    masts,
    sails: [
      { kind: 'square', mast: 0, at: onMast(fore, 2.2), head: 1.6 * k, foot: 1.85 * k, drop: 1.2, belly: 0.3, order: 2 },
      { kind: 'square', mast: 0, at: onMast(fore, 3.25), head: 1.05 * k, foot: 1.4 * k, drop: 0.9, belly: 0.22, order: 0 },
      { kind: 'square', mast: 1, at: onMast(main, 2.5), head: 1.8 * k, foot: 2.05 * k, drop: 1.4, belly: 0.34, order: 3 },
      { kind: 'square', mast: 1, at: onMast(main, 3.7), head: 1.15 * k, foot: 1.55 * k, drop: 1.0, belly: 0.25, order: 1 },
      { kind: 'lateen', mast: 2, at: onMast(miz, 1.9), head: 0, foot: 0, drop: 0, belly: 0.2, yardFore: [0, -0.55, 0.85], yardAft: [0, 0.9, -1.4], order: 4 },
    ],
    pennant: { at: onMast(main, main.head - 0.02), length: 1.5 },
    ensign: { at: [0, spec.rail(0) + 0.55, sternZ - 0.12], length: 0.55 },
    gangway: [hull.outer(0.55, spec.rail(0.55)), spec.rail(0.55), hull.z(0.55, 0.6)],
    lanterns: [[0, spec.rail(0) + 0.2, sternZ + 0.02]],
    oars: null,
    crew: [[0.3, 0.6, hull.z(0.6, 0.6)], [-0.3, 0.6, hull.z(0.42, 0.6)], [0, 0.9, hull.z(0.1, 0.9)], [-0.2, 0.76, hull.z(0.9, 0.76)]],
  };
}

/**
 * (Fighting 15) The Grey Court navy's two kinds, drawn on the frigate's part by their own looks (never a town ship's,
 * never hers): its frigate is hers in its livery; its ship of the line is a three-decker, longer, broader and higher
 * in the side, three rows of ports, three tall masts with courses, topsails and topgallants (a square topsail over
 * the mizzen's lateen). Only the Empire's Grey Court ever spawns these looks.
 */
export const GREY_LOOK = { frigate: 8801, line: 8802 } as const;
export const isGreyLook = (look: number): boolean => look === GREY_LOOK.frigate || look === GREY_LOOK.line;

function shipOfTheLine(): ShipRig {
  const spec: ShipHullSpec = {
    length: 6.5,
    beam: 2.1,
    draft: 0.42,
    widest: 0.48,
    widestY: 0.4,
    transom: 0.64,
    bowPoint: 0.78,
    stemRake: 0.38,
    transomRake: 0.14,
    round: 0.3,
    vee: 0.64,
    tumble: 0.16,
    rail: railOf(1.02, 1.34, 0.2, 1.14, 0.86, 0.1, 0.1),
    decks: [
      { t0: 0, t1: 0.2, y: 1.26 },
      { t0: 0.2, t1: 0.86, y: 0.94 },
      { t0: 0.86, t1: 1, y: 1.08 },
    ],
    skin: 0.05,
    stations: [0, 0.04, 0.1, 0.16, 0.2, 0.24, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78, 0.86, 0.9, 0.93, 0.97, 1],
  };
  const hull = shipShape(spec);
  const rake = 0.04;
  const masts = [
    mast(hull, 0.75, 4.9, 0.09, 2.95, rake * 0.6),
    mast(hull, 0.5, 5.7, 0.105, 3.3, rake),
    mast(hull, 0.24, 4.3, 0.075, 2.8, rake * 1.3),
  ];
  const [fore, main, miz] = masts as [Mast, Mast, Mast];
  const sternZ = hull.z(0, spec.rail(0));
  return {
    kind: 'frigate',
    spec,
    hull,
    stern: hull.z(0, 0) - 0.05,
    bow: hull.z(1, 0.5) + 0.6,
    halfBeam: spec.beam / 2,
    masts,
    sails: [
      { kind: 'square', mast: 0, at: onMast(fore, 2.75), head: 1.85, foot: 2.15, drop: 1.3, belly: 0.32, order: 4 },
      { kind: 'square', mast: 0, at: onMast(fore, 3.95), head: 1.25, foot: 1.7, drop: 1.05, belly: 0.25, order: 1 },
      { kind: 'square', mast: 0, at: onMast(fore, 4.68), head: 0.82, foot: 1.15, drop: 0.6, belly: 0.17, order: 0 },
      { kind: 'square', mast: 1, at: onMast(main, 3.1), head: 2.1, foot: 2.4, drop: 1.5, belly: 0.36, order: 5 },
      { kind: 'square', mast: 1, at: onMast(main, 4.5), head: 1.4, foot: 1.9, drop: 1.2, belly: 0.28, order: 2 },
      { kind: 'square', mast: 1, at: onMast(main, 5.42), head: 0.92, foot: 1.3, drop: 0.78, belly: 0.19, order: 3 },
      { kind: 'square', mast: 2, at: onMast(miz, 3.92), head: 0.95, foot: 1.3, drop: 0.95, belly: 0.2, order: 6 },
      { kind: 'lateen', mast: 2, at: onMast(miz, 2.2), head: 0, foot: 0, drop: 0, belly: 0.2, yardFore: [0, -0.55, 0.9], yardAft: [0, 0.75, -1.55], order: 7 },
    ],
    pennant: { at: onMast(main, main.head - 0.02), length: 2.1 },
    ensign: { at: [0, spec.rail(0) + 0.6, sternZ - 0.12], length: 0.7 },
    gangway: [hull.outer(0.55, spec.rail(0.55)), spec.rail(0.55), hull.z(0.55, 0.94)],
    lanterns: [[0.32, spec.rail(0) + 0.2, sternZ + 0.02], [-0.32, spec.rail(0) + 0.2, sternZ + 0.02], [0, spec.rail(0) + 0.3, sternZ + 0.02]],
    oars: null,
    crew: [[0.4, 0.94, hull.z(0.6, 0.94)], [-0.4, 0.94, hull.z(0.42, 0.94)], [0, 1.26, hull.z(0.1, 1.26)], [-0.25, 1.08, hull.z(0.9, 1.08)]],
  };
}

/**
 * (Fighting 16) The Red Sails' brig, drawn on the frigate's part by its own look (never a town ship's, never hers): a
 * raider built for speed, long and lean, low in the side with one row of ports, two tall raked masts carrying course
 * and topsail each and a spanker aft of the mainmast. Only the Empire's Red Sails ever spawn this look.
 */
export const RED_LOOK = { brig: 8803 } as const;
export const isRedLook = (look: number): boolean => look === RED_LOOK.brig;

function brig(): ShipRig {
  const spec: ShipHullSpec = {
    length: 4.6,
    beam: 1.34,
    draft: 0.28,
    widest: 0.5,
    widestY: 0.24,
    transom: 0.5,
    bowPoint: 0.95,
    stemRake: 0.5,
    transomRake: 0.18,
    round: 0.3,
    vee: 0.72,
    tumble: 0.08,
    rail: railOf(0.56, 0.7, 0.16, 0.68, 0.86),
    decks: [
      { t0: 0, t1: 0.16, y: 0.68 },
      { t0: 0.16, t1: 0.86, y: 0.46 },
      { t0: 0.86, t1: 1, y: 0.6 },
    ],
    skin: 0.05,
    stations: [0, 0.04, 0.1, 0.16, 0.2, 0.26, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.8, 0.86, 0.9, 0.94, 0.97, 1],
  };
  const hull = shipShape(spec);
  const rake = 0.07;
  const masts = [mast(hull, 0.7, 3.9, 0.07, 2.45, rake * 0.8), mast(hull, 0.4, 4.35, 0.075, 2.7, rake)];
  const [fore, main] = masts as [Mast, Mast];
  const sternZ = hull.z(0, spec.rail(0));
  return {
    kind: 'frigate',
    spec,
    hull,
    stern: hull.z(0, 0) - 0.05,
    bow: hull.z(1, 0.4) + 0.5,
    halfBeam: spec.beam / 2,
    masts,
    sails: [
      { kind: 'square', mast: 0, at: onMast(fore, 2.25), head: 1.5, foot: 1.75, drop: 1.25, belly: 0.3, order: 2 },
      { kind: 'square', mast: 0, at: onMast(fore, 3.4), head: 1.0, foot: 1.35, drop: 0.95, belly: 0.22, order: 0 },
      { kind: 'square', mast: 1, at: onMast(main, 2.5), head: 1.6, foot: 1.85, drop: 1.35, belly: 0.32, order: 3 },
      { kind: 'square', mast: 1, at: onMast(main, 3.75), head: 1.05, foot: 1.42, drop: 1.0, belly: 0.23, order: 1 },
      { kind: 'lateen', mast: 1, at: onMast(main, 1.55), head: 0, foot: 0, drop: 0, belly: 0.18, yardFore: [0, -0.3, 0.05], yardAft: [0, 0.75, -1.45], order: 4 },
    ],
    pennant: { at: onMast(main, main.head - 0.02), length: 1.6 },
    ensign: { at: [0, spec.rail(0) + 0.5, sternZ - 0.1], length: 0.55 },
    gangway: [hull.outer(0.55, spec.rail(0.55)), spec.rail(0.55), hull.z(0.55, 0.46)],
    lanterns: [[0, spec.rail(0) + 0.2, sternZ + 0.02]],
    oars: null,
    crew: [[0.25, 0.46, hull.z(0.6, 0.46)], [-0.25, 0.46, hull.z(0.3, 0.46)], [0, 0.68, hull.z(0.08, 0.68)]],
  };
}

/**
 * (Fighting 27) The Harpooners' hunter, drawn on the frigate's part by its own look (./harpooner.ts): long, narrow and
 * low, a raised platform at her bow for the great harpoon gun, her waist left clear for the winch (`HARPOONER_PLAN`:
 * where the two stand; they turn, so the Harpooners' drawing spawns them), a square-rigged foremast and one great
 * lateen aft, both raked. No bowsprit: nothing stands before the gun. Only the Empire's Harpooners ever spawn it.
 */
export const HARPOONER_LOOK = 8821;
export const isHarpoonerLook = (look: number): boolean => look === HARPOONER_LOOK;
/** Stations along her of her gun's pivot and her winch's drum; how high over the water the gun's bed lies and the drum's axle
 * stands; and its three decks (27b: it stands high out of the water, over any ship it hunts). */
export const HARPOONER_PLAN = { gun: 0.93, gunBed: 1.03, winch: 0.47, winchY: 0.96, waist: 0.7, fore: 0.98, poop: 1.26 } as const;

function harpooner(): ShipRig {
  const spec: ShipHullSpec = {
    length: 5.1,
    beam: 1.46,
    draft: 0.28,
    widest: 0.46,
    widestY: 0.24,
    transom: 0.46,
    bowPoint: 1,
    stemRake: 0.42,
    transomRake: 0.3,
    round: 0.3,
    vee: 0.76,
    tumble: 0.06,
    rail: (t) => railOf(0.86, 1.38, 0.15, 1.04, 0.79)(t) + 0.16 * smooth((t - 0.85) / 0.15),
    decks: [
      { t0: 0, t1: 0.15, y: HARPOONER_PLAN.poop },
      { t0: 0.15, t1: 0.79, y: HARPOONER_PLAN.waist },
      { t0: 0.79, t1: 1, y: HARPOONER_PLAN.fore },
    ],
    skin: 0.05,
    stations: [0, 0.04, 0.09, 0.15, 0.2, 0.26, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.79, 0.84, 0.88, 0.92, 0.96, 1],
  };
  const hull = shipShape(spec);
  const masts = [mast(hull, 0.69, 4.85, 0.085, 3.15, 0.12), mast(hull, 0.25, 4.7, 0.09, null, 0.18)];
  const [fore, main] = masts as [Mast, Mast];
  const sternZ = hull.z(0, spec.rail(0));
  return {
    kind: 'frigate',
    spec,
    hull,
    stern: hull.z(0, 0) - 0.05,
    bow: hull.z(1, 0.6) + 0.42,
    halfBeam: spec.beam / 2,
    masts,
    sails: [
      { kind: 'square', mast: 0, at: onMast(fore, 3.0), head: 2.0, foot: 2.35, drop: 1.4, belly: 0.36, order: 1 },
      { kind: 'square', mast: 0, at: onMast(fore, 4.45), head: 1.2, foot: 1.8, drop: 1.25, belly: 0.28, order: 0 },
      { kind: 'lateen', mast: 1, at: onMast(main, 3.55), head: 0, foot: 0, drop: 0, belly: 0.32, yardFore: [0, -1.25, 1.3], yardAft: [0, 1.55, -2.0], order: 2 },
    ],
    pennant: { at: onMast(main, main.head - 0.02), length: 1.7 },
    ensign: { at: [0, spec.rail(0) + 0.5, sternZ - 0.1], length: 0.55 },
    gangway: [hull.outer(0.5, spec.rail(0.5)), spec.rail(0.5), hull.z(0.5, HARPOONER_PLAN.waist)],
    lanterns: [],
    oars: null,
    crew: [[0.4, HARPOONER_PLAN.waist, hull.z(HARPOONER_PLAN.winch, 0.7)], [-0.4, HARPOONER_PLAN.waist, hull.z(HARPOONER_PLAN.winch, 0.7)], [0, HARPOONER_PLAN.poop, hull.z(0.07, 1.2)], [0, HARPOONER_PLAN.fore, hull.z(0.82, 0.98)]],
  };
}

/**
 * (World 13) The Iron Fleet's two kinds, drawn on the frigate's part by their own looks (never a town ship's, never
 * hers): steam and sail. The ironclad is a long, low iron hull with a ram at its stem, an armoured battery amidships
 * (its broadside's ports in it), two funnels, and two masts that still carry course and topsail; the turret ship is
 * shorter and lower still, a round turret of two guns fore and aft on its centreline, one funnel and one mast. Their
 * funnels' tops (where the smoke comes out) are `ironFunnels`. Only the Empire's Iron Fleet ever spawns these looks.
 */
export const IRON_LOOK = { ironclad: 8811, turret: 8812 } as const;
export const isIronLook = (look: number): boolean => look === IRON_LOOK.ironclad || look === IRON_LOOK.turret;

/**
 * An iron hull: low and nearly flat in its sheer, a ram bow (its stem leans aft as it rises from the ram at the water),
 * the sides leaning in above the belt. `l0` is its length on the water (the rules' hull, kept as World 13 laid it);
 * `decks` its poop, main deck and forecastle (stern to bow), each `under` its rail.
 */
function ironSpec(l0: number, beam: number, rail: (t: number) => number, breaks: readonly [number, number], under: number): ShipHullSpec {
  const stemRake = -0.26, transomRake = 0.2;
  const [aft, fore] = breaks;
  return {
    length: l0 + stemRake * rail(1) + transomRake * rail(0),
    beam,
    draft: 0.4,
    widest: 0.5,
    widestY: 0.3,
    transom: 0.55,
    bowPoint: 0.9,
    stemRake,
    transomRake,
    round: 0.36,
    vee: 0.6,
    tumble: 0.12,
    rail,
    decks: [
      { t0: 0, t1: aft, y: rail(0) - under },
      { t0: aft, t1: fore, y: rail(0.5) - under },
      { t0: fore, t1: 1, y: rail(1) - under },
    ],
    skin: 0.05,
    stations: [...new Set([0, 0.04, 0.1, aft, 0.22, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78, fore, 0.9, 0.94, 0.97, 1])].sort((p, q) => p - q),
  };
}

/** (World 13b) A funnel of an iron ship: its foot (station along her, the level it stands on), height, radius, lean aft. */
export interface IronFunnel {
  t: number;
  foot: number;
  h: number;
  r: number;
  rake: number;
}

/** (World 13b) Where an iron ship's upper works stand (stations along her; heights over the water): her drawing's and her smoke's. */
export const IRON_PLAN = {
  /** The ironclad: the armoured battery amidships (its roof the level its funnels and bridge stand on). */
  ironclad: { battery: [0.37, 0.65] as const, roof: 1.16, funnels: [{ t: 0.56, foot: 1.16, h: 1.5, r: 0.16, rake: 0.1 }, { t: 0.45, foot: 1.16, h: 1.5, r: 0.16, rake: 0.1 }] as readonly IronFunnel[] },
  /** The turret ship: the deckhouse between her turrets, a turret fore and aft. */
  turret: { house: [0.4, 0.62] as const, roof: 0.84, turrets: [[0.79, 1], [0.21, -1]] as const, funnels: [{ t: 0.5, foot: 0.84, h: 1.5, r: 0.17, rake: 0.1 }] as readonly IronFunnel[] },
} as const;

/** The funnels of each iron look. */
export function ironFunnelsOf(look: number): readonly IronFunnel[] {
  return look === IRON_LOOK.turret ? IRON_PLAN.turret.funnels : IRON_PLAN.ironclad.funnels;
}

/** Funnels' tops of each iron look (afloat frame): where its smoke comes out. `kind` 'ironclad': (Sea 40) her own. */
export function ironFunnels(look: number, kind: 'frigate' | 'ironclad' = 'frigate'): Vec3[] {
  const h = rigOf(kind, look).hull;
  return ironFunnelsOf(look).map((f): Vec3 => [0, f.foot + Math.cos(f.rake) * f.h, h.z(f.t, f.foot) - Math.sin(f.rake) * f.h]);
}

/** (Sea 40) Hers is this much longer on the water than the Iron Fleet's (and drawn larger: src/empire/voyage/sailing.ts IRONCLAD_SCALE). */
const HER_IRONCLAD = 1.1;

/** `kind` 'ironclad': (Sea 40) hers, built in her own yard (./ironclad.part.ts); else the Iron Fleet's, on the frigate's part. */
function ironclad(kind: 'frigate' | 'ironclad' = 'frigate'): ShipRig {
  // (Its length on the water and its beam are World 13's: the rules' hull is unchanged.)
  const spec = ironSpec((6.9 - 0.06 * 0.7 - 0.22 * 0.66) * (kind === 'ironclad' ? HER_IRONCLAD : 1), 1.95, railOf(0.74, 0.86, 0.14, 0.88, 0.86), [0.14, 0.86], 0.16);
  const hull = shipShape(spec);
  const masts = [mast(hull, 0.76, 4.0, 0.075, 2.55, 0.04), mast(hull, 0.25, 3.7, 0.07, 2.35, 0.06)];
  const [fore, main] = masts as [Mast, Mast];
  const sternZ = hull.z(0, spec.rail(0));
  const deck = spec.decks[1]!.y;
  return {
    kind,
    spec,
    hull,
    stern: hull.z(0, 0) - 0.05,
    bow: hull.z(1, 0) + 0.45,
    halfBeam: spec.beam / 2,
    masts,
    sails: [
      { kind: 'square', mast: 0, at: onMast(fore, 2.15), head: 1.6, foot: 1.85, drop: 1.05, belly: 0.28, order: 1 },
      { kind: 'square', mast: 0, at: onMast(fore, 3.15), head: 1.05, foot: 1.4, drop: 0.82, belly: 0.2, order: 0 },
      { kind: 'square', mast: 1, at: onMast(main, 2.05), head: 1.5, foot: 1.75, drop: 0.95, belly: 0.26, order: 3 },
      { kind: 'square', mast: 1, at: onMast(main, 3.0), head: 0.98, foot: 1.3, drop: 0.78, belly: 0.19, order: 2 },
      // A spanker on a gaff abaft her mainmast, over the poop.
      { kind: 'lateen', mast: 1, at: onMast(main, 1.5), head: 0, foot: 0, drop: 0, belly: 0.16, yardFore: [0, -0.22, 0.04], yardAft: [0, 0.55, -1.2], order: 4 },
    ],
    pennant: { at: onMast(fore, fore.head - 0.02), length: 1.7 },
    ensign: { at: [0, spec.rail(0) + 0.55, sternZ - 0.12], length: 0.6 },
    gangway: [hull.outer(0.72, spec.rail(0.72)), spec.rail(0.72), hull.z(0.72, deck)],
    lanterns: [[0.3, spec.rail(0) + 0.22, sternZ + 0.04], [-0.3, spec.rail(0) + 0.22, sternZ + 0.04]],
    oars: null,
    crew: [[0.3, deck, hull.z(0.7, deck)], [-0.3, deck, hull.z(0.31, deck)], [0, spec.decks[0]!.y, hull.z(0.07, deck)]],
  };
}

function turretShip(): ShipRig {
  const spec = ironSpec(5.7 - 0.06 * 0.6 - 0.22 * 0.56, 1.72, railOf(0.5, 0.56, 0.08, 0.6, 0.93), [0.08, 0.93], 0.1);
  const hull = shipShape(spec);
  const deck = spec.decks[1]!.y;
  // Her one mast, before the deckhouse.
  const masts = [mast(hull, 0.655, 3.6, 0.07, 2.35, 0.04)];
  const [fore] = masts as [Mast];
  const sternZ = hull.z(0, spec.rail(0));
  return {
    kind: 'frigate',
    spec,
    hull,
    stern: hull.z(0, 0) - 0.05,
    bow: hull.z(1, 0) + 0.4,
    halfBeam: spec.beam / 2,
    masts,
    sails: [
      { kind: 'square', mast: 0, at: onMast(fore, 2.0), head: 1.5, foot: 1.75, drop: 0.95, belly: 0.27, order: 1 },
      { kind: 'square', mast: 0, at: onMast(fore, 2.98), head: 1.0, foot: 1.3, drop: 0.76, belly: 0.2, order: 0 },
    ],
    pennant: { at: onMast(fore, fore.head - 0.02), length: 1.5 },
    ensign: { at: [0, spec.rail(0) + 0.5, sternZ - 0.1], length: 0.55 },
    gangway: [hull.outer(0.5, spec.rail(0.5)), spec.rail(0.5), hull.z(0.5, deck)],
    lanterns: [[0, spec.rail(0) + 0.2, sternZ + 0.03]],
    oars: null,
    crew: [[0.5, deck, hull.z(0.68, deck)], [-0.5, deck, hull.z(0.33, deck)]],
  };
}

const RIGS = new Map<string, ShipRig>();

/** The rig of a ship of this kind and look (cached: rigs are pure). */
export function rigOf(kind: ShipKind, look = 0): ShipRig {
  const k = `${kind}:${look}`;
  let rig = RIGS.get(k);
  if (!rig) {
    rig =
      isGiftHull(kind) ? GIFTS_DRAWN[kind].rig(look) // (Fighting 31) the wonders' ships
      : kind === 'galleon' ? galleon(look)
      : kind === 'cog' ? cog(look)
      : kind === 'galley' ? galley(look)
      : kind === 'freighter' ? freighterRig(look)
      : kind === 'pathfinder' ? pathfinder(look)
      : isBoatHull(kind) ? BOATS_DRAWN[kind].rig(look)
      : kind === 'ironclad' ? ironclad('ironclad')
      : kind === 'frigate' ? (look === GREY_LOOK.line ? shipOfTheLine() : look === RED_LOOK.brig ? brig() : isHarpoonerLook(look) ? harpooner() : look === IRON_LOOK.ironclad ? ironclad() : look === IRON_LOOK.turret ? turretShip() : frigate(look))
      : barge(look);
    RIGS.set(k, rig);
  }
  return rig;
}

/** A ship kind's index (the sail and flag parts carry it as a number). */
export const shipIndex = (kind: ShipKind): number => SHIP_KINDS.indexOf(kind);
export const shipOfIndex = (i: number): ShipKind => SHIP_KINDS[Math.max(0, Math.min(SHIP_KINDS.length - 1, Math.round(i)))]!;
