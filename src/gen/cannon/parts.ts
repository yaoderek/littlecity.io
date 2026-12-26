// Her town's guns in their parts (Fighting 40): what stands still, what turns, and the barrel that rises. The baked gun is
// the three at rest (./cannon.gen.ts); aiming, firing and the hoisting of a new one draw them apart
// (src/life/cannon/guns.ts, src/life/lights/fighting/town-guns).
//
//   cannon       the field gun on its red carriage (./draw.ts); its balls stay where they lie
//   longgun      a long bronze gun on a red carriage, up on an eight-sided stone stand
//   greatgun     a heavy banded one on an iron carriage that turns on its own iron ring; a little powder house beside it
//   mortar       squat, fat and iron, cocked high on a timber bed in a round pit of sandbags
//   greatmortar  bigger, in bronze, its pit of cut stone, a small crane over it for the shells
//
// All in the gun's own frame: the cell's floor centre, +Z the way it points, real size. All stay in their own cell but
// the long barrels, whose muzzles reach out over the next one.

import { compose, rotationX, rotationY, rotationZ, scaling, translation } from '@/core/mat4';
import type { GunPiece } from '@/core/guns';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { CANNON } from '@/style/cannon';
import { PALETTE, RAMPS } from '@/style/palette';
import { barrelSpan, carriageColor, drawBarrel, drawCannon, trunnionAt } from './draw';

export interface GunLook {
  seed?: number;
  color?: number;
  wobble?: number;
}
export interface GunParts {
  /** What never moves. */
  base(b: MeshBuilder, look: GunLook): void;
  /** What turns to the foe, and jumps back at a shot. */
  carriage(b: MeshBuilder, look: GunLook): void;
  /** The barrel, along +Z, its pivot at the origin. */
  barrel(b: MeshBuilder): void;
  /** The pivot in the gun's frame; the muzzle's distance ahead of it; its rise at rest (radians). */
  pivot: readonly [number, number, number];
  ahead: number;
  rise: number;
  /** How far it jumps back (columns), against the Cannon's. */
  kick: number;
  /** The top of it, over the floor (world units). */
  top: number;
}

const IRON = PALETTE.metal, BAND = '#6a6875', SAND = '#dcc79a', SAND_DARK = '#c9b081', DEEP = '#c08b3a';
const HALF = Math.PI / 2;
type Ring = [number, number];

/** A barrel turned on the lathe along +Z: `l` long, `r` at the breech, its pivot `behind` from the breech's end. */
function tube(b: MeshBuilder, o: { l: number; r: number; behind: number; color: string; bands: readonly [at: number, wide: number, r: number][]; band: string; muzzle: number; mouth: number; trunnion: number }): void {
  const { l, r, behind } = o;
  const body: Ring[] = [[0, 0], [r * 0.34, 0.014], [r * 0.36, 0.05], [r * 0.26, 0.066], [r * 0.8, 0.09], [r * 1.05, 0.13], [r * 1.05, 0.17], [r, 0.18], [r * 0.95, l * 0.42], [r * 0.84, l * 0.44], [r * o.muzzle * 0.82, l - 0.11], [r * o.muzzle, l - 0.045], [r * o.muzzle, l], [r * o.mouth, l]];
  b.with({ color: o.color, pattern: PATTERN.metal, ink: 'barrel' }, () => {
    b.at(compose(translation(0, 0, -behind), rotationX(HALF)), () => b.lathe(body, { segments: 14 }));
  });
  b.with({ color: o.band, pattern: PATTERN.metal, ink: 'bands' }, () => {
    for (const [at, wide, k] of o.bands) b.at(compose(translation(0, 0, -behind + at), rotationX(HALF)), () => b.lathe([[r * k * 0.8, 0], [r * k, 0], [r * k, wide], [r * k * 0.8, wide]], { segments: 14 }));
    b.at(compose(translation(-o.trunnion, 0, 0), rotationZ(-HALF)), () => b.lathe([[r * 0.34, 0], [r * 0.34, o.trunnion * 2]], { segments: 8, capBottom: true, capTop: true }));
  });
  b.with({ color: PALETTE.ink, pattern: PATTERN.none, ink: 'mouth' }, () => {
    b.at(compose(translation(0, 0, l - behind - 0.004), rotationX(HALF)), () => b.lathe([[r * o.mouth, 0], [0, 0]], { segments: 12 }));
  });
}

