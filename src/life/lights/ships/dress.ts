// Her upgrades as the ship shows them (Slice 05, the dock card: src/empire/lights/sea/upgrades.ts). Owner: Ships.
//
//   hull    an iron band round her hull for each level: a dark strap hugging her sides from the water to the rail,
//           amidships and fore and aft of it, a pale rivet line along each edge so it reads on the little boat too
//   guns    small proper cannons run out through her rails on both sides (Slice 05b): a dark iron barrel with its
//           rings and knob on a red carriage with four little wheels, the muzzle out past her side. One more a side
//           a level, as the rules fire them; on her little first boat (a `small` hull) never more than two a side,
//           and her third level is a bow gun looking out over the stem instead, so she never looks crowded
//   sails   her canvas larger by DRESS.sail a level (the cloth and its yard; the caller scales its own sail with
//           `sail`, or `growSails` re-poses a big ship's body)
//
// (Slice 05b) An upgrade bought is a moment, played on the ship herself where she lies (the camera never moves):
//   the build-up   MOMENT.build seconds of work where the part goes: little puffs of warm sawdust and pale shavings
//                  flicked out, the hull settling a touch under it;
//   the pop        the part arrives: a gun runs out through the rail growing in with a little overshoot (the guns
//                  already there shuffle along to make room), a band squeezes on like a hoop, the sail is let fall
//                  and swells to its new size; a ring of sawdust and a few sparkles are thrown off, and the hull's
//                  bob is kicked (up, a rock fore and aft, settling over MOMENT.settle);
//   level 3        a bigger moment: a longer build-up, a larger kick, the unlock's burst of stars.
// (Sea 29) What is fitted to her from the Shop (src/empire/lights/sea/gear.ts) stands on her too, one look each, sized
// to her hull: a fishing net hung over her starboard rail with its cork floats; a lantern on a post at her stern; a long
// chaser gun out over her stem (long guns); a rack of great dark balls (heavy shot), a pair joined by a bar (chain shot)
// or balls glowing in a little brazier (fire shot) on her deck; and the mortar, squat and cocked high on its round bed
// amidships. A piece fitted is a moment of its own, the upgrade's: the knocks of sawdust where it goes, then it pops in
// with the overshoot, the ring of sawdust and sparkles, her hull kicked. Taken off, it is gone.
//
// The callers ask `kick()` for the hull's extra heave, pitch and roll before they pose her, `sail(level)` for her
// canvas's scale and `sailOut()` for how far her sail is let fall for the moment.
//
// One look per thing, small, still: nothing moves on its own but the moment; the pieces ride the hull's own matrix
// (her bob and heel). Drawn by ./fleet.system.ts on every shipyard ship and by the first boat's drawing
// (src/life/lights/sea/boat.system.ts) on her. The meshes are made once a hull shape (cached by name).

import type { Mat4, Mat4Like, Vec3 } from '@/core/mat4';
import { compose, rotationX, rotationZ, translation } from '@/core/mat4';
import { rand } from '@/core/rand';
import { craftUpKey, shipKey, UPGRADES, type Levels, type Upgrade } from '@/empire/lights/sea/upgrades';
import { GEAR_IDS, hasOwn, RARES, type GearId, type RareId } from '@/empire/lights/sea/gear';
import { harpoon } from '../fighting/kraken/kraken.meshes';
import { hasScale } from '../fighting/serpent/scale';
import { figureheadMesh } from '../fighting/serpent/scale.mesh';
import serpentRules from '../fighting/serpent/serpent.rules';
import giftRules from '../fighting/wonder-gifts/wonder-gifts.rules';
import { airborne } from '@/gen/airborne';
import { contentOf } from '@/empire/lights/shared/content';
import { BELT_HULL, beltHullPiece, beltPiece } from '../sea/shop/belt/pieces';
import shopRules from '../sea/shop/shop.rules';
import { keepsakeMesh, WORN_AT } from '../sea/treasure/keepsakes';
import { isCloth, KEEPSAKES, type Cloth, type Keepsake } from '../sea/treasure/maps';
import { wornBy } from '../sea/treasure/worn';
import { rareMesh } from '../sea/wrecks/rares.meshes';
import wreckRules from '../sea/wrecks/wrecks.rules';
import { seaOf } from '../sea/show';
import { ownMesh, type OwnWorn } from '../towns/stall/own.meshes';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { lateenFrame } from '@/parts/actors/ships/sail.part';
import { cached } from '@/parts/lights/art';
import type { Empire } from '@/empire/lights-api';
import type { InstanceHandle, LifeStage, SpawnSpec } from '@/life/api';
import { PALETTE } from '@/style/palette';
import { empireOf } from '../empire';
import type { ShipBody } from '@/life/ships/body';
import { fxOf } from '@/life/fx/fx';
import { arc, clamp01, easeIn, easeInOut, easeOut, lerp, pop, settle } from '@/life/motion/ease';
import { mulInto, place } from '@/life/motion/pose';

export const DRESS = {
  /** Her canvas this much larger a level of sails (three: a third larger). */
  sail: 0.11,
  /** Where along her (0 stern, 1 bow) the bands go, the first first; and the guns, by how many a side. */
  bands: [0.5, 0.3, 0.7],
  guns: [[0.5], [0.38, 0.62], [0.3, 0.5, 0.7]] as readonly (readonly number[])[],
  /** A gun's length, as a share of her half beam (and never more than this share of her length). */
  gun: 0.62,
  gunLong: 0.15,
  /** How much of a gun stands out past her side (its muzzle run out through the rail). */
  out: 0.42,
} as const;

/** (Slice 05b) The moment an upgrade arrives: seconds, and sizes in her half beams. */
export const MOMENT = {
  /** The build-up before the part arrives (level 3's is longer). */
  build: 0.5,
  topBuild: 0.8,
  /** The part growing in from the pop (its overshoot included). */
  grow: 0.42,
  /** The hull's kick at the pop settling, and its size (heave in columns). */
  settle: 1.15,
  kick: 0.09,
  topKick: 0.16,
  /** The sail let fall for a sails moment: held this long after the pop, then furled again. */
  sailHold: 1.1,
  /** Sawdust puffs during the build-up, the ring at the pop, sparkles thrown (level 3: stars). */
  knocks: 3,
  ring: 7,
  sparks: 6,
  stars: 12,
  /** Seconds the whole moment lasts at most (the effects' longest tail). */
  end: 2.6,
} as const;

const IRON = '#3b3632';
const RIVET = '#9a8f80';
const GUN_IRON = '#45434a';
const GUN_RING = '#6a666c';
const CARRIAGE = '#b25a3e';
const SHAVING = '#e9c58e';
const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

/** A hull as the dress needs it: station t (0 stern, 1 bow) along her, height y; in the hull's own units. */
export interface DressHull {
  /** A name for the cached meshes (one per hull shape). */
  name: string;
  z(t: number, y: number): number;
  outer(t: number, y: number): number;
  /** Her rail's height (the sheer) at t, and her keel's depth below the water. */
  top(t: number): number;
  keel(t: number): number;
  /** Her half beam at its widest, and her length (for the pieces' sizes). */
  halfBeam: number;
  length: number;
  /** (Slice 05b) A little boat: two guns a side at most, her third level a bow gun. */
  small?: boolean;
  /** (Slice 05b) Where her sail's yard hangs (a sails moment's sawdust and sparkles), in her own units. */
  yard?: Vec3;
}

