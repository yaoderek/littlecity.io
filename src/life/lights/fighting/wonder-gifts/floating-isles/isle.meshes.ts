// The Sky Anchor's isle and its bomb (Fighting 31, 33), of the Floating Isles' own colours: green on top, a point of grey rock below,
// roots and vines hanging, cloud about its waist. On it a white windmill with its sails apart (they turn), a red-roofed house, an apple
// tree, a path, a fence. And the anchor itself, as it floats to be taken.
import { translation, type Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { lump, mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE, RAMPS } from '@/style/palette';

const NONE = airborne(PATTERN.none);
const GREEN = '#8fc45a', GREEN_DARK = '#6fa24d', ROCK = '#b9b0a6', DARK = '#978e88', LEAF = '#6fa24d', IRON = '#5b5760', ROOF = '#d9674e', GOLD = '#eab84c', WALL = '#fdf8ea';

/** The isle, its green's radius 1, its green at y 0, its point at ISLE_POINT. The mill's sails turn about MILL_HUB, facing +Z. */
export const ISLE_POINT = -1.25;
export const MILL_HUB: Vec3 = [-0.38, 1.02, 0.06];
export const isleMesh = (): MeshData =>
  cached('gift-isle', () => {
    const b = new MeshBuilder({ ink: 'gift-isle' });
    b.setPattern(NONE);
    // Its rock: a broken cone in ledges, lumps standing out of it, roots let down.
    b.setInk('rock').setColor(ROCK);
    b.lathe([[0.1, ISLE_POINT], [0.28, -0.98], [0.4, -0.7], [0.66, -0.54], [0.78, -0.28], [0.97, -0.13]], { segments: 10 });
    b.setInk('rock-low').setColor(DARK);
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.3 + 0.1 * (i % 4), y = -0.95 + 0.11 * i; lump(b, Math.cos(a) * r * 1.35, y, Math.sin(a) * r * 1.35, 0.2, 0.24, 0.2, { seg: 6, rings: 4, twist: a }); }
    b.setInk('roots').setColor('#a37a55');
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4, c = Math.cos(a), s = Math.sin(a); tube(b, [[c * 0.9, -0.14, s * 0.9], [c * 0.86, -0.42, s * 0.86], [c * 0.94, -0.62 - 0.08 * (i % 3), s * 0.94]], [0.04, 0.03, 0.008], { seg: 5 }); }
    b.setInk('vines').setColor(LEAF);
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.1; for (let k = 0; k < 2 + (i % 3); k++) lump(b, Math.cos(a) * (1.02 - 0.03 * k), -0.16 - 0.14 * k, Math.sin(a) * (1.02 - 0.03 * k), 0.1 - 0.018 * k, 0.09, 0.1 - 0.018 * k, { seg: 6, rings: 4 }); }
    // Its green, a soft rim hanging over the edge in lobes.
    b.setInk('rim').setColor(GREEN_DARK);
    for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2; lump(b, Math.cos(a) * 0.95, -0.07, Math.sin(a) * 0.95, 0.17, 0.11 + 0.03 * (i % 3), 0.17, { seg: 7, rings: 4, twist: a }); }
    b.setInk('green').setColor(GREEN);
    b.lathe([[1.0, -0.06], [0.98, 0.04], [0.6, 0.1], [0, 0.13]], { segments: 18 });
    // A path from the door of the house to the mill's.
    b.setInk('path').setColor('#ead9ae');
    for (const [x, z] of [[0.24, 0.38], [0.1, 0.44], [-0.05, 0.45], [-0.2, 0.42], [-0.32, 0.34]] as const) lump(b, x, 0.095, z, 0.085, 0.022, 0.065, { seg: 8, rings: 3 });
    // The windmill: a white tower narrowing up, a gallery round it, a red cap; its axle toward +Z.
    const [mx, my, mz] = MILL_HUB, tz = mz - 0.24;
    b.at(translation(mx, 0.08, tz), () => {
      b.setInk('mill').setColor(WALL).lathe([[0.27, 0], [0.24, 0.3], [0.185, 0.8]], { segments: 14 });
      b.setInk('mill-foot').setColor(SKYISH).lathe([[0.285, 0], [0.285, 0.07], [0.26, 0.09]], { segments: 14 });
      b.setInk('gallery').setColor(RAMPS.wood[3]!).lathe([[0.24, 0.3], [0.36, 0.33], [0.36, 0.37], [0.23, 0.37]], { segments: 14 });
      b.setInk('mill-cap').setColor(ROOF).lathe([[0.225, 0.8], [0.225, 0.86], [0.17, 1.02], [0.05, 1.14], [0, 1.15]], { segments: 14 });
      b.setInk('mill-door').setColor(RAMPS.wood[5]!).box([-0.07, 0, 0.225], [0.07, 0.22, 0.28]);
      b.setInk('mill-window').setColor(DEEPISH).box([-0.045, 0.53, 0.19], [0.045, 0.64, 0.235]);
      b.setInk('axle').setColor(IRON);
      tube(b, [[0, my - 0.08, 0.1], [0, my - 0.08, 0.26]], 0.035, { seg: 6, capEnd: true });
    });
    // The house: white walls, a red roof with its eaves over, a door, a window, a chimney.
    b.setInk('wall').setColor(WALL).box([0.12, 0.06, -0.12], [0.6, 0.38, 0.24]);
    b.setInk('roof').setColor(ROOF);
    const y = 0.38, h = 0.27, x0 = 0.06, x1 = 0.66, zm = 0.06;
    b.quad([x0, y - 0.03, 0.31], [x1, y - 0.03, 0.31], [x1, y + h, zm], [x0, y + h, zm]);
    b.quad([x1, y - 0.03, -0.19], [x0, y - 0.03, -0.19], [x0, y + h, zm], [x1, y + h, zm]);
    b.setInk('gable').setColor(WALL);
    b.tri([0.12, y, 0.24], [0.12, y, -0.12], [0.12, y + h - 0.05, zm]);
    b.tri([0.6, y, -0.12], [0.6, y, 0.24], [0.6, y + h - 0.05, zm]);
    b.setInk('door').setColor(DEEPISH).box([0.2, 0.08, 0.235], [0.32, 0.28, 0.262]);
    b.setInk('window').setColor('#ffe9a0').box([0.41, 0.17, 0.235], [0.52, 0.28, 0.258]);
    b.setInk('chimney').setColor('#c9b8a6').box([0.46, 0.5, -0.06], [0.54, 0.76, 0.02]);
    // An apple tree, two bushes, a fence at the edge, flowers.
    b.setInk('trunk').setColor(RAMPS.wood[5]!);
    tube(b, [[0.3, 0.05, -0.52], [0.32, 0.52, -0.54]], [0.065, 0.045], { seg: 6 });
    b.setInk('crown').setColor(LEAF);
    for (const [x, yy, z, r] of [[0.32, 0.74, -0.54, 0.27], [0.12, 0.66, -0.5, 0.18], [0.5, 0.66, -0.5, 0.19], [0.34, 0.92, -0.52, 0.18]] as const) smoothBall(b, x, yy, z, r, r * 0.9, r, 12, 8);
    b.setInk('apple').setColor(PALETTE.red);
    for (const [x, yy, z] of [[0.2, 0.66, -0.31], [0.42, 0.78, -0.28], [0.56, 0.62, -0.33], [0.3, 0.98, -0.36], [0.05, 0.7, -0.35], [0.5, 0.9, -0.42]] as const) lump(b, x, yy, z, 0.045, 0.045, 0.045, { seg: 6, rings: 4 });
    b.setInk('bush').setColor(mixColor(LEAF, GREEN, 0.4));
    smoothBall(b, 0.72, 0.13, 0.22, 0.13, 0.12, 0.15, 10, 6);
    smoothBall(b, -0.12, 0.14, -0.58, 0.16, 0.13, 0.14, 10, 6);
    b.setInk('fence').setColor(PALETTE.white);
    const post = (i: number): Vec3 => { const a = 0.55 + i * 0.26; return [Math.cos(a) * 0.86, 0.2, Math.sin(a) * 0.86]; };
    for (let i = 0; i < 8; i++) { const p = post(i), q = post(i + 1); tube(b, [[p[0], 0.02, p[2]], p], 0.02, { seg: 5, capEnd: true }); if (i < 7) tube(b, [[p[0], 0.15, p[2]], [q[0], 0.15, q[2]]], 0.013, { seg: 4 }); }
    for (let i = 0; i < 8; i++) { const a = 2.6 + i * 0.52, r = 0.62 + 0.18 * (i % 2); b.setInk(`flower${i % 2}`).setColor(i % 2 ? '#ffd873' : '#f3a9c0'); lump(b, Math.cos(a) * r, 0.13, Math.sin(a) * r, 0.036, 0.034, 0.036, { seg: 6, rings: 3 }); }
    // Cloud about its waist.
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.5, r = 0.98 + 0.08 * (i % 2), q = 0.17 + 0.05 * (i % 3); b.setInk(`puff${i % 2}`).setColor('#ffffff'); lump(b, Math.cos(a) * r, -0.5 + 0.09 * (i % 3), Math.sin(a) * r, q * 1.3, q * 0.7, q, { seg: 8, rings: 5, twist: a }); lump(b, Math.cos(a + 0.2) * r, -0.54 + 0.09 * (i % 3), Math.sin(a + 0.2) * r, q * 0.8, q * 0.55, q * 0.8, { seg: 8, rings: 5 }); }
    // The iron ring under it its chain and its bomb hang from.
    b.setInk('ring').setColor(IRON);
    b.at(translation(0, ISLE_POINT, 0), () => b.lathe([[0.08, -0.12], [0.16, -0.06], [0.16, 0.12], [0.1, 0.2]], { segments: 10 }));
    return b.build();
  });
