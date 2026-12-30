// Where the landing's things lie (design 4, chapter 1; art-1 fix 1). Owner: Town. Pure.
//
//   the wreck    a hull about three columns long lying heeled on the lowest land beside the water near
//                the fire: chosen from the terrain alone (the same place every time the empire opens),
//                never on a bank's step, never cut by a cliff, sand preferred, its stern to the water
//   the strewn   the 8 blocks (timbers and crates) and the wreck's odds and ends (oars, a barrel, broken
//                planks) lying between the hull and the fire over four or five columns; drag marks
//                up the sand from the hull
//   the settlers standing on the hull's landward side
//
// Read by the town (landfall.system.ts) and by the shell for the opening view (src/app/main.ts), so both
// agree on where the wreck is. `ground` is the terrain (heights by columnIndex, materials).

import { CELL_H, columnIndex, inColumnBounds } from "@/core/grid";
import { hash, rand } from "@/core/rand";
import { MAT } from "@/core/world";
import { MAT_RIVER } from "@/terrain/terrain2";
import type { Load } from "../people/errand";

export interface P2 {
  x: number;
  z: number;
}
export interface Pt extends P2 {
  y: number;
}

export interface Ground {
  readonly height: ArrayLike<number>;
  readonly material: ArrayLike<number>;
}

/** The wreck's odds and ends that are not blocks (drawn by src/parts/lights/landfall.ts debrisMesh). */
export type Debris = "oar" | "barrel" | "planks" | "rope";

export interface Beach {
  fire: Pt;
  /** The wreck's middle (on the sand), its heading (bow), how it lies. */
  wreck: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    roll: number;
  };
  /** Where a settler stands to take something off the wreck. */
  side: Pt;
  pile: { at: Pt; yaw: number; load: Load }[];
  /** Odds and ends from the wreck, strewn toward the fire. */
  strewn: { at: Pt; yaw: number; kind: Debris }[];
  /** Drag marks up the sand: from, to (the hull's landward side toward the fire). */
  drag: { from: Pt; to: Pt }[];
  /** Where the settlers stand about by the wreck. */
  stand: Pt[];
}

/** The things on the beach: timbers and crates, the wreck's 8 blocks. */
export const PILE = 8;
const PILE_LOADS: readonly Load[] = [
  "plank",
  "crate",
  "plank",
  "plank",
  "crate",
  "plank",
  "crate",
  "plank",
];
const STREWN: readonly Debris[] = [
  "oar",
  "barrel",
  "planks",
  "oar",
  "rope",
  "planks",
];
/** (Home 04.) The crates on the tide line of a landing shaped since Home 04: the six Blocks a new Empire has. */
export const TIDE = 6;
/** The hull's half length and half beam (world units; src/parts/lights/landfall.ts WRECK_SCALE). */
export const HULL_HALF = 1.6;
export const HULL_BEAM = 0.62;
/** The wreck's ends lie this near the fire at most: inside its light with a margin. */
const LIT = 7.8;
/** How far the wreck lies over (radians). */
export const WRECK_ROLL = 0.45;

const heightAt = (g: Ground, x: number, z: number): number => {
  const cx = Math.floor(x),
    cz = Math.floor(z);
  return inColumnBounds(cx, cz) ? (g.height[columnIndex(cx, cz)] ?? 0) : -1;
};
const groundY = (g: Ground, x: number, z: number): number =>
  Math.max(0, heightAt(g, x, z)) * CELL_H;

/**
 * What a hull lies on (Home 04): how many of its bed's places are not sand at the lowest level (`grass`),
 * how many are water (`wet`), and how many places within a column of it are the stream's (`river`).
 * A sound wreck has none of the three.
 */
