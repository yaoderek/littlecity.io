// (Fighting 27) The Harpooners' hunter, drawn on the frigate's part by its look (rig.ts HARPOONER_LOOK). Tar and bone,
// in the game's own pen. Never drawn in Free build; never a town ship's or hers. Owner: Fighting.
//
//   the hull     tar black over a dull red bottom, low and narrow, a bone rail; teeth painted along each bow
//   the bow      a raised platform for the great harpoon gun, and under it at the stem a horned skull, a lantern
//                burning in its jaws: the first light of it anyone sees
//   her sides    grapnel irons hung from the rail on short chains, five a side, ready to throw; four ports
//   her waist    clear, but for the winch's bed: two heavy cheeks bolted to the deck
//   aft          the great lateen's mast, a hatch, the tiller, spare harpoons racked against the poop
//
// The gun and the winch's drum turn, so they are drawn apart (`harpoonGunMesh`, `winchMesh`), standing where rig.ts
// HARPOONER_PLAN says. Frame: afloat, +Z the bow.

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type ColorInput, type MeshData } from '@/gen/mesh';
import { mixColor } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE, RAMPS } from '@/style/palette';
import { flat, stick } from '../boats/hull';
import { ball } from '../kit';
import { ports } from './empire/finish';
import { BONE, type Livery } from './empire/livery';
import { drawShipHull, type ShipHull } from './hull';
import { drawMast, line, prism, shrouds } from './kit';
import { HARPOONER_PLAN, onMast, type ShipRig } from './rig';

/** Where the skull stands on its stem (its middle's height over the water) and how big. */
export const HARPOONER_SKULL = { y: 0.8, size: 0.78 } as const;

export const HARPOONER_BANDS = { boot: 0.08, wale: [0.36, 0.41] } as const;

const IRON = '#4b464c', IRON_LIGHT = '#77707a', ROPE = '#b89a6c', TIMBER = '#5f4a40';
/** Their lanterns burn red: the only light they bring. */
const EMBER = '#ff5a2e', RED = '#ff3a24';

/** Teeth along each bow: a row of bone triangles pointing down from the rail, longest forward. */
function teeth(b: MeshBuilder, hull: ShipHull): void {
  const t0 = 0.8, t1 = 0.965, n = 7;
  b.with({ color: BONE, ink: 'teeth', pattern: PATTERN.none }, () => {
    for (const side of [1, -1]) {
      const p = (t: number, dy: number): Vec3 => {
        const y = hull.rail(t) - 0.05 + dy;
        return [side * (hull.outer(t, y) + 0.008), y, hull.z(t, y)];
      };
      for (let i = 0; i < n; i++) {
        const a = t0 + ((t1 - t0) * i) / n, c = t0 + ((t1 - t0) * (i + 0.94)) / n;
        const deep = 0.13 + 0.09 * (i / (n - 1));
        flat(b, [p(a, 0), p(c, 0), p((a + c) / 2, -deep)], [side, 0, 0]);
      }
    }
  });
}

/** A tapering spike through the points given, thick at its root. */
function spike(b: MeshBuilder, at: readonly Vec3[], thick: number): void {
  for (let i = 0; i + 1 < at.length; i++) stick(b, at[i]!, at[i + 1]!, thick * (1 - (0.72 * i) / (at.length - 1)));
}

/**
 * Its jagged bow (27b): saw-toothed iron blades one over another down its stem, long iron thorns raked forward along each
 * bow, and great tusks standing over its rails fore and aft, so that its very outline is teeth.
 */
