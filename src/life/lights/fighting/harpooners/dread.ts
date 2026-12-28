// The dark the Harpooners bring with them (Fighting 27b, Derek: "scary"). As they close on her the light goes down
// (src/render/gloom.ts), the cloud shuts over, and out of it comes a black bank of weather that travels with them: great
// slow rolls of it standing behind each ship as she sees it, and a low black fog about its hull, its lanterns burning red
// in it. The water under them is dark and heaves. The music falls silent, and there is a drum: far apart at first, closer
// as they are closer. When they sink or make off it all lifts. Owner: Fighting. ./harpooners.show.ts calls it.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { directionOf } from '@/empire/voyage/sailing';
import { MIST } from '@/gen/airborne';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import type { InstanceHandle, LifeStage, Signals } from '@/life/api';
import { tellWild } from '@/life/lights/sea/hostile/wild';
import { place } from '@/life/motion/pose';
import type { WeatherSignal } from '@/life/season';
import { cached } from '@/parts/lights/art';
import { setGloom } from '@/render/gloom';
import { hushAt, soundAt } from '../../sound/hooks';
import type { Hunt, Pirate } from './harpooners.rules';
import { HIDDEN, wrap } from './pirate.draw';
import type { Point } from './ropes.draw';

export const DREAD = {
  /** Columns from her at which it begins, and by which it is whole. */
  far: 52,
  near: 20,
  /** Nearer than this as the game opens, it is dark from the first; further, it is seen to come down. */
  upon: 16,
  /** Seconds it comes in over, and lifts over. */
  comes: 2.2,
  lifts: 3.5,
  /** The bank behind each ship: rolls of cloud, how wide it stands (columns), how high. */
  rolls: 22,
  wide: 11,
  high: 5.2,
  /** The fog about its hull. */
  wisps: 8,
  /** Seconds between the drum's beats: far off, close by, and as she is wound in to its side. */
  drum: [2.7, 1.5, 0.8],
} as const;

/** (../../../../render/shaders/surface.ts: a wash that hides no other, and a light in it.) */
const FOG = -4, LAMP = -5;

/** Its fog, and its lanterns' red in the fog: soft washes laid over the picture (their first parameter is how thick). */
function washMesh(color: string): MeshData {
  return cached(`harpooners:wash:${color}`, () => {
    const b = new MeshBuilder({ ink: 'dread-wash' });
    b.setPattern(MIST).setInk('wash').setColor(color);
    smoothBall(b, 0, 0, 0, 1, 1, 1, 18, 12);
    return b.build();
  });
}

interface Bank {
  rolls: InstanceHandle[];
  wisps: InstanceHandle[];
  reds: InstanceHandle[];
  yaw: number;
  k: number;
  x: number;
  z: number;
  long: number;
  reds0: readonly Point[];
}

/** What is told of one of them, to be darkened round. */
export interface Dreaded {
  id: string;
  x: number;
  z: number;
  long: number;
  reds: readonly Point[];
}

export class Dread {
  /** How far it has come down: 0 to 1. */
  k = 0;
  private readonly banks = new Map<string, Bank>();
  private beatIn = 0;
  /** Not yet at a helm: a game opened with them already upon her opens in their dark. */
  private first = true;
  private readonly m: Mat4 = new Array<number>(16).fill(0);
  constructor(private readonly stage: LifeStage) {}

