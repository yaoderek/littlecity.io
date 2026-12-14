// The Red Sails' things (design 11.2; CONTRACTS Stage 5a), meshes only: src/life/lights/nations places them.
// Owner: Nations. Their own hand is the raid's (src/parts/raid/longship.ts): tarred and weathered timber, the
// sail's red and cream stripes, the black raven, the red and white shields; never the survivor towns' or the
// player's colours. Nothing here is gory or grim: a storybook raiders' stockade.
//
//   palisade  the fort's whole ring of sharpened logs (radius r round the origin, standing on y = 0), a gap for
//             the gate at angle `gate` (radians from +X toward +Z); inside it a fighting walk of planks on posts
//             at WALK_Y, two rails lashed across the logs, their shields hung along the outside by the gate
//   gatePosts the gate's two tall posts and the lintel over the gap, a shield on it (the gap along X, the way out +Z)
//   leaf      one leaf of the gate: planks and braces, hung from its hinge at x = 0, 0.62 wide toward +X
//   watchfire a tripod of poles lashed at the top, an iron fire basket hung under it (the flames over FIRE_Y)
//   rack      a drying rack: two trestles and a pole, fish hung along it, a net draped over one end (along X)
//   pole      their banner's pole: tall, tarred, an iron spike on top (POLE_H over the ground)
//   banner    their banner flying to +X from its hoist at y = 0 down: red and cream stripes, the raven, a ragged fly
//   cradle    two chocks and a pair of props a ship hauled out for repair rests on (under her keel, along Z)
//   longhouse their hall: long and low along X, walls of dark upright planks on a stone footing, a steep thatched
//             roof with a ridge pole, crossed gable boards carved into curls at each end (their ships' prows), a red
//             painted band under the eaves, the door on +Z with a shield beside it, a smoke hole on the ridge
//   hut       the same hand, small: a store or a sleeping hut, its door on +Z
//   tower     their watchtower: four braced legs, a platform at TOWER_DECK with a rail, a little pitched roof on
//             corner posts, a ladder up its +Z side
//   jetty     a timber pier along +Z from z = 0, `n` long, its deck at CELL_H (as the game's docks), on piles
//             standing in the water, a mooring post at its head
//
// Built once and cached (the palisade by its radius and gate).

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { ball } from '@/parts/actors/kit';
import { drawShield, SHIELD_PAIRS, SHIELD_RED } from '@/parts/raid/longship';
import { CELL_H, SEA_Y } from '@/core/grid';
import { RAMPS } from '@/style/palette';
import { cached } from './art';

/** Their colours: the sail's red and cream, tarred and weathered timber, rope, iron, the raven. */
export const RED_SAILS = {
  red: SHIELD_RED,
  cream: '#f3ead6',
  raven: '#26221f',
  log: '#8a6446',
  logDark: '#6e4c34',
  cut: '#d9b48a',
  tar: '#4a3626',
  plank: RAMPS.wood[3]!,
  rope: '#cbb58c',
  iron: '#3e3934',
  coals: '#6b3420',
  fish: '#b9c4c8',
  net: '#5b5146',
} as const;

/** The palisade's height (its logs' shoulders), the fighting walk's height inside, the gate's posts. */
export const PALISADE_H = 1.0;
export const WALK_Y = 0.62;
export const GATE_W = 1.3;
const GATE_POST_H = 1.55;
/** Their watchfire: where the flames sit over the ground. */
export const FIRE_Y = 0.96;
/** Their banner's pole, over the ground; the banner's hoist and fly. */
export const POLE_H = 2.3;
export const BANNER_HOIST = 0.5;
export const BANNER_FLY = 0.95;

