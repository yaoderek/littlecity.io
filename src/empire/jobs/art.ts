// What the jobs draw (docs/swarm/ART.md): the rod and its line, the fish, the scythe, the hares and larks,
// the things a line brings up besides fish; the axe, the notch, chips, leaves, the stump and sawn timbers. Flat palette colours and ink groups only; the page does the
// rest. Every mesh is made once and drawn through the stage (spawnMesh) with a matrix a frame.
//
// Scale: a person is 0.42 tall, so one unit is about four metres. Things held in the player's hands are
// drawn at that scale and placed a hand's length from the eye.

import { PALETTE } from '@/style/palette';
import { mixColor } from '@/parts/ground/kit';
import { MeshBuilder, PATTERN, transformMesh, type MeshData } from '@/gen/mesh';
import { translation, type Mat4 } from '@/core/mat4';

/**
 * Things held in the hands, a hand's length from the eye. The page lets anything that moves dissolve
 * within arm's length of the flying eye (its origin within about 0.3, src/render/shaders/surface.ts
 * NEAR_FADE), so nobody walks through the flyer's face. A held thing must not: its mesh is built HELD
 * units up its own +Y from its origin, and `held(m)` moves the origin back down by as much, so the
 * thing is drawn where it should be while its origin is far off.
 */
export const HELD = 60;
const holdUp = (mesh: MeshData): MeshData => transformMesh(mesh, translation(0, HELD, 0));
/** The matrix for a held mesh drawn as `m` would draw the plain one (in place). */
export function held(m: Mat4): Mat4 {
  m[12] = m[12]! - m[4]! * HELD;
  m[13] = m[13]! - m[5]! * HELD;
  m[14] = m[14]! - m[6]! * HELD;
  return m;
}

// ───────────────────────────────────────────────────────── stretched bits ──

/**
 * A rod or line segment: a square stick one unit up +Y, half a unit wide each way in X and Z, to be
 * stretched by `stretch` between two points with any width. Its own ink group, so a chain of them
 * outlines as one stroke.
 */
function stickMesh(ink: string, colour: string | readonly [number, number, number]): MeshData {
  const b = new MeshBuilder({ ink });
  b.setInk('stick').setColor(colour).setPattern(PATTERN.none);
  b.box([-0.5, 0, -0.5], [0.5, 1, 0.5]);
  return b.build();
}

let meshes: Record<string, MeshData> | null = null;
/** Every job mesh, made the first time one is asked for. */
export function jobMeshes(): Record<string, MeshData> {
  if (meshes) return meshes;
  meshes = {
    rod: holdUp(stickMesh('job-rod', PALETTE.trunk)),
    grip: holdUp(stickMesh('job-grip', PALETTE.dirt)),
    line: holdUp(stickMesh('job-line', PALETTE.ink)),
    lineWarm: holdUp(stickMesh('job-line', mixColor(PALETTE.ink, PALETTE.red, 0.55))),
    lineHot: holdUp(stickMesh('job-line', PALETTE.red)),
    snath: holdUp(stickMesh('job-snath', PALETTE.wood)),
    float: floatMesh(),
    shadow: shadowMesh(),
    blade: holdUp(bladeMesh()),
    hareA: hareMesh(false),
    hareB: hareMesh(true),
    larkUp: larkMesh(true),
    larkDown: larkMesh(false),
    stalk: stalkMesh(),
    boot: holdUp(bootMesh()),
    bottle: holdUp(bottleMesh()),
    chest: holdUp(chestMesh()),
    axe: holdUp(axeMesh()),
    notch: notchMesh(),
    chip: chipMesh(),
    leaf: leafMesh(PALETTE.leaf),
    leafDark: leafMesh(PALETTE.leafDark),
    stump: stumpMesh(),
    timber: timberMesh(),
  };
  return meshes;
}

/**
 * Writes into `out` the matrix that stretches a (held) stick mesh from a to b, `w` wide. Right-handed
 * (the mesh's faces keep their winding): X across, Y along, Z = X × Y.
 */