const NONE: Levels = { hull: 0, guns: 0, sails: 0 };
/** (Sea 29) Her levels, and what is fitted to her from the Shop. */
export type Dressed = Levels & { gear?: readonly Fitting[] };
/** (Fighting 24) What stands on her: a piece from the Shop, or the sea serpent's scale, a figurehead on her stem. */
export type Fitting = GearId | 'figurehead' | Worn | Rare | OwnWorn;
/** (Sea 50) What a wreck gave that the Shop never sells, on the ship she steers; the patched sails are her canvas's own. */
type Rare = Exclude<RareId, 'patched'>;
const RARE = RARES.filter((k): k is Rare => k !== 'patched');
const isRare = (id: Fitting): id is Rare => (RARE as readonly Fitting[]).includes(id);
/** (Sea 42) What a treasure map led to, stood on the ship she steers (../sea/treasure/keepsakes.ts); her cloths are her sails' own. */
type Worn = Exclude<Keepsake, Cloth>;
const WORN = KEEPSAKES.filter((k): k is Worn => !isCloth(k));
const isWorn = (id: Fitting): id is Worn => (WORN as readonly Fitting[]).includes(id);
/** (Sea 54) What a trader sold her that shows: the pennant on every ship, the dragon's head and the admiral's flag on the one she steers. */
const OWN_WORN: readonly OwnWorn[] = ['pennant', 'champion', 'dragonhead', 'admiral'];
const isOwnWorn = (id: Fitting): id is OwnWorn => (OWN_WORN as readonly Fitting[]).includes(id);
const FITTINGS: readonly Fitting[] = [...GEAR_IDS, 'figurehead', ...WORN, ...RARE, ...OWN_WORN];
/** Each town's figurehead (and, Sea 42, treasures) put up already: each has its moment once, not again as it goes over to the next ship she steers. */
const headed = new WeakMap<LifeStage, Set<Fitting>>();
/** Her levels as the empire played on this stage has them (none: level 0), and (Sea 29) what is fitted to her. */
export function levelsOn(stage: LifeStage, ship: 'first' | number): Dressed {
  const e = empireOf(stage) as (Partial<Pick<Empire, 'upgrades'>> & object) | null;
  const l = e?.upgrades?.(ship);
  const gear = e ? gearOf(e, ship, stage) : [];
  return l ? { hull: l.hull, guns: l.guns, sails: l.sails, gear } : gear.length ? { ...NONE, gear } : NONE;
}
/** (Sea 29) What is fitted to her (the Shop's rules: ../sea/shop/shop.rules.ts); (Fighting 23) a kraken spear on her deck while she carries one; (Fighting 24) the serpent's figurehead on the ship she steers. */
function gearOf(e: object, ship: 'first' | number, stage: LifeStage): readonly Fitting[] {
  const list = fittedOf(e, ship, stage), bag = contentOf(e, shopRules)?.bag;
  if (!bag?.own.length) return list;
  const steered = craftUpKey(seaOf(stage)?.voyage.craft) === shipKey(ship);
  // (One head on a stem: a golden figurehead or the serpent reared there keeps its place; hers and the maiden give way.)
  const taken = list.includes('goldhead') || (typeof ship === 'number' && contentOf(e, giftRules)?.worn(ship) === 'serpents-crest');
  const own = OWN_WORN.filter((k) => hasOwn(bag, k) && (k === 'pennant' || k === 'champion' || steered) && !(k === 'dragonhead' && taken) && !(k === 'pennant' && hasOwn(bag, 'champion')));
  return own.length ? [...list.filter((k) => !(own.includes('dragonhead') && (k === 'figurehead' || k === 'maiden'))), ...own] : list;
}
function fittedOf(e: object, ship: 'first' | number, stage: LifeStage): readonly Fitting[] {
  const sh = contentOf(e, shopRules);
  const on: readonly Fitting[] = sh?.on(ship) ?? [], spear = sh !== null && sh.spears(ship) > 0;
  const head = hasScale(contentOf(e, serpentRules)) && craftUpKey(seaOf(stage)?.voyage.craft) === shipKey(ship);
  // (Sea 42) A golden figurehead stands where the serpent's does: the one or the other.
  const worn = wornBy(stage, e, ship), lights = sh?.look(ship).lanterns ?? false;
  // (Fighting 33) With the Serpent's Crest the serpent itself rears at her stem.
  const crested = typeof ship === 'number' && contentOf(e, giftRules)?.worn(ship) === 'serpents-crest';
  // (Sea 50) What the wrecks gave, on the ship she steers: once it has flown to her. The golden net hangs in her net's place.
  const held = contentOf(e, wreckRules)?.raised.find((q) => q.how === 'ask' && q.thing.kind === 'rare')?.thing;
  const rare = sh?.bag.rare.length && craftUpKey(seaOf(stage)?.voyage.craft) === shipKey(ship) ? RARE.filter((k) => sh.bag.rare.includes(k) && !(held?.kind === 'rare' && held.id === k)) : [];
  if (rare.length) return [...on.filter((k) => k !== 'net' || !rare.includes('goldnet')), ...rare, ...(lights ? (['lanterns'] as const) : []), ...(spear ? (['spear'] as const) : []), ...(head && !worn.includes('goldhead') && !crested ? (['figurehead'] as const) : []), ...worn.filter((k): k is Worn => !isCloth(k))];
  return spear || head || lights || worn.length ? [...on, ...(lights ? (['lanterns'] as const) : []), ...(spear ? (['spear'] as const) : []), ...(head && !worn.includes('goldhead') && !crested ? (['figurehead'] as const) : []), ...worn.filter((k): k is Worn => !isCloth(k))] : on;
}

/** A big ship's hull (src/parts/actors/ships: her rig's), as the dress needs it. */
export function rigHull(rig: ShipBody['rig']): DressHull {
  const h = rig.hull;
  const s = rig.sails[0];
  return { name: `${rig.kind}:${rig.halfBeam.toFixed(3)}:${(rig.bow - rig.stern).toFixed(3)}`, z: h.z, outer: h.outer, top: h.rail, keel: h.keel, halfBeam: rig.halfBeam, length: rig.bow - rig.stern, ...(s ? { yard: [s.at[0], s.at[1], s.at[2]] as Vec3 } : {}) };
}

/** Her canvas's scale at a level of sails. */
export const sailScale = (sails: number): number => 1 + DRESS.sail * Math.max(0, sails);

/** One gun's place on her: where it stands (her own units), which way its muzzle looks (x, z), along her (0..1). */
export interface GunSpot {
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
}

/** A gun's length on a hull. */
export const gunSize = (h: DressHull): number => Math.min(h.halfBeam * DRESS.gun, h.length * DRESS.gunLong) * (h.small ? 0.9 : 1);

/**
 * Her guns as drawn at a level: a pair a station (one each side), run out so DRESS.out of each stands past her
 * side. A small hull draws two a side at most; her third level adds a bow gun over the stem.
 */
export function gunSpots(h: DressHull, level: number): GunSpot[] {
  if (level <= 0) return [];
  const n = Math.min(DRESS.guns.length, level, h.small ? 2 : 3);
  const size = gunSize(h);
  const out: GunSpot[] = [];
  for (const t of DRESS.guns[n - 1]!)
    for (const side of [1, -1]) {
      const y = h.top(t);
      out.push({ x: side * (h.outer(t, y) - size * (1 - DRESS.out)), y: y + size * 0.04, z: h.z(t, y), dx: side, dz: 0 });
    }
  if (h.small && level >= 3) {
    // (The bow gun: on her centre line at the stem, its muzzle out over it.)
    const t = 0.93, y = h.top(t), fwd = Math.sign(h.z(1, y) - h.z(0, y)) || 1;
    out.push({ x: 0, y: y + size * 0.06, z: h.z(t, y) - fwd * size * (1 - DRESS.out) * 0.8, dx: 0, dz: fwd });
  }
  return out;
}

/** One band at station t: a strap on each side from just under the water up over the rail, rivets along its edges. */
function bandMesh(h: DressHull, t: number): MeshData {
  return cached(`dress-band:3:${h.name}:${t}`, () => {
    const b = new MeshBuilder({ ink: 'dress-band' });
    // (Wider on a little boat: a third of her half beam at least, so it reads at the usual zoom.)
    const w = Math.max(h.length * 0.05, h.small ? h.halfBeam * 0.3 : 0), off = h.halfBeam * 0.08;
    const y0 = -Math.min(h.keel(t), h.top(t)) * 0.25, y1 = h.top(t) + h.halfBeam * 0.015;
    const n = 6;
    const at = (side: number, y: number, dz: number, lift = 0): Vec3 => [side * (h.outer(t, Math.min(y, h.top(t))) + off + lift), y, h.z(t, y) + dz];
    b.with({ color: IRON, pattern: PATTERN.none }, () => {
      for (const side of [1, -1]) {
        for (let i = 0; i < n; i++) {
          const ya = y0 + ((y1 - y0) * i) / n, yb = y0 + ((y1 - y0) * (i + 1)) / n;
          const p = [at(side, ya, -w / 2), at(side, yb, -w / 2), at(side, yb, w / 2), at(side, ya, w / 2)] as const;
          // (Both faces: seen from either side whatever way her side leans.)
          b.quad(p[0], p[1], p[2], p[3]);
          b.quad(p[3], p[2], p[1], p[0]);
        }
        // (Slice 05b) And down the inside of her side, where the builder's view looks into her: the strap wraps
        // over the rail and runs down to her floor, so it reads from above whichever side is seen.
        const yi0 = h.top(t) * 0.25;
        for (let i = 0; i < n; i++) {
          const ya = yi0 + ((y1 - yi0) * i) / n, yb = yi0 + ((y1 - yi0) * (i + 1)) / n;
          const inn = (y: number, dz: number): Vec3 => [side * (h.outer(t, Math.min(y, h.top(t))) - h.halfBeam * 0.09), y, h.z(t, y) + dz];
          const p = [inn(ya, -w / 2), inn(yb, -w / 2), inn(yb, w / 2), inn(ya, w / 2)] as const;
          b.quad(p[0], p[1], p[2], p[3]);
          b.quad(p[3], p[2], p[1], p[0]);
        }
        // Over the rail's top, the lip joining them.
        const yt = y1, xo = side * (h.outer(t, h.top(t)) + off), xi = side * (h.outer(t, h.top(t)) - h.halfBeam * 0.09);
        const z = h.z(t, yt);
        const q: Vec3[] = [[xo, yt, z - w / 2], [xi, yt, z - w / 2], [xi, yt, z + w / 2], [xo, yt, z + w / 2]];
        b.quad(q[0]!, q[3]!, q[2]!, q[1]!);
        b.quad(q[0]!, q[1]!, q[2]!, q[3]!);
      }
    });
    // Rivets: a pale dot line down each edge, standing just proud of the strap.
    const r = w * 0.13;
    b.with({ color: RIVET, pattern: PATTERN.none, ink: 'rivets' }, () => {
      for (const side of [1, -1])
        for (const e of [-1, 1])
          for (let i = 1; i < 4; i++) {
            const y = y0 + ((y1 - y0) * i) / 4;
            const c = at(side, y, e * w * 0.3, h.halfBeam * 0.012);
            const q: Vec3[] = [[c[0], y - r, c[2] - r], [c[0], y + r, c[2] - r], [c[0], y + r, c[2] + r], [c[0], y - r, c[2] + r]];
            b.quad(q[0]!, q[1]!, q[2]!, q[3]!);
            b.quad(q[3]!, q[2]!, q[1]!, q[0]!);
          }
    });
    return b.build();
  });
}

