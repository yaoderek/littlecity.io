// What an attack brings with it over the water (Fighting 30): by night a bank of fog that comes in with the black sloops, their
// lanterns red in it; with an armada, a dark sky and its smoke on the horizon. Soft washes, as the Harpooners' dark is
// (../harpooners/dread.ts), the light going down with it (src/render/gloom.ts).

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { directionOf } from '@/empire/voyage/sailing';
import { MIST } from '@/gen/airborne';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import type { InstanceHandle, LifeStage, Signals } from '@/life/api';
import { place } from '@/life/motion/pose';
import type { WeatherSignal } from '@/life/season';
import { cached } from '@/parts/lights/art';
import { setGloom } from '@/render/gloom';
import type { Attack, Attacker, AttackKind } from './town-attack.rules';
import { HIDDEN } from './ships.draw';

/** (src/render/shaders/surface.ts: a wash that hides no other, and a light in it.) */
export const FOG = -4, LAMP = -5;
const WHO = 'town-attack';
/** How far the light goes down for each kind, and the seconds it takes to come and to lift. */
export const DARK: Record<AttackKind, number> = { shelling: 0.22, night: 0.3, siege: 0.62, chase: 0 };
const COMES = 6, LIFTS = 5;
/** Banks of fog round each ship, how thick; the lanterns of at most this many ships. */
const BANKS = 7, THICK = 0.62, LAMPS = 5;

export function wash(color: string): MeshData {
  return cached(`town-attack:wash:${color}`, () => {
    const b = new MeshBuilder({ ink: 'attack-wash' });
    b.setPattern(MIST).setInk('wash').setColor(color);
    smoothBall(b, 0, 0, 0, 1, 1, 1, 18, 12);
    return b.build();
  });
}

export class Fogbank {
  private k = 0;
  private fog = 0;
  private kind: AttackKind = 'shelling';
  private banks: InstanceHandle[] = [];
  private lamps: InstanceHandle[] = [];
  /** Where the fog of each ship was last (it lifts where they went down). */
  private readonly at: { x: number; z: number }[] = [];
  private readonly m: Mat4 = new Array<number>(16).fill(0);
  constructor(private readonly stage: LifeStage) {}

  /** Any of it still about. */
  get up(): boolean {
    return this.k > 0 || this.fog > 0;
  }

  /** `seen` (0 to 1): how far she looks at her town or its water (else it is dark there without her). `close`: a film looks at them from near by: they come out of their fog, it lies behind them. */
  step(a: Readonly<Attack> | null, seen: number, lantern: (s: Attacker) => number, dt: number, signals: Signals, close = 0): void {
    if (a) this.kind = a.kind;
    const ending = !a || !a.ships.some((s) => s.mode !== 'leaves' && s.mode !== 'sunk');
    const want = a && !ending ? 1 : 0;
    this.k += Math.sign(want - this.k) * Math.min(Math.abs(want - this.k), dt / (want ? COMES : LIFTS));
    const wantFog = a?.kind === 'night' ? 1 : 0;
    this.fog += Math.sign(wantFog - this.fog) * Math.min(Math.abs(wantFog - this.fog), dt / (wantFog ? 2 : LIFTS));
    const e = this.k * this.k * (3 - 2 * this.k);
    setGloom(DARK[this.kind] * e * seen, WHO);
    const w = (signals as { weather?: WeatherSignal }).weather;
    if (seen && w && e > 0 && !Object.isFrozen(w)) w.cloud = Math.max(w.cloud, DARK[this.kind] * 1.4 * e * seen);
    this.draw(a, lantern, signals.time.seconds, close);
  }

  private draw(a: Readonly<Attack> | null, lantern: (s: Attacker) => number, t: number, close: number): void {
    if (this.fog <= 0) {
      if (this.banks.length) this.release();
      return;
    }
    if (a?.kind === 'night') a.ships.forEach((s, i) => {
      if (s.mode === 'sunk') return;
      const [dx, dz] = directionOf(s.heading), astern = 6 * close;
      this.at[i] = { x: s.x - dx * astern, z: s.z - dz * astern };
    });
    while (this.banks.length < this.at.length * BANKS) this.banks.push(this.stage.spawnMesh(wash(this.banks.length % 2 ? '#8f8fb4' : '#a9a3c2'), HIDDEN));
    while (this.lamps.length < Math.min(LAMPS, this.at.length) * 2) this.lamps.push(this.stage.spawnMesh(wash(this.lamps.length % 2 ? '#ff5a2a' : '#ffb27a'), HIDDEN));
    this.banks.forEach((h, i) => {
      const p = this.at[Math.floor(i / BANKS)]!, j = i % BANKS;
      const turn = (j / BANKS) * Math.PI * 2 + t * 0.05 + i, r = j === 0 ? 0 : 2.4 + (j % 3) * 1.1 + Math.sin(t * 0.3 + i * 1.7) * 0.4;
      const s = (1.9 + ((j * 5) % 4) * 0.35) * (1 + 0.05 * Math.sin(t * 0.5 + i));
      h.setMatrix(place(p.x + Math.cos(turn) * r, SEA_Y + s * 0.42, p.z + Math.sin(turn) * r, 0, s * 1.8, s * 0.5, s * 1.5, this.m));
      h.setParams(THICK * this.fog * (1 - 0.5 * close), i * 0.17, FOG, 0);
    });
    this.lamps.forEach((h, i) => {
      const s = a?.ships[i >> 1];
      if (!s || s.mode === 'sunk') return void h.setMatrix(HIDDEN);
      const wide = i % 2 === 1, r = (wide ? 1.5 : 0.32) * (1 + 0.07 * Math.sin(t * 9.1 + i * 2) + 0.05 * Math.sin(t * 15.7 + i));
      h.setMatrix(place(s.x, Math.max(lantern(s), SEA_Y + r * 0.8), s.z, 0, r, r, r, this.m));
      h.setParams((wide ? 0.4 : 0.95) * this.fog, 0, LAMP, 0);
    });
  }

  release(): void {
    for (const h of this.banks) h.release();
    for (const h of this.lamps) h.release();
    this.banks = [];
    this.lamps = [];
    this.at.length = 0;
    setGloom(0, WHO);
  }
}
