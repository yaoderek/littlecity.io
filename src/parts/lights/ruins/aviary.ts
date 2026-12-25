// The Aviary (Home 35): a gold and white birdcage as big as a tower, a blossoming tree in it full of bright birds, swings
// hung from its crown. In ruin: the cage burst open like a flower, its bars splayed and rusted, the tree dead and grey with
// one great nest in it, and young green coming up at its foot.
// Frame and hand: ./kit.ts. Five squares across.

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { tube } from '@/parts/ground/kit';
import { ball, ring, TAU } from '@/parts/monuments/kit';
import { cached } from '../art';
import { block, brokenWall, chance, facing, flowers, headed, ivy, look, moss, on, RUIN_LOOK as R, weeds } from './kit';

const WHITE = '#fffdf6', BLOSSOM = '#f6a9bd', BLOSSOM_LIGHT = '#fbcfd8', BARK = '#8a6248', DEAD = '#9a9084', RUST = '#a5735a', RUST_DARK = '#7d574a', TEAL = '#4aa59b';
const BIRDS = ['#e8553f', '#3f86cf', '#f4b93a', '#4db07a', '#a95fb5'];
/** The terrace, the cage's foot, where its dome springs, its crown; its radius. */
const T = 0.34, FOOT = 0.82, SPRING = 3.0, R0 = 2.02, BARS = 24;

/** The cage's outline from its foot to its crown, u 0 to 1 over the dome: an onion, drawn in to a point. */
const dome = (u: number): [number, number] => {
  const p = u * Math.PI * 0.5;
  return [R0 * (Math.cos(p) ** 0.8 * (1 + 0.1 * Math.sin(Math.PI * Math.min(1, u * 1.6)))) + 0.1 * u ** 3, SPRING + 1.95 * Math.sin(p) ** 1.15 + 0.35 * u ** 5];
};

function base(b: MeshBuilder, old: boolean): void {
  look(b, old ? R.oldShade : R.shade, PATTERN.stone, 'foot', () => b.lathe([[2.46, -1.2], [2.46, T - 0.08]], { segments: 40 }));
  look(b, old ? R.old : R.trim, PATTERN.none, 'rim', () => b.lathe([[2.46, T - 0.08], [2.54, T - 0.07], [2.54, T], [2.2, T]], { segments: 40 }));
  look(b, old ? '#a9b37e' : '#a6d27c', PATTERN.grass, 'green', () => b.lathe([[2.2, T], [0, T + 0.02]], { segments: 40 }));
  look(b, old ? R.old : R.trim, PATTERN.none, 'steps', () => {
    b.box([-0.62, -0.4, 2.3], [0.62, T - 0.1, 2.66], { skip: ['bottom', 'n'] });
    b.box([-0.46, T, 1.85], [0.46, T + 0.015, 2.5], { skip: ['bottom'] });
  });
}

/** A bird about a hand high, looking along +Z, its tail behind. */
function bird(b: MeshBuilder, x: number, y: number, z: number, turn: number, s: number, i: number): void {
  const c = BIRDS[i % BIRDS.length]!;
  b.at(compose(translation(x, y, z), rotationY(turn)), () => {
    look(b, c, PATTERN.none, `bird${i % 5}`, () => {
      ball(b, 0, s * 0.62, 0, s * 0.42, s * 0.46, 8);
      ball(b, 0, s * 1.12, s * 0.2, s * 0.28, s * 0.28, 8);
      b.at(compose(translation(0, s * 0.45, -s * 0.3), rotationX(-0.45)), () => b.box([-s * 0.13, -s * 0.05, -s * 1.15], [s * 0.13, s * 0.05, 0]));
    });
    look(b, BIRDS[(i + 2) % 5]!, PATTERN.none, `wing${i % 5}`, () => {
      for (const e of [-1, 1]) ball(b, e * s * 0.36, s * 0.66, -s * 0.12, s * 0.14, s * 0.34, 6);
    });
    look(b, '#ffcf55', PATTERN.none, 'beak', () => b.box([-s * 0.07, s * 1.04, s * 0.42], [s * 0.07, s * 1.16, s * 0.66]));
  });
}