/**
 * A small ship's gun, 1 long, as the town's own cannon is drawn (src/parts/props/landmarks.part.ts): a dark iron
 * barrel along +X with its breech ring, its knob and its muzzle's swell (the muzzle at x = 1, the barrel's axis at
 * y = 0), on a red carriage of planks with four little wheels under it.
 */
function gunMesh(): MeshData {
  return cached('dress-gun:2', () => {
    const b = new MeshBuilder({ ink: 'dress-gun' });
    b.with({ color: CARRIAGE, pattern: PATTERN.planks, ink: 'carriage' }, () => {
      // Two cheeks stepped down toward the muzzle, and the bed between them.
      for (const z of [-0.17, 0.17]) {
        b.box([-0.36, -0.36, z - 0.04], [0.3, -0.12, z + 0.04]);
        b.box([-0.36, -0.12, z - 0.04], [-0.08, -0.02, z + 0.04]);
      }
      b.box([-0.36, -0.4, -0.15], [0.3, -0.34, 0.15]);
    });
    b.with({ color: PALETTE.trunk, pattern: PATTERN.none, ink: 'wheels' }, () => {
      for (const x of [-0.27, 0.2])
        for (const z of [-0.2, 0.2]) b.at(compose(translation(x, -0.4, z), [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1]), () => b.lathe([[0.1, -0.035], [0.1, 0.035]], { segments: 9, capTop: true, capBottom: true }));
    });
    b.with({ color: GUN_IRON, pattern: PATTERN.metal, ink: 'barrel' }, () => {
      // (Its profile up Y, laid along +X.)
      b.at(rotationZ(-Math.PI / 2), () =>
        b.lathe([[0, -0.47], [0.07, -0.45], [0.07, -0.39], [0.045, -0.36], [0.17, -0.33], [0.17, -0.2], [0.15, -0.19], [0.135, 0.5], [0.15, 0.51], [0.15, 0.56], [0.125, 0.57], [0.115, 0.88], [0.15, 0.9], [0.15, 1], [0.07, 1], [0.05, 0.96]], { segments: 10 }),
      );
    });
    b.with({ color: GUN_RING, pattern: PATTERN.metal, ink: 'barrel' }, () => {
      // The trunnions: a short bar across it where it sits in the cheeks.
      b.box([-0.05, -0.05, -0.21], [0.05, 0.05, 0.21]);
    });
    return b.build();
  });
}

// ── (Sea 29) what is fitted to her ─────────────────────────────────

/** Where a piece of equipment stands on a hull (her own units), which way is her bow (+1 or −1 along z), its size (half beams). */
export interface GearSpot {
  x: number;
  y: number;
  z: number;
  fz: number;
  size: number;
}

/** Each piece's station along her (0 stern, 1 bow), its side (+1 starboard, 0 the centre line), and its size. */
const GEAR_AT: Record<Exclude<Fitting, Worn | 'dye'>, { t: number; side: number; size: number; deck?: boolean; dx?: number }> = {
  net: { t: 0.34, side: 0, size: 1 },
  // (Fighting 23 §5) Copper and plating lie along her whole hull (`HULL_GEAR`: their spot is her hull's own frame).
  copper: { t: 0.5, side: 0, size: 1 },
  plating: { t: 0.5, side: 0, size: 1 },
  topsails: { t: 0.5, side: 0, size: 1 },
  rudder: { t: 0, side: 0, size: 1 },
  pumps: { t: 0.42, side: 0, size: 0.9, deck: true, dx: -0.42 },
  spyglass: { t: 0.14, side: 0, size: 0.9, deck: true },
  hold: { t: 0.7, side: 0, size: 0.9, deck: true, dx: 0.5 },
  swivel: { t: 0.88, side: 1, size: 0.8 },
  lamp: { t: 0.5, side: 0, size: 1.25 },
  long: { t: 0.96, side: 0, size: 0.5 },
  heavy: { t: 0.66, side: 0, size: 1, deck: true },
  chain: { t: 0.76, side: 0, size: 1, deck: true },
  fire: { t: 0.28, side: 0, size: 1, deck: true },
  // (Fighting 41: never fitted, so never drawn.)
  firework: { t: 0.2, side: 1, size: 1 },
  spear: { t: 0.8, side: 0, size: 1, deck: true },
  mortar: { t: 0.58, side: 0, size: 1.15, deck: true },
  figurehead: { t: 1, side: 0, size: 0.9 },
  // (Sea 43) (../sea/shop/belt/pieces.ts; oars, the ram and the lanterns lie along her hull.)
  oars: { t: 0.5, side: 0, size: 1 },
  ram: { t: 1, side: 0, size: 1 },
  lanterns: { t: 0.5, side: 0, size: 1 },
  kitesail: { t: 0.82, side: 0, size: 0.95, deck: true },
  anchor: { t: 0.84, side: 1, size: 1 },
  keel: { t: 0.72, side: 0, size: 1, deck: true },
  bell: { t: 0.2, side: 0, size: 1.1, deck: true },
  mines: { t: 0.08, side: 0, size: 1, deck: true },
  grapnel: { t: 0.62, side: 1, size: 1 },
  smoke: { t: 0.18, side: 0, size: 0.9, deck: true, dx: -0.55 },
  decoy: { t: 0.36, side: 0, size: 0.95, deck: true, dx: 0.45 },
  maiden: { t: 1, side: 0, size: 1.1 },
  rocket: { t: 0.32, side: 0, size: 0.9, deck: true, dx: -0.5 },
  // (Sea 50)
  goldnet: { t: 0.34, side: 0, size: 1 },
  ghostlamp: { t: 0.2, side: 1, size: 0.95 },
  pirateflag: { t: 0.05, side: 0, size: 0.95, dx: -0.5 },
  cat: { t: 0.12, side: 0, size: 0.95, deck: true, dx: -0.45 },
  oldbell: { t: 0.8, side: 0, size: 0.75, deck: true, dx: -0.2 },
  luckycoin: { t: 0.5, side: 0, size: 0.9 },
  wheel: { t: 0.2, side: 0, size: 0.95, deck: true, dx: 0.05 },
  // (Sea 54)
  pennant: { t: 0.5, side: 0, size: 1.1 },
  // (World 26) Marmora's gold one, in its place.
  champion: { t: 0.5, side: 0, size: 1.3 },
  dragonhead: { t: 1, side: 0, size: 1.05 },
  admiral: { t: 0.05, side: 0, size: 1, dx: 0.5 },
};