  /** `live`: those afloat and hunting, as drawn; `her`: her ship at the helm (null: nobody there). */
  step(hunt: Readonly<Hunt> | null, live: readonly Dreaded[], her: { x: number; z: number } | null, dt: number, signals: Signals): void {
    const on = hunt && her && !hunt.ending ? hunt.pirates.filter((p) => p.phase !== 'sunk' && p.phase !== 'run' && p.phase !== 'lair' && p.phase !== 'prowl') : [];
    // (Sea 56) A ship of hers they have turned brings the same dark.
    const theirs = new Set(on.map((p) => p.id));
    let nearest: Pirate | null = null, d = Infinity;
    for (const p of on) {
      const at = Math.hypot(p.x - her!.x, p.z - her!.z);
      if (at < d) [nearest, d] = [p as Pirate, at];
    }
    for (const t of hunt && her && !hunt.ending ? hunt.turned : []) {
      theirs.add(t.id);
      d = Math.min(d, Math.hypot(t.x - her!.x, t.z - her!.z));
    }
    const want = Math.min(1, Math.max(0, (DREAD.far - d) / (DREAD.far - DREAD.near)));
    const opens = this.first && !!her;
    if (her) this.first = false;
    if (opens && d < DREAD.upon) this.k = want;
    else this.k = want > this.k ? Math.min(want, this.k + dt / DREAD.comes) : Math.max(want, this.k - dt / DREAD.lifts);
    const k = this.k * this.k * (3 - 2 * this.k);
    setGloom(k);
    const w = (signals as { weather?: WeatherSignal }).weather;
    if (w && k > 0 && !Object.isFrozen(w)) {
      w.cloud = Math.max(w.cloud, k);
      w.gust = Math.max(w.gust, 0.5 * k);
    }
    hushAt(this.stage, 'harpooners', want > 0);

    // The drum.
    this.beatIn -= dt;
    if (nearest && want > 0 && this.beatIn <= 0) {
      const wound = Math.max(0, ...nearest.lances.map((l) => l.rope?.wound ?? 0)), hooked = !!nearest.hook;
      const [a, b, c] = DREAD.drum;
      const gap = nearest.phase === 'held' || hooked ? b + (c - b) * (hooked ? 1 : wound) : a + (b - a) * want;
      soundAt(this.stage, 'war-drum', null, { gain: 0.55 + 0.6 * want, rate: 0.78 });
      // (A heart's beat: the second, softer, close on the first.)
      soundAt(this.stage, 'drum', null, { gain: (0.55 + 0.6 * want) * 0.55, wait: Math.min(0.34, gap * 0.3), rate: 0.84 });
      this.beatIn = gap;
    } else if (!nearest) this.beatIn = Math.min(this.beatIn, 0.4);

    // The bank and the fog round each of them, and the water under it.
    const patches: { x: number; z: number; r: number; k: number }[] = [];
    for (const p of live) {
      let bank = this.banks.get(p.id);
      const hunting = theirs.has(p.id);
      if (!bank) {
        if (!hunting || k <= 0.02) continue;
        bank = {
          rolls: Array.from({ length: DREAD.rolls }, (_, i) => this.stage.spawnMesh(washMesh(i % 2 ? '#2a2236' : '#1c1626'), HIDDEN)),
          wisps: Array.from({ length: DREAD.wisps }, () => this.stage.spawnMesh(washMesh('#1d1726'), HIDDEN)),
          reds: p.reds.flatMap(() => [this.stage.spawnMesh(washMesh('#ff3a1e'), HIDDEN), this.stage.spawnMesh(washMesh('#d8240f'), HIDDEN)]),
          yaw: her ? Math.atan2(p.x - her.x, p.z - her.z) : 0, k: opens && d < DREAD.upon ? k : 0, x: p.x, z: p.z, long: p.long, reds0: p.reds,
        };
        this.banks.set(p.id, bank);
      }
      bank.k = hunting ? Math.min(k, bank.k + dt / DREAD.comes) : bank.k;
      Object.assign(bank, { x: p.x, z: p.z, long: p.long, reds0: p.reds });
      if (her) {
        const D = Math.hypot(p.x - her.x, p.z - her.z);
        if (D > 0.5) bank.yaw += wrap(Math.atan2(p.x - her.x, p.z - her.z) - bank.yaw) * Math.min(1, dt * 0.9);
      }
      if (hunting) patches.push({ x: p.x, z: p.z, r: 15, k: 0.5 * k });
    }
    tellWild('dread', patches.slice(0, 3));
    const t = signals.time.seconds;
    for (const [id, bank] of this.banks) {
      if (!theirs.has(id)) bank.k = Math.max(0, bank.k - dt / DREAD.lifts);
      if (bank.k <= 0) {
        for (const h of [...bank.rolls, ...bank.wisps, ...bank.reds]) h.release();
        this.banks.delete(id);
        continue;
      }
      this.draw(bank, t);
    }
  }

