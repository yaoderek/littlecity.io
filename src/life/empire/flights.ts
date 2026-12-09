// Coins (and pictures of pieces) flying from the town to the coin count (design 6.2: "it and every
// purse within six squares burst into coins that fly to the coin count"). One service per stage.
//
// A flight bursts out of its place on a short hop (spread round it, spinning), hangs a beat, then is
// drawn in to the coin count's place on the screen (setCoinTarget, taps.ts), gathering speed. It never
// shrinks on the way: it goes INTO the count. Where there is no view (tests, pictures) it flies up.
// Every frame (travel on ones); its spin is posed on twos.

import type { MeshData } from '@/gen/mesh';
import { rand } from '@/core/rand';
import { coinMesh } from '@/parts/people/talk-art';
import { cardMesh, type CardPicture } from '@/parts/empire/art';
import { EMPIRE_LOOK } from '@/style/empire';
import type { LifeStage } from '@/life/api';
import { easeIn, easeOut } from '../motion/ease';
import { place } from '../motion/pose';
import { coinTargetNow } from './taps';
import { appView, facingCamera, MeshPool, zoomScale, type AppView } from './view';

interface Flight {
  key: string;
  mesh: () => MeshData;
  card: boolean;
  x: number;
  y: number;
  z: number;
  /** Where the burst throws it, relative to its start. */
  bx: number;
  by: number;
  bz: number;
  age: number;
  life: number;
  spin: number;
}

const M = new Array<number>(16).fill(0);

export class Flights {
  private list: Flight[] = [];
  private pool: MeshPool;
  /** Flights landed in the count since the start (tests). */
  landed = 0;
  constructor(stage: LifeStage) {
    this.pool = new MeshPool(stage);
  }

  get live(): number {
    return this.list.length;
  }

  /** `n` coins burst from (x, y, z) and fly to the count; `delay` seconds before they go. */
  coins(x: number, y: number, z: number, n: number, seed: number, delay = 0): void {
    for (let i = 0; i < n; i++) this.add('coin', coinMesh, false, x, y, z, seed, i, delay + i * 0.03);
  }

  /** A picture of a piece flies from (x, y, z) to the count (a reward of pieces). */
  card(pic: CardPicture, x: number, y: number, z: number, seed: number, delay = 0): void {
    this.add(`card:${pic}`, () => cardMesh(pic), true, x, y, z, seed, 0, delay);
  }

  private add(key: string, mesh: () => MeshData, card: boolean, x: number, y: number, z: number, seed: number, i: number, delay: number): void {
    const a = rand(seed, 'burst', i) * Math.PI * 2;
    const r = card ? 0 : 0.25 + rand(seed, 'r', i) * 0.35;
    this.list.push({ key, mesh, card, x, y, z, bx: Math.cos(a) * r, by: 0.45 + rand(seed, 'h', i) * 0.35, bz: Math.sin(a) * r, age: -delay, life: EMPIRE_LOOK.burstFlight + 0.35, spin: rand(seed, 'spin', i) * 6 });
  }

  update(dt: number, seconds: number): void {
    this.pool.begin();
    if (this.list.length > 0) {
      const view = appView();
      const k = zoomScale(1.1, 2.6);
      let kept = 0;
      for (const f of this.list) {
        f.age += dt;
        if (f.age >= f.life) {
          this.landed++;
          continue;
        }
        this.list[kept++] = f;
        if (f.age < 0) continue;
        const burst = 0.35;
        let px: number, py: number, pz: number;
        if (f.age < burst) {
          // Out on a hop.
          const u = easeOut(f.age / burst);
          px = f.x + f.bx * u;
          py = f.y + f.by * u + 0.15 * Math.sin(u * Math.PI);
          pz = f.z + f.bz * u;
        } else {
          const u = easeIn((f.age - burst) / (f.life - burst));
          const sx = f.x + f.bx, sy = f.y + f.by, sz = f.z + f.bz;
          const [tx, ty, tz] = target(view, sx, sy, sz);
          px = sx + (tx - sx) * u;
          py = sy + (ty - sy) * u;
          pz = sz + (tz - sz) * u;
        }
        if (f.card) this.pool.draw(f.key, f.mesh, facingCamera(px, py, pz, k * 1.3, M));
        else {
          const spin = f.spin + Math.floor(seconds * 12) * 0.9;
          this.pool.draw(f.key, f.mesh, place(px, py, pz, spin, k, k, k, M));
        }
      }
      this.list.length = kept;
    }
    this.pool.end();
  }

  release(): void {
    this.list = [];
    this.pool.release();
  }
}

/** The world point under the coin count, a little in front of where the flight started from the eye. */
function target(view: AppView | undefined, x: number, y: number, z: number): [number, number, number] {
  if (!view?.screenToRay || !view.canvas || view.canvas.clientWidth === 0) return [x, y + 7, z];
  const t = coinTargetNow() ?? [view.canvas.clientWidth / 2, -30];
  const ray = view.screenToRay(t[0], t[1]);
  const o = ray.origin, d = ray.dir;
  // As far along the ray as the start is from the eye, a bit nearer: it rises toward the eye as it goes.
  const dist = Math.hypot(x - o[0]!, y - o[1]!, z - o[2]!) * 0.7;
  return [o[0]! + d[0]! * dist, o[1]! + d[1]! * dist, o[2]! + d[2]! * dist];
}

const byStage = new WeakMap<LifeStage, Flights>();
/** The stage's flights (made the first time). */
export function flightsOf(stage: LifeStage): Flights {
  let f = byStage.get(stage);
  if (!f) byStage.set(stage, (f = new Flights(stage)));
  return f;
}
/** Lets a stage's flights go (the purse system's dispose). */
export function releaseFlights(stage: LifeStage): void {
  byStage.get(stage)?.release();
  byStage.delete(stage);
}
