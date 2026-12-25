// The hit's and the big splash's own drawings (Fighting 19), in the game's hand: soft shapes in the warm palette,
// purpose-made, used only by ./hit.ts. Owner: Fighting.
//
//   burst     a cartoon star of light, eight uneven points: cream at the heart, the lamp's yellow, a warm orange rim.
//             Flat, drawn square to the eye (both faces), 1 across. Self-lit, so it reads by day and by night
//   bang      the "!" over a struck ship: a golden bar and dot (red is a landing shot's and her target's alone, Fighting 35) inked round, flat, both faces, about 1 tall
//   column    a chunky column of white water, 1 tall: a fat foot, a waist, a round head (the crown's drops fly off it)
//   drop      one fat drop of water, about 0.2 across
//   foam      a flat round of foam lying on the water, 1 across
//   chip      a corner of pale stone, about 0.25 across
//   scorch    a ragged black star of soot with a pale pit in it, flat, 1 across, facing +Z
//   clod      a lump of earth thrown up by a ball on land, about 0.25 across

import { compose, scaling, translation, type Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';

type P2 = readonly [number, number];

/** The hit's colours: the lamp's warm light, never a harsh white. */
export const HIT_COLOURS = { heart: '#fff6dc', light: PALETTE.yellow, rim: '#f19a48', bang: '#f7c948', ink: PALETTE.ink } as const;

/** Both faces of a flat picture: drawn as given, then turned half round about Y (its back faces −Z). */
function twoFaced(b: MeshBuilder, draw: (z: number) => void): void {
  draw(0);
  b.at([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1], () => draw(0));
}

/** A flat shape at depth z, wound to face +Z. */
function flat(b: MeshBuilder, ink: string, colour: string, pts: readonly P2[], z: number): void {
  b.setInk(ink).setColor(colour);
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i]!, [x1, y1] = pts[(i + 1) % pts.length]!;
    area += x0 * y1 - x1 * y0;
  }
  const ccw = area >= 0 ? pts : [...pts].reverse();
  b.polygon(ccw.map(([x, y]): Vec3 => [x, y, z]));
}

/** A star's outline: `n` points, each at its own length (`long`), the notches between at `inner`. */
function starPts(n: number, long: readonly number[], inner: number, turn = 0): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = turn + Math.PI / 2 + (i / (n * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? long[(i / 2) % long.length]! : inner;
    out.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return out;
}

/** A round: `n` points at radius r about (x, y). */
function roundPts(x: number, y: number, r: number, n = 14): P2[] {
  return Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r] as const);
}

/** The burst: a cartoon star of light, eight uneven points, 1 across (radius 0.5), facing +Z both ways. */
export function burstMesh(): MeshData {
  return cached('hit-burst', () => {
    const b = new MeshBuilder({ ink: 'hit-burst' });
    b.setPattern(PATTERN.glow);
    const long = [0.5, 0.36, 0.46, 0.33, 0.5, 0.38, 0.44, 0.32];
    twoFaced(b, () => {
      flat(b, 'rim', HIT_COLOURS.rim, starPts(8, long, 0.2), 0);
      flat(b, 'light', HIT_COLOURS.light, starPts(8, long.map((r) => r * 0.74), 0.16, 0.06), 0.004);
      flat(b, 'heart', HIT_COLOURS.heart, roundPts(0, 0, 0.13, 12), 0.008);
    });
    return b.build();
  });
}

/** The "!" over a struck ship: a golden bar and dot (red is a landing shot's and her target's alone, Fighting 35), inked round, flat, both faces, its foot at the origin, 1 tall. */
export function bangMesh(): MeshData {
  return cached('hit-bang', () => {
    const b = new MeshBuilder({ ink: 'hit-bang' });
    b.setPattern(airborne(PATTERN.glow));
    // A bar wider at the top, a little round dot under it.
    const bar = (g: number): P2[] => [[-0.08 - g, 0.3 - g], [0.08 + g, 0.3 - g], [0.13 + g, 1 + g], [-0.13 - g, 1 + g]];
    twoFaced(b, () => {
      flat(b, 'bar-ink', HIT_COLOURS.ink, bar(0.045), 0);
      flat(b, 'dot-ink', HIT_COLOURS.ink, roundPts(0, 0.11, 0.11 + 0.045), 0);
      flat(b, 'bar', HIT_COLOURS.bang, bar(0), 0.006);
      flat(b, 'dot', HIT_COLOURS.bang, roundPts(0, 0.11, 0.11), 0.006);
      flat(b, 'shine', '#fff1c4', [[-0.07, 0.62], [-0.02, 0.62], [-0.03, 0.92], [-0.09, 0.92]], 0.01);
    });
    return b.build();
  });
}

