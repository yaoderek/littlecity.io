// (Fighting 14, 18) The kraken's drawings, in the game's own manner: flat warm colours, one ink line round each part.
//
//   a piece      one length of an arm between two joints: coral skin over a pale underside, a double row of cream
//                suckers; hurt (`level` 1, 2), its skin darker and blotched and some suckers torn out to dark pits.
//   a wound      a ragged dark gash with the raw pink under it, laid on an arm or its head where a ball struck.
//   its head     a great body low in the water, a heavy frowning brow over deep sockets, a hooked upper beak with the
//                dark maw behind it; hurt, darker and blotched. Its mantle (the great bulb behind) is a part of its
//                own, so it can breathe; its eyes are their own, glowing gold, so they can follow her; its lower beak is
//                its own, so it can open.
//   the rest     a lid (to blink, and shut as it goes under), a puff of ink on the water, a bubble, a drop of spat ink,
//                and one stroke of a warning drawn on the water (the foe's red over a pale line).

import type { Vec3 } from '@/core/mat4';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothLathe } from '@/gen/soft';
import { flat } from '@/parts/actors/boats/hull';
import { dab, lump, mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE, RAMPS } from '@/style/palette';
import { ARM } from './arm';

/** Its colours: a warm coral skin (the roofs' red, a little mauve), a pale coral underside, cream suckers. */
export const SKIN = mixColor(PALETTE.redDark, RAMPS.roof[4]!, 0.28);
export const SKIN_DARK = mixColor(SKIN, PALETTE.ink, 0.22);
const BELLY = RAMPS.wall[2]!;
const SUCKER = mixColor(PALETTE.white, BELLY, 0.25);
const IRIS = mixColor(PALETTE.yellow, PALETTE.redDark, 0.18), PUPIL = PALETTE.ink;
const HORN = mixColor(PALETTE.ink, RAMPS.roof[4]!, 0.35);
const MAW = mixColor(PALETTE.redDark, PALETTE.ink, 0.55);
const GASH = mixColor(PALETTE.redDark, PALETTE.ink, 0.4), RAW = mixColor(PALETTE.redDark, PALETTE.white, 0.35);
/** Its ink in the water (a soft wash, never inked). */
const INK_CLOUD = mixColor(PALETTE.ink, RAMPS.roof[4]!, 0.25);
/** The foe's red and the pale line under it (the duel's ring round her: where a foe's blow will fall). */
const FOE_RED = '#c8362f', UNDER = '#fff1d6';

/** Its skin hurt: darker for each level. */
const skinAt = (level: number) => (level <= 0 ? SKIN : mixColor(SKIN, PALETTE.ink, 0.13 * level));
const blotchAt = (level: number) => mixColor(SKIN, PALETTE.ink, 0.22 + 0.16 * level);