const h1 = (i: number, k: number): number => {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** One log: a round pole with a sharpened top, its foot at (x, 0, z). */
function log(b: MeshBuilder, x: number, z: number, r: number, h: number, i: number): void {
  b.setColor(i % 3 === 0 ? RED_SAILS.logDark : RED_SAILS.log).setPattern(PATTERN.planks).setInk('logs');
  b.at(translation(x, 0, z), () => b.lathe([[r, 0], [r * 1.02, h * 0.5], [r, h]], { segments: 6 }));
  b.setColor(RED_SAILS.cut).setPattern(PATTERN.none).setInk('points');
  b.at(translation(x, 0, z), () => b.lathe([[r, h], [r * 0.55, h + 0.09], [0.012, h + 0.2]], { segments: 6 }));
}

/** The whole ring (see the header). `r`: its radius; `gate`: the gate's angle. */
export function palisadeMesh(r: number, gate: number): MeshData {
  return cached(`rs-palisade-${r}-${gate.toFixed(3)}`, () => {
    const b = new MeshBuilder({ ink: 'rs-palisade' });
    const C = 2 * Math.PI * r;
    const gap = GATE_W / r / 2 + 0.03;
    const step = 0.155 / r;
    const off = (a: number): number => {
      let d = a - gate;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      return Math.abs(d);
    };
    // The logs, shoulder to shoulder, a little uneven in height and lean.
    let i = 0;
    for (let a = gate + gap; a < gate + Math.PI * 2 - gap; a += step, i++) {
      const rr = r + (h1(i, 1) - 0.5) * 0.03;
      log(b, Math.cos(a) * rr, Math.sin(a) * rr, 0.07 + h1(i, 2) * 0.012, PALISADE_H - 0.06 + h1(i, 3) * 0.12, i);
    }
    // Two rails lashed across the inside of the logs, and the fighting walk on its posts.
    const arc = (rad: number, y: number, w: number, color: string, ink: string): void => {
      b.setColor(color).setPattern(PATTERN.planks).setInk(ink);
      const n = Math.ceil((C * (1 - (2 * gap) / (Math.PI * 2))) / 0.9);
      for (let k = 0; k < n; k++) {
        const a0 = gate + gap + ((Math.PI * 2 - 2 * gap) * k) / n, a1 = gate + gap + ((Math.PI * 2 - 2 * gap) * (k + 1)) / n;
        stick(b, [Math.cos(a0) * rad, y, Math.sin(a0) * rad], [Math.cos(a1) * rad, y, Math.sin(a1) * rad], w, w);
      }
    };
    arc(r - 0.09, 0.32, 0.05, RED_SAILS.logDark, 'rails');
    arc(r - 0.09, 0.86, 0.05, RED_SAILS.logDark, 'rails');
    // The walk: planks laid across, the width of a lookout, at WALK_Y.
    b.setColor(RED_SAILS.plank).setPattern(PATTERN.planks).setInk('walk');
    const nw = Math.ceil(C / 0.5);
    for (let k = 0; k < nw; k++) {
      const a0 = (k / nw) * Math.PI * 2, a1 = ((k + 1) / nw) * Math.PI * 2;
      const am = (a0 + a1) / 2;
      if (off(am) < gap + 0.12) continue;
      const pts = (rad: number, a: number): Vec3 => [Math.cos(a) * rad, WALK_Y, Math.sin(a) * rad];
      const o0 = r - 0.12, i0 = r - 0.5;
      b.quad(pts(i0, a0), pts(i0, a1), pts(o0, a1), pts(o0, a0));
      b.quad(pts(o0, a0), pts(o0, a1), pts(i0, a1), pts(i0, a0));
      // Its posts every other bay.
      if (k % 2 === 0) {
        b.setColor(RED_SAILS.logDark).setInk('walk-posts');
        stick(b, [Math.cos(am) * (r - 0.45), 0, Math.sin(am) * (r - 0.45)], [Math.cos(am) * (r - 0.45), WALK_Y, Math.sin(am) * (r - 0.45)], 0.06);
        b.setColor(RED_SAILS.plank).setInk('walk');
      }
    }
    // A ladder up to the walk on either side of the gate.
    b.setColor(RED_SAILS.logDark).setPattern(PATTERN.none).setInk('ladders');
    for (const s of [1, -1]) {
      const a = gate + s * (gap + 0.45);
      const fx = Math.cos(a) * (r - 1.05), fz = Math.sin(a) * (r - 1.05);
      const tx = Math.cos(a) * (r - 0.5), tz = Math.sin(a) * (r - 0.5);
      const sx = -Math.sin(a) * 0.14, sz = Math.cos(a) * 0.14;
      stick(b, [fx + sx, 0, fz + sz], [tx + sx, WALK_Y + 0.1, tz + sz], 0.03);
      stick(b, [fx - sx, 0, fz - sz], [tx - sx, WALK_Y + 0.1, tz - sz], 0.03);
      for (let k = 1; k < 4; k++) {
        const t = k / 4;
        stick(b, [fx + (tx - fx) * t + sx, (WALK_Y + 0.1) * t, fz + (tz - fz) * t + sz], [fx + (tx - fx) * t - sx, (WALK_Y + 0.1) * t, fz + (tz - fz) * t - sz], 0.02);
      }
    }
    // Their shields hung on the outside of the logs, three either side of the gate.
    for (const s of [1, -1]) {
      for (let k = 0; k < 3; k++) {
        const a = gate + s * (gap + 0.16 + k * 0.17);
        const x = Math.cos(a) * (r + 0.08), z = Math.sin(a) * (r + 0.08);
        b.at(compose(translation(x, 0.62, z), rotationY(Math.PI / 2 - a)), () => drawShield(b, 0.17, SHIELD_PAIRS[k % 2]!, 'shields'));
      }
    }
    return b.build();
  });
}

/** The gate's posts and lintel, the gap along X (GATE_W wide), the way out toward +Z. */
export function gatePostsMesh(): MeshData {
  return cached('rs-gate-posts', () => {
    const b = new MeshBuilder({ ink: 'rs-gate' });
    for (const s of [1, -1]) {
      b.setColor(RED_SAILS.logDark).setPattern(PATTERN.planks).setInk('posts');
      b.at(translation((s * GATE_W) / 2, 0, 0), () => b.lathe([[0.11, 0], [0.1, GATE_POST_H], [0.06, GATE_POST_H + 0.1], [0, GATE_POST_H + 0.22]], { segments: 7 }));
    }
    b.setColor(RED_SAILS.log).setInk('lintel');
    stick(b, [-GATE_W / 2 - 0.16, GATE_POST_H - 0.16, 0], [GATE_W / 2 + 0.16, GATE_POST_H - 0.16, 0], 0.12, 0.12);
    b.setColor(RED_SAILS.rope).setPattern(PATTERN.cloth).setInk('lashing');
    for (const s of [1, -1]) b.at(translation((s * GATE_W) / 2, GATE_POST_H - 0.16, 0), () => b.lathe([[0.125, -0.06], [0.13, 0], [0.125, 0.06]], { segments: 7 }));
    // The chief's shield over the gate, turned out.
    b.at(translation(0, GATE_POST_H - 0.16, 0.1), () => drawShield(b, 0.22, SHIELD_PAIRS[0]!, 'gate-shield'));
    return b.build();
  });
}

/** One leaf of the gate, hung at x = 0, reaching 0.62 toward +X, 1.1 tall, its face toward +Z. */
export function gateLeafMesh(): MeshData {
  return cached('rs-gate-leaf', () => {
    const b = new MeshBuilder({ ink: 'rs-gate-leaf' });
    const w = GATE_W / 2 - 0.02;
    b.setColor(RED_SAILS.plank).setPattern(PATTERN.planks).setInk('leaf');
    for (let k = 0; k < 4; k++) b.boxAt([0.02 + ((k + 0.5) * w) / 4, 0, 0], [w / 4 - 0.01, 1.1 - (k % 2) * 0.04, 0.06]);
    b.setColor(RED_SAILS.tar).setInk('braces');
    for (const y of [0.22, 0.85]) b.boxAt([w / 2, y, 0.04], [w, 0.07, 0.03]);
    stick(b, [0.06, 0.26, 0.05], [w - 0.06, 0.82, 0.05], 0.05, 0.025);
    return b.build();
  });
}

/** Their watchfire on an outpost (see the header). */
export function watchfireMesh(): MeshData {
  return cached('rs-watchfire', () => {
    const b = new MeshBuilder({ ink: 'rs-watchfire' });
    // A ring of field stones round its foot, ash between.
    b.setColor('#cfc6b6').setPattern(PATTERN.rock).setInk('stones');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      b.at(compose(translation(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42), rotationY(a)), () => b.lathe([[0.08, 0], [0.085, 0.05], [0.05, 0.09], [0, 0.1]], { segments: 6 }));
    }
    // The tripod: three poles lashed at the top.
    const top: Vec3 = [0, 1.62, 0];
    b.setColor(RED_SAILS.logDark).setPattern(PATTERN.planks).setInk('poles');
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      stick(b, [Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55], [top[0] - Math.cos(a) * 0.05, top[1] + 0.1, top[2] - Math.sin(a) * 0.05], 0.05);
    }
    b.setColor(RED_SAILS.rope).setPattern(PATTERN.cloth).setInk('lashing');
    b.at(translation(0, top[1], 0), () => b.lathe([[0.075, -0.06], [0.085, 0], [0.075, 0.06]], { segments: 8 }));
    // The chain, and the basket hung from it: bars swelling out from a ring, a bowl of coals.
    b.setColor(RED_SAILS.iron).setPattern(PATTERN.metal).setInk('chain');
    stick(b, [0, top[1] - 0.05, 0], [0, FIRE_Y + 0.12, 0], 0.014);
    b.setInk('basket');
    b.lathe([[0.05, FIRE_Y - 0.14], [0.1, FIRE_Y - 0.1], [0.09, FIRE_Y - 0.08], [0, FIRE_Y - 0.09]], { segments: 10 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      stick(b, [Math.cos(a) * 0.09, FIRE_Y - 0.1, Math.sin(a) * 0.09], [Math.cos(a) * 0.2, FIRE_Y + 0.1, Math.sin(a) * 0.2], 0.014);
    }
    b.at(translation(0, FIRE_Y + 0.1, 0), () => b.lathe([[0.19, -0.01], [0.205, 0], [0.19, 0.01]], { segments: 12 }));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      stick(b, [Math.cos(a) * 0.2, FIRE_Y + 0.1, Math.sin(a) * 0.2], [0, FIRE_Y + 0.42, 0], 0.01);
    }
    b.setColor(RED_SAILS.coals).setPattern(PATTERN.none).setInk('coals');
    b.lathe([[0.12, FIRE_Y - 0.06], [0.1, FIRE_Y], [0, FIRE_Y + 0.02]], { segments: 8 });
    // A heap of firewood beside it.
    b.setColor(RED_SAILS.log).setPattern(PATTERN.planks).setInk('firewood');
    for (let i = 0; i < 4; i++) stick(b, [0.62, 0.05 + (i > 2 ? 0.09 : 0), -0.2 + (i % 3) * 0.1], [0.98, 0.05 + (i > 2 ? 0.09 : 0), -0.24 + (i % 3) * 0.1], 0.045);
    return b.build();
  });
}