export function stretch(a: readonly number[], b: readonly number[], w: number, out: Mat4): Mat4 {
  const yx = b[0]! - a[0]!, yy = b[1]! - a[1]!, yz = b[2]! - a[2]!;
  const len = Math.hypot(yx, yy, yz) || 1e-6;
  // Any direction square to the stick: the horizontal one when it can, else along x.
  const xy = 0;
  let xx = yz, xz = -yx;
  let xl = Math.hypot(xx, xz);
  if (xl < 1e-6 * len) {
    xx = 1;
    xz = 0;
    xl = 1;
  }
  xx = (xx / xl) * w;
  xz = (xz / xl) * w;
  // Z = X × Y, scaled to w
  let zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx;
  const zl = Math.hypot(zx, zy, zz) || 1;
  zx = (zx / zl) * w;
  zy = (zy / zl) * w;
  zz = (zz / zl) * w;
  out[0] = xx; out[1] = xy; out[2] = xz; out[3] = 0;
  out[4] = yx; out[5] = yy; out[6] = yz; out[7] = 0;
  out[8] = zx; out[9] = zy; out[10] = zz; out[11] = 0;
  out[12] = a[0]!; out[13] = a[1]!; out[14] = a[2]!; out[15] = 1;
  return held(out);
}

// ──────────────────────────────────────────────────────────── the fishing ──

/** The float, world units, its origin at the waterline: a white belly, a red cap, a black stalk. Bigger than the residents' (read at nine squares). */
function floatMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'job-float' });
  b.setInk('float').setPattern(PATTERN.none).setColor(PALETTE.white);
  b.lathe([[0, -0.034], [0.026, -0.026], [0.038, -0.006], [0.038, 0.016]], { segments: 10 });
  b.setColor(PALETTE.red);
  b.lathe([[0.038, 0.016], [0.033, 0.034], [0.018, 0.05], [0, 0.053]], { segments: 10 });
  b.setColor(PALETTE.ink);
  b.box([-0.005, 0.048, -0.005], [0.005, 0.075, 0.005]);
  return b.build();
}
/** Where the line ties to the float, above its origin. */
export const FLOAT_TIE = 0.072;

/** A fish's dark shape under the water: flat on the surface, one unit long along +Z (nose at +0.5), a body and a tail. */
function shadowMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'job-fish-shadow' });
  const body: [number, number][] = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    // A teardrop: fuller toward the nose.
    const z = Math.cos(a) * 0.36 + 0.06;
    const r = Math.sin(a) * (0.11 + 0.04 * Math.cos(a));
    body.push([r, z]);
  }
  for (let i = 11; i >= 1; i--) body.push([-body[i]![0], body[i]![1]]);
  b.setInk('fish').setColor(mixColor(PALETTE.seaSide, PALETTE.ink, 0.42)).setPattern(PATTERN.none);
  b.extrude(body, 0, 0.004, { cap: 'top' });
  b.extrude([[0, -0.28], [0.13, -0.5], [0.02, -0.44], [-0.02, -0.44], [-0.13, -0.5]], 0, 0.004, { cap: 'top' });
  return b.build();
}

/** How a landed fish of a kind is drawn. */
export interface FishLook {
  back: string | readonly [number, number, number];
  belly: string | readonly [number, number, number];
  /** Flat (a plaice, a halibut, a dory): deep and thin; long (an eel, a garfish): thin and round. */
  shape: 'round' | 'flat' | 'long';
  /** Bars or spots in a darker tone along the back. */
  bars?: boolean;
}

const fishMeshes = new Map<string, MeshData>();
/**
 * A landed fish (held: see HELD), world units, one unit long nose to tail along +Z (nose at +0.5), its middle at the
 * origin, hanging from the nose: a body of two colours (back and belly, one ink group), a tail and a fin
 * (another), an eye.
 */