function jags(b: MeshBuilder, hull: ShipHull): void {
  // The blades: each a broad iron tooth in the plane of the keel, its point forward, the lowest the longest.
  [0.0, 0.15, 0.31].forEach((y, i) => {
    const z = hull.z(1, Math.max(0, y)) - 0.1, long = [0.8, 0.68, 0.5][i]!;
    b.with({ color: i % 2 ? IRON : IRON_LIGHT, ink: `blade${i}` }, () => prism(b, [[z, y - 0.1], [z + long, y + 0.1], [z + long * 0.42, y + 0.12], [z, y + 0.17]], () => 0.045));
  });
  for (const side of [1, -1]) {
    // Thorns along the bow, out of the wale.
    [0.79, 0.845, 0.9, 0.95].forEach((t, i) => {
      const y = hull.rail(t) * 0.52, x = hull.outer(t, y), z = hull.z(t, y);
      b.with({ color: IRON_LIGHT, ink: `thorn${side}${i}` }, () => spike(b, [[side * (x - 0.04), y, z - 0.03], [side * (x + 0.1), y + 0.03, z + 0.14], [side * (x + 0.13), y + 0.12, z + 0.36]], 0.085));
    });
    // Tusks over the rails: at the bow leaning out ahead, at the stern rearing up and in like a rib cage.
    [0.82, 0.88].forEach((t, i) => {
      const y = hull.rail(t), x = hull.outer(t, y), z = hull.z(t, y);
      b.with({ color: BONE, ink: `tusk${side}${i}` }, () => spike(b, [[side * (x - 0.03), y - 0.05, z], [side * (x + 0.1), y + 0.16, z + 0.08], [side * (x + 0.08), y + 0.36, z + 0.26]], 0.1));
    });
    [0.02, 0.075, 0.13].forEach((t, i) => {
      const y = hull.rail(t), x = hull.outer(t, y), z = hull.z(t, y), h = 0.92 - i * 0.2;
      b.with({ color: BONE, ink: `rib${side}${i}` }, () => spike(b, [[side * (x - 0.03), y - 0.05, z], [side * (x + 0.13), y + h * 0.4, z - 0.05], [side * (x + 0.05), y + h * 0.8, z - 0.1], [side * (x - 0.16), y + h, z - 0.06]], 0.12));
    });
  }
}

/** A great iron lantern burning red on its post, `up` over (x, y, z). */
function lantern(b: MeshBuilder, x: number, y: number, z: number, up: number, size: number, ink: string): void {
  const h = y + up, r = 0.15 * size;
  b.with({ color: IRON, ink: `${ink}-post` }, () => {
    stick(b, [x, y - 0.1, z], [x, h, z], 0.055 * size);
    b.at(translation(x, h, z), () => {
      b.lathe([[r * 1.05, 0], [r * 1.05, 0.04 * size], [0, 0.04 * size]], { segments: 6 });
      b.lathe([[r * 1.25, 0.34 * size], [r * 0.5, 0.45 * size], [0, 0.56 * size]], { segments: 6 });
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        stick(b, [Math.cos(a) * r, 0.03 * size, Math.sin(a) * r], [Math.cos(a) * r, 0.35 * size, Math.sin(a) * r], 0.028 * size);
      }
    });
  });
  b.with({ color: RED, pattern: PATTERN.glow, ink: `${ink}-light` }, () => ball(b, x, h + 0.19 * size, z, r * 0.86, 0.155 * size, r * 0.86, 8, 6));
}

/** (Sea 56) Their horned skull by itself, a unit great, to be hung on the stem of a ship they have taken. */
export const skullMesh = (): MeshData =>
  cached('harpooners:skull', () => {
    const b = new MeshBuilder({ ink: 'taken-skull' });
    skull(b, 1);
    return b.build();
  });
/** (Sea 56) One of their red lanterns by itself, to be hung on a ship they have taken (its foot at the origin). */
export const redLanternMesh = (): MeshData =>
  cached('harpooners:lantern', () => {
    const b = new MeshBuilder({ ink: 'red-lantern' });
    lantern(b, 0, 0, 0, 0.5, 1.1, 'taken');
    return b.build();
  });

/** The flagship's own, over the rest: two more lanterns at its quarters, and a row of tusks down each rail. In the hull's frame. */
export function flagshipMesh(hull: ShipHull): MeshData {
  return cached('harpooners:flagship', () => {
    const b = new MeshBuilder({ ink: 'flagship' });
    for (const side of [1, -1]) {
      const y = hull.rail(0.06);
      lantern(b, side * (hull.outer(0.06, y) + 0.02), y, hull.z(0.06, y), 1.0, 0.9, `quarter${side}`);
      [0.2, 0.3, 0.4, 0.5, 0.6, 0.7].forEach((t, i) => {
        const yy = hull.rail(t), x = hull.outer(t, yy), z = hull.z(t, yy);
        b.with({ color: BONE, ink: `row${side}${i}` }, () => spike(b, [[side * (x - 0.02), yy - 0.04, z], [side * (x + 0.12), yy + 0.18, z], [side * (x + 0.1), yy + 0.42, z + 0.07]], 0.09));
      });
    }
    return b.build();
  });
}

