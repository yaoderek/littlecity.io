// The opening film, "The lights went out" (Slice 07): drawn, not filmed. Owner: Slice.
//
// Three acts on one clock (./beats.ts): the night (./night.ts), the storm (./storm.ts), drawn by the ink stage (../../films/ink) on a
// canvas of its own over the page; and the morning, which is the game's own beach, uncovered as the paper is washed away.

import type { V3 } from '../../films/ink/maths';
import type { Packed } from '../../films/ink/pack';
import { InkStage, type Thing } from '../../films/ink/stage';
import { NIGHT, Night } from './night';
import { arm, boatOf, pair, seats, type Boat } from './props';
import type { SetOut } from './sets.worker';
import { Storm } from './storm';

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
    this.worker.postMessage('great');
  }

  /** What the film shows can be drawn (`false`: not yet; the lighthouse is still being built, or the programs). */
  ready(): boolean {
    return this.ink.ready() && this.night.has;
  }

  draw(t: number): void {
    this.ink.end(t < NIGHT.end ? this.night.draw(t) : this.storm.draw(t));
  }

  release(): void {
    this.worker?.terminate();
    this.ink.release();
  }
}