export function lies(
  g: Ground,
  w: { x: number; z: number; yaw: number },
): { grass: number; wet: number; river: number } {
  const dx = Math.sin(w.yaw),
    dz = Math.cos(w.yaw);
  let grass = 0,
    wet = 0,
    river = 0;
  for (let a = -HULL_HALF + 0.2; a <= HULL_HALF - 0.2 + 1e-6; a += 0.35) {
    for (let c = -HULL_BEAM + 0.15; c <= HULL_BEAM - 0.15 + 1e-6; c += 0.31) {
      const x = w.x + dx * a + dz * c,
        z = w.z + dz * a - dx * c;
      const h = heightAt(g, x, z);
      if (h <= 0) wet++;
      else if (
        h !== 1 ||
        g.material[columnIndex(Math.floor(x), Math.floor(z))] !== MAT.sand
      )
        grass++;
    }
  }
  for (let a = -HULL_HALF - 1; a <= HULL_HALF + 1 + 1e-6; a += 0.25) {
    for (let c = -HULL_BEAM - 1; c <= HULL_BEAM + 1 + 1e-6; c += 0.25) {
      const x = Math.floor(w.x + dx * a + dz * c),
        z = Math.floor(w.z + dz * a - dx * c);
      if (inColumnBounds(x, z) && g.material[columnIndex(x, z)] === MAT_RIVER)
        river++;
    }
  }
  return { grass, wet, river };
}

/** A hull's place scored: lower is better; null where it cannot lie. `wade`: water may lie between it and the fire. */
function score(
  g: Ground,
  blocked: (x: number, z: number) => boolean,
  cx: number,
  cz: number,
  yaw: number,
  fire: P2,
  cove: P2,
  wade: boolean,
): number | null {
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw);
  const rx = dz,
    rz = -dx;
  let sand = 0,
    n = 0;
  // The hull's bed: all on the lowest land (height 1), nothing standing there.
  for (let a = -HULL_HALF + 0.2; a <= HULL_HALF - 0.2 + 1e-6; a += 0.35) {
    for (let c = -HULL_BEAM + 0.15; c <= HULL_BEAM - 0.15 + 1e-6; c += 0.31) {
      const x = cx + dx * a + rx * c,
        z = cz + dz * a + rz * c;
      if (heightAt(g, x, z) !== 1 || blocked(Math.floor(x), Math.floor(z)))
        return null;
      if (g.material[columnIndex(Math.floor(x), Math.floor(z))] === MAT.sand)
        sand++;
      n++;
    }
  }
  // Never against a bank or a cliff: nothing higher within half a column of the hull, and a bank a column
  // off costs.
  let bank = 0,
    water = 0,
    sternWater = 0,
    bowWater = 0;
  for (let a = -HULL_HALF - 1.2; a <= HULL_HALF + 1.2 + 1e-6; a += 0.4) {
    for (let c = -HULL_BEAM - 1.2; c <= HULL_BEAM + 1.2 + 1e-6; c += 0.4) {
      const x = cx + dx * a + rx * c,
        z = cz + dz * a + rz * c;
      const h = heightAt(g, x, z);
      const near =
        Math.abs(a) <= HULL_HALF + 0.5 && Math.abs(c) <= HULL_BEAM + 0.5;
      if (h >= 2 && near) return null;
      if (h >= 2) bank++;
      if (h === 0) {
        water++;
        if (a < -0.5) sternWater++;
        if (a > 0.5) bowWater++;
      }
    }
  }
  // Run aground: the water must be right there.
  if (water === 0) return null;
  const d = Math.hypot(cx - fire.x, cz - fire.z);
  if (d < 3.2) return null;
  // Well inside the fire's light (it reaches FIRE_REACH, 10 columns): both ends clear of the mist's edge.
  for (const a of [-HULL_HALF, HULL_HALF])
    if (Math.hypot(cx + dx * a - fire.x, cz + dz * a - fire.z) > LIT)
      return null;
  // The cargo is carried up to the fire: no water between the hull and the fire.
  let across = 0,
    steps = 0,
    was = 1;
  for (let k = 1; k < 12; k++) {
    const t = k / 12;
    const h = heightAt(g, cx + (fire.x - cx) * t, cz + (fire.z - cz) * t);
    if (h === 0) across++;
    else if (h !== was) steps++;
    if (h > 0) was = h;
  }
  if (across > 0 && !wade) return null;
  return (
    -2.5 * (sand / n) +
    0.25 * bank +
    0.45 * Math.abs(d - 5) +
    0.08 * Math.hypot(cx - cove.x, cz - cove.z) +
    (bowWater > sternWater ? 1.2 : 0) +
    2 * across +
    0.8 * steps
  );
}