export function fishMesh(kind: string, look: FishLook): MeshData {
  let m = fishMeshes.get(kind);
  if (m) return m;
  const b = new MeshBuilder({ ink: `job-fish-${kind}` });
  const deep = look.shape === 'flat' ? 0.2 : look.shape === 'long' ? 0.055 : 0.11;
  const wide = look.shape === 'flat' ? 0.035 : look.shape === 'long' ? 0.05 : 0.07;
  const along = look.shape === 'long' ? 0.42 : 0.36;
  // The body: a lathe about Y, laid along Z, squashed to its depth and width; back on top, belly under.
  const profile: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const r = Math.sin(t * Math.PI) ** 0.75 * (1 - 0.35 * t);
    profile.push([Math.max(0, r), -along + t * along * 2]);
  }
  profile[0] = [0.0, -along];
  profile[8] = [0, along];
  b.setInk('body').setPattern(PATTERN.none);
  // The lathe's axis (Y) laid along +Z, its radius squashed to the width across (X) and the depth (Y).
  // Its angle 0 (+X) runs through +Z (here: down) round to −X, so the first half turn is the belly.
  const lay: Mat4 = [wide, 0, 0, 0, 0, 0, 1, 0, 0, -deep, 0, 0, 0, 0, 0, 1];
  b.at(lay, () => {
    b.setColor(look.belly);
    b.lathe(profile, { segments: 10, start: 0, sweep: Math.PI });
    b.setColor(look.back);
    b.lathe(profile, { segments: 10, start: Math.PI, sweep: Math.PI });
  });
  if (look.bars) {
    b.setInk('bars').setColor(mixColor(look.back, PALETTE.ink, 0.45));
    for (let i = 0; i < 4; i++) b.boxAt([0, deep * 0.5, -0.12 + i * 0.09], [wide * 1.7, deep * 0.4, 0.025]);
  }
  // The tail and the back fin: thin plates standing along the fish (outline x along it, z up; thin across).
  const plate = (z: number, y: number): Mat4 => [0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, y, z, 1];
  b.setInk('fins').setColor(mixColor(look.back, PALETTE.ink, 0.2));
  b.at(plate(0.03 - along, 0), () => b.extrude([[0, 0], [-0.16, -deep * 1.3], [-0.11, 0], [-0.16, deep * 1.3]], -0.006, 0.006));
  b.at(plate(0, deep * 0.8), () => b.extrude([[-0.12, 0], [0.08, 0], [0, deep * 0.6]], -0.004, 0.004));
  // The eye.
  b.setInk('eye').setColor(PALETTE.ink);
  b.boxAt([0, deep * 0.25, along * 0.72], [wide * 2.15, 0.024, 0.024]);
  m = holdUp(b.build());
  fishMeshes.set(kind, m);
  return m;
}