/** A small sure hash (0 to 1) of a few whole numbers: which facets blotch, which suckers are torn. */
const hash = (a: number, b: number, c: number): number => {
  const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A piece's taper: its radius at its top over its foot's. */
export const TAPER = Math.pow(ARM.tip / ARM.r, 1 / ARM.joints);
const OVERLAP = 0.12;

/**
 * One piece of an arm: a tapering round from y = −overlap to 1 + overlap, radius 1 at its foot, TAPER at its top;
 * the skin round its back, the pale underside toward +Z with two suckers side by side. Scaled by its frame (x, z:
 * radius; y: length). `tip`: closes to a rounded point. `level`: how hurt (0 whole).
 */
export function pieceMesh(ink: string, tip: boolean, level: number, odd: number): MeshData {
  return cached(`kraken-piece-${ink}-${tip ? 'tip' : 'mid'}-${level}-${odd}`, () => {
    const b = new MeshBuilder({ ink: `kraken-${ink}` });
    b.setPattern(airborne(PATTERN.none)).setInk('arm');
    const sides = 12;
    const y0 = -OVERLAP, y1 = 1 + OVERLAP;
    const ys = tip ? [y0, 0.4, 0.75, 1.0] : [y0, 0.5, y1];
    const rs = tip ? [1, 0.75, 0.45, 0.12] : [1 + (1 - TAPER) * OVERLAP, (1 + TAPER) / 2, TAPER - (1 - TAPER) * OVERLAP];
    const skin = skinAt(level), blotch = blotchAt(level);
    for (let k = 0; k + 1 < ys.length; k++) {
      for (let j = 0; j < sides; j++) {
        const a0 = (j / sides) * Math.PI * 2, a1 = ((j + 1) / sides) * Math.PI * 2;
        const mid = (a0 + a1) / 2;
        const under = Math.cos(mid - Math.PI / 2) > 0.42;
        // (Hurt, its back blotches: a few facets darker, more the more it is hurt.)
        const dark = !under && level > 0 && hash(j, k, odd + level * 7) < 0.16 * level;
        b.setColor(under ? (level >= 2 ? mixColor(BELLY, PALETTE.ink, 0.12) : BELLY) : dark ? blotch : skin);
        const p = (a: number, y: number, r: number): Vec3 => [Math.cos(a) * r, y, Math.sin(a) * r];
        const nn = (a: number): Vec3 => [Math.cos(a), 0.12, Math.sin(a)];
        b.quad(p(a1, ys[k]!, rs[k]!), p(a0, ys[k]!, rs[k]!), p(a0, ys[k + 1]!, rs[k + 1]!), p(a1, ys[k + 1]!, rs[k + 1]!), { normals: [nn(a1), nn(a0), nn(a0), nn(a1)] });
      }
    }
    if (tip) {
      b.setColor(skin);
      lump(b, 0, 1.0, 0, 0.18, 0.08, 0.18, { seg: 6, rings: 3 });
    }
    // The suckers: cream rounds in a double row on the underside, a ring of ink each; torn out to a dark pit when hurt.
    b.setInk('sucker');
    const at = tip ? [0.3] : [0.25, 0.75];
    for (const y of at) {
      const r = tip ? 1 - y * 0.6 : 1 - (1 - TAPER) * y;
      for (const side of [-1, 1]) {
        const torn = level > 0 && hash(y * 10 + side, odd, level) < 0.3 * level;
        const a = Math.PI / 2 + side * 0.42;
        const cx = Math.cos(a) * r * 0.92, cz = Math.sin(a) * r * 0.92;
        b.setColor(torn ? MAW : SUCKER);
        lump(b, cx, y, cz, 0.24 * r, 0.14, 0.1 * r, { seg: 8, rings: 3, normal: [Math.cos(a), 0.2, Math.sin(a)] });
      }
    }
    return b.build();
  });
}

/** A wound: a ragged gash facing +Z at the origin, about a unit across (scaled by its frame). */
export function woundMesh(look: number): MeshData {
  return cached(`kraken-wound-${look}`, () => {
    const b = new MeshBuilder({ ink: 'kraken-wound' });
    b.setPattern(airborne(PATTERN.none)).setInk('wound');
    b.setColor(GASH);
    lump(b, 0, 0, 0, 0.5, 0.36 + 0.12 * look, 0.12, { seg: 9, rings: 3, normal: [0, 0, 1], twist: look * 0.4 });
    b.setColor(RAW);
    lump(b, 0.04 * look, 0.02, 0.07, 0.26, 0.1 + 0.05 * look, 0.06, { seg: 7, rings: 3, normal: [0, 0, 1] });
    return b.build();
  });
}

/**
 * Where its eyes sit on its head (its own frame, +Z its front), how far each looks out to its side, and how big.
 * (Look 03: wide apart on the sides of its head and smaller, as a squid's are. Close together and facing forward over
 * a beak, under two brows, they made an owl's face.)
 */
export const EYES = { x: 1.2, y: 0.52, z: 0.66, out: 0.9, r: 0.37 } as const;
/** Where its mantle sits, and its lower beak's hinge. */
export const MANTLE = { y: 0.95, z: -0.7 } as const;
export const JAW = { y: -0.12, z: 1.2 } as const;

/** The pale rings and spots of its skin. */
const SPOT = mixColor(SKIN, PALETTE.white, 0.32);

/**
 * Its head (all but the mantle, the eyes and the lower beak). `level`: how hurt (0 whole). A broad, low, smooth
 * head, wider than it is tall, an eye out on each side in a dark socket ringed pale; its beak small and low, at the
 * water; its body under it going down into the sea.
 */
export function headMesh(level: number): MeshData {
  return cached(`kraken-head2-${level}`, () => {
    const b = new MeshBuilder({ ink: 'kraken-head' });
    b.setPattern(airborne(PATTERN.none));
    const skin = skinAt(level), dark = mixColor(SKIN_DARK, PALETTE.ink, 0.1 * level);
    b.setColor(skin).setInk('face');
    // The head, broad and low; its body under it, going down into the sea (reared up, it never floats over the water).
    lump(b, 0, 0.3, 0.1, 1.72, 0.8, 1.3, { seg: 18, rings: 8 });
    lump(b, 0, -1.3, -0.2, 1.55, 1.9, 1.4, { seg: 16, rings: 7 });
    // The maw: dark, low on its front, behind the beak.
    b.setColor(MAW).setInk('maw');
    lump(b, 0, JAW.y + 0.02, JAW.z - 0.2, 0.4, 0.24, 0.3, { seg: 12, rings: 5 });
    // The upper beak: a short hooked horn, tucked low.
    b.setColor(HORN).setInk('beak');
    tube(b, [[0, JAW.y + 0.2, JAW.z - 0.16], [0, JAW.y + 0.12, JAW.z + 0.12], [0, JAW.y - 0.1, JAW.z + 0.24]], [0.2, 0.13, 0.03], { seg: 8, capStart: true, capEnd: true });
    for (const side of [-1, 1]) {
      b.push();
      b.translate(side * EYES.x, EYES.y, EYES.z);
      b.rotateY(side * EYES.out);
      // A pale ring of skin round the eye, and inside it the deep socket the eye sits in.
      b.setColor(SPOT).setInk('face');
      lump(b, 0, 0, -0.2, EYES.r * 1.55, EYES.r * 1.4, EYES.r * 0.8, { seg: 16, rings: 6 });
      b.setColor(dark).setInk('socket');
      lump(b, 0, 0, -0.14, EYES.r * 1.2, EYES.r * 1.12, EYES.r * 0.85, { seg: 16, rings: 8 });
      b.pop();
    }
    // Pale spots over its crown, between the eyes and back toward the mantle.
    b.setColor(SPOT).setInk('face');
    for (let i = 0; i < 9; i++) {
      const a = (hash(i, 2, 7) - 0.5) * 1.5, up = 0.5 + hash(i, 3, 7) * 0.7;
      const nx = Math.sin(a) * Math.cos(up), ny = Math.sin(up), nz = Math.cos(a) * Math.cos(up);
      b.push();
      b.translate(nx * 1.7, 0.3 + ny * 0.79, 0.1 + nz * 1.28);
      dab(b, 0, 0, 0, 0.07 + 0.09 * hash(i, 4, 7), [nx, ny, nz], 8, 0.006);
      b.pop();
    }
    // Hurt: dark blotches over its face.
    if (level > 0) {
      b.setColor(blotchAt(level));
      for (let i = 0; i < 3 * level; i++) {
        const a = hash(i, level, 3) * Math.PI * 1.6 - Math.PI * 0.8, up = 0.15 + hash(i, level, 9) * 0.55;
        const nx = Math.sin(a) * Math.cos(up), ny = Math.sin(up), nz = Math.cos(a) * Math.cos(up);
        b.push();
        b.translate(nx * 1.69, 0.3 + ny * 0.79, 0.1 + nz * 1.28);
        dab(b, 0, 0, 0, 0.16 + 0.08 * hash(i, 1, level), [nx, ny, nz], 7, 0.006);
        b.pop();
      }
    }
    return b.build();
  });
}

/**
 * Its mantle (about its own middle: it breathes): a great squid's, tall and pointed, leaning back from its head, a
 * fin down each side of its tip (an arrowhead), pale spots scattered over it.
 */
export function mantleMesh(level: number): MeshData {
  return cached(`kraken-mantle3-${level}`, () => {
    const b = new MeshBuilder({ ink: 'kraken-head' });
    b.setPattern(airborne(PATTERN.none));
    const skin = skinAt(level);
    b.rotateX(-0.42);
    b.setColor(skin).setInk('mantle');
    // Turned from its foot (inside the head) up to its point.
    smoothLathe(b, [[0, -1.5], [1.1, -1.25], [1.5, -0.5], [1.52, 0.3], [1.32, 1.1], [0.98, 1.8], [0.55, 2.45], [0.18, 2.9], [0, 3.0]], { segments: 18 });
    // The fins: each side a blade running up to the tip, so its top is an arrowhead.
    for (const side of [-1, 1]) {
      const p = (x: number, y: number): Vec3 => [side * x, y, -0.25];
      const pts = [p(1.15, 1.2), p(1.6, 1.3), p(1.95, 1.6), p(1.9, 1.95), p(1.35, 2.5), p(0.7, 2.7), p(0.15, 2.95), p(0.3, 2.0)];
      b.setColor(mixColor(skin, SKIN_DARK, 0.35));
      b.polygon(side > 0 ? pts : [...pts].reverse());
      b.polygon(side > 0 ? [...pts].reverse() : pts);
    }
    // Pale spots down it, bigger toward its foot; hurt, dark blotches among them.
    const at = (h: number): number => (h < -0.5 ? 1.3 : h < 0.3 ? 1.52 : h < 1.2 ? 1.52 - (h - 0.3) * 0.24 : h < 2 ? 1.3 - (h - 1.2) * 0.44 : 0.95 - (h - 2) * 0.64);
    for (let i = 0; i < 16 + level * 3; i++) {
      const a = hash(i, 4, 11) * Math.PI * 2, h = -0.3 + hash(i, 5, 11) * 2.6;
      const r = at(h) + 0.01, nx = Math.sin(a), nz = Math.cos(a);
      b.setColor(i >= 16 ? blotchAt(level) : SPOT);
      b.push();
      b.translate(nx * r, h, nz * r);
      dab(b, 0, 0, 0, (i >= 16 ? 0.2 : 0.09 + 0.1 * hash(i, 7, 11)) * (1.15 - 0.2 * h), [nx, 0.25, nz], 9, 0.004);
      b.pop();
    }
    return b.build();
  });
}
export function eyeMesh(): MeshData {
  return cached('kraken-eye', () => {
    const b = new MeshBuilder({ ink: 'kraken-eye' });
    b.setPattern(airborne(PATTERN.glow)).setColor(IRIS).setInk('eye');
    lump(b, 0, 0, 0, EYES.r, EYES.r, EYES.r * 0.82, { seg: 16, rings: 8 });
    b.setColor(mixColor(IRIS, PALETTE.white, 0.45));
    lump(b, 0, -0.02, EYES.r * 0.7, EYES.r * 0.62, EYES.r * 0.5, 0.06, { seg: 14, rings: 3, normal: [0, 0, 1] });
    b.setPattern(airborne(PATTERN.none)).setColor(PUPIL).setInk('pupil');
    lump(b, 0, -0.02, EYES.r * 0.8, 0.3, 0.065, 0.05, { seg: 12, rings: 3, normal: [0, 0, 1] });
    b.setColor(PALETTE.white).setInk('glint');
    lump(b, -0.16, 0.2, EYES.r * 0.72, 0.07, 0.07, 0.04, { seg: 8, rings: 3, normal: [0, 0, 1] });
    return b.build();
  });
}

/** Its lower beak, hinged at the origin: a hooked horn reaching forward (+Z) and up, its dark inside behind. */
export function jawMesh(): MeshData {
  return cached('kraken-jaw', () => {
    const b = new MeshBuilder({ ink: 'kraken-jaw' });
    b.setPattern(airborne(PATTERN.none)).setColor(HORN).setInk('beak');
    tube(b, [[0, -0.05, -0.15], [0, -0.16, 0.16], [0, -0.02, 0.34], [0, 0.12, 0.38]], [0.22, 0.17, 0.08, 0.02], { seg: 8, capStart: true, capEnd: true });
    b.setColor(MAW).setInk('maw');
    lump(b, 0, 0.02, 0.0, 0.3, 0.12, 0.2, { seg: 10, rings: 4 });
    return b.build();
  });
}

/** A lid: a skin-coloured cap over an eye at the origin looking along +Z, shut when not turned (turned up, it opens). */
export function lidMesh(): MeshData {
  return cached('kraken-lid', () => {
    const b = new MeshBuilder({ ink: 'kraken-lid' });
    b.setPattern(airborne(PATTERN.none)).setColor(SKIN).setInk('lid');
    lump(b, 0, 0, 0, EYES.r * 1.08, EYES.r * 1.08, EYES.r * 1.0, { seg: 14, rings: 8, facing: [0, 0.1, 1], cut: -0.02 });
    return b.build();
  });
}

/** A puff of ink in the water: a soft dark wash, a wavering round of radius 1 lifted a little in the middle. */
export function inkMesh(): MeshData {
  return cached('kraken-ink', () => {
    const b = new MeshBuilder({ ink: 'kraken-ink' });
    b.setColor(INK_CLOUD).setPattern(MIST).setInk('ink');
    lump(b, 0, 0, 0, 1, 0.45, 1, { seg: 18, rings: 5 });
    return b.build();
  });
}

/** A bubble: a small pale round with its ink line. */
export function bubbleMesh(): MeshData {
  return cached('kraken-bubble', () => {
    const b = new MeshBuilder({ ink: 'kraken-bubble' });
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.none)).setInk('bubble');
    lump(b, 0, 0, 0, 1, 0.8, 1, { seg: 8, rings: 4 });
    return b.build();
  });
}