const SKYISH = '#79bdea', DEEPISH = '#3f86bd';

/** The mill's four sails about their hub, facing +Z: a spar, a frame of laths, red and white canvas on half of it. */
export const millSailsMesh = (): MeshData =>
  cached('gift-isle-sails', () => {
    const b = new MeshBuilder({ ink: 'gift-isle-sails' });
    b.setPattern(NONE);
    const L = 0.72;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number, z = 0): Vec3 => [u * c - v * s, u * s + v * c, z];
      b.setInk('spar').setColor(RAMPS.wood[5]!);
      tube(b, [at(0, 0, 0.02), at(L, 0, 0.02)], [0.028, 0.016], { seg: 5, capEnd: true });
      tube(b, [at(0.16, 0.19, 0.01), at(L, 0.19, 0.01)], 0.012, { seg: 4 });
      for (const u of [0.16, 0.34, 0.53, L]) tube(b, [at(u, 0, 0.015), at(u, 0.19, 0.01)], 0.012, { seg: 4 });
      b.setInk(`canvas${i % 2}`).setColor(i % 2 ? '#fdf8ea' : ROOF);
      const q = [at(0.17, 0.012), at(L - 0.01, 0.012), at(L - 0.01, 0.182), at(0.17, 0.182)] as const;
      b.quad(q[0], q[1], q[2], q[3]);
      b.quad(q[3], q[2], q[1], q[0]);
    }
    b.setInk('hub').setColor(GOLD);
    smoothBall(b, 0, 0, 0.03, 0.06, 0.06, 0.05, 10, 6);
    return b.build();
  });

