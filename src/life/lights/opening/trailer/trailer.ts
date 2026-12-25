// The opening film, "The lights went out" (Slice 07): drawn, not filmed. Owner: Slice.
//
// Three acts on one clock (./beats.ts): the night (./night.ts), the storm (./storm.ts), drawn by the ink stage (../../films/ink) on a
// canvas of its own over the page; and the morning, which is the game's own beach, uncovered as the paper is washed away.

import { arm } from '../../films/ink/arm';
import { hue, type V3 } from '../../films/ink/maths';
import type { Packed } from '../../films/ink/pack';
import { InkStage, type Thing } from '../../films/ink/stage';
import { STORM } from './looks';
import { NIGHT, Night } from './night';
import { boatOf, pair, seats, type Boat } from './props';
import type { SetOut } from './sets.worker';
import { Storm, STORM_AT } from './storm';

const WHITE = hue('#fffdf6');
/** Seconds of the film, one in each of its shots; the milliseconds, at most, they are rehearsed for. */
const SHOTS = [4.3, 8, 11.9, ...[0.05, 0.9, 2, 3.1, 4.1, 5.4, 7, 7.7, 8.3, 8.7, 9.2, 11.2].map((s) => STORM_AT.from + s)], PATIENCE = 1500;

export interface Props {
  boat: { hull: Thing; mast: Thing; sail: Thing; lamp: Thing; at: Boat };
  two: Thing[];
  up: Thing[];
  arms: Thing[];
  seats: V3[];
}

export class Trailer {
  readonly ink: InkStage;
  readonly storm: Storm;
  readonly night: Night;
  readonly props: Props;
  private worker: Worker | null;
  private broken = false;

  constructor(parent: HTMLElement, seed: number) {
    this.ink = new InkStage(parent);
    const th = (p: Packed): Thing => this.ink.thing(p), b = boatOf();
    this.props = { boat: { hull: th(b.hull), mast: th(b.mast), sail: th(b.sail), lamp: th(b.lamp), at: b }, two: pair(seed, 'sit').map(th), up: pair(seed, 'look').map(th), arms: [0, 1, 2, 3, 4, 5].map((i) => th(arm(i))), seats: seats() };
    this.storm = new Storm(this.ink, this.props);
    this.night = new Night(this.ink, this.props);
    this.worker = new Worker(new URL('./sets.worker.ts', import.meta.url), { type: 'module' });
    this.worker.addEventListener('message', (e: MessageEvent<SetOut>) => {
      this.night.take(e.data);
      this.worker?.terminate();
      this.worker = null;
    });
    this.worker.addEventListener('error', () => (this.broken = true));
    this.worker.postMessage('great');
  }

  /** It can begin: its programs are built. (Its first seconds are black water and one lantern: the lighthouse may still be on its way.) */
  ready(): boolean {
    return this.ink.ready() && this.rehearsed();
  }
  /**
   * Each shot is drawn once before the film begins, one a call, under the veil: the card makes what it draws a shot with the first time
   * it is asked (a quarter of a second at the great wave), and that is not to be seen. Never for longer than PATIENCE: a slow machine
   * begins with what it has.
   */
  private rehearsed(): boolean {
    if (this.shots === SHOTS.length) return true;
    const now = performance.now();
    this.began ||= now;
    if (now - this.began > PATIENCE) this.shots = SHOTS.length;
    else this.draw(SHOTS[this.shots++]!);
    return false;
  }
  private shots = 0;
  private began = 0;
  /** All that it shows is there: the clock does not go past the lamp's lighting before. */
  whole(): boolean {
    return this.night.has;
  }
  /** It cannot go on: the card has let go of it, or the lighthouse will not come. */
  lost(): boolean {
    return this.broken || this.ink.gl.isContextLost();
  }

  /** `white` 0 to 1: the paper coming over it (a tap: the rest is left for the morning). */
  draw(t: number, white = 0): void {
    const page = t < NIGHT.end ? this.night.draw(t) : this.storm.draw(t);
    if (white > 0) page.fade = { k: white, colour: WHITE };
    this.ink.end(page);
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

  /** The bare paper; `gone` 0 whole to 1 washed away, what is under it showing through. */
  paper(gone: number): void {
    this.ink.begin({ eye: [0, 0, 0], at: [0, 0, -1], fov: 40 }, { ...STORM.look, sun: STORM.sun }, 0);
    this.ink.end({ fade: { k: 1, colour: WHITE }, wash: { k: gone, size: 0.55 }, paper: 0.012 });
  }

  release(): void {
    this.worker?.terminate();
    this.ink.release();
  }
}