/** A drying rack (see the header): about 1.2 along X, 0.75 tall. */
export function rackMesh(): MeshData {
  return cached('rs-rack', () => {
    const b = new MeshBuilder({ ink: 'rs-rack' });
    b.setColor(RED_SAILS.logDark).setPattern(PATTERN.planks).setInk('trestles');
    for (const x of [-0.55, 0.55]) {
      stick(b, [x, 0, -0.22], [x, 0.74, 0], 0.035);
      stick(b, [x, 0, 0.22], [x, 0.74, 0], 0.035);
    }
    b.setColor(RED_SAILS.log).setInk('pole');
    stick(b, [-0.66, 0.72, 0], [0.66, 0.72, 0], 0.04);
    // The catch hung in pairs by their tails.
    b.setPattern(PATTERN.none);
    for (let k = 0; k < 6; k++) {
      const x = -0.4 + k * 0.16;
      b.setColor(RED_SAILS.rope).setInk('strings');
      stick(b, [x, 0.71, 0], [x, 0.62, 0], 0.008);
      b.setColor(RED_SAILS.fish).setInk('fish');
      b.at(compose(translation(x, 0.49, 0), rotationZ(0.06 * (k % 2 ? 1 : -1))), () => ball(b, 0, 0, 0, 0.035, 0.12, 0.018, 6, 4));
    }
    // A net over the far end, hanging in two folds.
    b.setColor(RED_SAILS.net).setPattern(PATTERN.cloth).setInk('net');
    const net = (z: number): void => {
      const pts: Vec3[] = [[0.42, 0.72, z], [0.66, 0.72, z], [0.68, 0.18, z * 2.2], [0.4, 0.28, z * 2.2]];
      b.quad(pts[0]!, pts[1]!, pts[2]!, pts[3]!);
      b.quad(pts[3]!, pts[2]!, pts[1]!, pts[0]!);
    };
    net(0.03);
    net(-0.03);
    return b.build();
  });
}