const LIMBS: readonly (readonly Vec3[])[] = [
  [[0, 2.0, 0], [0.55, 2.55, 0.25], [1.0, 3.1, 0.35]],
  [[0.02, 1.7, 0], [-0.6, 2.2, 0.35], [-1.05, 2.55, 0.55]],
  [[0, 2.2, 0], [-0.4, 2.95, -0.35], [-0.6, 3.6, -0.5]],
  [[0, 2.3, 0], [0.3, 3.1, -0.35], [0.4, 3.9, -0.3]],
  [[0.05, 1.55, 0], [0.55, 1.9, -0.5], [1.05, 2.3, -0.8]],
  [[0, 1.9, 0], [0.05, 2.4, 0.55], [-0.05, 2.85, 0.95]],
];
function tree(b: MeshBuilder, bark: string, ink: string): void {
  look(b, bark, PATTERN.bark, ink, () => {
    tube(b, [[0.1, T - 0.05, 0.05], [0, 0.9, 0], [0.06, 1.6, 0], [0, 2.35, 0]], [0.3, 0.2, 0.17, 0.12], { seg: 9 });
    for (let i = 0; i < 5; i++) {
      const [x, , z] = on((i / 5) * TAU + 0.3, 0.5, 0);
      tube(b, [[x * 0.25, T + 0.35, z * 0.25], [x * 0.6, T + 0.1, z * 0.6], [x, T - 0.05, z]], [0.1, 0.075, 0.03], { seg: 6 });
    }
    for (const l of LIMBS) tube(b, l, [0.11, 0.075, 0.035], { seg: 7 });
  });
}

/** The birds that are let out: seven on the wing in a ring about the cage, going round it. */
export function aviaryFlock(): MeshData {
  return cached('ruin-aviary-flock', () => {
    const b = new MeshBuilder({ ink: 'aviary-flock' });
    for (let i = 0; i < 7; i++) {
      const t = (i / 7) * TAU + 0.5 * chance(i, 3), s = 0.24, c = BIRDS[i % 5]!, up = i % 2 ? 0.55 : -0.1;
      b.at(compose(rotationY(t), translation(0, 1.1 * chance(i, 5), 2.55 + 0.35 * chance(i, 4)), rotationY(Math.PI / 2), rotationZ(-0.25)), () => {
        look(b, c, PATTERN.none, `fly${i % 5}`, () => {
          ball(b, 0, 0, 0, s * 0.36, s * 0.36, 8);
          ball(b, 0, s * 0.2, s * 0.46, s * 0.26, s * 0.26, 8);
          b.box([-s * 0.13, -s * 0.05, -s * 1.3], [s * 0.13, s * 0.05, -s * 0.2]);
        });
        look(b, BIRDS[(i + 2) % 5]!, PATTERN.none, `flywing${i % 5}`, () => {
          for (const e of [-1, 1]) {
            const w: Vec3[] = [[e * s * 0.2, s * 0.1, s * 0.3], [e * s * 1.35, s * (0.1 + up), s * 0.05], [e * s * 1.1, s * (0.05 + up * 0.7), -s * 0.35], [e * s * 0.2, s * 0.05, -s * 0.3]];
            b.polygon(w);
            b.polygon([...w].reverse());
          }
        });
        look(b, '#ffcf55', PATTERN.none, 'beak', () => b.box([-s * 0.06, s * 0.12, s * 0.66], [s * 0.06, s * 0.24, s * 0.9]));
      });
    }
    return b.build();
  });
}