/** A drop of its ink, spat or thrown from a wound: a small dark round. */
export function dropMesh(): MeshData {
  return cached('kraken-drop', () => {
    const b = new MeshBuilder({ ink: 'kraken-drop' });
    b.setColor(mixColor(PALETTE.ink, RAMPS.roof[4]!, 0.3)).setPattern(airborne(PATTERN.none)).setInk('drop');
    lump(b, 0, 0, 0, 1, 0.85, 1, { seg: 8, rings: 4 });
    return b.build();
  });
}

/** One stroke of a warning on the water: a unit length along X lying flat, the foe's red over the pale line (the duel's). */
export function strokeMesh(): MeshData {
  return cached('kraken-ring-stroke', () => {
    const b = new MeshBuilder({ ink: 'kraken-ring' });
    b.setPattern(airborne(PATTERN.none)).setInk('ring');
    const strip = (w: number, y: number): Vec3[] => [[-0.5, y, -w / 2], [0.5, y, -w / 2], [0.5, y, w / 2], [-0.5, y, w / 2]];
    b.setColor(UNDER);
    flat(b, strip(0.085, 0), [0, 1, 0]);
    b.setColor(FOE_RED);
    flat(b, strip(0.038, 0.012), [0, 1, 0]);
    return b.build();
  });
}