/** Their banner's pole: tall, tarred, an iron spike, on a heap of stones. */
export function rsPoleMesh(): MeshData {
  return cached('rs-pole', () => {
    const b = new MeshBuilder({ ink: 'rs-pole' });
    b.setColor('#cfc6b6').setPattern(PATTERN.rock).setInk('foot');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      b.at(translation(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1), () => b.lathe([[0.07, 0], [0.065, 0.06], [0, 0.09]], { segments: 6 }));
    }
    b.setColor(RED_SAILS.tar).setPattern(PATTERN.planks).setInk('pole');
    b.lathe([[0.045, 0], [0.035, POLE_H * 0.5], [0.026, POLE_H]], { segments: 7, capTop: true });
    b.setColor(RED_SAILS.iron).setPattern(PATTERN.metal).setInk('spike');
    b.lathe([[0.03, POLE_H], [0.035, POLE_H + 0.03], [0, POLE_H + 0.2]], { segments: 6 });
    return b.build();
  });
}

/**
 * Their banner, flying to +X from its hoist (y = 0 down to −BANNER_HOIST): five stripes red and cream, the raven
 * black across the middle, the fly cut into three tongues. It ripples with the wind (sway).
 */
export function rsBannerMesh(): MeshData {
  return cached('rs-banner', () => {
    const b = new MeshBuilder({ ink: 'rs-banner' });
    const hoist = BANNER_HOIST, fly = BANNER_FLY;
    const strips = 10, rows = 5;
    const pt = (t: number, v: number, side: number): Vec3 => [t * fly, -v * hoist - t * t * hoist * 0.18, Math.sin(t * Math.PI * 2.4) * 0.05 * (0.25 + t) + side * 0.005];
    b.setPattern(PATTERN.cloth);
    b.setSway((x) => Math.min(1, Math.max(0, x / fly)));
    for (let i = 0; i < strips; i++) {
      const t0 = i / strips, t1 = (i + 1) / strips;
      for (let r = 0; r < rows; r++) {
        // The fly's three tongues: the rows between them stop short of the end.
        if ((r === 1 || r === 3) && i >= strips - 2) continue;
        const v0 = r / rows, v1 = (r + 1) / rows;
        b.setInk(`stripe${r}`).setColor(r % 2 === 0 ? RED_SAILS.red : RED_SAILS.cream);
        b.quad(pt(t0, v1, 1), pt(t1, v1, 1), pt(t1, v0, 1), pt(t0, v0, 1));
        b.quad(pt(t0, v0, -1), pt(t1, v0, -1), pt(t1, v1, -1), pt(t0, v1, -1));
      }
    }
    // The raven, on both faces, a little proud of the cloth.
    b.setInk('raven').setColor(RED_SAILS.raven).setPattern(PATTERN.none);
    const raven: [number, number][] = [[0.45, 0.28], [0.3, 0.2], [0.2, 0.3], [0.34, 0.38], [0.39, 0.52], [0.45, 0.66], [0.51, 0.52], [0.56, 0.38], [0.7, 0.3], [0.6, 0.2]];
    for (const side of [1, -1]) {
      const pts = raven.map(([u, v]) => {
        const p = pt(u, v, side * 2.2);
        return p;
      });
      b.polygon(side > 0 ? [...pts].reverse() : pts);
    }
    b.setSway(0);
    return b.build();
  });
}