/** A little pyramid of balls. */
function pile(b: MeshBuilder, x: number, y: number, z: number, r: number, ink = 'balls'): void {
  b.with({ color: IRON, pattern: PATTERN.metal, ink }, () => {
    for (const [dx, dy, dz] of [[-1, 1, -0.6], [1, 1, -0.6], [0, 1, 1.1], [0, 2.55, -0.05]] as const) smoothBall(b, x + dx * r, y + dy * r, z + dz * r, r, r, r, 8, 4);
  });
}

/** Two stepped cheeks either side, from the floor of the carriage `y` up to the trunnions at `top`. */
function cheeks(b: MeshBuilder, o: { x: number; wide: number; y: number; top: number; back: number; front: number; color: Parameters<MeshBuilder['setColor']>[0]; pattern: number }): void {
  const h = o.top - o.y, len = o.front - o.back;
  for (const side of [-1, 1])
    b.with({ color: o.color, pattern: o.pattern, ink: side < 0 ? 'cheek-l' : 'cheek-r' }, () => {
      const x0 = side * o.x - o.wide / 2, x1 = side * o.x + o.wide / 2;
      b.box([x0, o.y, o.back], [x1, o.y + h * 0.45, o.front], { skip: ['bottom'] });
      b.box([x0, o.y + h * 0.45, o.back + len * 0.3], [x1, o.y + h * 0.75, o.front], { skip: ['bottom'] });
      b.box([x0, o.y + h * 0.75, o.back + len * 0.56], [x1, o.top, o.front], { skip: ['bottom'] });
    });
}

/** Four small solid wheels, as a ship's gun has. */
function trucks(b: MeshBuilder, x: number, y: number, z: readonly number[], r: number, color: string): void {
  for (const side of [-1, 1])
    for (const [i, at] of z.entries())
      b.with({ color, pattern: PATTERN.none, ink: `truck${side}${i}` }, () => b.at(compose(translation(side * x, y + r, at), rotationZ((-side * HALF))), () => b.lathe([[r, 0], [r, 0.045], [r * 0.3, 0.052], [r * 0.3, 0.07]], { segments: 10, capBottom: true, capTop: true })));
}

const LONG_Y = 0.26;
const longgun: GunParts = {
  base(b, look) {
    // The stand: a course of dressed stone, eight-sided, a lip round its top.
    b.at(rotationY(Math.PI / 8), () => {
      b.with({ color: RAMPS.stone[1]!, pattern: PATTERN.stone, ink: 'stand' }, () => b.lathe([[0.46, 0], [0.43, LONG_Y - 0.06]], { segments: 8, smooth: false }));
      b.with({ color: PALETTE.stone, pattern: PATTERN.none, ink: 'lip' }, () => b.lathe([[0.43, LONG_Y - 0.06], [0.47, LONG_Y - 0.055], [0.47, LONG_Y], [0, LONG_Y]], { segments: 8, smooth: false }));
    });
    pile(b, 0.31, LONG_Y, -0.2, 0.042);
    void look;
  },
  carriage(b, look) {
    const red = carriageColor(look.color);
    cheeks(b, { x: 0.125, wide: 0.05, y: LONG_Y + 0.05, top: LONG_Y + 0.27, back: -0.3, front: 0.13, color: red, pattern: PATTERN.planks });
    b.with({ color: red, pattern: PATTERN.planks, ink: 'bed' }, () => b.box([-0.11, LONG_Y + 0.06, -0.28], [0.11, LONG_Y + 0.11, 0.1]));
    // The wedge under the breech.
    b.with({ color: PALETTE.wood, pattern: PATTERN.planks, ink: 'wedge' }, () => b.box([-0.045, LONG_Y + 0.11, -0.3], [0.045, LONG_Y + 0.17, -0.12], { skip: ['bottom'] }));
    trucks(b, 0.145, LONG_Y, [-0.22, 0.06], 0.062, PALETTE.wood);
  },
  barrel(b) {
    tube(b, { l: 1.12, r: 0.088, behind: 0.42, color: CANNON.bronze, bands: [[0.2, 0.035, 1.16], [0.45, 0.035, 1.1], [0.8, 0.03, 0.92]], band: DEEP, muzzle: 0.92, mouth: 0.52, trunnion: 0.15 });
  },
  pivot: [0, LONG_Y + 0.27, 0.05], ahead: 0.7, rise: 0.15, kick: 0.9, top: 0.72,
};

