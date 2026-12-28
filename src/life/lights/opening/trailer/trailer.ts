// The opening film, "The lights went out" (Slice 07, 09): drawn, not filmed. Owner: Slice.
//
// One world (./way.ts its numbers, ./world.ts its drawing), drawn by the ink stage (../../films/ink) on a canvas of its own over the page,
// from her lantern in the dark to the wave that falls behind her and carries her in (./landing.ts); from there the game's own picture is seen
// through the same eye wherever the drawn one has opened.

import type { EyePose } from '@/render/api';
import { arm } from '../../films/ink/arm';
import type { V3 } from '../../films/ink/maths';
import type { Packed } from '../../films/ink/pack';
import { InkStage, type Thing } from '../../films/ink/stage';
import { FILM } from './beats';
import { boatOf, pair, plank, seats, type Boat } from './props';
import { type Tower, towerFile } from './tower';
import { AT } from './way';
import { ahead, BAY, bayOf, laid, other, toGame, type Laid, type Shore } from './landing';
import { World } from './world';

/** What its first picture is drawn with. */
const FIRST = ['page', 'sea', 'sky', 'thing', 'stroke', 'puff'] as const;
/** Seconds of the film, one for each thing it draws and no more: the lamp waits for them all. */
const SHOTS = [AT.pass[0], AT.pass[2], AT.sail, AT.bolt + 0.05, AT.under, AT.eye, AT.blow + 0.01, AT.blow + 0.3, AT.grip + 0.5, AT.thrown + 0.4, AT.lands + 0.4, AT.over + 0.4, AT.falls + 0.5, AT.broke + 0.2, FILM.touch, FILM.hers + 0.3];

export interface Props {
  boat: { hull: Thing; mast: Thing; sail: Thing; lamp: Thing; at: Boat };
  two: Thing[];
  up: Thing[];
  arm: Thing;
  plank: Thing;
  seats: V3[];
}

export class Trailer {
  readonly ink: InkStage;
  readonly world: World;
  readonly props: Props;
  /** The lighthouse, read but not on the card yet; and whether it never will be (the film goes on without). */
  private tower: Tower | null = null;
  private missing = false;

  constructor(parent: HTMLElement, seed: number) {
    this.ink = new InkStage(parent);
    const th = (p: Packed): Thing => this.ink.thing(p), b = boatOf();
    this.props = { boat: { hull: th(b.hull), mast: th(b.mast), sail: th(b.sail), lamp: th(b.lamp), at: b }, two: pair(seed, 'sit').map(th), up: pair(seed, 'look').map(th), arm: th(arm()), plank: th(plank()), seats: seats() };
    this.world = new World(this.ink, this.props);
    towerFile().then((t) => (this.tower = t), (error: unknown) => {
      this.missing = true;
      console.warn('the opening film has no lighthouse', error);
    });
  }

  /** It can begin: what draws black water and one lantern is built. The rest is made behind them (`behind`). */
  first(): boolean {
    return this.ink.ready(FIRST);
  }
  /** All of it can be drawn (the clock waits a moment for that before the lamp is lit, and goes on without what is still missing). */
  whole(): boolean {
    return this.ink.ready() && (this.world.has || this.missing) && this.shots === SHOTS.length;
  }
  /**
   * Asked each frame in the dark until it is whole. The lighthouse is set up as soon as it has come. Each picture is drawn once before it is seen, one in two frames, and drawn over at once by the
   * dark: the card makes what it draws it with the first time it is asked (a quarter of a second at the great wave).
   */
  behind(): void {
    if (this.tower) {
      this.world.take(this.tower);
      this.tower = null;
    }
    if (this.shots < SHOTS.length && this.ink.ready() && this.turn++ % 2 === 0) this.draw(SHOTS[this.shots++]!);
  }
  private shots = 0;
  private turn = 0;
  /** It cannot go on: the card has let go of it. */
  lost(): boolean {
    return this.ink.gl.isContextLost();
  }

  /** The beach it comes to, told each frame (null: not there yet). Which way round the picture is is settled while it is still dark. */
  land(shore: Shore | null, t: number): void {
    this.shore = shore;
    if (shore && (t < AT.lit[0] + 0.1 || !this.laid) && t < AT.falls) {
      const l = laid(shore, other(shore));
      if (!this.laid || l.to[0] !== this.laid.to[0] || l.to[1] !== this.laid.to[1] || l.flip !== this.laid.flip) this.ink.shore(bayOf(l, shore.ground), BAY.wide, BAY.long);
      this.laid = l;
    }
  }
  shore: Shore | null = null;
  private laid: Laid | null = null;
  get flip(): boolean {
    return this.laid?.flip ?? false;
  }

  /** The game's own view at `t`: the drawn picture's eye, set down in the game's world (null: the beach has its own). */
  view(t: number): EyePose | null {
    if (t < FILM.under || t >= FILM.sand || !this.laid || !this.shore) return null;
    return toGame(this.laid, this.world.landing(t, this.shore, this.laid)?.eye ?? this.world.eye(t), this.ink.aspect);
  }
  draw(t: number): void {
    this.ink.eased = t >= FILM.under;
    const page = this.world.draw(t, this.world.landing(t, this.shore, this.laid), this.flip, ahead(t, this.shore, this.laid), this.shore);
    page.flip = this.flip;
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

  release(): void {
    this.ink.release();
  }
}