/** A grapnel iron hanging point down from (x, y, z): a chain of two links, its shank, four hooked flukes. */
export function grapnel(b: MeshBuilder, x: number, y: number, z: number, size: number, ink: string): void {
  b.with({ color: IRON_LIGHT, ink, pattern: PATTERN.none }, () => {
    stick(b, [x, y, z], [x, y - size, z], size * 0.13);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2, cx = Math.cos(a), cz = Math.sin(a);
      const at = (r: number, dy: number): Vec3 => [x + cx * r * size, y + dy * size, z + cz * r * size];
      stick(b, at(0.02, -0.98), at(0.34, -0.86), size * 0.12);
      stick(b, at(0.34, -0.9), at(0.42, -0.5), size * 0.1);
    }
  });
}

/** A great horned skull looking along +Z, its cheeks at the origin's height; its eyes smoulder, a lantern burns in its dropped jaw. */
export function skull(b: MeshBuilder, s: number): void {
  b.with({ color: BONE, ink: 'skull' }, () => {
    // The dome, and under it the narrower face.
    ball(b, 0, 0.16 * s, -0.06 * s, 0.42 * s, 0.4 * s, 0.44 * s, 12, 8);
    ball(b, 0, -0.1 * s, 0.16 * s, 0.27 * s, 0.24 * s, 0.24 * s, 10, 6);
  });
  b.with({ color: BONE, ink: 'skull-brow' }, () => {
    for (const side of [1, -1]) {
      // A brow slanting down to the middle: it scowls. A cheekbone.
      stick(b, [side * 0.03 * s, 0.17 * s, 0.4 * s], [side * 0.34 * s, 0.34 * s, 0.26 * s], 0.13 * s);
      stick(b, [side * 0.13 * s, -0.09 * s, 0.36 * s], [side * 0.36 * s, -0.02 * s, 0.14 * s], 0.09 * s);
      for (const x of [0.05, 0.14]) b.boxAt([side * x * s, -0.31 * s, 0.33 * s - x * 0.4 * s], [0.07 * s, 0.13 * s, 0.07 * s]);
    }
  });
  b.with({ color: '#241a1c', ink: 'skull-eyes', pattern: PATTERN.none }, () => {
    for (const side of [1, -1]) ball(b, side * 0.18 * s, 0.09 * s, 0.31 * s, 0.135 * s, 0.13 * s, 0.09 * s, 10, 6);
    // The hole of its nose.
    b.at(compose(translation(0, -0.06 * s, 0.4 * s), rotationX(-0.15)), () => prism(b, [[-0.02 * s, -0.07 * s], [0.03 * s, -0.07 * s], [0.0, 0.08 * s]], () => 0.05 * s));
  });
  b.with({ color: EMBER, pattern: PATTERN.glow, ink: 'skull-light' }, () => {
    for (const side of [1, -1]) ball(b, side * 0.175 * s, 0.075 * s, 0.375 * s, 0.05 * s, 0.05 * s, 0.045 * s, 6, 4);
    ball(b, 0, -0.42 * s, 0.14 * s, 0.13 * s, 0.13 * s, 0.13 * s, 8, 6);
  });
  // Horns, out and up and in again at the tips.
  for (const side of [1, -1]) {
    const at: readonly Vec3[] = [[side * 0.32 * s, 0.34 * s, -0.08 * s], [side * 0.66 * s, 0.42 * s, -0.12 * s], [side * 0.86 * s, 0.68 * s, -0.1 * s], [side * 0.82 * s, 1.0 * s, 0.02 * s]];
    for (let i = 0; i < 3; i++) b.with({ color: i < 2 ? IRON : IRON_LIGHT, ink: 'skull-horn' }, () => stick(b, at[i]!, at[i + 1]!, (0.17 - i * 0.045) * s));
  }
  // The jaw, dropped open under it, with its own teeth.
  b.with({ color: BONE, ink: 'skull-jaw' }, () => {
    b.at(compose(translation(0, -0.34 * s, -0.06 * s), rotationX(0.5)), () => {
      for (const side of [1, -1]) {
        stick(b, [side * 0.27 * s, 0.08 * s, 0], [side * 0.15 * s, -0.08 * s, 0.4 * s], 0.09 * s);
        for (const x of [0.04, 0.12]) b.boxAt([side * x * s, 0.0, 0.42 * s], [0.06 * s, 0.1 * s, 0.06 * s]);
      }
      b.boxAt([0, -0.09 * s, 0.42 * s], [0.34 * s, 0.11 * s, 0.1 * s]);
    });
  });
}