/** (Sea 29) A piece's spot on a hull. */
export function gearSpot(h: DressHull, id: Fitting): GearSpot {
  const a = isWorn(id) ? WORN_AT[id]! : GEAR_AT[id === 'dye' ? 'lanterns' : id];
  const top = h.top(a.t);
  const fz = Math.sign(h.z(1, top) - h.z(0, top)) || 1;
  // (On her deck: a little under her rail; on her rail; over the side, just outside it.)
  const y = a.deck ? top - h.halfBeam * 0.22 : top;
  const x = a.side ? a.side * (h.outer(a.t, top) + h.halfBeam * 0.02) : (a.dx ?? 0) * h.halfBeam;
  // (Fighting 23 §5) Copper and plating are drawn in her hull's own frame; the topsail stands over her yard; the big
  // rudder hangs on her sternpost, its head at her rail.
  if (HULL_GEAR.has(id)) return { x: 0, y: 0, z: 0, fz: 1, size: 1 / h.halfBeam };
  if (id === 'topsails') {
    const yd = h.yard ?? ([0, h.top(0.5) + h.halfBeam * 3, h.z(0.5, top)] as Vec3);
    return { x: yd[0], y: yd[1] + h.halfBeam * 0.9, z: yd[2], fz, size: h.small ? 0.9 : 1.1 };
  }
  // (Sea 54) The racing pennant flies above all else at her masthead.
  if ((id === 'pennant' || id === 'champion') && h.yard) return { x: h.yard[0], y: h.yard[1] + h.halfBeam * 0.9, z: h.yard[2], fz, size: a.size * (h.small ? 0.85 : 1) };
  if (id === 'rudder') {
    const t0 = 0.01, st = h.top(t0);
    return { x: 0, y: st, z: h.z(t0, st * 0.5), fz, size: (st + h.keel(t0) * 0.5) / h.halfBeam / 2 };
  }
  // (The bright lamp hangs on her mast, under her yard: seen from any side, and from far off.)
  if (id === 'lamp' && h.yard) return { x: h.yard[0], y: Math.max(top, h.yard[1] - h.halfBeam * 1.9), z: h.yard[2] + fz * h.halfBeam * 0.14, fz, size: a.size * (h.small ? 0.85 : 1) };
  // (Sea 50) The lucky coin is nailed to her mast at a man's height, its face to the helm.
  if (id === 'luckycoin' && h.yard) return { x: h.yard[0], y: top + h.halfBeam * 0.55, z: h.yard[2] - fz * h.halfBeam * 0.16, fz, size: a.size * (h.small ? 0.85 : 1) };
  // (The net is hung over both her rails to dry, half beam out from her middle each side.)
  if (id === 'net' || id === 'goldnet') return { x: 0, y: top, z: h.z(a.t, top), fz, size: (h.outer(a.t, top) + h.halfBeam * 0.02) / h.halfBeam };
  return { x, y, z: h.z(a.t, top), fz, size: a.size * (h.small ? 0.85 : 1) };
}

const NET = '#d9cba6';
const NET_LINE = '#8a7a5e';
const FLOAT = '#e0842f';
const LAMP_GLASS = '#ffd96e';
const EMBER = '#f06a32';
const BED = '#9a5a3a';

/** A ball of radius r about (x, y, z). */
const ballAt = (b: MeshBuilder, x: number, y: number, z: number, r: number): void => {
  b.at(translation(x, y, z), () => b.lathe([[0, -r], [r * 0.72, -r * 0.7], [r, 0], [r * 0.72, r * 0.7], [0, r]], { segments: 9 }));
};

/** (Fighting 23 §5) The fittings drawn along her whole hull, in her hull's own frame (made for each hull shape). */
const HULL_GEAR: ReadonlySet<Fitting> = new Set<Fitting>(['copper', 'plating', ...BELT_HULL]);
const COPPER = '#c47a48', VERDIGRIS = '#7fb39c', PLATE = '#5d5a63';
/** (Fighting 23 §5) Her canvas this much larger with topsails (about a sails level and a half). */
const TOPSAILS = 0.16;

/** Copper sheathing (a bright band at her waterline down her length, a pale green line of weathering along its top), or iron plating (dark plates riveted along her sides), on hull `h`. */
function hullGearMesh(h: DressHull, id: Fitting): MeshData {
  return cached(`dress-hull-gear:3:${h.name}:${id}`, () => {
    const b = new MeshBuilder({ ink: `dress-${id}` });
    if (beltHullPiece(b, h, id)) return b.build(); // (Sea 43)
    const n = 14, hb = h.halfBeam;
    const at = (side: number, t: number, y: number, out: number): Vec3 => [side * (h.outer(t, Math.min(y, h.top(t))) + out), y, h.z(t, y)];
    const strip = (side: number, t0: number, t1: number, ya: (t: number) => number, yb: (t: number) => number, out: number): void => {
      for (let i = 0; i < n; i++) {
        const ta = t0 + ((t1 - t0) * i) / n, tb = t0 + ((t1 - t0) * (i + 1)) / n;
        const p = [at(side, ta, ya(ta), out), at(side, ta, yb(ta), out), at(side, tb, yb(tb), out), at(side, tb, ya(tb), out)] as const;
        b.quad(p[0], p[1], p[2], p[3]);
        b.quad(p[3], p[2], p[1], p[0]);
      }
    };
    for (const side of [1, -1]) {
      if (id === 'copper') {
        b.with({ color: COPPER, pattern: PATTERN.none }, () => strip(side, 0.03, 0.97, () => hb * 0.02, () => hb * 0.32, hb * 0.09));
        b.with({ color: VERDIGRIS, pattern: PATTERN.none, ink: 'weathered' }, () => strip(side, 0.05, 0.95, () => hb * 0.3, () => hb * 0.37, hb * 0.095));
      } else {
        // Plates: five a side, each its own sheet with a gap between, a rivet line along its top and bottom.
        const lo = (t: number): number => h.top(t) * 0.22, hi = (t: number): number => h.top(t) * 0.78;
        for (let k = 0; k < 5; k++) {
          const t0 = 0.16 + k * 0.14, t1 = t0 + 0.125;
          b.with({ color: PLATE, pattern: PATTERN.metal }, () => strip(side, t0, t1, lo, hi, hb * 0.1));
          b.with({ color: RIVET, pattern: PATTERN.none, ink: 'rivets' }, () => {
            strip(side, t0 + 0.01, t1 - 0.01, (t) => hi(t) - hb * 0.08, (t) => hi(t) - hb * 0.04, hb * 0.11);
            strip(side, t0 + 0.01, t1 - 0.01, (t) => lo(t) + hb * 0.04, (t) => lo(t) + hb * 0.08, hb * 0.11);
          });
        }
      }
    }
    return b.build();
  });
}