/** An old boot, about a person's foot, sole along +Z: mud brown leather, a darker sole. */
function bootMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'job-boot' });
  b.setInk('sole').setColor(mixColor(PALETTE.trunk, PALETTE.ink, 0.5)).setPattern(PATTERN.none);
  b.boxAt([0, -0.08, 0.02], [0.09, 0.02, 0.26]);
  b.setInk('upper').setColor(PALETTE.trunk);
  b.boxAt([0, -0.06, 0.06], [0.085, 0.07, 0.17]);
  b.boxAt([0, -0.06, -0.07], [0.085, 0.16, 0.08]);
  return b.build();
}
/** A bottle with a message rolled up inside: green glass, a cork. */
function bottleMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'job-bottle' });
  b.setInk('glass').setColor(mixColor(PALETTE.leafDark, PALETTE.glass, 0.4)).setPattern(PATTERN.glass);
  b.lathe([[0, -0.12], [0.045, -0.115], [0.048, 0.02], [0.02, 0.07], [0.016, 0.11]], { segments: 10 });
  b.setInk('cork').setColor(PALETTE.dirt).setPattern(PATTERN.none);
  b.lathe([[0.016, 0.11], [0.016, 0.135], [0, 0.135]], { segments: 6 });
  b.setInk('paper').setColor(PALETTE.paper);
  b.lathe([[0.02, -0.08], [0.02, 0.0], [0, 0.0]], { segments: 6 });
  return b.build();
}
/** An old sea chest: a planked box, iron bands, a lock, weed on it. */
function chestMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'job-chest' });
  b.setInk('box').setColor(PALETTE.wood).setPattern(PATTERN.planks);
  b.boxAt([0, -0.09, 0], [0.24, 0.13, 0.16]);
  b.setInk('lid').setColor(mixColor(PALETTE.wood, PALETTE.trunk, 0.5));
  b.boxAt([0, 0.04, 0], [0.25, 0.06, 0.17]);
  b.boxAt([0, 0.1, 0], [0.25, 0.03, 0.11]);
  b.setInk('bands').setColor(PALETTE.metal).setPattern(PATTERN.metal);
  for (const x of [-0.08, 0.08]) b.boxAt([x, -0.095, 0], [0.025, 0.215, 0.17]);
  b.setInk('lock').setColor(PALETTE.yellow).setPattern(PATTERN.none);
  b.boxAt([0, -0.02, 0.085], [0.04, 0.05, 0.015]);
  b.setInk('weed').setColor(PALETTE.leafDark);
  b.boxAt([0.05, 0.02, 0.06], [0.05, 0.02, 0.05]);
  return b.build();
}

// ──────────────────────────────────────────────────────────── the harvest ──

/** A scythe's blade: a long curved iron, flat, lying in the XZ plane from the heel (origin) out along +X, curving toward +Z. */
function bladeMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'job-blade' });
  const outer: [number, number][] = [];
  const inner: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const x = t * 0.34;
    const z = 0.1 * t * t;
    const w = 0.032 * (1 - t) + 0.004;
    outer.push([x, z]);
    inner.push([x - w * 0.3, z - w]);
  }
  b.setInk('blade').setColor(mixColor(PALETTE.metal, PALETTE.white, 0.45)).setPattern(PATTERN.metal);
  b.extrude([...outer, ...inner.reverse()], -0.004, 0.004);
  return b.build();
}

/** A hare crouched to run (two drawings on twos: gathered, and stretched out in the bound), facing +Z. */
function hareMesh(stretched: boolean): MeshData {
  const b = new MeshBuilder({ ink: 'job-hare' });
  const fur = mixColor(PALETTE.trunk, PALETTE.dirt, 0.45);
  const long = stretched ? 1.35 : 1;
  b.setInk('body').setColor(fur).setPattern(PATTERN.none);
  b.at([0.055, 0, 0, 0, 0, 0.05, 0, 0, 0, 0, 0.075 * long, 0, 0, 0.05, 0, 1], () => b.lathe([[0, -1], [0.8, -0.7], [1, 0], [0.8, 0.7], [0, 1]], { segments: 8 }));
  b.setInk('head').setColor(fur);
  b.at([0.035, 0, 0, 0, 0, 0.032, 0, 0, 0, 0, 0.04, 0, 0, 0.085, 0.075 * long, 1], () => b.lathe([[0, -1], [0.9, -0.5], [1, 0.2], [0.6, 0.8], [0, 1]], { segments: 8 }));
  b.setInk('ears').setColor(mixColor(fur, PALETTE.ink, 0.15));
  for (const x of [-0.012, 0.012]) b.at([1, 0, 0, 0, 0, 0.9, -0.45, 0, 0, 0.45, 0.9, 0, x, 0.105, 0.06 * long, 1], () => b.boxAt([0, 0, 0], [0.012, 0.07, 0.008]));
  b.setInk('tail').setColor(PALETTE.white);
  b.boxAt([0, 0.06, -0.08 * long], [0.025, 0.025, 0.02]);
  return b.build();
}