/** Chocks and props a hauled-out ship rests on (her keel along Z, the props under her bilges). */
export function cradleMesh(): MeshData {
  return cached('rs-cradle', () => {
    const b = new MeshBuilder({ ink: 'rs-cradle' });
    b.setColor(RED_SAILS.logDark).setPattern(PATTERN.planks).setInk('chocks');
    for (const z of [-1.4, 0, 1.4]) stick(b, [-0.5, 0.06, z], [0.5, 0.06, z], 0.11, 0.1);
    b.setColor(RED_SAILS.log).setInk('props');
    for (const z of [-0.9, 0.9]) for (const s of [1, -1]) stick(b, [s * 0.95, 0, z], [s * 0.55, 0.42, z], 0.05);
    return b.build();
  });
}

/** Thatch, and the stones of a footing. */
const THATCH = '#b8995b';
const THATCH_DARK = '#9c7f48';
const FOOTING = '#cfc6b6';
/** The watchtower's platform over the ground. */
export const TOWER_DECK = 1.75;

/**
 * A pitched roof along X over a building `w` wide (Z), `l` long, its eaves at `y0`, its ridge `rise` over them; the
 * gable ends under it boarded up to the ridge in `wall`, a dark vent under each peak.
 */
function roof(b: MeshBuilder, l: number, w: number, y0: number, rise: number, wall: string, over = 0.16): void {
  const half = w / 2 + over;
  const slope = Math.hypot(half, rise);
  const a = Math.atan2(rise, half);
  // The gables: the end walls carried up under the slopes (their tops lie inside the thatch).
  const top = y0 + rise - 0.03;
  for (const sx of [1, -1]) {
    const x = (sx * l) / 2;
    const p: Vec3 = [x, y0, w / 2], q: Vec3 = [x, y0, -w / 2], r: Vec3 = [x, top, 0];
    b.setColor(wall).setPattern(PATTERN.planks).setInk('gable');
    if (sx > 0) b.tri(p, q, r);
    else b.tri(q, p, r);
    b.setColor(RED_SAILS.tar).setPattern(PATTERN.none).setInk('vent');
    b.boxAt([x + sx * 0.004, y0 + rise * 0.42, 0], [0.012, rise * 0.2, 0.1]);
  }
  b.setColor(THATCH).setPattern(PATTERN.thatch).setInk('roof');
  for (const s of [1, -1]) {
    // Each slope a thick slab from the eave up to the ridge.
    b.at(compose(translation(0, y0 + rise / 2, (s * half) / 2), rotationX(s * a)), () => b.boxAt([0, -0.05, 0], [l + 2 * over, 0.1, slope]));
  }
  b.setColor(THATCH_DARK).setPattern(PATTERN.planks).setInk('ridge');
  stick(b, [-l / 2 - over - 0.05, y0 + rise + 0.03, 0], [l / 2 + over + 0.05, y0 + rise + 0.03, 0], 0.07);
}

