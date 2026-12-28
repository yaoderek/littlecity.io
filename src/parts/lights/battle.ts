// The fights' own drawings (CONTRACTS Stage 5a; design 11.4). Owner: Battle. Purpose-made for this, in the
// game's hand: soft inked shapes in the palette, nothing borrowed from a photo, nothing glowing harsh.
//
//   powder smoke   a cream, lumpy roll of cloud (several looks): rolled out from a ship's side, rising, thinning
//   splash         a column of white water with a crown of drops, lying on the water at its foot
//   timber         a split plank end, in the hull's wood: thrown off a hit, tumbling
//   flame          a small flame of three tongues, warm (self-lit), for a ship afire
//   white flag     a white cloth on a short staff: a ship that has struck her colours
//   banner         the player's banner on its pole: the squads' standard ashore
//   stakes, gate   the stand-in fort's palisade (pointed stakes) and its gate's two leaves (until the Nations
//                  owner's fort is on the trunk)
//   reload         a small ring of the gun's reload is the job's DOM; here only things in the world

import { compose, rotationY, scaling, translation, type Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { DAMAGE_COLORS } from '@/style/damage';
import { PALETTE } from '@/style/palette';
import { cached } from './art';

/** Powder smoke's cream. */
export const SMOKE_CREAM = '#efe7d8';

/**
 * (Look 09) One cloud, not a heap of balls each with its own line: all of it one ink, and its lumps lit mostly as the whole
 * roll is (its middle at height `mid`), so its light and shade lie in one sweep and only a breath of each lump is left in it.
 */
function oneCloud(m: MeshData, mid: number, tall: number): MeshData {
  const normal = m.normal.slice();
  for (let i = 0; i < normal.length; i += 3) {
    const q = [m.position[i]!, (m.position[i + 1]! - mid) * tall, m.position[i + 2]!], far = Math.hypot(...q) || 1;
    const n = q.map((v, k) => (v / far) * 0.8 + normal[i + k]! * 0.2), long = Math.hypot(...n) || 1;
    n.forEach((v, k) => (normal[i + k] = v / long));
  }
  return { ...m, normal };
}

/** A roll of powder smoke, about 1 across, its foot at the origin: lumps of cloud in one of four looks. */
export function powderSmokeMesh(look: number): MeshData {
  return cached(`battle-smoke:${look % 4}`, () => {
    const b = new MeshBuilder({ ink: `battle-smoke-${look % 4}` });
    b.setPattern(airborne(PATTERN.none));
    // Seeded by look: three to five lumps, the biggest in the middle, the shaded ones below.
    const lumps: [number, number, number, number][] = [
      [0, 0.38, 0, 0.36],
      [-0.28, 0.26, 0.06, 0.25],
      [0.3, 0.24, -0.04, 0.27],
      [0.08, 0.62, -0.05, 0.22],
      [-0.1, 0.2, -0.22, 0.2],
    ];
    const n = 3 + (look % 3);
    lumps.slice(0, n).forEach(([x, y, z, r], i) => {
      const k = ((look * 7 + i * 3) % 5) / 10;
      b.setInk('smoke').setColor(SMOKE_CREAM);
      smoothBall(b, x * (1 + k * 0.2), y, z, r * (1 + k * 0.15), r * (0.85 + k * 0.1), r, 10, 6);
    });
    return oneCloud(b.build(), 0.3, 1.2);
  });
}

/** A splash: a column of water 1 tall with a crown of drops; its foot at the water. */
export function splashMesh(): MeshData {
  return cached('battle-splash', () => {
    const b = new MeshBuilder({ ink: 'battle-splash' });
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.foam)).setInk('column');
    b.lathe([[0.26, 0], [0.16, 0.25], [0.1, 0.7], [0.16, 0.9], [0, 1]], { segments: 12 });
    b.setInk('crown');
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      b.at(compose(rotationY(a), translation(0.2, 0.82, 0), scaling(0.07, 0.15, 0.07)), () => b.lathe([[0.6, 0], [0.9, 0.5], [0, 1]], { segments: 6 }));
    }
    b.setInk('skirt').setColor('#dff0f4');
    b.lathe([[0.42, 0], [0.3, 0.08], [0.2, 0.05]], { segments: 14 });
    return b.build();
  });
}