/** A lark: a small brown bird, wings up or down (two drawings), flying along +Z. */
function larkMesh(up: boolean): MeshData {
  const b = new MeshBuilder({ ink: 'job-lark' });
  const brown = mixColor(PALETTE.trunk, PALETTE.dirt, 0.6);
  b.setInk('body').setColor(brown).setPattern(PATTERN.none);
  b.at([0.014, 0, 0, 0, 0, 0.014, 0, 0, 0, 0, 0.03, 0, 0, 0, 0, 1], () => b.lathe([[0, -1], [0.8, -0.5], [1, 0.1], [0.7, 0.7], [0, 1]], { segments: 6 }));
  b.setInk('wings').setColor(mixColor(brown, PALETTE.ink, 0.2));
  const tip = up ? 0.035 : -0.025;
  b.quad([0, 0.004, 0.012], [0.055, tip, 0.0], [0.05, tip, -0.02], [0, 0.004, -0.012]);
  b.quad([0, 0.004, -0.012], [-0.05, tip, -0.02], [-0.055, tip, 0.0], [0, 0.004, 0.012]);
  b.quad([0, 0.004, -0.012], [0.05, tip, -0.02], [0.055, tip, 0.0], [0, 0.004, 0.012]);
  b.quad([0, 0.004, 0.012], [-0.055, tip, 0.0], [-0.05, tip, -0.02], [0, 0.004, -0.012]);
  return b.build();
}

/** A cut stalk with its ear, flying off the blade (as the farmhands' chaff, a little bigger: it is close). */
function stalkMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'job-stalk' });
  b.setInk('stalk').setColor(mixColor(PALETTE.yellow, PALETTE.dirt, 0.5)).setPattern(PATTERN.none);
  b.box([-0.003, 0, -0.003], [0.003, 0.06, 0.003]);
  b.setInk('ear').setColor(mixColor(PALETTE.yellow, PALETTE.wood, 0.5));
  b.box([-0.006, 0.05, -0.005], [0.006, 0.078, 0.005]);
  return b.build();
}

// ──────────────────────────────────────────────────────────── the felling ──

/**
 * A felling axe (held: see HELD), its hands at the origin: a hickory haft up +Y, and at its top an iron
 * head whose edge faces +Z (the way it is swung into the wood), the poll behind.
 */
function axeMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'job-axe' });
  b.setInk('haft').setColor(mixColor(PALETTE.wood, PALETTE.dirt, 0.35)).setPattern(PATTERN.none);
  // A haft that swells a little at the knob and at the head.
  b.boxAt([0, -0.012, 0], [0.016, 0.02, 0.018]);
  b.boxAt([0, 0, 0], [0.012, 0.25, 0.014]);
  b.setInk('grip').setColor(mixColor(PALETTE.trunk, PALETTE.ink, 0.15));
  b.boxAt([0, 0.004, 0], [0.0135, 0.05, 0.0155]);
  // The head: its profile in the plane of the swing (forward z, up y), thin across (x).
  const side: Mat4 = [0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1];
  b.setInk('head').setColor(PALETTE.metal).setPattern(PATTERN.metal);
  b.at(side, () =>
    b.extrude(
      [
        [-0.026, 0.214],
        [0.028, 0.218],
        [0.07, 0.19],
        [0.082, 0.229],
        [0.07, 0.268],
        [0.028, 0.242],
        [-0.026, 0.246],
      ],
      -0.011,
      0.011,
    ),
  );
  // The bright ground edge.
  b.setInk('edge').setColor(mixColor(PALETTE.metal, PALETTE.white, 0.6));
  b.at(side, () =>
    b.extrude(
      [
        [0.07, 0.19],
        [0.084, 0.229],
        [0.07, 0.268],
        [0.064, 0.262],
        [0.075, 0.229],
        [0.064, 0.196],
      ],
      -0.006,
      0.006,
    ),
  );
  return b.build();
}

/**
 * The notch in a trunk, a unit high and a unit round, to be scaled to the trunk: a band laid round the
 * near side of a cylinder of radius 1 about +Y (the trunk), centred on +Z (the cutter's side): the pale
 * fresh-cut upper face over a dark under face, widest in the middle. Origin at the notch's hinge line.
 */
function notchMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'job-notch' });
  const at = (a: number, y: number): [number, number, number] => [Math.sin(a), y, Math.cos(a)];
  const N = 8;
  const span = (Math.PI / 180) * 48;
  for (let i = 0; i < N; i++) {
    const a0 = -span + (2 * span * i) / N, a1 = -span + (2 * span * (i + 1)) / N;
    // Deep in the middle, coming to nothing at the sides.
    const h0 = Math.cos((a0 / span) * (Math.PI / 2)) ** 0.6, h1 = Math.cos((a1 / span) * (Math.PI / 2)) ** 0.6;
    b.setInk('cut').setColor(mixColor(PALETTE.wood, PALETTE.white, 0.45)).setPattern(PATTERN.none);
    b.quad(at(a0, 0), at(a1, 0), at(a1, h1), at(a0, h0));
    b.setInk('shade').setColor(mixColor(PALETTE.trunk, PALETTE.ink, 0.55));
    b.quad(at(a0, -0.28 * h0), at(a1, -0.28 * h1), at(a1, 0), at(a0, 0));
  }
  return b.build();
}

/** A chip of fresh wood knocked out by the axe. */
function chipMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'job-chip' });
  b.setInk('chip').setColor(mixColor(PALETTE.wood, PALETTE.white, 0.4)).setPattern(PATTERN.none);
  b.boxAt([0, 0, 0], [0.022, 0.006, 0.012]);
  return b.build();
}

/** A leaf blown off a falling crown: a small flat diamond, both faces. */
function leafMesh(colour: string): MeshData {
  const b = new MeshBuilder({ ink: 'job-leaf' });
  b.setInk('leaf').setColor(colour).setPattern(PATTERN.none);
  const p: [number, number, number][] = [[0, 0, 0.018], [0.01, 0, 0], [0, 0, -0.018], [-0.01, 0, 0]];
  b.quad(p[0]!, p[1]!, p[2]!, p[3]!);
  b.quad(p[3]!, p[2]!, p[1]!, p[0]!);
  return b.build();
}

/** A tree's stump, a unit across at its foot: bark round it, the pale sawn top with its rings, and a splinter of the hinge. */
function stumpMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'job-stump' });
  b.setInk('bark').setColor(PALETTE.trunk).setPattern(PATTERN.bark);
  b.lathe([[0.62, 0], [0.55, 0.3], [0.5, 0.9], [0, 0.9]], { segments: 10 });
  b.setInk('top').setColor(mixColor(PALETTE.wood, PALETTE.white, 0.35)).setPattern(PATTERN.none);
  b.lathe([[0.5, 0.9], [0.3, 0.93], [0, 0.94]], { segments: 10 });
  b.setInk('ring').setColor(mixColor(PALETTE.wood, PALETTE.trunk, 0.5));
  b.lathe([[0.27, 0.935], [0.2, 0.945], [0, 0.95]], { segments: 10 });
  b.setInk('splinter').setColor(mixColor(PALETTE.wood, PALETTE.white, 0.2));
  b.boxAt([0.08, 0.9, -0.12], [0.22, 0.18, 0.08]);
  return b.build();
}

/** A sawn timber (one block of the stock): a squared beam, pale end grain, ink-edged. Origin at its middle. */
function timberMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'job-timber' });
  b.setInk('beam').setColor(PALETTE.wood).setPattern(PATTERN.planks);
  b.boxAt([0, -0.025, 0], [0.05, 0.05, 0.2]);
  b.setInk('ends').setColor(mixColor(PALETTE.wood, PALETTE.white, 0.45)).setPattern(PATTERN.none);
  b.boxAt([0, -0.0245, 0.1], [0.049, 0.049, 0.004]);
  b.boxAt([0, -0.0245, -0.104], [0.049, 0.049, 0.004]);
  return b.build();
}