/**
 * Where the wreck lies (its middle and heading), or null where no shore near the fire will take it.
 * (Home 04.) A landing shaped since Home 04 says where (`landing.wreck`: the strand the world laid for
 * it, src/world/big/empire-world.ts); one saved before is searched for as it always was.
 */
export function wreckSpot(
  g: Ground,
  landing: { fire: P2; cove: P2; wreck?: Laid | null },
  blocked: (x: number, z: number) => boolean = () => false,
): { x: number; z: number; yaw: number } | null {
  if (landing.wreck) return { x: landing.wreck.x, z: landing.wreck.z, yaw: landing.wreck.yaw };
  const fire = { x: landing.fire.x + 0.5, z: landing.fire.z + 0.5 };
  const cove = { x: landing.cove.x + 0.5, z: landing.cove.z + 0.5 };
  let best: { x: number; z: number; yaw: number } | null = null,
    bs = Infinity;
  const R = 12;
  // On the fire's side of any water first; across a stream only where no shore on this side will do.
  for (const wade of [false, true]) {
    if (best) break;
    for (let z = Math.floor(fire.z) - R; z <= fire.z + R; z++) {
      for (let x = Math.floor(fire.x) - R; x <= fire.x + R; x++) {
        if (heightAt(g, x, z) !== 1) continue;
        for (const [ox, oz] of [
          [0.5, 0.5],
          [0, 0.5],
          [0.5, 0],
        ] as const) {
          for (let k = 0; k < 16; k++) {
            const yaw = (k / 16) * Math.PI * 2;
            const s = score(g, blocked, x + ox, z + oz, yaw, fire, cove, wade);
            if (s !== null && s < bs) {
              bs = s;
              best = { x: x + ox, z: z + oz, yaw };
            }
          }
        }
      }
    }
  }
  return best;
}

/** A wreck the world laid (Home 04), and on landing 3 where its six crates lie on the strand (Platform 06). */
export interface Laid {
  x: number;
  z: number;
  yaw: number;
  tide?: readonly P2[];
}