/** Its hull, masts, rigging and everything on deck that never moves. `lost`: masts shot away (fore 1, main 2). */
export function drawHarpooner(b: MeshBuilder, rig: ShipRig, liv: Livery, lostMask: number): void {
  const lost = (i: number): boolean => (lostMask & (1 << i)) !== 0;
  const spec = rig.spec;
  const hull = drawShipHull(b, spec, liv, { ...HARPOONER_BANDS, waleOut: 0.028 });
  ports(b, hull, [0.27, 0.36, 0.58, 0.67], 0.5, liv, 'ports', 0.13, 0.11);
  teeth(b, hull);
  jags(b, hull);
  lantern(b, 0, spec.rail(0), hull.z(0, spec.rail(0)) - 0.02, 0.62, 1, 'stern');

  // The rudder.
  b.with({ color: liv.wale, ink: 'rudder' }, () => {
    const zs = (y: number): number => hull.z(0, y);
    prism(b, [[zs(-0.26) - 0.2, -0.26], [zs(-0.26), -0.26], [zs(0.62), 0.62], [zs(0.62) - 0.08, 0.62], [zs(0.16) - 0.2, 0.16]], () => 0.035);
  });

  // The skull at her stem, on a stout knee.
  const { y: zy, size } = HARPOONER_SKULL, zb = hull.z(1, zy);
  b.with({ color: liv.wale, ink: 'knee' }, () => prism(b, [[zb - 0.2, zy - 0.4], [zb + 0.18, zy - 0.1], [zb + 0.18, zy + 0.04], [zb - 0.12, zy + 0.16]], () => 0.055));
  b.at(translation(0, zy + 0.09, zb + 0.13), () => skull(b, size));

  // Irons hung along her sides, five a side, each on its two links of chain from the rail.
  for (const side of [1, -1]) {
    [0.2, 0.315, 0.43, 0.545, 0.66].forEach((t, i) => {
      const y = hull.rail(t) + 0.02, x = side * (hull.outer(t, hull.rail(t)) + 0.05), z = hull.z(t, y);
      b.with({ color: IRON, ink: `chain${side}${i}`, pattern: PATTERN.none }, () => {
        stick(b, [x - side * 0.09, y + 0.01, z], [x, y + 0.01, z], 0.035);
        stick(b, [x, y + 0.02, z], [x, y - 0.06, z], 0.022);
      });
      grapnel(b, x, y - 0.05, z, 0.2, `iron${side}${i}`);
    });
  }

  // Masts and rigging.
  rig.masts.forEach((m, i) => drawMast(b, lost(i) ? { ...m, head: m.foot + 0.55, top: null } : m, liv.spar, liv.wale, `mast${i}`));
  const [fore, main] = rig.masts as [typeof rig.masts[0], typeof rig.masts[0]];
  const deckF = spec.decks[2]!.y;
  b.with({ color: liv.rope, ink: 'rigging' }, () => {
    rig.masts.forEach((m, i) => {
      if (lost(i)) return;
      shrouds(b, onMast(m, (m.top ?? m.head * 0.78) - 0.04), (dz) => {
        const tt = hull.t(m.z + dz - 0.2), y = hull.rail(tt);
        return [hull.outer(tt, y) + 0.03, y, hull.z(tt, y)];
      }, 3, 0.24);
    });
    if (!lost(0) && !lost(1)) line(b, onMast(main, main.head - 0.08), onMast(fore, fore.top! + 0.1));
  });

  // The bed of the gun: a round of planks on the platform. The bed of the winch: two cheeks, a tie across them.
  const zg = hull.z(HARPOONER_PLAN.gun, deckF);
  b.with({ color: mixColor(liv.deck, PALETTE.ink, 0.25), ink: 'gun-bed' }, () => b.at(translation(0, 0, zg), () => b.lathe([[0.21, deckF], [0.21, deckF + 0.05], [0, deckF + 0.05]], { segments: 12 })));
  const d = spec.decks[1]!.y, zw = hull.z(HARPOONER_PLAN.winch, d), wy = HARPOONER_PLAN.winchY;
  b.with({ color: TIMBER, ink: 'winch-bed' }, () => {
    for (const side of [1, -1]) {
      b.at(translation(side * 0.33, 0, zw), () => prism(b, [[-0.24, d], [0.24, d], [0.1, wy + 0.07], [-0.1, wy + 0.07]], () => 0.04));
    }
    for (const dz of [-0.18, 0.18]) b.boxAt([0, d, zw + dz], [0.58, 0.05, 0.07], { skip: ['bottom'] });
  });

  // Aft: a hatch, the tiller, and spare harpoons racked upright against the poop's front.
  const zh = hull.z(0.36, d);
  b.with({ color: mixColor(liv.deck, PALETTE.ink, 0.3), ink: 'hatch' }, () => b.boxAt([0, d, zh], [0.34, 0.07, 0.24], { skip: ['bottom'] }));
  const dp = spec.decks[0]!.y;
  b.with({ color: BONE, ink: 'tiller' }, () => stick(b, [0, dp + 0.16, hull.z(0.005, dp + 0.16)], [0, dp + 0.22, hull.z(0.1, dp)], 0.04));
  const zr = hull.z(0.15, d) + 0.09;
  for (const x of [-0.42, -0.3, 0.3, 0.42]) {
    b.with({ color: RAMPS.wood[3]!, ink: `spare${x}` }, () => stick(b, [x, d, zr + 0.05], [x, d + 0.62, zr - 0.02], 0.03));
    b.with({ color: IRON_LIGHT, ink: `spare-head${x}` }, () => b.at(translation(x, d + 0.6, zr - 0.02), () => b.lathe([[0.05, 0], [0.045, 0.03], [0, 0.2]], { segments: 4 })));
  }
}