/** A chunky column of white water, 1 tall, its foot at the origin: a fat foot, a waist and a round head. */
export function columnMesh(): MeshData {
  return cached('hit-column', () => {
    const b = new MeshBuilder({ ink: 'hit-column' });
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.foam)).setInk('column');
    // A waist, then the head flaring out like a thrown bowl of water.
    b.lathe([[0.5, 0], [0.36, 0.12], [0.22, 0.38], [0.2, 0.58], [0.28, 0.74], [0.4, 0.86], [0.34, 0.95], [0.16, 1], [0, 1.01]], { segments: 14 });
    // Lumps round the flared head and a few hanging off it, so it reads as thrown water, not a post. (Flat here: the
    // column is drawn near three times as tall as it is wide, which rounds them.)
    b.setInk('lumps');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3, out = i % 2 ? 0.46 : 0.38;
      smoothBall(b, Math.cos(a) * out, 0.86 + (i % 3) * 0.05 - (i % 2) * 0.1, Math.sin(a) * out, 0.14, 0.07, 0.14, 8, 5);
    }
    b.setInk('skirt').setColor('#dff0f4');
    b.lathe([[0.62, 0], [0.5, 0.06], [0.36, 0.04]], { segments: 16 });
    return b.build();
  });
}

/** One fat drop of water, about 0.2 across, its middle at the origin. */
export function dropMesh(): MeshData {
  return cached('hit-drop', () => {
    const b = new MeshBuilder({ ink: 'hit-drop' });
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.none)).setInk('drop');
    smoothBall(b, 0, 0, 0, 0.1, 0.12, 0.1, 8, 5);
    return b.build();
  });
}

/** A flat round of foam on the water, 1 across, a hair over the origin. */
export function foamMesh(): MeshData {
  return cached('hit-foam', () => {
    const b = new MeshBuilder({ ink: 'hit-foam' });
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.foam)).setInk('foam');
    b.lathe([[0.5, 0], [0.44, 0.02], [0.2, 0.03], [0, 0.03]], { segments: 18 });
    return b.build();
  });
}

/** A lump of earth thrown up by a ball on land, about 0.25 across, its middle at the origin. */
export function clodMesh(): MeshData {
  return cached('hit-clod', () => {
    const b = new MeshBuilder({ ink: 'hit-clod' });
    b.setColor('#9b7a55').setPattern(airborne(PATTERN.none)).setInk('clod');
    b.at(compose(translation(0, 0, 0), scaling(1, 0.8, 1)), () => smoothBall(b, 0, 0, 0, 0.12, 0.1, 0.11, 7, 4));
    b.setInk('grass').setColor('#8faa5c');
    smoothBall(b, 0.03, 0.07, 0.01, 0.07, 0.04, 0.07, 6, 3);
    return b.build();
  });
}

/** A corner of pale stone knocked off a wall, about 0.25 across, its middle at the origin. */
export function chipMesh(): MeshData {
  return cached('stone-chip', () => {
    const b = new MeshBuilder({ ink: 'stone-chip' });
    b.setColor('#e9dfcd').setPattern(airborne(PATTERN.none)).setInk('chip');
    const top: Vec3 = [0.02, 0.12, 0], foot: Vec3 = [-0.01, -0.09, 0.02];
    const ring: Vec3[] = [[0.14, 0.01, 0.03], [0.03, -0.02, 0.12], [-0.12, 0.02, 0.06], [-0.09, -0.01, -0.09], [0.07, 0.02, -0.11]];
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      b.polygon([top, q, p]);
      b.polygon([foot, p, q]);
    });
    return b.build();
  });
}

/** Soot on a wall where a ball burst: a soft uneven smudge licking upward, a pale pit in its middle; flat, 1 across, facing +Z. */
export function scorchMesh(): MeshData {
  return cached('stone-scorch', () => {
    const b = new MeshBuilder({ ink: 'stone-scorch' });
    b.setPattern(airborne(PATTERN.none));
    const smudge = (r: number, uneven: number, up: number, seed: number): P2[] =>
      Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * Math.PI * 2, s = Math.sin(a);
        const k = r * (1 + uneven * (0.6 * Math.sin(a * 5 + seed) + 0.4 * Math.sin(a * 9 + seed * 2.3)));
        return [Math.cos(a) * k, s * k * (s > 0 ? 1 + up : 0.9)] as const;
      });
    flat(b, 'scorch', '#91847f', smudge(0.44, 0.1, 0.3, 1), 0);
    flat(b, 'scorch', '#655a5c', smudge(0.31, 0.12, 0.25, 2.4), 0.012);
    flat(b, 'scorch', '#4a4246', smudge(0.19, 0.12, 0.1, 4), 0.024);
    flat(b, 'pit', '#d9cdbb', roundPts(0.01, -0.01, 0.075, 7), 0.036);
    return b.build();
  });
}
