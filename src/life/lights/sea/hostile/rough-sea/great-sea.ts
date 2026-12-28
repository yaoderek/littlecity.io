// A great wave as it is seen (Sea 51), on ./rough-sea.rules.ts `sea`: the first storm's wall of water (../../../films/storm/wall.ts),
// lower, running down the wind. It stands up far off, passes under every ship in its way (they ride it as drawn:
// ../../../fighting/wonder-fights/swell.ts) and sinks away. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { easeInOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { heavedBy } from '../../../fighting/wonder-fights/swell';
import { rideWall, wallMesh } from '../../../films/storm/wall';
import { SEAS, type GreatSea } from './rough-sea.rules';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Columns it runs as it stands up, and as it sinks. */
const RISES = 7, SINKS = 7;

export class GreatSeaDrawn {
  private readonly wall: InstanceHandle;
  private readonly m = new Array<number>(16).fill(0);
  private sea: Readonly<GreatSea> | null = null;
  private high = 0;
  /** Where its crest is drawn (columns along its way): run on between two ticks of the rules. */
  private at = 0;

  constructor(private readonly stage: LifeStage) {
    this.wall = stage.spawnMesh(wallMesh(1), HIDDEN);
    heavedBy(stage, (x, z, yaw, out) => {
      const w = this.sea;
      if (!w || this.high < 0.02) return;
      const dx = x - w.x, dz = z - w.z, aside = Math.abs(dx * w.dirZ - dz * w.dirX) / SEAS.half;
      if (aside < 1) rideWall((dx * w.dirX + dz * w.dirZ - this.at) / w.high, w.high, this.high * easeInOut(Math.min(1, (1 - aside) / 0.55)), w.dirX, w.dirZ, yaw, out);
    });
  }

  step(sea: Readonly<GreatSea> | null, dt: number): void {
    if (sea && this.sea?.n !== sea.n) this.at = sea.at;
    else if (sea) {
      this.at += SEAS.pace * dt;
      this.at += (sea.at - this.at) * Math.min(1, dt * 4);
    }
    this.sea = sea;
    if (sea) this.high = sea.high * easeInOut(Math.min(1, Math.max(0, (this.at + SEAS.from) / RISES))) * (1 - easeInOut(Math.min(1, Math.max(0, (this.at - (SEAS.past - SINKS)) / SINKS))));
    if (!sea || this.high < 0.02) return this.wall.setMatrix(HIDDEN);
    this.wall.setMatrix(place(sea.x + sea.dirX * this.at, SEA_Y - 0.03, sea.z + sea.dirZ * this.at, Math.atan2(sea.dirX, sea.dirZ), SEAS.half, this.high, sea.high, this.m));
  }

  release(): void {
    heavedBy(this.stage, null);
    this.wall.release();
  }
}