/** A piece of split timber, about 0.3 long: a plank end with a splintered end. Middle at the origin, along +X. */
export function timberMesh(look: number): MeshData {
  return cached(`battle-timber:${look % 3}`, () => {
    const b = new MeshBuilder({ ink: `battle-timber-${look % 3}` });
    const wood = ['#b98656', '#a97a50', '#8a5f3c'][look % 3]!;
    b.setColor(wood).setPattern(PATTERN.planks).setInk('plank');
    b.box([-0.14, -0.018, -0.045], [0.1, 0.018, 0.045]);
    // The splintered end: three points.
    b.setInk('split');
    const tips: Vec3[] = [[0.18, 0, -0.03], [0.16, 0, 0.0], [0.2, 0, 0.03]];
    tips.forEach((p, i) => {
      const z0 = -0.045 + i * 0.03;
      b.tri([0.1, 0.018, z0], [0.1, 0.018, z0 + 0.03], p);
      b.tri([0.1, -0.018, z0 + 0.03], [0.1, -0.018, z0], p);
    });
    return b.build();
  });
}

/** A small flame of three tongues, about 0.5 tall, self-lit and warm: on a ship afire. */
export function flameMesh(): MeshData {
  return cached('battle-flame', () => {
    const b = new MeshBuilder({ ink: 'battle-flame' });
    b.setPattern(airborne(PATTERN.glow));
    const tongues: [number, number, number, string][] = [
      [0, 0, 0.5, DAMAGE_COLORS.flameMid],
      [-0.1, 0.04, 0.34, DAMAGE_COLORS.flameTip],
      [0.11, -0.03, 0.38, DAMAGE_COLORS.flameTip],
    ];
    tongues.forEach(([x, z, h, c], i) => {
      b.setInk(`tongue${i}`).setColor(c);
      b.at(translation(x, 0, z), () => b.lathe([[0.11, 0], [0.12, h * 0.25], [0.07, h * 0.6], [0, h]], { segments: 8 }));
    });
    b.setInk('heart').setColor(PALETTE.yellow);
    b.lathe([[0.06, 0], [0.06, 0.1], [0, 0.22]], { segments: 6 });
    return b.build();
  });
}

/** A white flag on a short staff, the staff's foot at the origin, the cloth off +X: a ship that has struck. */
export function whiteFlagMesh(): MeshData {
  return cached('battle-white-flag', () => {
    const b = new MeshBuilder({ ink: 'battle-white-flag' });
    b.setColor('#6b4a2b').setPattern(PATTERN.planks).setInk('staff');
    b.box([-0.015, 0, -0.015], [0.015, 0.9, 0.015]);
    b.setColor(PALETTE.white).setPattern(PATTERN.cloth).setInk('cloth');
    // A little wave in the cloth, both faces.
    const pts = (z: number): Vec3[] => [[0.015, 0.88, z], [0.015, 0.56, z], [0.26, 0.6, z + 0.03], [0.26, 0.92, z + 0.03]];
    const f = pts(0.004), r = pts(-0.004);
    b.quad(f[0]!, f[1]!, f[2]!, f[3]!);
    b.quad(r[3]!, r[2]!, r[1]!, r[0]!);
    const g = (z: number): Vec3[] => [[0.26, 0.92, z + 0.03], [0.26, 0.6, z + 0.03], [0.46, 0.63, z], [0.46, 0.9, z]];
    const f2 = g(0.004), r2 = g(-0.004);
    b.quad(f2[0]!, f2[1]!, f2[2]!, f2[3]!);
    b.quad(r2[3]!, r2[2]!, r2[1]!, r2[0]!);
    return b.build();
  });
}

/**
 * The player's banner on its pole (the squads' standard ashore): a pole a person and a half tall, a square
 * flag in the empire's colour with a white chevron, a gilt finial; the pole's foot at the origin, the flag off +X.
 */
export function bannerMesh(colour: string): MeshData {
  return cached(`battle-banner:${colour}`, () => {
    const b = new MeshBuilder({ ink: 'battle-banner' });
    b.setInk('pole').setColor('#6b4a2b').setPattern(PATTERN.planks);
    b.box([-0.012, 0, -0.012], [0.012, 1.1, 0.012]);
    b.setInk('finial').setColor('#e0a92e').setPattern(PATTERN.metal);
    b.box([-0.028, 1.1, -0.028], [0.028, 1.16, 0.028]);
    b.setPattern(PATTERN.cloth);
    for (const z of [-0.004, 0.004]) {
      const face = (pts: Vec3[]): void => void (z > 0 ? b.quad(pts[0]!, pts[1]!, pts[2]!, pts[3]!) : b.quad(pts[3]!, pts[2]!, pts[1]!, pts[0]!));
      b.setInk('flag').setColor(colour);
      face([[0.012, 1.07, z], [0.012, 0.75, z], [0.36, 0.75, z], [0.36, 1.07, z]]);
      const zz = z * 1.8;
      b.setInk('chevron').setColor('#f2ead8');
      face([[0.05, 0.98, zz], [0.05, 0.92, zz], [0.19, 0.84, zz], [0.19, 0.9, zz]]);
      face([[0.19, 0.9, zz], [0.19, 0.84, zz], [0.33, 0.92, zz], [0.33, 0.98, zz]]);
    }
    return b.build();
  });
}

