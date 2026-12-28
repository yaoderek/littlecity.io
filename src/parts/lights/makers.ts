// The two buildings of a trader's plans (Sea 54), laid whole: the Fireworks workshop and the Chart house. Meshes only, in the
// earners' frame and hand (./earners.ts: the middle of their ground at the origin, the front +Z). Owner: Sea.
//
//   rocketworks   a low brick hall, long under a deep blue roof, red stars on its gables; its front half an open shed where the
//                 rockets are filled, a rack of them ready beside it, and one as tall as the house on a frame in the yard
//   charthouse    a pale house of two floors with a balcony all round, on its roof a little glass room and a brass telescope
//                 looking out to sea; a compass rose laid in the yard, rolled charts in a tub by the door

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { PATTERN, type ColorInput, type MeshBuilder } from '@/gen/mesh';
import { flat, stick } from '@/parts/actors/boats/hull';
import { ball, TAU } from '@/parts/monuments/kit';
import { PALETTE, RAMPS } from '@/style/palette';
import { barrel, gabled, shuttered } from './earners';
import { flag, lantern } from './great-works';
import { arch, crate } from './whole-works';

const CREAM = '#f3ead7', GOLD = '#e8b84a', RED = '#cf4a3c', NAVY = '#3f5f8f', BRASS = '#d9a441', INKY = '#5a5350';

/** A star of five points, `r` across its half, flat on z. */
const star = (r: number, z: number): Vec3[] => Array.from({ length: 10 }, (_, i): Vec3 => { const a = Math.PI / 2 + (i / 10) * TAU, k = i % 2 ? r * 0.42 : r; return [Math.cos(a) * k, Math.sin(a) * k, z]; });

/** A firework rocket standing on its stick, `h` tall from its tail to the tip of its cap, `r` its half width. */
function rocket(b: MeshBuilder, id: string, h: number, r: number, body: ColorInput, cap: ColorInput): void {
  b.with({ color: RAMPS.wood[5]!, pattern: PATTERN.none, ink: `${id}-stick` }, () => b.box([r * 0.75, -h * 0.55, -r * 0.18], [r * 1.1, h * 0.3, r * 0.18]));
  b.with({ color: body, pattern: PATTERN.none, ink: `${id}-body` }, () => b.lathe([[0, 0], [r * 0.8, 0], [r, h * 0.04], [r, h * 0.66], [0, h * 0.66]], { segments: 14 }));
  b.with({ color: CREAM, pattern: PATTERN.none, ink: `${id}-bands` }, () => { for (const y of [0.12, 0.52]) b.lathe([[r, h * y], [r * 1.05, h * (y + 0.01)], [r * 1.05, h * (y + 0.07)], [r, h * (y + 0.08)]], { segments: 14 }); });
  b.with({ color: cap, pattern: PATTERN.none, ink: `${id}-cap` }, () => b.lathe([[r * 1.28, h * 0.64], [r * 1.2, h * 0.68], [0, h]], { segments: 14 }));
}