/** (Sea 29) A piece's drawing, in half beams: +Z toward her bow, +Y up, its foot at the origin (the net hangs from it). */
/** (Sea 50: also what is held up over a wreck, ../sea/wrecks/things.meshes.ts.) */
export function gearMesh(id: Fitting): MeshData {
  if (id === 'figurehead') return figureheadMesh();
  if (isWorn(id)) return keepsakeMesh(id);
  if (isRare(id) && id !== 'goldnet') return rareMesh(id);
  if (isOwnWorn(id)) return ownMesh(id);
  return cached(`dress-gear:3:${id}`, () => {
    const b = new MeshBuilder({ ink: `dress-gear-${id}` });
    if (beltPiece(b, id)) return b.build(); // (Sea 43)
    if (id === 'topsails') {
      // (Fighting 23 §5) Topsails show on her own canvas (set larger: `Dress.sail`); here only their sign, a long red
      // swallowtail pennant streaming aft from her masthead.
      b.with({ color: PALETTE.trunk, pattern: PATTERN.planks, ink: 'truck' }, () => b.box([-0.03, 0, -0.03], [0.03, 0.35, 0.03]));
      b.with({ color: '#c8362f', pattern: PATTERN.none, ink: 'pennant' }, () => {
        // Along −Z (aft) from the truck, drooping a little and tapering, its end cut in a swallowtail.
        const at: [number, number, number][] = [[0, 0.32, 0.1], [-0.55, 0.28, 0.08], [-1.1, 0.22, 0.065], [-1.6, 0.15, 0.055]];
        for (let k = 0; k < at.length - 1; k++) {
          const [z0, y0, r0] = at[k]!, [z1, y1, r1] = at[k + 1]!;
          const p: Vec3[] = [[0, y0 + r0, z0], [0, y1 + r1, z1], [0, y1 - r1, z1], [0, y0 - r0, z0]];
          b.quad(p[0]!, p[1]!, p[2]!, p[3]!);
          b.quad(p[3]!, p[2]!, p[1]!, p[0]!);
        }
        // The swallowtail: two points past the end.
        const [ze, ye, re] = at[at.length - 1]!;
        for (const sd of [1, -1]) {
          const p: Vec3[] = [[0, ye + sd * re, ze], [0, ye + sd * re * 0.6, ze - 0.35], [0, ye, ze]];
          b.tri(p[0]!, p[1]!, p[2]!);
          b.tri(p[2]!, p[1]!, p[0]!);
        }
      });
    } else if (id === 'rudder') {
      // (Fighting 23 §5) A big rudder: a broad dark blade hung on her sternpost down into the water, iron straps
      // across it, its tiller over her taffrail.
      b.with({ color: '#7a4a30', pattern: PATTERN.planks, ink: 'blade' }, () => {
        // (Narrow at its head, broad below the water: a rudder's shape, not a box.)
        b.box([-0.06, -0.7, -0.32], [0.06, 0.1, -0.04]);
        b.box([-0.07, -1.5, -0.62], [0.07, -0.7, -0.04]);
        b.box([-0.06, -1.62, -0.5], [0.06, -1.5, -0.04]);
      });
      b.with({ color: IRON, pattern: PATTERN.metal, ink: 'straps' }, () => {
        for (const [y, z] of [[-0.2, -0.34], [-0.85, -0.64], [-1.3, -0.64]] as const) b.box([-0.09, y - 0.05, z], [0.09, y + 0.05, -0.02]);
      });
      b.with({ color: PALETTE.trunk, pattern: PATTERN.planks, ink: 'tiller' }, () => b.box([-0.04, 0.08, -0.1], [0.04, 0.16, 0.7]));
    } else if (id === 'pumps') {
      // (Fighting 23 §5) The pumps: a square wooden well with a brass-bound barrel, a long iron handle across it, and
      // its spout out toward her side.
      b.with({ color: CARRIAGE, pattern: PATTERN.planks, ink: 'well' }, () => b.box([-0.2, 0, -0.2], [0.2, 0.3, 0.2]));
      b.with({ color: PALETTE.trunk, pattern: PATTERN.planks, ink: 'barrel' }, () => b.at(translation(0, 0.3, 0), () => b.lathe([[0.14, 0], [0.16, 0.2], [0.14, 0.42], [0, 0.43]], { segments: 10 })));
      b.with({ color: GUN_IRON, pattern: PATTERN.metal, ink: 'handle' }, () => {
        b.box([-0.03, 0.68, -0.03], [0.03, 0.82, 0.03]);
        b.box([-0.03, 0.8, -0.5], [0.03, 0.86, 0.35]);
        b.box([-0.42, 0.34, -0.04], [-0.14, 0.42, 0.04]);
      });
    } else if (id === 'spyglass') {
      // (Fighting 23 §5) A spyglass: a long brass glass on a little wooden stand, looking out over her bow.
      b.with({ color: PALETTE.trunk, pattern: PATTERN.planks, ink: 'stand' }, () => {
        for (const a of [0, 2.1, 4.2]) b.box([Math.cos(a) * 0.16 - 0.02, 0, Math.sin(a) * 0.16 - 0.02], [Math.cos(a) * 0.16 + 0.02, 0.55, Math.sin(a) * 0.16 + 0.02]);
        b.box([-0.08, 0.52, -0.08], [0.08, 0.6, 0.08]);
      });
      b.with({ color: '#d8a640', pattern: PATTERN.metal, ink: 'glass' }, () =>
        b.at(compose(translation(0, 0.66, -0.45), rotationX(Math.PI / 2 - 0.25)), () => b.lathe([[0.07, 0], [0.07, 0.35], [0.09, 0.36], [0.09, 0.7], [0.11, 0.72], [0.11, 1.05], [0.06, 1.06]], { segments: 10 })),
      );
    } else if (id === 'hold') {
      // (Fighting 23 §5) A big hold: her deck stacked with cargo, crates roped down and a barrel, more than she held.
      b.with({ color: '#c99a5e', pattern: PATTERN.planks, ink: 'crates' }, () => {
        b.box([-0.32, 0, -0.34], [0.02, 0.3, 0.0]);
        b.box([0.04, 0, -0.3], [0.3, 0.26, 0.02]);
        b.box([-0.26, 0.3, -0.28], [0.02, 0.52, -0.04]);
        b.box([-0.3, 0, 0.06], [0.0, 0.28, 0.34]);
      });
      b.with({ color: PALETTE.trunk, pattern: PATTERN.planks, ink: 'barrel' }, () => b.at(translation(0.17, 0, 0.2), () => b.lathe([[0.13, 0], [0.16, 0.17], [0.13, 0.34], [0, 0.35]], { segments: 10 })));
      b.with({ color: '#b39563', pattern: PATTERN.none, ink: 'rope' }, () => {
        b.box([-0.34, 0.3, -0.19], [0.04, 0.33, -0.15]);
        b.box([-0.16, 0.3, -0.36], [-0.12, 0.33, 0.02]);
      });
    } else if (id === 'swivel') {
      // (Fighting 23 §5) Swivel guns: a little gun on a yoke atop a post at her rail, turned outboard.
      b.with({ color: PALETTE.trunk, pattern: PATTERN.planks, ink: 'post' }, () => b.box([-0.05, -0.2, -0.05], [0.05, 0.35, 0.05]));
      b.with({ color: GUN_IRON, pattern: PATTERN.metal, ink: 'swivel' }, () => {
        b.box([-0.12, 0.33, -0.03], [0.12, 0.38, 0.03]);
        b.at(compose(translation(-0.25, 0.46, 0), rotationZ(-Math.PI / 2)), () => b.lathe([[0, 0], [0.09, 0.02], [0.08, 0.12], [0.06, 0.65], [0.08, 0.67], [0.08, 0.72], [0.04, 0.72]], { segments: 8 }));
      });
    } else if (id === 'net' || id === 'goldnet') {
      const [cloth, line, float] = id === 'net' ? [NET, NET_LINE, FLOAT] : ['#f4c84e', '#b57a16', '#fff0b0'];
      // Hung over both her rails to dry (x = ±1 is her side): over the rail's top, then down her side toward the water,
      // bellying out a little at its foot; a few dark lines of its mesh, its cork floats along the rail.
      for (const sd of [1, -1]) {
        b.with({ color: cloth, pattern: PATTERN.none, ink: 'net' }, () => {
          const rows: [number, number][] = [[0.06, 0.86], [0.02, 1.02], [-0.32, 1.06], [-0.62, 1.12]];
          for (let i = 0; i < rows.length - 1; i++) {
            const [y0, x0] = rows[i]!, [y1, x1] = rows[i + 1]!;
            const w0 = 0.5 - i * 0.03, w1 = 0.5 - (i + 1) * 0.03 - (i === rows.length - 2 ? 0.08 : 0);
            const p: Vec3[] = [[sd * x0, y0, -w0], [sd * x1, y1, -w1], [sd * x1, y1, w1], [sd * x0, y0, w0]];
            b.quad(p[0]!, p[1]!, p[2]!, p[3]!);
            b.quad(p[3]!, p[2]!, p[1]!, p[0]!);
          }
        });
        b.with({ color: line, pattern: PATTERN.none, ink: 'mesh' }, () => {
          for (const z of [-0.24, 0, 0.24]) b.box([sd > 0 ? 1.04 : -1.12, -0.58, z - 0.012], [sd > 0 ? 1.12 : -1.04, 0.02, z + 0.012]);
          b.box([sd > 0 ? 1.05 : -1.11, -0.31, -0.45], [sd > 0 ? 1.11 : -1.05, -0.28, 0.45]);
        });
        b.with({ color: float, pattern: PATTERN.none, ink: 'floats' }, () => {
          for (const z of [-0.34, 0, 0.34]) b.box([sd > 0 ? 0.98 : -1.1, 0.02, z - 0.06], [sd > 0 ? 1.1 : -0.98, 0.13, z + 0.06]);
        });
      }
    } else if (id === 'lamp') {
      b.with({ color: PALETTE.trunk, pattern: PATTERN.planks, ink: 'post' }, () => b.box([-0.04, 0, -0.04], [0.04, 0.95, 0.04]));
      b.with({ color: GUN_IRON, pattern: PATTERN.metal, ink: 'lantern' }, () => {
        b.box([-0.13, 0.93, -0.13], [0.13, 0.99, 0.13]);
        b.at(translation(0, 1.27, 0), () => b.lathe([[0.15, 0], [0.04, 0.13], [0, 0.14]], { segments: 8 }));
      });
      b.with({ color: LAMP_GLASS, pattern: airborne(PATTERN.glow), ink: 'glass' }, () => b.box([-0.11, 0.99, -0.11], [0.11, 1.27, 0.11]));
    } else if (id === 'long') {
      b.with({ color: CARRIAGE, pattern: PATTERN.planks, ink: 'bed' }, () => b.box([-0.13, -0.05, -0.3], [0.13, 0.1, 0.2]));
      b.with({ color: GUN_IRON, pattern: PATTERN.metal, ink: 'barrel' }, () =>
        b.at(compose(translation(0, 0.2, -0.25), rotationX(Math.PI / 2)), () => b.lathe([[0, 0], [0.13, 0.02], [0.13, 0.25], [0.1, 0.3], [0.085, 1.6], [0.11, 1.62], [0.11, 1.75], [0.06, 1.75]], { segments: 10 })),
      );
    } else if (id === 'heavy' || id === 'chain' || id === 'fire') {
      if (id !== 'fire') b.with({ color: CARRIAGE, pattern: PATTERN.planks, ink: 'rack' }, () => b.box([-0.32, 0, -0.24], [0.32, 0.09, 0.24]));
      if (id === 'heavy')
        b.with({ color: GUN_IRON, pattern: PATTERN.metal, ink: 'shot' }, () => {
          for (const [x, z] of [[-0.14, -0.08], [0.14, -0.08], [0, 0.13]] as const) ballAt(b, x, 0.22, z, 0.13);
          ballAt(b, 0, 0.42, 0, 0.13);
        });
      if (id === 'chain')
        b.with({ color: GUN_IRON, pattern: PATTERN.metal, ink: 'shot' }, () => {
          for (const x of [-0.2, 0.2]) ballAt(b, x, 0.22, 0, 0.13);
          b.box([-0.2, 0.2, -0.025], [0.2, 0.245, 0.025]);
        });
      if (id === 'fire') {
        b.with({ color: GUN_IRON, pattern: PATTERN.metal, ink: 'brazier' }, () => {
          for (const a of [0, 2.1, 4.2]) b.box([Math.cos(a) * 0.18 - 0.025, 0, Math.sin(a) * 0.18 - 0.025], [Math.cos(a) * 0.18 + 0.025, 0.16, Math.sin(a) * 0.18 + 0.025]);
          b.at(translation(0, 0.14, 0), () => b.lathe([[0, 0], [0.24, 0.04], [0.3, 0.2], [0.27, 0.2]], { segments: 10 }));
        });
        b.with({ color: EMBER, pattern: airborne(PATTERN.glow), ink: 'embers' }, () => {
          for (const [x, z] of [[-0.1, -0.06], [0.1, -0.05], [0, 0.1]] as const) ballAt(b, x, 0.33, z, 0.1);
        });
      }
    } else if (id === 'spear') {
      // (Fighting 23) The kraken spear on her foredeck: laid fore and aft on two chocks, its point toward her bow, its
      // line coiled beside it.
      b.with({ color: CARRIAGE, pattern: PATTERN.planks, ink: 'chocks' }, () => {
        for (const z of [-0.5, 0.35]) b.box([-0.2, 0, z - 0.06], [0.2, 0.12, z + 0.06]);
      });
      b.at(translation(-0.05, 0.17, -0.9), () => harpoon(b, 1.9, 0.045));
      b.with({ color: '#b39563', pattern: PATTERN.none, ink: 'coil' }, () => b.at(translation(0.2, 0.02, -0.55), () => b.lathe([[0.2, 0], [0.22, 0.04], [0.2, 0.08], [0.1, 0.08], [0.08, 0.04], [0.1, 0]], { segments: 10 })));
    } else {
      // The mortar: a round bed of timbers, two cheeks, and its squat barrel cocked high toward her bow.
      b.with({ color: BED, pattern: PATTERN.planks, ink: 'bed' }, () => b.lathe([[0.52, 0], [0.52, 0.16], [0, 0.17]], { segments: 14 }));
      b.with({ color: CARRIAGE, pattern: PATTERN.planks, ink: 'cheeks' }, () => {
        for (const x of [-0.36, 0.26]) b.box([x, 0.16, -0.28], [x + 0.1, 0.5, 0.24]);
      });
      b.with({ color: GUN_IRON, pattern: PATTERN.metal, ink: 'barrel' }, () =>
        b.at(compose(translation(0, 0.42, -0.04), rotationX(0.62)), () => b.lathe([[0, -0.3], [0.26, -0.28], [0.32, -0.05], [0.29, 0.32], [0.33, 0.42], [0.33, 0.5], [0.24, 0.5], [0.2, 0.42]], { segments: 12 })),
      );
      b.with({ color: '#2a2830', pattern: PATTERN.none, ink: 'bore' }, () =>
        b.at(compose(translation(0, 0.42, -0.04), rotationX(0.62)), () => b.lathe([[0.2, 0.43], [0, 0.44]], { segments: 10 })),
      );
    }
    return b.build();
  });
}