/** One pointed stake of a palisade, about twice a person's height, its foot at the origin (a few looks: height varies). */
export function stakeMesh(look: number): MeshData {
  return cached(`battle-stake:${look % 4}`, () => {
    const b = new MeshBuilder({ ink: `battle-stake-${look % 4}` });
    const h = 0.62 + (look % 4) * 0.04;
    b.setColor(['#9a6f48', '#8a6240', '#a77b52', '#7e5a3b'][look % 4]!).setPattern(PATTERN.bark).setInk('stake');
    b.lathe([[0.06, 0], [0.06, h], [0, h + 0.1]], { segments: 6 });
    return b.build();
  });
}

/** One leaf of the gate, 0.75 wide and as tall as the stakes: planks and two ledges; its hinge at the origin, the leaf along +X. */
export function gateLeafMesh(): MeshData {
  return cached('battle-gate-leaf', () => {
    const b = new MeshBuilder({ ink: 'battle-gate-leaf' });
    b.setColor('#8a6240').setPattern(PATTERN.planks).setInk('planks');
    b.box([0, 0, -0.035], [0.75, 0.66, 0.035]);
    b.setColor('#5e4430').setInk('ledges');
    b.box([0.03, 0.12, 0.035], [0.72, 0.19, 0.06]);
    b.box([0.03, 0.46, 0.035], [0.72, 0.53, 0.06]);
    return b.build();
  });
}

/** A small round "sit down" cloud: the brawl's dust (the base scuffle's is reused; this is the hit's dust on a hull). */
export function dustPuffMesh(): MeshData {
  return cached('battle-dust', () => {
    const b = new MeshBuilder({ ink: 'battle-dust' });
    b.setPattern(airborne(PATTERN.none)).setInk('dust').setColor('#ddcfb8');
    // (Look 09: it was two balls, and a shot at a wall left a row of brown marbles in the air.)
    for (const [x, y, z, r] of [[0, 0.2, 0, 0.17], [0.17, 0.13, 0.05, 0.13], [-0.17, 0.14, -0.03, 0.12], [0.04, 0.12, 0.16, 0.12], [0.07, 0.29, -0.07, 0.1]] as const) smoothBall(b, x, y, z, r, r * 0.85, r, 9, 5);
    return oneCloud(b.build(), 0.15, 1.2);
  });
}

/** Where a ship's guns will throw: a thin ring lying on the water, 1 across, and a short pin in it. */
export function aimMesh(ok: boolean): MeshData {
  return cached(`battle-aim:${ok}`, () => {
    const b = new MeshBuilder({ ink: `battle-aim-${ok}` });
    b.setColor(ok ? PALETTE.foam : '#c9c2b4').setPattern(airborne(PATTERN.none)).setInk('ring');
    b.lathe([[0.5, 0], [0.42, 0]], { segments: 28 });
    b.setInk('pin');
    b.lathe([[0.04, 0], [0.03, 0.16], [0, 0.28]], { segments: 6 });
    return b.build();
  });
}

/** A cog's one gun: a short iron swivel gun in a yoke on a post, the barrel along +Z, the post's foot at the origin. */
export function swivelGunMesh(): MeshData {
  return cached('battle-swivel', () => {
    const b = new MeshBuilder({ ink: 'battle-swivel' });
    b.setColor('#6b4a2b').setPattern(PATTERN.planks).setInk('post');
    b.box([-0.05, 0, -0.05], [0.05, 0.3, 0.05]);
    b.setColor('#4a4c55').setPattern(PATTERN.metal).setInk('yoke');
    b.box([-0.08, 0.28, -0.02], [0.08, 0.33, 0.02]);
    b.setInk('barrel').setColor('#3f4149');
    b.at([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0.36, -0.22, 1], () => b.lathe([[0.075, 0], [0.07, 0.08], [0.055, 0.12], [0.06, 0.5], [0.075, 0.52], [0.04, 0.54], [0, 0.54]], { segments: 10 }));
    return b.build();
  });
}