const RING_Y = 0.12;
const greatgun: GunParts = {
  base(b) {
    // A round step of stone with an iron rail let into it.
    b.with({ color: RAMPS.stone[1]!, pattern: PATTERN.stone, ink: 'stand' }, () => b.lathe([[0.49, 0], [0.48, RING_Y - 0.04]], { segments: 20 }));
    b.with({ color: PALETTE.stone, pattern: PATTERN.none, ink: 'lip' }, () => b.lathe([[0.48, RING_Y - 0.04], [0, RING_Y - 0.04]], { segments: 20 }));
    b.with({ color: BAND, pattern: PATTERN.metal, ink: 'rail' }, () => b.lathe([[0.45, RING_Y - 0.04], [0.45, RING_Y - 0.015], [0.4, RING_Y - 0.015]], { segments: 20 }));
    // The powder house: a stone hut no higher than a man, a red roof, a plank door.
    b.at(compose(translation(-0.33, 0, -0.33), rotationY(Math.PI / 4)), () => {
      b.with({ color: RAMPS.stone[0]!, pattern: PATTERN.stone, ink: 'hut' }, () => b.box([-0.115, 0, -0.1], [0.115, 0.29, 0.1], { skip: ['bottom'] }));
      b.with({ color: RAMPS.roof[0]!, pattern: PATTERN.shingles, ink: 'hut-roof' }, () => b.at(compose(translation(0, 0.28, 0), rotationY(Math.PI / 4)), () => b.lathe([[0.2, 0], [0, 0.17]], { segments: 4, smooth: false, capBottom: true })));
      b.with({ color: PALETTE.trunk, pattern: PATTERN.planks, ink: 'hut-door' }, () => b.box([-0.05, 0.0, 0.1], [0.05, 0.19, 0.108]));
      b.with({ color: PALETTE.yellow, pattern: PATTERN.none, ink: 'hut-mark' }, () => b.box([-0.018, 0.21, 0.1], [0.018, 0.246, 0.108]));
    });
    pile(b, 0.38, 0, -0.38, 0.055);
  },
  carriage(b, look) {
    // The iron table it turns on, and heavy iron cheeks edged in its paint.
    b.with({ color: IRON, pattern: PATTERN.metal, ink: 'table' }, () => b.lathe([[0.42, RING_Y - 0.02], [0.42, RING_Y + 0.03], [0, RING_Y + 0.03]], { segments: 20 }));
    b.with({ color: BAND, pattern: PATTERN.metal, ink: 'table-ring' }, () => b.lathe([[0.36, RING_Y + 0.031], [0.33, RING_Y + 0.036]], { segments: 20 }));
    const y = RING_Y + 0.03, top = RING_Y + 0.36;
    cheeks(b, { x: 0.185, wide: 0.07, y, top, back: -0.34, front: 0.16, color: BAND, pattern: PATTERN.metal });
    const red = carriageColor(look.color);
    for (const side of [-1, 1]) b.with({ color: red, pattern: PATTERN.none, ink: `trim${side}` }, () => b.box([side * 0.185 - 0.042, y + 0.02, -0.3], [side * 0.185 + 0.042, y + 0.09, 0.168]));
    b.with({ color: red, pattern: PATTERN.planks, ink: 'bed' }, () => b.box([-0.15, y, -0.3], [0.15, y + 0.07, 0.12], { skip: ['bottom'] }));
    // The wheel that raises it.
    b.with({ color: CANNON.bronze, pattern: PATTERN.metal, ink: 'hand-wheel' }, () => b.at(compose(translation(0.232, y + 0.17, -0.1), rotationZ(-HALF)), () => b.lathe([[0.07, 0], [0.07, 0.018], [0.045, 0.018]], { segments: 12, capBottom: true, capTop: true })));
  },
  barrel(b) {
    tube(b, { l: 1.18, r: 0.15, behind: 0.46, color: CANNON.bronze, bands: [[0.17, 0.07, 1.12], [0.4, 0.05, 1.1], [0.62, 0.05, 0.96], [1.0, 0.045, 0.86]], band: BAND, muzzle: 0.9, mouth: 0.6, trunnion: 0.23 });
    // Two lifting rings on its back, over its balance.
    b.with({ color: DEEP, pattern: PATTERN.metal, ink: 'dolphins' }, () => {
      for (const z of [-0.08, 0.1]) b.at(compose(translation(0, 0.13, z), rotationZ(0)), () => b.box([-0.014, 0, -0.045], [0.014, 0.05, 0.045]));
    });
  },
  pivot: [0, RING_Y + 0.38, 0.06], ahead: 0.72, rise: 0.17, kick: 0.8, top: 0.78,
};

