// The opening film, "The lights went out" (Slice 07): drawn, not filmed. Owner: Slice.
//
// Thirty-eight seconds on one clock (./beats.ts). The first three acts are drawn by the ink stage (../../films/ink) on a canvas of its
// own over the page; the fourth is the game's own beach, uncovered as the paper is washed away.

import { hue, type V3 } from '../../films/ink/maths';
import type { Packed } from '../../films/ink/pack';
import { InkStage, type Thing } from '../../films/ink/stage';
import { boatOf, pair, seats, serpent, ship, stack, type Boat } from './props';
import type { SetName, SetOut } from './sets.worker';
import { Storm } from './storm';
import { LitWorld } from './world';
import { GOLD } from './looks';

export interface Props {
  boat: { hull: Thing; mast: Thing; sail: Thing; lamp: Thing; at: Boat };
  two: Thing[];
  up: Thing[];
  ship: Thing;
  stacks: Thing[];
  serpent: Thing;
  seats: V3[];
}

export class Trailer {
  readonly ink: InkStage;
  readonly world: LitWorld;
  private readonly storm: Storm;
  private readonly props: Props;
  private worker: Worker | null;
  private done = false;

  constructor(parent: HTMLElement, seed: number, wanted: readonly SetName[] = ['great', 'giant', 'colossus', 'village', 'tree', 'isles']) {
    this.ink = new InkStage(parent);
    const th = (p: Packed): Thing => this.ink.thing(p), b = boatOf();
    this.props = { boat: { hull: th(b.hull), mast: th(b.mast), sail: th(b.sail), lamp: th(b.lamp), at: b }, two: pair(seed, 'sit').map(th), up: pair(seed, 'look').map(th), ship: th(ship()), stacks: [0, 1, 2, 3, 4].map((i) => th(stack(i))), serpent: th(serpent()), seats: seats() };
    this.storm = new Storm(this.ink, this.props);
    this.world = new LitWorld(this.ink, this.props);
    this.worker = new Worker(new URL('./sets.worker.ts', import.meta.url), { type: 'module' });
    this.worker.addEventListener('message', (e: MessageEvent<SetOut | 'done'>) => {
      if (e.data === 'done') {
        this.done = true;
        this.worker?.terminate();
        this.worker = null;
      } else this.world.take(e.data);
    });
    this.worker.postMessage(wanted);
  }

  /** What the film shows first can be drawn. `whole`: everything it ever shows can. */
  ready(whole = false): boolean {
    return this.ink.ready() && (whole ? this.done : this.world.has('great'));
  }

  draw(t: number): void {
    if (t >= 18 && t < 32) return this.ink.end(this.storm.draw(t));
    this.world.draw(t, this.world.eye(t), 0);
    this.ink.end({ ink: GOLD.ink, pen: 1.7, inner: 210, outer: 1500, fade: { k: t < 0.5 ? 1 - t * 2 : 0, colour: hue('#120a1c') } });
  }

  release(): void {
    this.worker?.terminate();
    this.ink.release();
  }
}