export function drawRocketworks(b: MeshBuilder): void {
  b.with({ color: RAMPS.stone[7]!, pattern: PATTERN.cobbles, ink: 'yard' }, () => b.box([-1.48, 0, -0.98], [1.48, 0.025, 0.98], { skip: ['bottom'] }));
  // The hall at the back, its ridge along X.
  const x0 = -1.32, x1 = 0.86, z0 = -0.84, z1 = 0.02, H = 0.82, zm = (z0 + z1) / 2, hw = (z1 - z0) / 2;
  b.with({ color: PALETTE.stoneShade, pattern: PATTERN.stone, ink: 'foot' }, () => b.box([x0 - 0.04, 0, z0 - 0.04], [x1 + 0.04, 0.13, z1 + 0.04], { skip: ['bottom'] }));
  b.with({ color: '#cc7a5e', pattern: PATTERN.brick, ink: 'hall' }, () => b.box([x0, 0.13, z0], [x1, H, z1], { skip: ['bottom', 'top'] }));
  for (const s of [1, -1]) {
    const x = s > 0 ? x1 : x0;
    b.with({ color: '#cc7a5e', pattern: PATTERN.brick, ink: `gable${s}` }, () => flat(b, [[x, H, z0], [x, H, z1], [x, H + 0.52, zm]], [s, 0, 0]));
    b.at(compose(translation(x + s * 0.012, H + 0.17, zm), rotationY((s * Math.PI) / 2)), () => b.with({ color: GOLD, pattern: PATTERN.none, ink: `gable-star${s}` }, () => flat(b, star(0.13, 0), [0, 0, 1])));
  }
  b.at(compose(translation((x0 + x1) / 2, 0, zm), rotationY(Math.PI / 2)), () => gabled(b, hw + 0.09, H - 0.02, H + 0.54, -(x1 - x0) / 2 - 0.08, (x1 - x0) / 2 + 0.08, NAVY, 'roof'));
  // A short chimney well away from the powder, with its cowl.
  b.with({ color: '#b9674e', pattern: PATTERN.brick, ink: 'chimney' }, () => b.box([-1.14, H + 0.1, -0.7], [-0.94, H + 0.78, -0.5]));
  b.with({ color: CREAM, pattern: PATTERN.none, ink: 'chimney-cap' }, () => b.box([-1.17, H + 0.76, -0.73], [-0.91, H + 0.83, -0.47]));
  // The front: a wide door, two windows, a red star over the door.
  b.at(translation(-0.23, 0.13, z1), () => {
    b.with({ color: CREAM, pattern: PATTERN.none, ink: 'door-arch' }, () => flat(b, arch(0.56, 0.62, 0.006), [0, 0, 1]));
    b.with({ color: RED, pattern: PATTERN.planksAcross, ink: 'door' }, () => flat(b, arch(0.42, 0.53, 0.02), [0, 0, 1]));
    b.with({ color: INKY, pattern: PATTERN.none, ink: 'door-seam' }, () => flat(b, [[-0.008, 0, 0.026], [0.008, 0, 0.026], [0.008, 0.52, 0.026], [-0.008, 0.52, 0.026]], [0, 0, 1]));
  });
  b.at(translation(-0.97, 0.33, z1), () => shuttered(b, 'win', 0.17, 0.3, NAVY));
  for (const x of [-0.95, -0.23, 0.45]) b.at(compose(translation(x, 0.34, z0), rotationY(Math.PI)), () => shuttered(b, `back${x}`, 0.17, 0.3, NAVY));
  // The open shed before its right half: a lean-to roof on posts over the bench where they are filled.
  const sx0 = 0.2, sx1 = 1.36, sz = 0.72;
  b.with({ color: RAMPS.wood[2]!, pattern: PATTERN.planks, ink: 'posts' }, () => { for (const x of [sx0 + 0.04, sx1 - 0.04]) b.boxAt([x, 0.02, sz - 0.03], [0.07, 0.72, 0.07]); b.box([sx0, 0.72, sz - 0.07], [sx1, 0.79, sz + 0.01]); });
  b.with({ color: RED, pattern: PATTERN.planksAcross, ink: 'shed-roof' }, () => {
    flat(b, [[sx0 - 0.07, 0.8, sz + 0.09], [sx1 + 0.07, 0.8, sz + 0.09], [sx1 + 0.07, 1.02, z1 - 0.04], [sx0 - 0.07, 1.02, z1 - 0.04]], [0, 1, 0.3]);
    flat(b, [[sx0 - 0.07, 0.76, sz + 0.09], [sx1 + 0.07, 0.76, sz + 0.09], [sx1 + 0.07, 0.98, z1 - 0.04], [sx0 - 0.07, 0.98, z1 - 0.04]], [0, -1, -0.3]);
    b.box([sx0 - 0.07, 0.74, sz + 0.07], [sx1 + 0.07, 0.81, sz + 0.1]);
  });
  b.with({ color: RAMPS.wood[4]!, pattern: PATTERN.planks, ink: 'bench' }, () => { b.box([0.44, 0.3, 0.16], [1.22, 0.35, 0.42]); for (const x of [0.48, 1.18]) for (const z of [0.19, 0.39]) b.boxAt([x, 0.02, z], [0.045, 0.28, 0.045]); });
  [RED, GOLD, '#5f9c7f', '#7a6bb8'].forEach((c, i) => b.at(compose(translation(0.56 + i * 0.17, 0.415, 0.29), rotationX(Math.PI / 2 - 0.12), rotationZ(0.2)), () => rocket(b, `lying${i}`, 0.26, 0.042, c, CREAM)));
  // A rack of them, ready.
  b.with({ color: RAMPS.wood[3]!, pattern: PATTERN.planks, ink: 'rack' }, () => { for (const y of [0.16, 0.42]) b.box([-1.32, y, 0.36], [-0.62, y + 0.045, 0.44]); for (const x of [-1.3, -0.64]) b.boxAt([x, 0.02, 0.4], [0.05, 0.5, 0.05]); });
  [NAVY, RED, GOLD, '#5f9c7f'].forEach((c, i) => b.at(compose(translation(-1.18 + i * 0.145, 0.22, 0.5), rotationX(-0.16)), () => rocket(b, `rack${i}`, 0.44, 0.052, c, i % 2 ? CREAM : RED)));
  // And the great one, on its frame.
  b.with({ color: RAMPS.wood[2]!, pattern: PATTERN.planks, ink: 'frame' }, () => {
    for (const s of [1, -1]) stick(b, [-0.12 + s * 0.27, 0.02, 0.86], [-0.12 + s * 0.05, 0.86, 0.6], 0.05);
    stick(b, [-0.12, 0.02, 0.4], [-0.12, 0.84, 0.6], 0.05);
    b.box([-0.32, 0.34, 0.68], [0.08, 0.39, 0.74]);
  });
  b.at(translation(-0.12, 0.42, 0.62), () => rocket(b, 'great', 1.18, 0.125, RED, GOLD));
  b.at(translation(-0.12, 0.42, 0.75), () => b.with({ color: CREAM, pattern: PATTERN.none, ink: 'great-star' }, () => flat(b, star(0.085, 0.005).map(([x, y, z]): Vec3 => [x, y + 0.42, z]), [0, 0, 1])));
  barrel(b, 1.3, 0.025, 0.12);
  barrel(b, 1.12, 0.025, -0.3, 0.13);
  crate(b, 1.2, 0.025, -0.66, 0.26);
  crate(b, 1.18, 0.285, -0.65, 0.18);
  lantern(b, 0.14, 0.025, 0.9);
}