/**
 * The great harpoon gun on its swivel: the origin its pivot, its barrel along +Z. A stout iron barrel ringed in bone
 * on a forked post, a bar to swing it by; `loaded`: the harpoon in it, its barbed head standing out of the muzzle.
 */
export function harpoonGunMesh(loaded: boolean): MeshData {
  return cached(`harpooners:gun:${loaded ? 1 : 0}`, () => {
    const b = new MeshBuilder({ ink: 'gun' });
    b.with({ color: IRON, ink: 'gun-post' }, () => {
      b.lathe([[0.09, -0.44], [0.075, -0.2], [0.11, -0.14], [0, -0.14]], { segments: 8 });
      for (const side of [1, -1]) stick(b, [side * 0.12, -0.17, 0], [side * 0.12, 0.04, 0], 0.045);
      stick(b, [-0.14, -0.155, 0], [0.14, -0.155, 0], 0.05);
    });
    const along = (color: ColorInput, ink: string, profile: readonly (readonly [number, number])[], segments = 10): void => {
      b.with({ color, ink }, () => b.at(rotationX(Math.PI / 2), () => b.lathe(profile, { segments })));
    };
    along('#38343b', 'gun-barrel', [[0, -0.4], [0.06, -0.38], [0.1, -0.3], [0.105, 0.0], [0.08, 0.42], [0.1, 0.46], [0.1, 0.52], [0.055, 0.52], [0.055, 0.44], [0, 0.44]]);
    along(BONE, 'gun-ring1', [[0.106, -0.16], [0.125, -0.14], [0.125, -0.09], [0.106, -0.07]]);
    along(BONE, 'gun-ring2', [[0.09, 0.22], [0.108, 0.23], [0.108, 0.27], [0.088, 0.28]]);
    b.with({ color: TIMBER, ink: 'gun-bar' }, () => stick(b, [0, 0.0, -0.38], [0, 0.07, -0.6], 0.045));
    if (loaded) b.at(translation(0, 0, 0.36), () => drawHarpoon(b, 0.62));
    return b.build();
  });
}