export function aviaryWhole(): MeshData {
  return cached('ruin-aviary', () => {
    const b = new MeshBuilder({ ink: 'aviary' });
    base(b, false);
    look(b, R.shade, PATTERN.stone, 'curb', () => b.lathe([[R0 + 0.1, T], [R0 + 0.1, FOOT - 0.08]], { segments: 40 }));
    look(b, R.trim, PATTERN.none, 'curb-top', () => b.lathe([[R0 + 0.1, FOOT - 0.1], [R0 + 0.17, FOOT - 0.08], [R0 + 0.17, FOOT], [R0 - 0.14, FOOT], [R0 - 0.14, T]], { segments: 40 }));
    look(b, TEAL, PATTERN.none, 'tiles', () => {
      for (let i = 2; i < 23; i++) facing(b, ((i + 0.5) / 25) * TAU, R0 + 0.1, T + 0.2, () => b.at(rotationZ(Math.PI / 4), () => b.box([-0.085, -0.085, -0.01], [0.085, 0.085, 0.012], { skip: ['n'] })));
    });
    // The tree, its blossom, the birds in it.
    tree(b, BARK, 'tree');
    const puffs: readonly (readonly [number, number, number, number])[] = [[0, 3.05, 0, 0.62], [0.95, 3.2, 0.35, 0.5], [-1.0, 2.75, 0.5, 0.48], [-0.55, 3.75, -0.45, 0.52], [0.42, 4.0, -0.25, 0.5], [1.0, 2.45, -0.75, 0.46], [-0.05, 3.0, 0.95, 0.42], [-0.9, 3.05, -0.6, 0.4], [0.75, 3.7, 0.3, 0.36]];
    puffs.forEach(([x, y, z, r], i) => look(b, i % 3 === 1 ? BLOSSOM_LIGHT : BLOSSOM, PATTERN.leaves, i % 3 === 1 ? 'blossom-light' : 'blossom', () => b.with({ sway: 0.08 }, () => ball(b, x, y, z, r, r * 0.8, 12))));
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * TAU * 3.1, q = 0.6 + 1.1 * chance(i, 3), [x, , z] = on(t, q, 0);
      look(b, BLOSSOM_LIGHT, PATTERN.none, 'petal', () => b.at(compose(translation(x, T + 0.03, z), rotationY(t)), () => b.polygon([[-0.05, 0, 0.03], [0.05, 0, 0.03], [0.04, 0, -0.04], [-0.04, 0, -0.04]])));
    }
    for (const [i, [x, y, z, t]] of ([[1.25, 2.72, 0.95, 0.6], [-1.2, 2.2, 1.1, -0.3], [0.35, 2.55, 1.35, 0.2], [-0.35, 3.45, 0.75, -0.6], [0.9, 3.6, 0.75, 0.9], [1.5, 2.1, -0.3, 1.5], [-1.55, 2.65, 0.1, -1.3], [0.2, 4.35, 0.1, 0.4]] as const).entries()) bird(b, x, y, z, t, 0.2, i);
    // Lanterns hung under the great hoop: they light at dusk.
    for (let i = 0; i < 6; i++) {
      const [x, , z] = on(((i + 0.5) / 6) * TAU + 0.26, R0 - 0.3, 0);
      look(b, R.gold, PATTERN.none, 'lantern', () => {
        b.boxAt([x, 2.55, z], [0.02, 0.45, 0.02]);
        b.at(translation(x, 2.2, z), () => {
          b.lathe([[0.13, 0.3], [0.05, 0.38], [0, 0.4]], { segments: 8, capBottom: true });
          b.lathe([[0, 0], [0.09, 0.03]], { segments: 8 });
        });
      });
      look(b, '#ffe6a8', PATTERN.glass, 'lantern-light', () => b.at(translation(x, 2.2, z), () => b.lathe([[0.09, 0.03], [0.13, 0.12], [0.12, 0.3]], { segments: 8 })));
    }
    // Two swings and a bath.
    for (const [k, [x, z, y]] of ([[-0.62, 1.25, 1.55], [0.85, 1.15, 1.75]] as const).entries()) {
      look(b, R.gold, PATTERN.none, 'swing', () => {
        for (const e of [-0.17, 0.17]) b.box([x + e - 0.01, y, z - 0.01], [x + e + 0.01, y + 1.0, z + 0.01]);
        b.box([x - 0.21, y - 0.03, z - 0.025], [x + 0.21, y + 0.02, z + 0.025]);
      });
      bird(b, x, y + 0.02, z, 0.3 - k * 0.5, 0.18, k + 2);
    }
    b.at(translation(1.15, T, 0.95), () => {
      look(b, R.trim, PATTERN.none, 'bath', () => b.lathe([[0.18, 0], [0.07, 0.08], [0.07, 0.36], [0.34, 0.5], [0.34, 0.56], [0.28, 0.56]], { segments: 16 }));
      look(b, '#8fd0ee', PATTERN.none, 'bath-water', () => b.lathe([[0.29, 0.54], [0, 0.54]], { segments: 16 }));
    });
    // The cage: white bars, every fourth gold and thicker; gold hoops; the door's round-headed frame.
    for (let i = 0; i < BARS; i++) {
      const t = ((i + 0.5) / BARS) * TAU, main = i % 4 === 1, door = Math.min(t, TAU - t) < 0.24;
      const pts: Vec3[] = [on(t, R0, door ? 2.05 : FOOT), on(t, R0, SPRING - 0.4), ...Array.from({ length: 11 }, (_, k): Vec3 => on(t, ...dome(k / 10)))];
      look(b, main ? R.gold : WHITE, PATTERN.none, main ? 'bar-gold' : 'bar', () => tube(b, pts, main ? 0.042 : 0.024, { seg: main ? 6 : 4 }));
    }
    look(b, R.gold, PATTERN.none, 'hoop', () => {
      ring(b, R0 + 0.03, FOOT, 0.09, 0.06, 40);
      ring(b, R0 + 0.05, SPRING - 0.06, 0.12, 0.1, 40);
      ring(b, R0 + 0.03, 2.05, 0.05, 0.05, 40);
      for (const u of [0.42, 0.72]) {
        const [r, y] = dome(u);
        ring(b, r + 0.03, y, 0.06, 0.06, 36);
      }
      // Scallops hung under the great hoop.
      for (let i = 0; i < BARS; i++) facing(b, (i / BARS) * TAU, R0 + 0.02, SPRING - 0.06, () => {
        const w = (R0 * TAU) / BARS / 2, f = [[-w, 0], [-w * 0.7, -0.13], [0, -0.2], [w * 0.7, -0.13], [w, 0]] as const;
        b.polygon(f.map(([x, y]): Vec3 => [x, y, 0.03]));
        b.polygon(f.map(([x, y]): Vec3 => [x, y, 0.02]).reverse());
      });
    });
    b.at(translation(0, FOOT - 0.48, R0 - 0.03), () => {
      look(b, R.gold, PATTERN.none, 'door-frame', () => {
        const o = headed(1.06, 1.78, 0), n = o.length;
        for (const z of [0.07]) for (let i = 1; i < n; i++) {
          const [x0, y0] = o[i]!, [x1, y1] = o[(i + 1) % n]!, len = Math.hypot(x1 - x0, y1 - y0);
          if (i === n - 1) continue;
          b.at(compose(translation(x0, y0, z), rotationZ(Math.atan2(y1 - y0, x1 - x0))), () => b.box([-0.01, -0.045, -0.05], [len + 0.01, 0.045, 0.05]));
        }
        for (const x of [-0.53, 0.53]) b.box([x - 0.045, 0, 0.02], [x + 0.045, 1.28, 0.12], { skip: ['bottom'] });
      });
      // The door, standing open.
      b.at(compose(translation(0.53, 0, 0.1), rotationY(-0.9)), () => look(b, WHITE, PATTERN.none, 'door', () => {
        for (let k = 0; k < 6; k++) b.box([k * 0.18 - 0.014, 0.06, -0.014], [k * 0.18 + 0.014, 1.25 + 0.45 * Math.sin((k / 5) * Math.PI), 0.014]);
        for (const y of [0.06, 0.62, 1.2]) b.box([0, y, -0.02], [0.92, y + 0.05, 0.02]);
      }));
    });
    const [cr, cy] = dome(1);
    look(b, R.gold, PATTERN.none, 'crown', () => {
      b.lathe([[cr + 0.1, cy - 0.08], [cr + 0.13, cy], [cr + 0.02, cy + 0.1], [0.05, cy + 0.2], [0.03, cy + 0.5]], { segments: 14 });
      ball(b, 0, cy + 0.34, 0, 0.1, 0.1, 10);
      // A gilt bird on the top, its wings up.
      b.at(translation(0, cy + 0.5, 0), () => {
        ball(b, 0, 0.12, 0, 0.1, 0.1, 8);
        ball(b, 0, 0.26, 0.08, 0.065, 0.065, 8);
        b.box([-0.05, 0.05, -0.32], [0.05, 0.09, -0.05]);
        for (const e of [-1, 1]) for (const s of [1, -1]) {
          const w: Vec3[] = [[e * 0.05, 0.12, 0.08], [e * 0.34, 0.42, 0.0], [e * 0.26, 0.2, -0.12], [e * 0.05, 0.1, -0.1]];
          b.polygon(s > 0 ? w : w.reverse());
        }
      });
    });
    return b.build();
  });
}