  private draw(b: Bank, t: number): void {
    const k = b.k * b.k * (3 - 2 * b.k), ux = Math.sin(b.yaw), uz = Math.cos(b.yaw), sx = uz, sz = -ux;
    // (Sea 56: as great as the ship it stands behind.)
    const g = Math.max(1, b.long / 10) ** 0.7;
    // The bank: behind it as she looks, highest over its middle, its rolls turning slowly over one another.
    b.rolls.forEach((h, i) => {
      const u = (i / (b.rolls.length - 1)) * 2 - 1, row = i % 3;
      const side = u * DREAD.wide * g + Math.sin(t * 0.21 + i * 2.3) * 0.8, back = b.long * 0.5 + (2.6 + row * 1.6) * g + Math.sin(t * 0.17 + i) * 0.6 - u * u * 3;
      const top = DREAD.high * g * (1 - u * u * 0.6) * [0.16, 0.5, 0.95][row]!, y = SEA_Y + top + Math.sin(t * 0.33 + i * 1.9) * 0.25;
      const s = g * (3.3 + ((i * 5) % 4) * 0.5) * (1 - Math.abs(u) * 0.25) * (0.7 + 0.3 * k) * (1 + 0.05 * Math.sin(t * 0.5 + i * 1.3));
      // (Its foot on the water, never cut by it: a wash has no edge.)
      h.setMatrix(place(b.x + sx * side + ux * back, Math.max(y, SEA_Y + s * 0.82), b.z + sz * side + uz * back, b.yaw, s * 1.35, s * 0.85, s, this.m));
      h.setParams(0.72 * k, i * 0.13, FOG, 0);
    });
    // The fog on the water round its hull.
    b.wisps.forEach((h, i) => {
      const a = (i / b.wisps.length) * Math.PI * 2 + t * 0.07, r = b.long * (0.5 + 0.12 * Math.sin(t * 0.4 + i * 2.7));
      const s = Math.sqrt(g) * (1.6 + 0.35 * Math.sin(t * 0.6 + i * 1.7));
      h.setMatrix(place(b.x + Math.cos(a) * r, SEA_Y + s * 0.4, b.z + Math.sin(a) * r, 0, s * 1.7, s * 0.42, s * 1.7, this.m));
      h.setParams(0.6 * k, i * 0.21, FOG, 0);
    });
    // The red of its lanterns: a hot heart and a wide glow in the fog round it, never still.
    b.reds.forEach((h, i) => {
      const p = b.reds0[i >> 1];
      if (!p) return void h.setMatrix(HIDDEN);
      const wide = i % 2 === 1, s = g * (wide ? 2 : 0.55) * (1 + 0.07 * Math.sin(t * 9.1 + i * 2) + 0.05 * Math.sin(t * 15.7 + i));
      h.setMatrix(place(p.x, Math.max(p.y, SEA_Y + s * 0.8), p.z, 0, s, s, s, this.m));
      h.setParams((wide ? 0.42 : 0.9) * k, 0, LAMP, 0);
    });
  }

  release(): void {
    for (const b of this.banks.values()) for (const h of [...b.rolls, ...b.wisps, ...b.reds]) h.release();
    this.banks.clear();
    setGloom(0);
    hushAt(this.stage, 'harpooners', false);
    tellWild('dread', []);
  }
}

/** How a rope from (x, z) holds a ship over: toward it, by `k` (radians), in the frame its drawing rolls in (bow +z). */
export function leanTo(s: { x: number; z: number; heading: number }, to: { x: number; z: number }, k: number): { roll: number; pitch: number } {
  const [fx, fz] = directionOf(s.heading), dx = to.x - s.x, dz = to.z - s.z, D = Math.hypot(dx, dz) || 1;
  // (Its own +x is (fz, −fx). Drawn from ahead or astern she lies over to the side the rope comes in on all the same.)
  const across = (dx * fz - dz * fx) / D;
  return { roll: -(Math.sign(across) || 1) * Math.max(0.6, Math.abs(across)) * k, pitch: (-(dx * fx + dz * fz) / D) * k * 0.4 };
}