/** A harpoon along +Z, `len` from its butt (at the origin) to its point: shaft, iron socket, a broad barbed head. */
function drawHarpoon(b: MeshBuilder, len: number): void {
  b.with({ color: RAMPS.wood[3]!, ink: 'harpoon-shaft' }, () => b.at(rotationX(Math.PI / 2), () => b.lathe([[0, 0], [0.028, 0.002], [0.028, len - 0.3], [0.036, len - 0.29], [0.03, len - 0.2]], { segments: 6 })));
  const z = len - 0.24;
  b.with({ color: IRON_LIGHT, ink: 'harpoon-head' }, () => {
    // Four faces to a long point, and the barbs swept back, one pair flat and one pair upright.
    b.at(compose(translation(0, 0, z), rotationX(Math.PI / 2)), () => b.lathe([[0.03, -0.02], [0.062, 0.03], [0, 0.26]], { segments: 4 }));
    for (let i = 0; i < 4; i++) {
      b.at(rotationZ((i * Math.PI) / 2), () => prism(b, [[z + 0.12, 0.02], [z - 0.06, 0.15], [z - 0.1, 0.14], [z - 0.0, 0.02]], () => 0.012));
    }
  });
}

/** A harpoon by itself (in flight, in a ship's side): +Z its point, the origin its butt. */
export function harpoonMesh(len: number): MeshData {
  return cached(`harpooners:harpoon:${len}`, () => {
    const b = new MeshBuilder({ ink: 'harpoon' });
    drawHarpoon(b, len);
    return b.build();
  });
}

/** The winch's drum on its axle (along X, the origin its middle): coils of rope between two flanges, a spoked wheel at each end. `bare`: broken, a splintered stump of it with its rope gone. */
export function winchMesh(bare: boolean): MeshData {
  return cached(`harpooners:winch:${bare ? 1 : 0}`, () => {
    const b = new MeshBuilder({ ink: 'winch' });
    const across = (color: ColorInput, ink: string, profile: readonly (readonly [number, number])[], segments = 12): void => {
      b.with({ color, ink }, () => b.at(rotationZ(-Math.PI / 2), () => b.lathe(profile, { segments })));
    };
    if (bare) {
      for (const side of [1, -1]) {
        b.with({ color: TIMBER, ink: `stump${side}` }, () => b.at(compose(translation(side * 0.28, -0.03, 0), rotationZ(-side * 1.25)), () => b.lathe([[0.1, 0], [0.09, 0.1], [0.05, 0.15], [0.07, 0.17], [0, 0.24]], { segments: 7 })));
      }
      return b.build();
    }
    across(ROPE, 'coil', [[0.12, -0.2], [0.165, -0.19], [0.17, -0.12], [0.158, -0.1], [0.172, -0.06], [0.158, -0.03], [0.172, 0.01], [0.158, 0.04], [0.172, 0.08], [0.158, 0.11], [0.17, 0.15], [0.165, 0.19], [0.12, 0.2]]);
    for (const s of [-1, 1]) {
      across(IRON, `flange${s}`, [[0, s * 0.21 - 0.02], [0.205, s * 0.21 - 0.02], [0.205, s * 0.21 + 0.02], [0, s * 0.21 + 0.02]]);
      across(IRON, `axle${s}`, [[0.035, s > 0 ? 0.22 : -0.47], [0.035, s > 0 ? 0.47 : -0.22]], 6);
      // The wheel: six spokes with bone grips, so its turning shows.
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3, c = Math.cos(a), sn = Math.sin(a);
        b.with({ color: TIMBER, ink: `spokes${s}` }, () => stick(b, [s * 0.45, c * 0.02, sn * 0.02], [s * 0.45, c * 0.27, sn * 0.27], 0.036));
        b.with({ color: BONE, ink: `grips${s}` }, () => ball(b, s * 0.45, c * 0.28, sn * 0.28, 0.036, 0.036, 0.036, 6, 4));
      }
    }
    return b.build();
  });
}

/** A boarding iron with its throwing rope's eye, standing on its flukes, for the hooks that hold her (the origin its bite). */
export function boardingIronMesh(): MeshData {
  return cached('harpooners:iron', () => {
    const b = new MeshBuilder({ ink: 'iron' });
    b.at(rotationY(0.4), () => grapnel(b, 0, 0.3, 0, 0.3, 'iron'));
    return b.build();
  });
}