/** The Sky Anchor as it floats to be taken: a gilt anchor on three links, two small wings at its ring (the isle rides over it). About 1.6 high, its middle at the origin. */
export const anchorMesh = (): MeshData =>
  cached('item-sky-anchor', () => {
    const b = new MeshBuilder({ ink: 'item-sky-anchor' });
    b.setPattern(NONE).setInk('anchor').setColor(GOLD);
    tube(b, [[0, 0.62, 0], [0, -0.72, 0]], [0.075, 0.11], { seg: 8 });
    tube(b, [[-0.42, 0.42, 0], [0.42, 0.42, 0]], 0.06, { seg: 7 });
    for (const s of [1, -1]) {
      lump(b, s * 0.45, 0.42, 0, 0.09, 0.09, 0.09, { seg: 8, rings: 5 });
      tube(b, [[0, -0.72, 0], [s * 0.3, -0.64, 0], [s * 0.56, -0.42, 0], [s * 0.66, -0.14, 0]], [0.12, 0.11, 0.09, 0.05], { seg: 8 });
      b.tri([s * 0.66, 0.08, 0.03], [s * 0.4, -0.2, 0.03], [s * 0.84, -0.26, 0.03]);
      b.tri([s * 0.84, -0.26, -0.03], [s * 0.4, -0.2, -0.03], [s * 0.66, 0.08, -0.03]);
      b.tri([s * 0.84, -0.26, 0.03], [s * 0.4, -0.2, 0.03], [s * 0.66, 0.08, 0.03]);
      b.tri([s * 0.66, 0.08, -0.03], [s * 0.4, -0.2, -0.03], [s * 0.84, -0.26, -0.03]);
      b.setInk('wing').setColor('#ffffff');
      for (let i = 0; i < 4; i++) tube(b, [[s * 0.08, 0.56 - 0.05 * i, 0], [s * (0.5 - 0.05 * i), 0.74 - 0.12 * i, 0], [s * (0.92 - 0.14 * i), 0.98 - 0.22 * i, 0]], [0.05, 0.085, 0.02], { seg: 6 });
      b.setInk('anchor').setColor(GOLD);
    }
    const ring = (i: number): Vec3 => [Math.cos((i / 7) * Math.PI) * 0.15, 0.76 + Math.sin((i / 7) * Math.PI) * 0.15, 0];
    for (let i = 0; i < 14; i++) tube(b, [ring(i), ring(i + 1)], 0.045, { seg: 6 });
    return b.build();
  });

/** A bomb, radius 1, its fuse cap up: iron with a red band. */
export const bombMesh = (): MeshData =>
  cached('gift-bomb', () => {
    const b = new MeshBuilder({ ink: 'gift-bomb' });
    b.setPattern(NONE).setInk('bomb').setColor(IRON);
    smoothBall(b, 0, 0, 0, 1, 1.05, 1, 14, 9);
    b.setInk('band').setColor(PALETTE.red);
    b.lathe([[1.0, -0.2], [1.06, -0.16], [1.06, 0.16], [1.0, 0.2]], { segments: 16 });
    b.lathe([[0.36, 0.95], [0.36, 1.25], [0, 1.25]], { segments: 10 });
    return b.build();
  });