/** Crossed gable boards at x = ±(l/2 + over) carved into curls over the ridge. */
function gableHorns(b: MeshBuilder, l: number, w: number, y0: number, rise: number, over = 0.16): void {
  const half = w / 2 + over;
  b.setColor(RED_SAILS.tar).setPattern(PATTERN.planks).setInk('horns');
  for (const sx of [1, -1]) {
    const x = sx * (l / 2 + over + 0.02);
    for (const s of [1, -1]) {
      stick(b, [x, y0 - 0.02, s * half], [x, y0 + rise + 0.22, -s * 0.16], 0.05, 0.035);
      b.at(translation(x, y0 + rise + 0.24, -s * 0.2), () => ball(b, 0, 0, 0, 0.05, 0.05, 0.05, 6, 4));
    }
  }
}

/** Their hall (see the header): about 2.7 long, 1.25 wide. */
export function longhouseMesh(): MeshData {
  return cached('rs-longhouse', () => {
    const b = new MeshBuilder({ ink: 'rs-longhouse' });
    const L = 2.7, W = 1.25, H = 0.52;
    b.setColor(FOOTING).setPattern(PATTERN.rock).setInk('footing');
    b.boxAt([0, 0, 0], [L + 0.1, 0.08, W + 0.1], { skip: ['bottom'] });
    b.setColor(RED_SAILS.logDark).setPattern(PATTERN.planks).setInk('walls');
    b.boxAt([0, 0.08, 0], [L, H, W], { skip: ['bottom'] });
    // The red band under the eaves, all round.
    b.setColor(RED_SAILS.red).setPattern(PATTERN.none).setInk('band');
    b.boxAt([0, 0.08 + H - 0.08, 0], [L + 0.02, 0.06, W + 0.02], { skip: ['bottom'] });
    // Corner posts.
    b.setColor(RED_SAILS.tar).setPattern(PATTERN.planks).setInk('posts');
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.boxAt([(sx * L) / 2, 0.06, (sz * W) / 2], [0.09, H + 0.04, 0.09]);
    roof(b, L, W, 0.08 + H, 0.62, RED_SAILS.logDark);
    gableHorns(b, L, W, 0.08 + H, 0.62);
    // The door, its frame, and a shield hung beside it.
    b.setColor(RED_SAILS.tar).setPattern(PATTERN.planks).setInk('door');
    b.boxAt([0, 0.08, W / 2 + 0.005], [0.3, 0.42, 0.03]);
    b.setColor(RED_SAILS.log).setInk('door-frame');
    b.boxAt([0, 0.5, W / 2 + 0.02], [0.4, 0.05, 0.04]);
    b.at(translation(0.42, 0.36, W / 2 + 0.03), () => drawShield(b, 0.13, SHIELD_PAIRS[0]!, 'door-shield'));
    b.at(translation(-0.42, 0.36, W / 2 + 0.03), () => drawShield(b, 0.13, SHIELD_PAIRS[1]!, 'door-shield'));
    // The smoke hole: a little hood on the ridge.
    b.setColor(THATCH_DARK).setPattern(PATTERN.planks).setInk('smoke-hole');
    b.boxAt([0.5, 0.08 + H + 0.6, 0], [0.26, 0.1, 0.22]);
    return b.build();
  });
}