/** A pale wood shaving, a curl about 1 across, flicked out by the work. */
function shavingMesh(): MeshData {
  return cached('dress-shaving', () => {
    const b = new MeshBuilder({ ink: 'shaving' });
    b.with({ color: SHAVING, pattern: PATTERN.none }, () => {
      const pts: Vec3[] = [];
      for (let i = 0; i <= 5; i++) {
        const a = (i / 5) * Math.PI * 1.4;
        pts.push([Math.cos(a) * 0.35, (i / 5) * 0.25 - 0.12, Math.sin(a) * 0.35]);
      }
      for (let i = 0; i < 5; i++) {
        const p = pts[i]!, q = pts[i + 1]!;
        const quad: Vec3[] = [p, q, [q[0], q[1] + 0.2, q[2]], [p[0], p[1] + 0.2, p[2]]];
        b.quad(quad[0]!, quad[1]!, quad[2]!, quad[3]!);
        b.quad(quad[3]!, quad[2]!, quad[1]!, quad[0]!);
      }
    });
    return b.build();
  });
}

const DUST: SpawnSpec[] = [0, 1, 2, 3].map((look) => ({ actor: 'puff', variant: 'dust', params: { look } }));
const SPARKLES: SpawnSpec[] = [0, 1].map((look) => ({ actor: 'sparkle', params: { look } }));
const TAU = Math.PI * 2;

/** The kick a moment gives her hull now: heave (columns), pitch and roll (radians). */
export interface Kick {
  heave: number;
  pitch: number;
  roll: number;
}
const STILL: Kick = { heave: 0, pitch: 0, roll: 0 };

/**
 * (Slice 05b) The kick at `t` seconds into a moment whose part arrives at `at` (the build-up's end): settling a
 * touch under the work, then up and rocking fore and aft at the pop, still again by `at + MOMENT.settle`.
 */
export function kickAt(t: number, at: number, size: number): Kick {
  if (t <= 0 || t >= at + MOMENT.settle) return STILL;
  if (t < at) return { heave: -size * 0.3 * easeInOut(t / at), pitch: 0, roll: 0 };
  const u = (t - at) / MOMENT.settle;
  // (From the settled low, up past rest: the release of the work.)
  const from = -size * 0.3 * (1 - easeOut(Math.min(1, u * 6)));
  return { heave: from + size * settle(u, 1.4), pitch: size * 0.35 * settle(u, 1.9), roll: size * 0.22 * settle(Math.max(0, u - 0.04), 1.6) };
}

/** (Slice 05b) How far a part has grown in at `t` (0 before the pop, overshooting past 1, then 1). */
export function growAt(t: number, at: number): number {
  if (t < at) return 0;
  const k = (t - at) / MOMENT.grow;
  return k >= 1 ? 1 : pop(k);
}

interface Moment {
  /** An upgrade, or (Sea 29) a piece of equipment fitted (`gear`). */
  what: Upgrade | 'gear';
  gear?: Fitting;
  level: number;
  t: number;
  /** When the part arrives (the build-up's length). */
  at: number;
  top: boolean;
  /** Sawdust knocks thrown so far; the pop thrown. */
  knocks: number;
  popped: boolean;
  /** Her canvas's scale before (a sails moment). */
  sailFrom: number;
  /** A number for the moment's own scatter. */
  n: number;
}

let momentsMade = 0;

/** Her upgrades on one hull: spawned as levels come, posed on her hull's matrix each frame; an upgrade's moment. */
export class Dress {
  private bands: InstanceHandle[] = [];
  private guns: InstanceHandle[] = [];
  private gunsAt: (GunSpot & { from: GunSpot | null; born: boolean })[] = [];
  private chips: InstanceHandle[] = [];
  private chipsAt: { p: Vec3; v: Vec3; t0: number; spin: number; unit: number }[] = [];
  private was: Levels | null = null;
  private moment: Moment | null = null;
  /** (Sea 29) What is fitted to her, drawn: a piece each. */
  private gear = new Map<Fitting, InstanceHandle>();
  private gearWas: string | null = null;
  private m: Mat4 = new Array<number>(16).fill(0);
  private w: Mat4 = new Array<number>(16).fill(0);

  constructor(private stage: LifeStage, private hull: DressHull) {}

  /** Her levels now (each frame, with the frame's seconds): the pieces made or put away, a level gained a moment. */
  set(l: Levels, dt = 0): void {
    const was = this.was;
    if (this.moment) {
      this.moment.t += dt;
      if (this.moment.t >= MOMENT.end) this.endMoment();
    }
    this.setGear((l as Dressed).gear ?? []);
    if (was && was.hull === l.hull && was.guns === l.guns && was.sails === l.sails) return;
    this.was = { hull: l.hull, guns: l.guns, sails: l.sails };
    // A level gained since she was first drawn: its moment (one at a time; a second buy ends the first at once).
    const up = was ? UPGRADES.find((w) => l[w] > was[w]) : undefined;
    if (up && was) {
      this.endMoment();
      const top = l[up] >= 3;
      this.moment = { what: up, level: l[up], t: 0, at: top ? MOMENT.topBuild : MOMENT.build, top, knocks: 0, popped: false, sailFrom: sailScale(was.sails), n: momentsMade++ };
    }
    const nb = Math.min(DRESS.bands.length, l.hull);
    while (this.bands.length > nb) this.bands.pop()!.release();
    while (this.bands.length < nb) this.bands.push(this.stage.spawnMesh(bandMesh(this.hull, DRESS.bands[this.bands.length]!), HIDDEN));
    if (!was || was.guns !== l.guns) {
      const old = this.gunsAt;
      const spots = gunSpots(this.hull, l.guns);
      while (this.guns.length > spots.length) this.guns.pop()!.release();
      while (this.guns.length < spots.length) this.guns.push(this.stage.spawnMesh(gunMesh(), HIDDEN));
      // (In a guns moment: the guns already there shuffle along from where they stood; the new ones are born.)
      const moving = this.moment?.what === 'guns';
      const sides = (dx: number, dz: number) => old.filter((o) => o.dx === dx && o.dz === dz);
      this.gunsAt = spots.map((s) => {
        const same = sides(s.dx, s.dz), mine = spots.filter((q) => q.dx === s.dx && q.dz === s.dz);
        const i = mine.indexOf(s);
        const from = moving && i < same.length ? same[i]! : null;
        return { ...s, from: moving ? from : null, born: moving && !from };
      });
    }
  }