export function drawCharthouse(b: MeshBuilder): void {
  const X = 0.66, z0 = -0.72, z1 = 0.48, foot = 0.14, F = 1.1, H = 1.95, zm = (z0 + z1) / 2, wall = '#efe3c8', leaf = NAVY;
  b.with({ color: RAMPS.stone[7]!, pattern: PATTERN.cobbles, ink: 'yard' }, () => b.box([-0.98, 0, -0.98], [0.98, 0.025, 0.98], { skip: ['bottom'] }));
  b.with({ color: PALETTE.stoneShade, pattern: PATTERN.stone, ink: 'foot' }, () => b.box([-X - 0.04, 0, z0 - 0.04], [X + 0.04, foot, z1 + 0.04], { skip: ['bottom'] }));
  b.with({ color: wall, pattern: PATTERN.none, ink: 'house' }, () => b.box([-X, foot, z0], [X, H, z1], { skip: ['bottom', 'top'] }));
  b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'corners' }, () => { for (const x of [-X, X]) for (const z of [z0, z1]) b.boxAt([x, foot, z], [0.12, H - foot, 0.12]); b.box([-X - 0.05, H - 0.04, z0 - 0.05], [X + 0.05, H + 0.05, z1 + 0.05]); });
  // The balcony round the upper floor: boards on brackets, a white rail.
  const O = 0.27;
  b.with({ color: RAMPS.wood[4]!, pattern: PATTERN.planks, ink: 'balcony' }, () => b.box([-X - O, F, z0 - 0.02], [X + O, F + 0.07, z1 + O + 0.1]));
  b.with({ color: RAMPS.wood[2]!, pattern: PATTERN.planks, ink: 'brackets' }, () => { for (const x of [-X + 0.02, X - 0.02]) stick(b, [x, F - 0.3, z1], [x, F, z1 + O + 0.02], 0.05); for (const s of [1, -1]) for (const z of [z0 + 0.16, z1 - 0.12]) stick(b, [s * X, F - 0.3, z], [s * (X + O - 0.03), F, z], 0.05); });
  b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'rail' }, () => {
    const zf = z1 + O + 0.06, xo = X + O - 0.04, top = F + 0.36;
    b.box([-xo - 0.025, top, zf - 0.025], [xo + 0.025, top + 0.045, zf + 0.025]);
    for (const s of [1, -1]) b.box([s * xo - 0.025, top, z0 + 0.02], [s * xo + 0.025, top + 0.045, zf]);
    for (let i = 0; i <= 10; i++) b.boxAt([-xo + (i / 10) * 2 * xo, F + 0.06, zf], [0.03, 0.3, 0.03]);
    for (const s of [1, -1]) for (let i = 0; i < 7; i++) b.boxAt([s * xo, F + 0.06, z0 + 0.04 + (i / 7) * (zf - z0 - 0.04)], [0.03, 0.3, 0.03]);
  });
  // The front: door, windows; over the door a compass.
  b.at(translation(0, foot, z1), () => {
    b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'door-arch' }, () => flat(b, arch(0.42, 0.66, 0.006), [0, 0, 1]));
    b.with({ color: leaf, pattern: PATTERN.planksAcross, ink: 'door' }, () => flat(b, arch(0.3, 0.57, 0.02), [0, 0, 1]));
    b.with({ color: BRASS, pattern: PATTERN.none, ink: 'knob' }, () => ball(b, 0.08, 0.26, 0.04, 0.022));
    for (const x of [-0.42, 0.42]) b.at(translation(x, 0.2, 0), () => shuttered(b, `low${x}`, 0.16, 0.36, leaf));
    for (const x of [-0.36, 0.36]) b.at(translation(x, F - foot + 0.2, 0), () => shuttered(b, `high${x}`, 0.17, 0.42, leaf));
    b.with({ color: leaf, pattern: PATTERN.planksAcross, ink: 'balcony-door' }, () => flat(b, arch(0.26, 0.64, 0.02).map(([x, y, z]): Vec3 => [x, y + F - foot + 0.07, z]), [0, 0, 1]));
  });
  b.with({ color: PALETTE.stoneShade, pattern: PATTERN.none, ink: 'step' }, () => b.box([-0.28, 0, z1], [0.28, foot * 0.7, z1 + 0.16], { skip: ['bottom'] }));
  for (const [yaw, at] of [[Math.PI / 2, X], [-Math.PI / 2, X], [Math.PI, -z0]] as const) for (const y of [foot + 0.2, F + 0.22]) for (const u of [-0.3, 0.3])
    b.at(compose(translation(0, 0, yaw === Math.PI ? 0 : zm), rotationY(yaw), translation(u, y, at)), () => shuttered(b, `s${yaw}${y}${u}`, 0.16, 0.36, leaf));
  // A low hipped roof, and on it the glass room with its own little roof.
  const e = 0.12, y0 = H + 0.04, y1 = H + 0.36, r = 0.32;
  const hip = (xa: number, za: number, zb: number, xb: number, zc: number, zd: number, ya: number, yb: number, color: ColorInput, ink: string): MeshBuilder => b.with({ color, pattern: PATTERN.shingles, ink }, () => {
    flat(b, [[-xa, ya, zb], [xa, ya, zb], [xb, yb, zd], [-xb, yb, zd]], [0, 1, 1]);
    flat(b, [[-xa, ya, za], [xa, ya, za], [xb, yb, zc], [-xb, yb, zc]], [0, 1, -1]);
    for (const s of [1, -1]) flat(b, [[s * xa, ya, za], [s * xa, ya, zb], [s * xb, yb, zd], [s * xb, yb, zc]], [s, 1, 0]);
  });
  hip(X + e, z0 - e, z1 + e, r + 0.02, zm - r, zm + r, y0, y1, NAVY, 'roof');
  b.with({ color: PALETTE.glass, pattern: PATTERN.glass, ink: 'lantern-glass' }, () => b.box([-r + 0.03, y1 - 0.02, zm - r + 0.03], [r - 0.03, y1 + 0.42, zm + r - 0.03]));
  b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'lantern-bars' }, () => {
    for (const x of [-r + 0.02, 0, r - 0.02]) for (const s of [1, -1]) { b.boxAt([x, y1 - 0.03, zm + s * (r - 0.02)], [0.045, 0.46, 0.045]); b.boxAt([s * (r - 0.02), y1 - 0.03, zm + x], [0.045, 0.46, 0.045]); }
    b.box([-r - 0.02, y1 + 0.4, zm - r - 0.02], [r + 0.02, y1 + 0.46, zm + r + 0.02]);
  });
  hip(r + 0.1, zm - r - 0.1, zm + r + 0.1, 0.02, zm - 0.02, zm + 0.02, y1 + 0.45, y1 + 0.74, NAVY, 'lantern-roof');
  b.at(translation(0, y1 + 0.72, zm), () => flag(b, 0, 0, 0, 0.34, RED, 0.7));
  // The brass telescope on its stand, out on the balcony, looking to sea.
  b.at(translation(0.6, F + 0.07, z1 + 0.2), () => {
    b.with({ color: RAMPS.wood[1]!, pattern: PATTERN.none, ink: 'stand' }, () => { for (const a of [0, TAU / 3, (2 * TAU) / 3]) stick(b, [Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12], [0, 0.42, 0], 0.028); });
    b.at(compose(translation(0, 0.45, 0), rotationY(0.35), rotationX(Math.PI / 2 - 0.3)), () => b.with({ color: BRASS, pattern: PATTERN.none, ink: 'scope' }, () => b.lathe([[0, -0.24], [0.04, -0.24], [0.045, 0.02], [0.062, 0.02], [0.066, 0.24], [0.084, 0.25], [0.086, 0.36], [0, 0.36]], { segments: 12 })));
  });
  // The compass rose in the yard, and the charts in their tub.
  b.at(compose(translation(-0.5, 0.03, 0.77), rotationX(-Math.PI / 2)), () => {
    const ring = (q: number, z: number): Vec3[] => Array.from({ length: 18 }, (_, i): Vec3 => [Math.cos((i / 18) * TAU) * q, Math.sin((i / 18) * TAU) * q, z]);
    b.with({ color: CREAM, pattern: PATTERN.none, ink: 'rose' }, () => flat(b, ring(0.19, 0), [0, 0, 1]));
    for (const [n, c] of [[0, NAVY], [1, RED]] as const) b.with({ color: c, pattern: PATTERN.none, ink: `rose${n}` }, () => { for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4 + (n * TAU) / 8, k = n ? 0.11 : 0.17, w = 0.035; flat(b, [[Math.cos(a) * k, Math.sin(a) * k, 0.006 + n * 0.002], [-Math.sin(a) * w, Math.cos(a) * w, 0.006 + n * 0.002], [Math.sin(a) * w, -Math.cos(a) * w, 0.006 + n * 0.002]], [0, 0, 1]); } });
  });
  b.at(translation(0.42, 0.025, 0.72), () => {
    b.with({ color: RAMPS.wood[3]!, pattern: PATTERN.planksAcross, ink: 'tub' }, () => b.lathe([[0.1, 0], [0.12, 0.2], [0.1, 0.2], [0.09, 0.14], [0, 0.14]], { segments: 10 }));
    [[0.03, 0.03, 0.12], [-0.04, 0.02, -0.16], [0.01, -0.045, 0.05]].forEach(([x, z, t], i) => b.at(compose(translation(x!, 0.12, z!), rotationZ(t!)), () => b.with({ color: CREAM, pattern: PATTERN.none, ink: `chart${i}` }, () => b.lathe([[0, 0], [0.032, 0], [0.032, 0.3 - i * 0.03], [0, 0.3 - i * 0.03]], { segments: 9 }))));
  });
  crate(b, 0.8, 0.025, -0.82, 0.22);
  lantern(b, -0.24, 0.025, 0.84);
}