/** A hut in the same hand: about 1.0 long, 0.85 wide. */
export function hutMesh(): MeshData {
  return cached('rs-hut', () => {
    const b = new MeshBuilder({ ink: 'rs-hut' });
    const L = 0.95, W = 0.82, H = 0.42;
    b.setColor(FOOTING).setPattern(PATTERN.rock).setInk('footing');
    b.boxAt([0, 0, 0], [L + 0.08, 0.06, W + 0.08], { skip: ['bottom'] });
    b.setColor(RED_SAILS.log).setPattern(PATTERN.planks).setInk('walls');
    b.boxAt([0, 0.06, 0], [L, H, W], { skip: ['bottom'] });
    b.setColor(RED_SAILS.tar).setInk('posts');
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.boxAt([(sx * L) / 2, 0.05, (sz * W) / 2], [0.07, H + 0.03, 0.07]);
    // The door is on a long side: the roof runs along X.
    roof(b, L, W, 0.06 + H, 0.45, RED_SAILS.log, 0.12);
    gableHorns(b, L, W, 0.06 + H, 0.45, 0.12);
    b.setColor(RED_SAILS.tar).setPattern(PATTERN.planks).setInk('door');
    b.boxAt([0, 0.06, W / 2 + 0.005], [0.24, 0.34, 0.03]);
    return b.build();
  });
}

/** Their watchtower (see the header): about 0.9 square, its roof's peak about 2.45 up. */
export function watchtowerMesh(): MeshData {
  return cached('rs-watchtower', () => {
    const b = new MeshBuilder({ ink: 'rs-watchtower' });
    const D = TOWER_DECK, f = 0.46, t = 0.34;
    b.setColor(RED_SAILS.logDark).setPattern(PATTERN.planks).setInk('legs');
    for (const sx of [1, -1]) for (const sz of [1, -1]) stick(b, [sx * f, 0, sz * f], [sx * t, D + 0.62, sz * t], 0.06);
    // Braces crossed on each side, low and high.
    b.setColor(RED_SAILS.log).setInk('braces');
    for (const ax of [1, 0]) for (const s of [1, -1]) {
      const p = (k: number, y: number): Vec3 => {
        const r = f + (t - f) * (y / D);
        return ax ? [s * r, y, k * r] : [k * r, y, s * r];
      };
      stick(b, p(-1, 0.15), p(1, D * 0.55), 0.035);
      stick(b, p(1, 0.15), p(-1, D * 0.55), 0.035);
      stick(b, p(-1, D * 0.55), p(1, D - 0.05), 0.035);
    }
    // The platform and its rail.
    b.setColor(RED_SAILS.plank).setPattern(PATTERN.planks).setInk('deck');
    b.boxAt([0, D, 0], [0.98, 0.07, 0.98]);
    b.setColor(RED_SAILS.log).setInk('rail');
    const R = 0.46, RY = D + 0.07, RT = D + 0.32;
    for (const ax of [1, 0]) for (const s of [1, -1]) {
      const at = (k: number, y: number): Vec3 => (ax ? [s * R, y, k] : [k, y, s * R]);
      // The ladder's side (+Z) is left open between two posts at its head.
      const open = !ax && s > 0;
      if (open) {
        for (const k of [-1, 1]) {
          stick(b, at(k * R, RT), at(k * 0.2, RT), 0.03);
          stick(b, at(k * 0.2, RY), at(k * 0.2, RT + 0.03), 0.03);
        }
      } else {
        stick(b, at(-R, RT), at(R, RT), 0.03);
        stick(b, at(0, RY), at(0, RT), 0.026);
      }
      // A post at each corner (once each: on the X sides).
      if (ax) for (const k of [-1, 1]) stick(b, at(k * R, RY), at(k * R, RT + 0.03), 0.034);
    }
    // A little roof of planks on the corner legs, their striped cloth hung under its eaves.
    b.setColor(RED_SAILS.tar).setPattern(PATTERN.planks).setInk('roof');
    b.lathe([[0.72, D + 0.62], [0.68, D + 0.66], [0, D + 0.98]], { segments: 4, smooth: false, start: Math.PI / 4 });
    b.setPattern(PATTERN.cloth);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      b.setInk(`valance${k}`).setColor(k % 2 ? RED_SAILS.cream : RED_SAILS.red);
      b.at(rotationY(a), () => b.boxAt([0, D + 0.5, 0.49], [0.95, 0.12, 0.012]));
    }
    // The ladder up the +Z side.
    b.setColor(RED_SAILS.logDark).setPattern(PATTERN.none).setInk('ladder');
    for (const sx of [1, -1]) stick(b, [sx * 0.14, 0, 0.95], [sx * 0.14, D + 0.08, 0.5], 0.025);
    for (let k = 1; k < 7; k++) {
      const u = k / 7;
      stick(b, [0.14, D * u, 0.95 - 0.45 * u], [-0.14, D * u, 0.95 - 0.45 * u], 0.018);
    }
    return b.build();
  });
}

