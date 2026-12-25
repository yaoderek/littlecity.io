// The opening film, "The lights went out" (Slice 07, 09): drawn, not filmed. Owner: Slice.
//
// One world (./way.ts its numbers, ./world.ts its drawing), drawn by the ink stage (../../films/ink) on a canvas of its own over the page,
// from her lantern in the dark to the wave that falls on her; and that wave's own foam, which slides up the game's beach and draws back
// off it, the game's picture showing where it has gone.

import type { EyePose } from '@/render/api';
import { arm } from '../../films/ink/arm';
import { clamp, lerp, smooth, type V3 } from '../../films/ink/maths';
import type { Packed } from '../../films/ink/pack';
import { type Foam, InkStage, type Thing } from '../../films/ink/stage';
import { FILM } from './beats';
import { boatOf, pair, seats, type Boat } from './props';
import type { SetOut } from './sets.worker';
import { AT } from './way';
import { type Landing, World } from './world';

const DEG = Math.PI / 180;
/** What its first picture is drawn with. */
const FIRST = ['page', 'sea', 'sky', 'thing', 'stroke', 'puff'] as const;
/** Seconds of the film, one for each thing it draws. */
const SHOTS = [AT.pass[0], AT.pass[1], AT.pass[2], AT.sail, AT.bow, AT.speck, AT.bolt + 0.05, AT.under, AT.eye, AT.arm, AT.blow, AT.cups, AT.look, AT.thrown + 0.4, AT.still, AT.falls + 0.6, FILM.white + 0.3];

/** The game's own beach as the foam finds it: its eye, where her hull lies in it, the water's edge and the way the water comes, the ground's height, the lantern in the sand. */
export interface Shore {
  eye: EyePose;
  her: { x: number; y: number; z: number; yaw: number; pitch: number; roll: number };
  edge: { x: number; z: number };
  dir: { x: number; z: number };
  ground: number;
  lamp: V3;
}
const raysOf = (e: EyePose, aspect: number): { right: V3; up: V3; fwd: V3; tan: number } => {
  const y = e.yaw * DEG, p = e.pitch * DEG, tan = Math.tan((e.fov * DEG) / 2), c = Math.cos(p), s = Math.sin(p), r = tan * aspect;
  return { right: [Math.cos(y) * r, 0, -Math.sin(y) * r], up: [Math.sin(y) * s * tan, c * tan, Math.cos(y) * s * tan], fwd: [-Math.sin(y) * c, s, -Math.cos(y) * c], tan };
};
/** Where a point stands on the game's picture (-1 to 1 each way). */
const seenAt = (e: EyePose, aspect: number, p: V3): [number, number] => {
  const { right, up, fwd, tan } = raysOf(e, aspect), d: V3 = [p[0] - e.eye[0], p[1] - e.eye[1], p[2] - e.eye[2]], far = d[0] * fwd[0] + d[1] * fwd[1] + d[2] * fwd[2], r2 = (tan * aspect) ** 2;
  return [(d[0] * right[0] + d[2] * right[2]) / r2 / far, (d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) / (tan * tan) / far];
};

export interface Props {
  boat: { hull: Thing; mast: Thing; sail: Thing; lamp: Thing; at: Boat };
  two: Thing[];
  up: Thing[];
  arms: Thing[];
  seats: V3[];
}

export class Trailer {
  readonly ink: InkStage;
  readonly world: World;
  readonly props: Props;
  private worker: Worker | null;
  private broken = false;

  constructor(parent: HTMLElement, seed: number) {
    this.ink = new InkStage(parent);
    const th = (p: Packed): Thing => this.ink.thing(p), b = boatOf();
    this.props = { boat: { hull: th(b.hull), mast: th(b.mast), sail: th(b.sail), lamp: th(b.lamp), at: b }, two: pair(seed, 'sit').map(th), up: pair(seed, 'look').map(th), arms: [0, 1, 2, 3, 4, 5].map((i) => th(arm(i))), seats: seats() };
    this.world = new World(this.ink, this.props);
    this.worker = new Worker(new URL('./sets.worker.ts', import.meta.url), { type: 'module' });
    this.worker.addEventListener('message', (e: MessageEvent<SetOut>) => {
      this.world.take(e.data);
      this.worker?.terminate();
      this.worker = null;
    });
    this.worker.addEventListener('error', () => (this.broken = true));
    this.worker.postMessage('great');
  }

  /** It can begin: what draws black water and one lantern is built. The rest is made behind them (`behind`). */
  first(): boolean {
    return this.ink.ready(FIRST);
  }
  /** All of it can be drawn: the clock does not go past the lamp's lighting before. */
  whole(): boolean {
    return this.ink.ready() && this.world.has && this.shots === SHOTS.length;
  }
  /**
   * Asked each frame until it is whole. Each picture is drawn once before it is seen, one in three frames, and drawn over at once by the
   * dark: the card makes what it draws it with the first time it is asked (a quarter of a second at the great wave).
   */
  behind(): void {
    if (this.shots < SHOTS.length && this.ink.ready() && this.world.has && this.turn++ % 3 === 0) this.show(SHOTS[this.shots++]!);
  }
  private shots = 0;
  private turn = 0;
  /** It cannot go on: the card has let go of it, or the lighthouse will not come. */
  lost(): boolean {
    return this.broken || this.ink.gl.isContextLost();
  }