/** The beach's layout for a landing (pure): the wreck on the sand near the fire, its things strewn up to the fire. */
export function layBeach(
  g: Ground,
  landing: {
    fire: P2;
    cove: P2;
    wreck?: Laid | null;
  },
  seed: number,
  blocked: (x: number, z: number) => boolean = () => false,
): Beach {
  const fx = landing.fire.x + 0.5,
    fz = landing.fire.z + 0.5;
  const fire = { x: fx, y: groundY(g, fx, fz), z: fz };
  const land = (x: number, z: number): boolean => heightAt(g, x, z) > 0;
  let spot = wreckSpot(g, landing, blocked);
  if (!spot) {
    // No shore will take a hull (a test's flat island): where the cove meets the land, bow to the fire.
    let cx = landing.cove.x + 0.5,
      cz = landing.cove.z + 0.5;
    let dx = fx - cx,
      dz = fz - cz;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    let s = 0;
    while (s < len && !land(cx + dx * s, cz + dz * s)) s += 0.25;
    cx += dx * (s + 1.2);
    cz += dz * (s + 1.2);
    spot = { x: cx, z: cz, yaw: Math.atan2(dx, dz) };
  }
  const yaw = spot.yaw;
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw);
  // The hull's landward side: the one toward the fire.
  let rx = dz,
    rz = -dx;
  /** The landward side is the hull's own -X (its frame: bow +Z, +X to (cos yaw, -sin yaw)). */
  const flipped = (fx - spot.x) * rx + (fz - spot.z) * rz < 0;
  if (flipped) {
    rx = -rx;
    rz = -rz;
  }
  const at = (x: number, z: number): Pt => ({
    x,
    y: groundY(g, x, z) + 0.02,
    z,
  });
  const by = (along: number, across: number): Pt =>
    at(spot.x + dx * along + rx * across, spot.z + dz * along + rz * across);
  // Heeled over, its deck turned up the beach to the land (and so to whoever looks from there), the keel
  // bedded in the sand.
  const roll = WRECK_ROLL * (flipped ? 1 : -1);
  const wreck = {
    x: spot.x,
    y: groundY(g, spot.x, spot.z) + 0.1,
    z: spot.z,
    yaw,
    pitch: 0.06,
    roll,
  };
  // From the hull's landward side up to the fire: the line the things lie along.
  const from = by(0.3, HULL_BEAM + 0.5);
  const tx = fx - from.x,
    tz = fz - from.z;
  const tl = Math.hypot(tx, tz) || 1;
  const ux = tx / tl,
    uz = tz / tl;
  // Up to the fire, or to the water's edge where the fire is across a stream (things are not strewn in it).
  let reach = Math.max(0.6, tl - 1.3);
  for (let t = 0; t < reach; t += 0.2) {
    if (!land(from.x + ux * t, from.z + uz * t)) {
      reach = Math.max(1.2, t - 0.5);
      break;
    }
  }
  /** Firm land under it and a little round it (never on the shore's last edge, where the water is drawn). */
  const firm = (x: number, z: number): boolean => land(x, z) && land(x + 0.3, z) && land(x - 0.3, z) && land(x, z + 0.3) && land(x, z - 0.3);
  // (Platform 06.) On landing 3 the wreck's things stay on the strand's level: the town's ground above it is left clear.
  const strandOnly = (landing.wreck?.tide?.length ?? 0) >= TIDE;
  const free = (p: P2, taken: P2[], gap: number): boolean =>
    firm(p.x, p.z) &&
    (!strandOnly || heightAt(g, p.x, p.z) === 1) &&
    !blocked(Math.floor(p.x), Math.floor(p.z)) &&
    Math.hypot(p.x - fx, p.z - fz) > 1.0 &&
    taken.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > gap) &&
    // Not on the hull.
    !(
      Math.abs((p.x - spot.x) * dx + (p.z - spot.z) * dz) < HULL_HALF + 0.2 &&
      Math.abs((p.x - spot.x) * rx + (p.z - spot.z) * rz) < HULL_BEAM + 0.25
    );
  const taken: P2[] = [];
  const along = (i: number, n: number, key: string): Pt => {
    // Nearer the wreck more lie close together; they thin out toward the fire.
    const t = Math.pow((i + 0.5) / n, 1.25) * reach;
    // Short of room toward the fire, they spread wider along the beach.
    const wide = reach < 2.5 ? 3.2 : 1.4;
    for (let tries = 0; tries < 16; tries++) {
      const side = (rand(seed, key, i, tries) - 0.5) * (wide + tries * 0.25);
      const p = at(from.x + ux * t - uz * side, from.z + uz * t + ux * side);
      if (free(p, taken, 0.42)) return p;
    }
    // Nowhere free on that stretch: on the land nearest the wreck's side.
    for (let r = 0.6; r < 4; r += 0.3) {
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const p = at(from.x + Math.cos(a) * r, from.z + Math.sin(a) * r);
        if (free(p, taken, 0.42)) return p;
      }
    }
    // (Platform 06.) Landing 3: on the strand nearest the hull.
    if (strandOnly) {
      for (let r = 1.2; r < 6; r += 0.3) {
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2;
          const p = at(spot.x + Math.cos(a) * r, spot.z + Math.sin(a) * r);
          if (free(p, taken, 0.42)) return p;
        }
      }
    }
    return at(from.x, from.z);
  };
  const pile: Beach["pile"] = [];
  const laid = landing.wreck?.tide;
  if (laid && laid.length >= TIDE) {
    // (Platform 06.) Landing 3: the world laid the six crates on the strand (src/world/big/empire-world.ts).
    for (let i = 0; i < TIDE; i++) {
      const p = at(laid[i]!.x, laid[i]!.z);
      taken.push(p);
      pile.push({ at: p, yaw: rand(seed, "tide-yaw", i) * Math.PI, load: "crate" });
    }
  } else if (landing.wreck) {
    // (Home 04.) A landing shaped since Home 04: six crates, the Blocks, along the tide line: on the
    // strand's sand nearest the water, round the hull, inside the fire's light.
    const tide: { p: Pt; s: number }[] = [];
    for (let r = 0.9; r <= 4.3; r += 0.3) {
      for (let k = 0; k < 28; k++) {
        const a = (k / 28) * Math.PI * 2;
        const x = spot.x + Math.cos(a) * r,
          z = spot.z + Math.sin(a) * r;
        if (heightAt(g, x, z) !== 1 || Math.hypot(x - fx, z - fz) > 8.5) continue;
        const p = at(x, z);
        if (!free(p, [], 0)) continue;
        let near = 9;
        for (let q = 0; q < 8; q++) {
          for (const d of [0.6, 0.9, 1.3]) {
            if (!land(x + Math.cos((q * Math.PI) / 4) * d, z + Math.sin((q * Math.PI) / 4) * d)) near = Math.min(near, d);
          }
        }
        if (near > 1.3) continue;
        tide.push({ p, s: near + 0.25 * r + 0.3 * rand(seed, "tide", k, Math.round(r * 10)) });
      }
    }
    tide.sort((a, b) => a.s - b.s);
    for (const c of tide) {
      if (pile.length >= TIDE) break;
      if (!free(c.p, taken, 0.62)) continue;
      taken.push(c.p);
      pile.push({ at: c.p, yaw: rand(seed, "tide-yaw", pile.length) * Math.PI, load: "crate" });
    }
    // A shore too short for six: the rest up the sand toward the fire.
    for (let i = pile.length; i < TIDE; i++) {
      const p = along(i, TIDE, "pile");
      taken.push(p);
      pile.push({ at: p, yaw: rand(seed, "tide-yaw", i) * Math.PI, load: "crate" });
    }
  } else {
    for (let i = 0; i < PILE; i++) {
      const p = along(i, PILE, "pile");
      taken.push(p);
      pile.push({
        at: p,
        yaw: Math.atan2(ux, uz) + (rand(seed, "pile-yaw", i) - 0.5) * 1.6,
        load: PILE_LOADS[i]!,
      });
    }
  }
  const strewn: Beach["strewn"] = [];
  for (let i = 0; i < STREWN.length; i++) {
    const p = along(i + 0.5, STREWN.length + 1, "strewn");
    taken.push(p);
    strewn.push({
      at: p,
      yaw: Math.atan2(ux, uz) + (rand(seed, "strewn-yaw", i) - 0.5) * 2.4,
      kind: STREWN[i]!,
    });
  }
  // Two drag marks up from the hull's side, where the cargo was hauled out.
  const drag: Beach["drag"] = [];
  for (const off of [-0.45, 0.35]) {
    const a = by(off, HULL_BEAM + 0.15);
    const len = Math.min(2.4, reach * 0.8);
    const b = at(
      a.x + ux * len - uz * off * 0.3,
      a.z + uz * len + ux * off * 0.3,
    );
    if (firm(b.x, b.z) && firm(a.x, a.z)) drag.push({ from: a, to: b });
  }
  // The settlers on the landward side, along the hull, looking at it.
  const stand: Pt[] = [];
  for (let i = 0; i < 5; i++) {
    const p = by(-1.1 + i * 0.55, HULL_BEAM + 0.65 + (i % 2) * 0.35);
    stand.push(land(p.x, p.z) ? p : by(-1.1 + i * 0.55, HULL_BEAM + 1.2));
  }
  return {
    fire,
    wreck,
    side: by(0.2, HULL_BEAM + 0.35),
    pile,
    strewn,
    drag,
    stand,
  };
}