/** A timber pier `n` columns long along +Z from z = 0, 0.9 wide, its deck at CELL_H (see the header). */
export function jettyMesh(n: number): MeshData {
  return cached(`rs-jetty-${n}`, () => {
    const b = new MeshBuilder({ ink: 'rs-jetty' });
    const W = 0.9, T = 0.06;
    // The planks across, each its own length a little.
    b.setColor(RED_SAILS.plank).setPattern(PATTERN.planks).setInk('deck');
    for (let z = 0.06; z < n - 0.02; z += 0.19) b.boxAt([(h1(z * 10, 5) - 0.5) * 0.04, CELL_H - T, z + 0.08], [W - h1(z * 10, 6) * 0.06, T, 0.17]);
    // Two stringers under them, and the piles in the water every column, braced.
    b.setColor(RED_SAILS.logDark).setInk('stringers');
    for (const x of [-0.32, 0.32]) b.boxAt([x, CELL_H - T - 0.08, n / 2], [0.07, 0.08, n]);
    b.setInk('piles');
    for (let z = 0.5; z < n + 0.01; z += 1) for (const x of [-0.4, 0.4]) {
      b.at(translation(x, SEA_Y - 0.45, z), () => b.lathe([[0.055, 0], [0.05, CELL_H - T - SEA_Y + 0.45]], { segments: 6 }));
    }
    // The mooring post at its head, a coil of rope on it.
    b.setColor(RED_SAILS.tar).setInk('post');
    b.at(translation(0.33, CELL_H - T, n - 0.15), () => b.lathe([[0.06, 0], [0.06, 0.32], [0.04, 0.36], [0, 0.37]], { segments: 7 }));
    b.setColor(RED_SAILS.rope).setPattern(PATTERN.cloth).setInk('rope');
    b.at(translation(0.33, CELL_H - T + 0.2, n - 0.15), () => b.lathe([[0.065, -0.03], [0.08, 0], [0.065, 0.03]], { segments: 8 }));
    return b.build();
  });
}

/**
 * (Neighbours 06) The pieces a nation's home is planned from, by name: a nation's entry
 * (src/life/lights/nations/<name>/) lists its home as these, and nothing else is a nation's piece.
 */
export const NATION_PIECES = {
  palisade: palisadeMesh,
  gate: gatePostsMesh,
  leaf: gateLeafMesh,
  watchfire: watchfireMesh,
  rack: rackMesh,
  pole: rsPoleMesh,
  banner: rsBannerMesh,
  cradle: cradleMesh,
  longhouse: longhouseMesh,
  hut: hutMesh,
  tower: watchtowerMesh,
  jetty: jettyMesh,
} as const;
/** One piece of a nation's home, by name. */
export type NationPart = keyof typeof NATION_PIECES;