  /** (Sea 29) What is fitted to her: pieces made or put away; a piece fitted since she was first drawn, its moment. */
  private setGear(list: readonly Fitting[]): void {
    const k = list.join(',');
    if (k === this.gearWas) return;
    const first = this.gearWas === null;
    this.gearWas = k;
    for (const [id, h] of this.gear)
      if (!list.includes(id)) {
        h.release();
        this.gear.delete(id);
      }
    for (const id of list) {
      if (this.gear.has(id) || !FITTINGS.includes(id)) continue;
      this.gear.set(id, this.stage.spawnMesh(HULL_GEAR.has(id) ? hullGearMesh(this.hull, id) : gearMesh(id), HIDDEN));
      const once = id === 'figurehead' || isWorn(id) || isRare(id) || (isOwnWorn(id) && id !== 'pennant' && id !== 'champion');
      let put = headed.get(this.stage);
      if (!put) headed.set(this.stage, (put = new Set()));
      const again = once && put.has(id);
      if (once) put.add(id);
      if (!first && !again) {
        this.endMoment();
        this.moment = { what: 'gear', gear: id, level: 1, t: 0, at: MOMENT.build, top: id === 'mortar', knocks: 0, popped: false, sailFrom: 1, n: momentsMade++ };
      }
    }
  }

  /** The hull's kick from a moment now (nothing: all zero). Asked before her hull is posed. */
  kick(): Kick {
    const m = this.moment;
    return m ? kickAt(m.t, m.at, m.top ? MOMENT.topKick : MOMENT.kick) : STILL;
  }

  /** Her canvas's scale for her sails level, growing in through a sails moment. */
  sail(sails: number): number {
    const m = this.moment;
    // (Fighting 23 §5) Topsails: her own canvas set larger (TOPSAILS more), never a second sail stacked on hers.
    const to = sailScale(sails) * (this.gear.has('topsails') ? 1 + TOPSAILS : 1);
    if (!m || m.what !== 'sails') return to;
    return m.sailFrom + (to - m.sailFrom) * growAt(m.t, m.at);
  }

  /** How far her sail is let fall for a sails moment (0..1): down through the build-up, held, then furled again. */
  sailOut(): number {
    const m = this.moment;
    if (!m || m.what !== 'sails') return 0;
    const end = m.at + MOMENT.sailHold;
    return m.t < end ? easeOut(clamp01(m.t / (m.at * 0.8))) : 1 - clamp01((m.t - end) / 0.4);
  }

  /** (For tests and pictures) The moment playing: what, its level, its seconds. */
  get playing(): { what: Upgrade | 'gear'; level: number; t: number } | null {
    const m = this.moment;
    return m ? { what: m.what, level: m.level, t: m.t } : null;
  }

  private endMoment(): void {
    this.moment = null;
    for (const c of this.chips) c.release();
    this.chips = [];
    this.chipsAt = [];
    for (const g of this.gunsAt) {
      g.from = null;
      g.born = false;
    }
  }

  /** Where the moment's work is, in her own units: the new guns, the new band's two sides, or her yard. */
  private workAt(m: Moment): Vec3[] {
    const h = this.hull;
    if (m.what === 'gear' && m.gear) {
      const g = gearSpot(h, m.gear);
      return [[g.x, g.y + h.halfBeam * 0.3, g.z]];
    }
    if (m.what === 'guns') {
      const born = this.gunsAt.filter((g) => g.born);
      return (born.length ? born : this.gunsAt).map((g) => [g.x + g.dx * gunSize(h) * 0.5, g.y, g.z + g.dz * gunSize(h) * 0.5] as Vec3);
    }
    if (m.what === 'hull') {
      const t = DRESS.bands[Math.max(0, Math.min(DRESS.bands.length, m.level) - 1)]!;
      const y = h.top(t) * 0.55;
      return [1, -1].map((side) => [side * (h.outer(t, y) + h.halfBeam * 0.15), y, h.z(t, y)] as Vec3);
    }
    const y = h.yard ?? [0, h.top(0.5) + h.length * 0.45, h.z(0.5, 0)];
    return [[y[0], y[1], y[2]]];
  }

  /** The moment's sawdust, shavings and sparkles, thrown as its times come (`hull`: her world matrix now). */
  private throwFx(m: Moment, hull: Mat4Like): void {
    const fx = fxOf(this.stage);
    const hb = this.hull.halfBeam;
    const world = (p: Vec3): Vec3 => [hull[0]! * p[0] + hull[4]! * p[1] + hull[8]! * p[2] + hull[12]!, hull[1]! * p[0] + hull[5]! * p[1] + hull[9]! * p[2] + hull[13]!, hull[2]! * p[0] + hull[6]! * p[1] + hull[10]! * p[2] + hull[14]!];
    // (Her world scale: a hull drawn larger throws larger dust.)
    const k = Math.hypot(hull[0]!, hull[1]!, hull[2]!) || 1;
    const spots = this.workAt(m).map(world);
    // The build-up: a knock of sawdust at the work, and a shaving or two flicked out, MOMENT.knocks times.
    const due = Math.min(MOMENT.knocks, Math.floor((m.t / m.at) * MOMENT.knocks + 0.6));
    while (m.knocks < due && !m.popped) {
      const j = m.knocks++;
      spots.forEach((p, si) => {
        const r = (w: string): number => rand(m.n, 'knock', j, si, w);
        const big = hb * k * (0.32 + 0.14 * r('s'));
        const a = r('a') * TAU;
        fx.play(DUST[(j + si) % DUST.length]!, 0.55, (t, o) => {
          const s = big * (t < 0.25 ? lerp(0.4, 1, easeOut(t / 0.25)) : 1 - easeIn((t - 0.25) / 0.75));
          place(p[0] + Math.cos(a) * hb * k * 0.25 * easeOut(t), p[1] + hb * k * (0.15 + 0.35 * easeOut(t)), p[2] + Math.sin(a) * hb * k * 0.25 * easeOut(t), a, s, s, s, o);
        }, { smooth: true });
        this.chip(p, [Math.cos(a + 1) * 1.1, 1.6 + r('u'), Math.sin(a + 1) * 1.1], m.t, r('w'), hb * k);
      });
    }
    if (m.popped || m.t < m.at) return;
    m.popped = true;
    // The pop: a ring of sawdust thrown out round the part, and sparkles up (level 3: the unlock's stars).
    spots.forEach((p, si) => {
      const ring = Math.round(MOMENT.ring / Math.max(1, spots.length * 0.7));
      for (let i = 0; i < ring; i++) {
        const r = (w: string): number => rand(m.n, 'ring', si, i, w);
        const a = ((i + 0.6 * r('a')) / ring) * TAU;
        const far = hb * k * (0.7 + 0.4 * r('r')) * (m.top ? 1.35 : 1);
        const big = hb * k * (0.3 + 0.16 * r('s')) * (m.top ? 1.2 : 1);
        fx.play(DUST[i % DUST.length]!, 0.5 + 0.25 * r('t'), (t, o) => {
          const d = far * easeOut(t);
          const s = big * (t < 0.2 ? lerp(0.5, 1, t / 0.2) : 1 - easeIn((t - 0.2) / 0.8));
          place(p[0] + Math.cos(a) * d, p[1] + arc(t) * hb * k * 0.25, p[2] + Math.sin(a) * d, a, s, s, s, o);
        }, { smooth: true });
      }
      const sparks = Math.round((m.top ? MOMENT.stars : MOMENT.sparks) / spots.length);
      for (let i = 0; i < sparks; i++) {
        const r = (w: string): number => rand(m.n, 'spark', si, i, w);
        const a = ((i + 0.6 * r('a')) / sparks) * TAU;
        const high = m.top && i % 3 === 0;
        const up = hb * k * ((high ? 2.2 : 1.1) + 0.8 * r('u')) * (m.top ? 1.3 : 1);
        const far = hb * k * (m.top ? 1.5 : 0.9) * (high ? 0.55 : 0.8 + 0.4 * r('r'));
        const big = hb * k * (m.top ? 0.62 : 0.4) * (high ? 0.7 : 0.85 + 0.3 * r('s'));
        const spin = (r('w') - 0.5) * 7;
        fx.play(SPARKLES[i % SPARKLES.length]!, (m.top ? 1.25 : 0.8) * (0.85 + 0.3 * r('t')), (t, o) => {
          const d = far * easeOut(t);
          // Up fast, then a slow fall back: thrown, not floating.
          const lift = up * (easeOut(Math.min(1, t * 1.6)) - 0.35 * t * t);
          const s = big * (t < 0.18 ? pop(t / 0.18) : t > 0.7 ? 1 - easeIn((t - 0.7) / 0.3) : 1);
          place(p[0] + Math.cos(a) * d, p[1] + 0.1 + lift, p[2] + Math.sin(a) * d, a + spin * t, s, s, s, o);
        }, { smooth: true, delay: 0.03 + (i % 5) * 0.02 });
      }
    });
  }