/**
 * What the opening view looks at: the wreck, its strewn things and the fire, framed together, and any `also` (Sea 34:
 * the guide's first roof square, a column's middle).
 */
export function openingFocus(b: Beach, also: readonly P2[] = []): {
  x: number;
  z: number;
  across: number;
} {
  const xs = [b.wreck.x, b.fire.x, ...b.pile.map((p) => p.at.x), ...also.map((p) => p.x)],
    zs = [b.wreck.z, b.fire.z, ...b.pile.map((p) => p.at.z), ...also.map((p) => p.z)];
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    z0 = Math.min(...zs),
    z1 = Math.max(...zs);
  return {
    x: (x0 + x1) / 2,
    z: (z0 + z1) / 2,
    across: Math.hypot(x1 - x0, z1 - z0),
  };
}

// ── (Home 06a6) a good landing ──────────────────────────────────────────────────────────────────────────
//
// A player's fresh game takes its world from the clock, and on a few worlds in a hundred the fire stands where
// the first ten minutes cannot be played (src/life/lights/home/scenes/landing.sweep.test.ts): the guide's first
// roof square on the strand, or no grass for the Orchard's plot within the fire's light (the town on a stone
// hill). Such a world is never given to a new Empire: the shell takes the clock's next seed instead
// (`landingSeed`). Asked for: the guide's first roof square on grass, and a plot of grass on one level, five
// columns by three, within ROOM columns of the fire and clear of it and the wreck.