// ── (Fighting 23) the kraken spear ──

/** Its colours: a pale ash shaft, a dark iron head, a tarred hemp lashing. */
const ASH = mixColor(RAMPS.wall[1]!, PALETTE.trunk, 0.35);
const SPEAR_IRON = '#3b3632';
const LASHING = '#b39563';

/**
 * A harpoon laid along +Z from its butt at the origin, `long` long: a round ash shaft, a lashing at its neck, a long
 * iron head with two barbs swept back, and an eye at its butt for the rope. Drawn into `b` (the ship's rack, the throw).
 */
export function harpoon(b: MeshBuilder, long: number, r: number): void {
  const neck = long * 0.76;
  b.with({ color: ASH, pattern: PATTERN.planks, ink: 'spear-shaft' }, () => tube(b, [[0, 0, 0], [0, 0, neck * 0.5], [0, 0, neck]], [r * 0.9, r, r * 0.95], { seg: 6 }));
  b.with({ color: LASHING, pattern: PATTERN.none, ink: 'spear-lash' }, () => {
    tube(b, [[0, 0, neck - r * 3], [0, 0, neck + r * 0.5]], r * 1.35, { seg: 6 });
    tube(b, [[0, 0, -r * 0.4], [0, 0, r * 2.2]], r * 1.25, { seg: 6 });
  });
  b.with({ color: SPEAR_IRON, pattern: PATTERN.metal, ink: 'spear-head' }, () => {
    // Its socket and long point.
    tube(b, [[0, 0, neck], [0, 0, neck + (long - neck) * 0.45], [0, 0, long]], [r * 1.1, r * 0.75, r * 0.08], { seg: 6 });
    // Two barbs swept back from the point.
    for (const side of [1, -1]) {
      const at = neck + (long - neck) * 0.55;
      tube(b, [[0, 0, at + r * 2], [side * r * 2.4, 0, at - r * 1.5], [side * r * 3.2, 0, at - r * 3.4]], [r * 0.6, r * 0.45, r * 0.08], { seg: 4 });
    }
  });
}

/** The thrown spear: a harpoon 1 long, its butt at the origin, its point toward +Z. */
export function spearMesh(): MeshData {
  return cached('kraken-spear', () => {
    const b = new MeshBuilder({ ink: 'kraken-spear' });
    harpoon(b, 1, 0.022);
    return b.build();
  });
}