  /** A shaving flicked out from `p` (world) at `v` (in half beams a second), falling and spinning. */
  private chip(p: Vec3, v: Vec3, t0: number, spin: number, unit: number): void {
    if (this.chips.length >= 8) return;
    this.chips.push(this.stage.spawnMesh(shavingMesh(), HIDDEN));
    this.chipsAt.push({ p, v: [v[0] * unit, v[1] * unit, v[2] * unit], t0, spin: (spin - 0.5) * 14, unit });
  }

  /** Every piece on the hull's world matrix (her bob and heel included); the moment's growing and its effects. */
  pose(hull: Mat4Like): void {
    const mo = this.moment;
    if (mo) this.throwFx(mo, hull);
    const g = mo ? growAt(mo.t, mo.at) : 1;
    const k = mo ? clamp01((mo.t - mo.at) / MOMENT.grow) : 1;
    // Bands: the new one squeezes on like a hoop (thin and wide at first, closing to her).
    this.bands.forEach((b, i) => {
      const born = mo?.what === 'hull' && i === this.bands.length - 1;
      if (!born || g >= 1) return b.setMatrix(hull);
      if (g <= 0) return b.setMatrix(HIDDEN);
      const h = this.hull, t = DRESS.bands[i]!;
      const cy = h.top(t) * 0.4, cz = h.z(t, cy);
      const sx = 1 + 0.3 * (1 - easeOut(k)), sz = Math.max(0.05, g);
      const m = this.m;
      m.fill(0);
      m[0] = sx; m[5] = sx; m[10] = sz; m[15] = 1;
      m[13] = cy * (1 - sx); m[14] = cz * (1 - sz);
      b.setMatrix(mulInto(this.w, hull, m));
    });
    const size = gunSize(this.hull);
    this.gunsAt.forEach((p, i) => {
      const gun = this.guns[i]!;
      let x = p.x, y = p.y, z = p.z, s = size;
      if (p.born) {
        if (g <= 0) return gun.setMatrix(HIDDEN);
        // Run out: from inboard to her rail as it grows in.
        const back = (1 - easeOut(k)) * size * 0.55;
        x -= p.dx * back;
        z -= p.dz * back;
        s = size * g;
      } else if (p.from) {
        const e = easeInOut(k);
        x = lerp(p.from.x, p.x, e);
        y = lerp(p.from.y, p.y, e);
        z = lerp(p.from.z, p.z, e);
      }
      // T(p) · R(its muzzle's way: +X onto (dx, dz)) · S(s)
      const m = this.m;
      m.fill(0);
      m[0] = p.dx * s; m[2] = p.dz * s;
      m[5] = s;
      m[8] = -p.dz * s; m[10] = p.dx * s;
      m[15] = 1;
      m[12] = x; m[13] = y; m[14] = z;
      gun.setMatrix(mulInto(this.w, hull, m));
    });
    // (Sea 29) What is fitted to her: each piece at its spot; the one just fitted grows in with the pop.
    for (const [id, gh] of this.gear) {
      const sp = gearSpot(this.hull, id);
      const born = mo?.what === 'gear' && mo.gear === id;
      const k2 = born ? g : 1;
      if (k2 <= 0) {
        gh.setMatrix(HIDDEN);
        continue;
      }
      // (Fighting 23 §5) Copper and plating lie on her hull itself (squeezed on from a little wide, as a band).
      if (HULL_GEAR.has(id)) {
        if (k2 >= 1) gh.setMatrix(hull);
        else {
          const sx = 1 + 0.25 * (1 - k2), m = this.m;
          m.fill(0);
          m[0] = sx; m[5] = 1; m[10] = 1; m[15] = 1;
          gh.setMatrix(mulInto(this.w, hull, m));
        }
        continue;
      }
      const sc = this.hull.halfBeam * sp.size * k2;
      const m = this.m;
      m.fill(0);
      // T(spot) · R(its forward onto her bow, +Z along her) · S(sc)
      m[0] = sp.fz * sc; m[2] = 0;
      m[5] = sc;
      m[8] = 0; m[10] = sp.fz * sc;
      m[15] = 1;
      m[12] = sp.x; m[13] = sp.y; m[14] = sp.z;
      gh.setMatrix(mulInto(this.w, hull, m));
    }
    // The shavings: flicked out, falling, spinning; gone after a second.
    if (mo)
      this.chips.forEach((c, i) => {
        const a = this.chipsAt[i]!;
        const t = mo.t - a.t0;
        if (t < 0 || t > 0.9) return c.setMatrix(HIDDEN);
        const s = a.unit * 0.16 * (t > 0.6 ? 1 - (t - 0.6) / 0.3 : 1);
        c.setMatrix(place(a.p[0] + a.v[0] * t, a.p[1] + a.v[1] * t - 4 * a.unit * t * t, a.p[2] + a.v[2] * t, a.spin * t, s, s, s, this.m));
      });
  }

  hide(): void {
    for (const h of [...this.bands, ...this.guns, ...this.chips, ...this.gear.values()]) h.setMatrix(HIDDEN);
  }

  release(): void {
    for (const h of [...this.bands, ...this.guns, ...this.chips, ...this.gear.values()]) h.release();
    this.gear.clear();
    this.gearWas = null;
    this.bands = [];
    this.guns = [];
    this.gunsAt = [];
    this.chips = [];
    this.chipsAt = [];
    this.was = null;
    this.moment = null;
  }
}

const local: Mat4 = new Array<number>(16).fill(0);
const tmp: Mat4 = new Array<number>(16).fill(0);
const world: Mat4 = new Array<number>(16).fill(0);

/**
 * (Big ships) After `body.pose(hull, …)`: her sails and their yards drawn `g` times as large, by the body's own set,
 * brace and fill (src/life/ships/body.ts's posing, its sails scaled about where each hangs). g = 1: nothing.
 */
export function growSails(body: ShipBody, hull: Mat4Like, g: number): void {
  if (g === 1) return;
  const rig = body.rig;
  body.sails.forEach((s, i) => {
    const def = rig.sails[i]!;
    const m = local;
    if (def.kind === 'square') {
      const c = Math.cos(body.brace), sn = Math.sin(body.brace);
      // T(at) · Ry(brace) · S(g, 1, 1): the yard as long as the cloth is wide.
      m.fill(0);
      m[0] = c * g; m[2] = -sn * g; m[5] = 1; m[8] = sn; m[10] = c; m[15] = 1;
      m[12] = def.at[0]; m[13] = def.at[1]; m[14] = def.at[2];
      if (s.shown === -2) return;
      s.yard.setMatrix(mulInto(world, hull, m));
      if (s.shown < 0) return;
      const k = easeInOut(clamp01(s.set)) * g;
      m[4] = 0; m[5] = k; m[6] = 0;
      m[8] = sn * body.fill; m[10] = c * body.fill;
      s.cloth[0]!.setMatrix(mulInto(world, hull, m));
    } else {
      if (s.shown < 0) return;
      const L = lateenFrame(def);
      const sw = body.swing, c = Math.cos(sw), sn = Math.sin(sw);
      m.fill(0);
      m[0] = c; m[2] = -sn; m[5] = 1; m[8] = sn; m[10] = c; m[15] = 1;
      m[12] = def.at[0]; m[13] = def.at[1]; m[14] = def.at[2];
      mulInto(tmp, m, L);
      const k = easeInOut(clamp01(s.set)) * g;
      const f = Math.max(0.2, body.fill);
      for (let r = 0; r < 3; r++) {
        tmp[r] = tmp[r]! * f;
        tmp[4 + r] = tmp[4 + r]! * k;
        tmp[8 + r] = tmp[8 + r]! * g;
      }
      s.cloth[s.shown]!.setMatrix(mulInto(world, hull, tmp));
    }
  });
}