/** The pit: two courses of sandbags in a ring, open at the back. */
function sandbags(b: MeshBuilder): void {
  const n = 13, open = 2;
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < n; i++) {
      // (Angle 0 is the back.)
      const at = i + (row ? 0.5 : 0), off = Math.min(at, n - at);
      if (off < open / 2 + 0.1) continue;
      const a = (at / n) * Math.PI * 2, r = 0.4 - row * 0.012;
      b.with({ color: (i + row) % 3 === 0 ? SAND_DARK : SAND, pattern: PATTERN.none, ink: `bag${(i + row * 2) % 4}` }, () =>
        b.at(compose(translation(-Math.sin(a) * r, 0.065 + row * 0.1, -Math.cos(a) * r), rotationY(a)), () => smoothBall(b, 0, 0, 0, 0.112, 0.062, 0.075, 8, 4)));
    }
}
const mortar: GunParts = {
  base(b) {
    b.with({ color: PALETTE.dirt, pattern: PATTERN.dirt, ink: 'pit' }, () => b.lathe([[0.4, 0], [0.38, 0.012], [0, 0.014]], { segments: 18 }));
    sandbags(b);
    pile(b, 0.2, 0.01, -0.33, 0.062);
  },
  carriage(b) {
    // A bed of heavy timbers, strapped with iron.
    b.with({ color: RAMPS.wood[3]!, pattern: PATTERN.planks, ink: 'bed' }, () => b.box([-0.18, 0.015, -0.24], [0.18, 0.115, 0.22], { skip: ['bottom'] }));
    b.with({ color: IRON, pattern: PATTERN.metal, ink: 'straps' }, () => {
      for (const z of [-0.18, 0.14]) b.box([-0.186, 0.012, z], [0.186, 0.122, z + 0.04], { skip: ['bottom'] });
    });
    cheeks(b, { x: 0.165, wide: 0.05, y: 0.115, top: 0.25, back: -0.17, front: 0.1, color: RAMPS.wood[3]!, pattern: PATTERN.planks });
  },
  barrel(b) {
    pot(b, 0.44, 0.145, BAND, CANNON.bronze, 0.19);
  },
  pivot: [0, 0.25, -0.03], ahead: 0.35, rise: 0.98, kick: 0.25, top: 0.6,
};
/** A mortar's barrel: a round breech, short and wide, a thick lip. */
function pot(b: MeshBuilder, l: number, r: number, color: string, band: string, trunnion: number): void {
  const behind = l * 0.2;
  b.with({ color, pattern: PATTERN.metal, ink: 'barrel' }, () => {
    b.at(compose(translation(0, 0, -behind), rotationX(HALF)), () => b.lathe([[0, 0], [r * 0.5, 0.015], [r * 0.86, 0.06], [r * 0.98, 0.12], [r * 0.98, l * 0.55], [r, l - 0.1]], { segments: 16 }));
  });
  b.with({ color: band, pattern: PATTERN.metal, ink: 'bands' }, () => {
    b.at(compose(translation(0, 0, -behind), rotationX(HALF)), () => {
      b.lathe([[r * 0.95, l * 0.4], [r * 1.1, l * 0.4], [r * 1.1, l * 0.4 + 0.045], [r * 0.95, l * 0.4 + 0.045]], { segments: 16 });
      b.lathe([[r, l - 0.1], [r * 1.18, l - 0.085], [r * 1.18, l], [r * 0.78, l]], { segments: 16 });
    });
    b.at(compose(translation(-trunnion, 0, 0), rotationZ(-HALF)), () => b.lathe([[0.045, 0], [0.045, trunnion * 2]], { segments: 8, capBottom: true, capTop: true }));
  });
  b.with({ color: PALETTE.ink, pattern: PATTERN.none, ink: 'mouth' }, () => {
    b.at(compose(translation(0, 0, l - behind - 0.004), rotationX(HALF)), () => b.lathe([[r * 0.8, 0], [0, 0]], { segments: 14 }));
  });
}
const greatmortar: GunParts = {
  base(b) {
    b.with({ color: PALETTE.stoneShade, pattern: PATTERN.paving, ink: 'pit' }, () => b.lathe([[0.42, 0.014], [0, 0.016]], { segments: 16 }));
    // A ring of cut stone, eight merlons on it, open at the back.
    const stones = 12;
    for (let i = 1; i < stones; i++) {
      const a = (i / stones) * Math.PI * 2, high = i % 2 === 0 ? 0.3 : 0.2;
      b.with({ color: i % 2 ? RAMPS.stone[1]! : RAMPS.stone[0]!, pattern: PATTERN.stone, ink: `stone${i % 3}` }, () => b.at(compose(translation(-Math.sin(a) * 0.425, 0, -Math.cos(a) * 0.425), rotationY(a)), () => b.box([-0.112, 0, -0.055], [0.112, high, 0.055], { skip: ['bottom'] })));
    }
    // The crane: a post in the ring, an arm, a shell hanging from it.
    b.at(translation(-0.37, 0, -0.25), () => {
      b.with({ color: RAMPS.wood[3]!, pattern: PATTERN.planks, ink: 'post' }, () => b.box([-0.026, 0, -0.026], [0.026, 0.86, 0.026], { skip: ['bottom'] }));
      b.with({ color: RAMPS.wood[3]!, pattern: PATTERN.planks, ink: 'arm' }, () => {
        b.at(compose(translation(0, 0.82, 0), rotationY(0.5)), () => b.box([-0.03, -0.022, -0.022], [0.33, 0.022, 0.022]));
        b.at(compose(translation(0, 0.62, 0), rotationY(0.5), rotationZ(0.75)), () => b.box([0, -0.016, -0.016], [0.24, 0.016, 0.016]));
      });
      const x = Math.cos(0.5) * 0.3, z = -Math.sin(0.5) * 0.3;
      b.with({ color: PALETTE.ink, pattern: PATTERN.none, ink: 'rope' }, () => b.box([x - 0.008, 0.56, z - 0.008], [x + 0.008, 0.8, z + 0.008]));
      b.with({ color: IRON, pattern: PATTERN.metal, ink: 'hung' }, () => smoothBall(b, x, 0.5, z, 0.075, 0.075, 0.075, 10, 5));
    });
  },
  carriage(b, look) {
    b.with({ color: IRON, pattern: PATTERN.metal, ink: 'table' }, () => b.lathe([[0.34, 0.016], [0.34, 0.07], [0, 0.07]], { segments: 18 }));
    cheeks(b, { x: 0.215, wide: 0.06, y: 0.07, top: 0.3, back: -0.22, front: 0.12, color: BAND, pattern: PATTERN.metal });
    b.with({ color: carriageColor(look.color), pattern: PATTERN.planks, ink: 'bed' }, () => b.box([-0.185, 0.07, -0.2], [0.185, 0.13, 0.1], { skip: ['bottom'] }));
  },
  barrel(b) {
    pot(b, 0.56, 0.18, CANNON.bronze, BAND, 0.24);
  },
  pivot: [0, 0.3, -0.05], ahead: 0.448, rise: 1.0, kick: 0.2, top: 0.86,
};