  /** The beach it comes to, told each frame (null: not there yet). Which way round the picture is is settled while it is still dark. */
  land(shore: Shore | null, t: number): void {
    if (!shore) return;
    this.shore = shore;
    const { eye, her } = shore, c = Math.cos(her.yaw), s = Math.sin(her.yaw), into = (x: number, y: number, z: number): V3 => [x * c - z * s, y, x * s + z * c];
    const off = into(eye.eye[0] - her.x, eye.eye[1] - her.y, eye.eye[2] - her.z), way = into(...raysOf(eye, 1).fwd);
    // (The film's eye stands on her left hand. Where the game's stands on her right, the whole film is seen in a mirror, and nobody knows.)
    if (t < AT.lit[0] + 0.1 || !this.landing) this.flip = off[0] > 0;
    const m = off[0] > 0 ? -1 : 1, narrow = this.ink.aspect < 1.15 ? Math.min(1.7, Math.sqrt(1.15 / this.ink.aspect) * 1.06) : 1;
    // (From the wrong side, told too late: no matching, the foam carries it alone.)
    this.landing = this.flip === off[0] > 0 ? { off: [off[0] * m, off[1], off[2]], way: [way[0] * m, way[1], way[2]], fov: (2 * Math.atan(Math.tan((eye.fov * DEG) / 2) / narrow)) / DEG, pitch: her.pitch, roll: her.roll * m } : null;
  }
  private show(t: number): void {
    if (t < FILM.white) this.draw(t);
    else this.wash(t);
  }
  shore: Shore | null = null;
  flip = false;
  private landing: Landing | null = null;

  /** `white` 0 to 1: the foam comes over it now (a tap: the rest is left for the morning). */
  draw(t: number, white = 0): void {
    const page = this.world.draw(t, this.landing), l = this.world.light;
    const light = { x: clamp(l.x, -1, 1) * (this.flip ? -1 : 1), y: clamp(l.y, -1, 1) };
    page.flip = this.flip;
    const f = white > 0 ? { close: white ** 1.3, day: 0.15 * white, r: lerp(0.16, 0.5, white) } : page.foam ? { close: page.foam.close, day: page.foam.day ?? 0, r: page.foam.glow.r } : null;
    if (f) page.foam = this.foam(t, { close: f.close, day: f.day, glow: { ...light, r: f.r, k: 1 } });
    this.ink.end(page);
  }
  /** Inside the wave, she with it; it runs up the sand, thins, and draws back to the sea off the game's own beach. */
  wash(t: number): void {
    const from = FILM.wash[0], back = clamp((t - from) / (FILM.wash[1] - from)), day = lerp(0.15, 1, smooth(FILM.white + 0.3, from + 1.3, t));
    const page = this.world.tumble(t, this.landing, smooth(FILM.white + 0.5, from + 0.45, t)), l = this.world.light, k = smooth(from + 0.3, from + 1.1, t), to = this.shore ? seenAt(this.shore.eye, this.ink.aspect, this.shore.lamp) : [l.x, l.y];
    page.flip = this.flip;
    page.paper = lerp(0.09, 0.012, day);
    page.foam = this.foam(t, { close: 1, back, day, glow: { x: lerp(clamp(l.x, -1, 1) * (this.flip ? -1 : 1), to[0]!, k), y: lerp(clamp(l.y, -1, 1), to[1]!, k), r: lerp(0.5, 0.3, k), k: 1 - smooth(0.4, 0.6, back) } });
    this.ink.end(page);
  }
  private foam(t: number, f: Foam): Foam {
    const s = this.shore;
    // How far its sheet has run toward the sea (columns): up the sand fast, slower, and back.
    const up = smooth(AT.falls, FILM.wash[0] + 0.3, t), slid = 14 * (1 - up) ** 2 + 15 * smooth(FILM.wash[0] + 0.1, FILM.wash[1] + 0.6, t);
    if (!s) return { ...f, slid };
    const r = raysOf(s.eye, this.ink.aspect), e = s.eye.eye;
    return { ...f, slid, ground: { eye: [e[0] - s.edge.x, Math.max(0.3, e[1] - s.ground), e[2] - s.edge.z], right: r.right, up: r.up, fwd: r.fwd, sea: [-s.dir.x, -s.dir.z], far: (s.her.x - s.edge.x) * s.dir.x + (s.her.z - s.edge.z) * s.dir.z + 3 } };
  }
  /**
   * Told how long the last frame took (ms), it finds its own size: a machine that cannot keep up draws the pictures smaller, a step at a
   * time (never back up in one film: a picture that changes its mind is seen).
   */
  pace(ms: number): void {
    if (ms > 250) return;
    this.took += (ms - this.took) * 0.08;
    if (++this.frames < 40 || this.took < 21) return;
    const least = this.took > 30 ? 0.5 : 0.75;
    if (this.ink.scale <= least) return;
    this.ink.scale = Math.max(least, this.ink.scale * (this.took > 40 ? 0.65 : 0.82));
    this.frames = 0;
  }
  private took = 12;
  private frames = 0;

  release(): void {
    this.worker?.terminate();
    this.ink.release();
  }
}