export function aviaryRuin(): MeshData {
  return cached('ruin-aviary-old', () => {
    const b = new MeshBuilder({ ink: 'aviary-old' });
    base(b, true);
    brokenWall(b, R0 + 0.12, 0.26, T, 30, (i) => (Math.min(i, 29 - i) < 2 ? T : T + 0.5 * (0.3 + 0.9 * chance(i, 5))), 'curb', 0.12);
    // The bars: at the back they stand and close over; to the front they are burst outward, bent and short.
    for (let i = 0; i < BARS; i++) {
      const t = ((i + 0.5) / BARS) * TAU, away = 0.5 + 0.5 * Math.cos(t - 0.35), main = i % 4 === 1, k0 = chance(i, 7);
      if (Math.min(t, TAU - t) < 0.24 || (!main && k0 < 0.14)) continue;
      const u1 = away < 0.35 ? 1 : Math.max(0.05, 0.85 - away * 0.75 + (k0 - 0.5) * 0.25), burst = away < 0.35 ? 0 : (away - 0.3) * (0.7 + 0.8 * k0), n = 8;
      const pts: Vec3[] = [on(t, R0, T + 0.05), on(t, R0 + burst * 0.1, SPRING * 0.62)];
      for (let k = 0; k <= n; k++) {
        const u = (k / n) * u1, [r, y] = dome(u), w = (k / n) ** 1.4;
        pts.push(on(t + burst * 0.16 * w * (i % 2 ? 1 : -1), r + burst * (0.25 + 1.05 * w), y - burst * 1.35 * w * w));
      }
      look(b, main ? RUST_DARK : RUST, PATTERN.none, main ? 'bar-main' : 'bar', () => tube(b, pts, main ? 0.046 : 0.028, { seg: main ? 6 : 4 }));
    }
    look(b, RUST_DARK, PATTERN.none, 'hoop', () => {
      const bent = (r: number, y: number, from: number, to: number, w: number, dip: number): void => void tube(b, Array.from({ length: 19 }, (_, k): Vec3 => {
        const u = k / 18, t = from + (to - from) * u;
        return on(t, r + 0.12 * Math.abs(u - 0.5), y - dip * (2 * u - 1) ** 4);
      }), w, { seg: 5 });
      bent(R0 + 0.03, SPRING - 0.05, 1.7, 5.6, 0.055, 0.45);
      const [r, y] = dome(0.42);
      bent(r + 0.02, y, 2.2, 5.0, 0.036, 0.3);
      ring(b, dome(1)[0] + 0.1, dome(1)[1] - 0.05, 0.12, 0.08, 14);
    });
    // The crown's bird, green with age, down in the grass; the door off its hinge on the steps.
    b.at(compose(translation(1.15, T + 0.1, 1.5), rotationY(0.8), rotationZ(0.9)), () => look(b, '#a39a63', PATTERN.none, 'gilt', () => {
      ball(b, 0, 0.12, 0, 0.14, 0.14, 8);
      ball(b, 0, 0.32, 0.11, 0.09, 0.09, 8);
      b.box([-0.06, 0.05, -0.42], [0.06, 0.1, -0.05]);
      for (const s of [1, -1]) {
        const w: Vec3[] = [[0.06, 0.14, 0.1], [0.46, 0.52, 0.0], [0.34, 0.24, -0.16], [0.06, 0.12, -0.12]];
        b.polygon(s > 0 ? w : w.reverse());
      }
    }));
    b.at(compose(translation(-1.1, T + 0.03, 2.05), rotationY(0.5), rotationX(-Math.PI / 2 + 0.16)), () => look(b, RUST, PATTERN.none, 'door', () => {
      for (let k = 0; k < 6; k++) if (k !== 2) b.box([k * 0.18 - 0.016, 0.02, -0.016], [k * 0.18 + 0.016, 1.15 + 0.4 * Math.sin((k / 5) * Math.PI), 0.016]);
      for (const y of [0.04, 0.6, 1.12]) b.box([0, y, -0.02], [0.92, y + 0.05, 0.022]);
    }));
    // The dead tree, a great nest in its fork with three blue eggs, old nests about.
    tree(b, DEAD, 'dead');
    look(b, DEAD, PATTERN.bark, 'dead', () => {
      for (const [p, q] of [[[1.0, 3.1, 0.35], [1.25, 3.55, 0.2]], [[1.0, 3.1, 0.35], [1.4, 3.2, 0.7]], [[-1.05, 2.55, 0.55], [-1.5, 2.95, 0.6]], [[-0.6, 3.6, -0.5], [-0.35, 4.2, -0.6]], [[-0.6, 3.6, -0.5], [-1.0, 4.0, -0.6]], [[0.4, 3.9, -0.3], [0.75, 4.35, -0.2]], [[0.4, 3.9, -0.3], [0.2, 4.45, -0.15]], [[-0.05, 2.85, 0.95], [0.25, 3.2, 1.2]]] as [Vec3, Vec3][]) tube(b, [p, q], [0.035, 0.014], { seg: 5 });
    });
    const nest = (x: number, y: number, z: number, r: number): void => void b.at(translation(x, y, z), () => {
      look(b, '#b28e5e', PATTERN.none, 'nest', () => b.lathe([[r * 0.5, -r * 0.42], [r * 0.95, -r * 0.1], [r, r * 0.22], [r * 0.8, r * 0.24], [r * 0.6, 0], [0, -r * 0.08]], { segments: 14, capBottom: true }));
      look(b, '#8c6b45', PATTERN.none, 'twigs', () => {
        for (let k = 0; k < 13; k++) b.at(compose(rotationY((k / 13) * TAU + 0.3), translation(0, r * (0.18 * chance(k, 4) - 0.02), r * 0.93), rotationY(1.1 + 0.6 * chance(k, 5)), rotationX(0.35 * (chance(k, 6) - 0.5))), () => b.box([-0.013, -0.013, -r * 0.55], [0.013, 0.013, r * 0.6]));
      });
      look(b, '#a8dfe2', PATTERN.none, 'eggs', () => {
        for (let k = 0; k < 3; k++) {
          const [ex, , ez] = on((k / 3) * TAU, r * 0.26, 0);
          ball(b, ex, r * 0.18, ez, r * 0.2, r * 0.26, 8);
        }
      });
    });
    nest(0.0, 2.66, 0.12, 0.62);
    nest(1.12, 3.3, 0.42, 0.26);
    nest(-1.15, 2.72, 0.56, 0.24);
    // Young green at its foot, a few sprigs on the dead wood.
    for (let i = 0; i < 26; i++) {
      const t = chance(i, 21) * TAU, q = 0.35 + 1.45 * Math.sqrt(chance(i, 22)), r = 0.13 + 0.17 * chance(i, 23), [x, , z] = on(t, q, 0);
      look(b, ['#6bab5c', '#8cc66a', '#559253'][i % 3]!, PATTERN.leaves, `bush${i % 3}`, () => ball(b, x, T + r * 0.45, z, r, r * 0.75, 8));
      if (i % 5 === 0) look(b, BLOSSOM, PATTERN.none, 'bloom', () => ball(b, x + 0.04, T + r * 1.15, z + 0.06, 0.055, 0.045, 6));
    }
    for (const [x, y, z, r] of [[1.38, 3.25, 0.68, 0.13], [-1.5, 3.0, 0.6, 0.14], [-0.35, 4.22, -0.6, 0.13], [0.2, 4.48, -0.15, 0.12]] as const) look(b, '#8cc66a', PATTERN.leaves, 'bush1', () => ball(b, x, y, z, r, r * 0.8, 7));
    b.at(compose(translation(0.95, T, 0.95), rotationZ(0.3)), () => look(b, R.old, PATTERN.none, 'bath', () => b.lathe([[0.18, 0], [0.07, 0.08], [0.07, 0.36], [0.34, 0.5], [0.34, 0.56], [0.24, 0.5], [0, 0.48]], { segments: 16 })));
    for (const [i, [x, y, z, s]] of ([[0.7, T, 1.95, 0.28], [2.25, T, 0.6, 0.24], [-2.1, T, 1.25, 0.26], [0.35, 0.1, 2.5, 0.22], [2.0, T, -1.35, 0.26], [-2.35, T, -0.5, 0.22], [1.7, 0.05, 2.1, 0.24]] as const).entries()) block(b, x, y, z, s, i, i % 3 ? R.old : R.oldShade);
    ivy(b, 34, 0.15, (u) => {
      const v = u * 1.35, t = ((14 + 0.5) / BARS) * TAU;
      return { p: v < 0.6 ? on(t, R0 + 0.02, T + (SPRING - T) * (v / 0.6)) : on(t, ...dome((v - 0.6) * 0.9)), t: 0 };
    }, 3);
    ivy(b, 28, 0.15, (u) => ({ p: on(((18 + 0.5) / BARS) * TAU, R0 + 0.02, T + (SPRING - T - 0.1) * u), t: 0 }), 6);
    ivy(b, 24, 0.14, (u, i) => ({ p: [0.16 * Math.sin(i * 1.9), T + 1.9 * u, 0.16 * Math.cos(i * 1.9)], t: 0 }), 8);
    for (const [i, [x, y, z, r]] of ([[-1.6, T, 1.5, 0.24], [2.1, T, 0.1, 0.24], [0.2, T, 2.2, 0.18], [-2.2, T, 0.4, 0.2]] as const).entries()) moss(b, x, y, z, r, i);
    for (const [i, [x, y, z]] of ([[2.3, T, 1.0], [-2.3, T, 0.8], [1.4, T, 2.0], [-0.75, T, 2.35], [2.5, 0, -0.6], [-2.5, 0, -0.9]] as const).entries()) weeds(b, x, y, z, 0.34 + 0.18 * chance(i, 2), i);
    flowers(b, [[1.6, T, 1.2], [-0.4, T, 1.6], [0.5, T, 1.5], [-1.4, T, 0.9], [1.7, T, -0.4], [-2.2, T, 0.05]]);
    return b.build();
  });
}