/** Columns from the fire within which the Orchard's grass is asked for (inside the fire's first light, 10). */
export const ROOM = 9;

/** What is wrong with a landing for the first ten minutes (empty: good). `roof`: the guide's first roof square. */
export function landingFaults(g: Ground, fire: P2, wreck: P2, roof: P2 | null): string[] {
  const out: string[] = [];
  const at = (x: number, z: number): number => (inColumnBounds(x, z) ? columnIndex(x, z) : -1);
  const grass = (x: number, z: number): boolean => at(x, z) >= 0 && g.material[at(x, z)] === MAT.grass && (g.height[at(x, z)] ?? 0) > 0;
  if (!roof) out.push("no square for the first roof");
  else if (!grass(roof.x, roof.z)) out.push("the first roof square is not grass");
  const clear = (x: number, z: number): boolean => Math.hypot(x + 0.5 - wreck.x, z + 0.5 - wreck.z) >= 4.5 && Math.hypot(x - fire.x, z - fire.z) >= 3;
  let room = false;
  for (const [w, d] of [[5, 3], [3, 5]] as const)
    for (let z0 = fire.z - ROOM; z0 <= fire.z + ROOM - d + 1 && !room; z0++)
      for (let x0 = fire.x - ROOM; x0 <= fire.x + ROOM - w + 1 && !room; x0++) {
        const h = grass(x0, z0) ? g.height[at(x0, z0)] : -1;
        let ok = h !== -1;
        for (let z = z0; z < z0 + d && ok; z++) for (let x = x0; x < x0 + w && ok; x++) ok = grass(x, z) && g.height[at(x, z)] === h && clear(x, z) && Math.hypot(x - fire.x, z - fire.z) <= ROOM;
        room = ok;
      }
  if (!room) out.push(`no level grass of 5 by 3 within ${ROOM} columns of the fire`);
  return out;
}

/** Tries before a refused landing is taken all the same (a world must always open). */
const TRIES = 8;

/**
 * The seed of a new Empire begun at `now` (the shell's clock seed, `hash(now | 0, 'empire')`, as before), or the
 * first of the clock's next seeds whose landing is good. `look`: a seed's landing faults (the shell hands it
 * in: the landing is the world's to make, the roof square the guide's to choose).
 */
export function landingSeed(now: number, look: (seed: number) => string[], tries = TRIES): number {
  for (let k = 0; k < tries; k++) {
    const seed = (k === 0 ? hash(now | 0, "empire") : hash(now | 0, "empire", k)) | 0;
    if (look(seed).length === 0) return seed;
  }
  return hash(now | 0, "empire") | 0;
}