const cannon: GunParts = {
  base(b, look) {
    drawPile(b);
    void look;
  },
  carriage: (b, look) => drawCannon(b, { seed: look.seed ?? 0, color: look.color ?? 0, wobble: look.wobble ?? 0.5, noBarrel: true, noBalls: true }),
  barrel: (b) => b.at(scaling(CANNON.scale), () => drawBarrel(b)),
  get pivot(): readonly [number, number, number] {
    const [x, y, z] = trunnionAt();
    return [x * CANNON.scale, y * CANNON.scale, z * CANNON.scale];
  },
  get ahead() {
    return barrelSpan().ahead * CANNON.scale;
  },
  get rise() {
    return CANNON.elevation;
  },
  kick: 1, top: 0.5,
};
function drawPile(b: MeshBuilder): void {
  const k = CANNON.scale;
  pile(b, 0.26 * k, 0, -0.19 * k, CANNON.ball * k);
}

export const GUN_PARTS: Readonly<Record<GunPiece, GunParts>> = { cannon, longgun, greatgun, mortar, greatmortar };

/** The whole gun at rest. */
export function drawGun(b: MeshBuilder, kind: GunPiece, look: GunLook): void {
  if (kind === 'cannon') return drawCannon(b, { seed: look.seed ?? 0, ...(look.color === undefined ? {} : { color: look.color }), ...(look.wobble === undefined ? {} : { wobble: look.wobble }) });
  const p = GUN_PARTS[kind];
  p.base(b, look);
  p.carriage(b, look);
  b.at(compose(translation(...p.pivot), rotationX(-p.rise)), () => p.barrel(b));
}

/** The muzzle's frame in the gun's own: +Z out of the bore. */
export function gunMuzzle(kind: GunPiece, rise = GUN_PARTS[kind].rise): ReturnType<typeof compose> {
  const { pivot: [x, y, z], ahead } = GUN_PARTS[kind];
  return compose(translation(x, y + Math.sin(rise) * ahead, z + Math.cos(rise) * ahead), rotationX(-rise));
}
