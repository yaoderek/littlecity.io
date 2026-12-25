// The storm the storm's films show (Slice 06), its clock the film's: the one she is in, run on from where it is (Slice 08: as
// the view comes home the storm is as far on as it was seen), or, seen again, one of their own on her ship. Owner: Slice.

import type { LifeStage } from '@/life/api';
import { boltLight, FLASH_SECONDS } from '@/life/lights/opening/beats';
import { stageStorm, type SeaSeen, type Staged } from '../../sea/hostile/rough-sea/acting';
import { STORM, type Strike, type StormNow } from '../../sea/hostile/rough-sea/rough-sea.rules';
import { soundAt } from '../../sound/hooks';

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

let films = 0;

/** A film's storm. `gathers`: seconds since it began to gather, as the film starts. `bolts`: when and where each falls. */
export class FilmStorm {
  private readonly now: StormNow;
  private readonly strikes: Strike[] = [];
  private readonly told: Staged;
  private heard = 0;
  private t = 0;

  constructor(private readonly stage: LifeStage, at: { x: number; z: number }, wind: { dirX: number; dirZ: number }, private readonly gathers: number, private readonly bolts: readonly { at: number; x: number; z: number; far?: boolean }[], real: Readonly<StormNow> | null = null, private readonly rate = 1, around: SeaSeen | null = null) {
    // (A number of its own: the sheets and the bolts' looks are told apart by it.)
    this.now = { n: real?.n ?? -++films, x: real?.x ?? at.x, z: real?.z ?? at.z, r: STORM.r, phase: 'gathering', t: 0, k: 0, patch: -1 };
    const now = this.now, strikes = this.strikes, clock = (): number => this.t;
    const stormAt = (x: number, z: number): number => now.k * smooth((now.r - Math.hypot(x - now.x, z - now.z)) / 6 + 0.5);
    const sea: SeaSeen = {
      // (The rough water it came out of is about her still.)
      patches: () => around?.patches() ?? [],
      roughAt: (x, z) => Math.max(around?.roughAt(x, z) ?? 0, stormAt(x, z)),
      storm: now,
      stormAt,
      strikes,
      get played() {
        return clock();
      },
      shipAt: () => null,
    };
    this.told = { sea, wind, dt: 0 };
    this.step(0, 0);
    stageStorm(stage, this.told);
  }

  /** Seconds since it began to gather, as it is shown now. */
  get since(): number {
    return this.gathers + this.t * this.rate;
  }
  step(t: number, dt: number): void {
    this.t = t;
    const s = this.since;
    this.told.dt = dt * this.rate;
    this.now.phase = s < STORM.gather ? 'gathering' : 'raging';
    this.now.t = s < STORM.gather ? s : s - STORM.gather;
    this.now.k = smooth(s / STORM.gather);
    this.strikes.length = 0;
    this.bolts.forEach((b, i) => {
      if (t < b.at) return;
      if (t < b.at + FLASH_SECONDS + 1.5) this.strikes.push({ n: i, key: '', kind: 'dinghy', helm: false, x: b.x, z: b.z, at: b.at - 1, bolt: b.at });
      if (this.heard & (1 << i)) return;
      this.heard |= 1 << i;
      soundAt(this.stage, b.far ? 'thunder-far' : 'thunder', { x: b.x, z: b.z }, { wait: b.far ? 0.7 : 0.25, gain: b.far ? 0.8 : 0.9 });
    });
  }

  /** How bright its lightning is now (0 to 1). */
  flash(): number {
    let v = 0;
    for (const b of this.bolts) v = Math.max(v, boltLight(this.t - b.at) * (b.far ? 0.5 : 1));
    return v;
  }

  close(): void {
    stageStorm(this.stage, null);
  }
}

const pair: [number, number] = [0, 0];
/** Two numbers in one array, kept. */
export function out(shade: number, flash: number): readonly [number, number] {
  [pair[0], pair[1]] = [shade, flash];
  return pair;
}
