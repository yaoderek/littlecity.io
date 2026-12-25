// The Drowned Bell as it is seen on a ship (Fighting 31, 33): hung in its arch, swaying with her. It tolls: it swings wide, glows, three rings
// run out over the water as far as it is heard, and round the masthead of every enemy it dazed three gold stars go round.
import { SEA_Y } from '@/core/grid';
import { PATTERN, MeshBuilder, type MeshData } from '@/gen/mesh';
import { airborne, MIST } from '@/gen/airborne';
import type { Foe } from '@/empire/lights/fighting/foes';
import { Pool } from '@/life/lights/sea/met/kit/signs';
import { soundAt } from '@/life/lights/sound/hooks';
import { fly, mulInto, place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { bellAt } from '@/parts/actors/ships/items/drowned-bell';
import { haloMesh } from '../adrift.meshes';
import { choirBellMesh } from '../../wonder-fights/cathedral/choir.meshes';
import { hullBy, out, type Hull, type Kit, type P3 } from '../draw';
import { TOLL, type Toll } from './toll';

/** A fat five-pointed star, 1 across, standing in the XY plane. */
export const starMesh = (): MeshData =>
  cached('gift-star', () => {
    const b = new MeshBuilder({ ink: 'gift-star' });
    b.setPattern(airborne(PATTERN.none)).setInk('star').setColor('#ffcf3f');
    const p = (i: number): [number, number] => {
      const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.25 : 0.5;
      return [Math.sin(a) * r, Math.cos(a) * r];
    };
    for (const s of [1, -1]) for (let i = 0; i < 10; i++) {
      const [ax, ay] = p(i), [bx, by] = p(i + 1);
      if (s > 0) b.tri([0, 0, 0.14], [bx, by, 0], [ax, ay, 0]);
      else b.tri([0, 0, -0.14], [ax, ay, 0], [bx, by, 0]);
    }
    return b.build();
  });

/** A stroke of a ring of sound, lying on the water: 1 long (x), 1 wide (z), its ends drawn to points. */
const strokeMesh = (): MeshData =>
  cached('gift-sound', () => {
    const b = new MeshBuilder({ ink: 'sea36-halo' });
    b.setPattern(MIST).setInk('halo').setColor('#ffe9a0');
    const top = [-0.5, -0.3, 0, 0.3, 0.5].map((x) => [x, 0.5 - 1.2 * x * x, 0.5 - 2 * x * x] as const);
    for (let i = 0; i < 4; i++) {
      const [ax, am, aw] = top[i]!, [bx, bm, bw] = top[i + 1]!;
      b.quad([ax, 0, am + aw / 2], [bx, 0, bm + bw / 2], [bx, 0, bm - bw / 2], [ax, 0, am - aw / 2]);
    }
    return b.build();
  });
/** Strokes in a ring, and the seconds it runs. */
const RING = { strokes: 26, life: 2.2 } as const;

const swingOf = (since: number): number => (since < 7 ? 0.75 * Math.exp(-since * 0.42) * Math.sin(since * 4.4) : 0);
const at: P3 = [0, 0, 0];

/** The bell in its arch on a hull as drawn; `since`: seconds since it tolled. */
export function drawBell(k: Kit, h: Hull, since: number): void {
  const m = h.m, hung = bellAt(h.rig);
  const swing = swingOf(since) + 0.035 * Math.sin(k.t * 1.3);
  k.cast.put('bell', choirBellMesh, mulInto(k.m, m, fly(0, hung.y, hung.z, 0, swing, 0, hung.size, k.m2)), 1, 0, 0, 0);
  const glow = Math.max(0, 1 - since / 2.4);
  if (glow <= 0.02) return;
  out(m, 0, hung.y - 0.5, hung.z, at);
  k.cast.put('halo-drowned-bell', () => haloMesh('drowned-bell'), place(at[0], at[1], at[2], 0, 1 + 0.6 * glow, 1 + 0.6 * glow, 1 + 0.6 * glow, k.m), 0.6 * glow);
}

export class Bells {
  private readonly rung = new WeakSet<Toll>();
  /** Rings still to run out: where, and when. */
  private readonly rings: { x: number; z: number; at: number }[] = [];
  private strokes: Pool | null = null;

  release(): void {
    this.strokes?.release();
    this.strokes = null;
    this.rings.length = 0;
  }

  draw(k: Kit, ship: number | null, foes: readonly Foe[]): void {
    const now = k.api.now;
    for (const t of k.api.tolls) {
      if (this.rung.has(t)) continue;
      this.rung.add(t);
      for (let i = 0; i < 3; i++) {
        soundAt(k.stage, 'bell', t, { rate: i ? 0.84 : 0.75, wait: i * 0.72, gain: 1.5 - i * 0.25 });
        this.rings.push({ x: t.x, z: t.z, at: k.t + i * 0.72 });
      }
    }
    if (this.rings.length) (this.strokes ??= new Pool(k.stage, strokeMesh, RING.strokes * 6)).begin();
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]!, u = (k.t - r.at) / RING.life;
      if (u < 0) continue;
      if (u >= 1) {
        this.rings.splice(i, 1);
        continue;
      }
      // (As thin far out as near: only longer and further apart, till they are gone where the bell is heard no more.)
      const far = 1.6 + (TOLL.reach - 1.6) * (1 - (1 - u) ** 1.6), shown = 0.95 * Math.min(1, u * 8, (1 - u) * 2.2), long = ((Math.PI * 2 * far) / RING.strokes) * 0.62;
      for (let j = 0; j < RING.strokes; j++) {
        const a = ((j + (i % 2) * 0.5) / RING.strokes) * Math.PI * 2;
        const h = this.strokes!.next();
        h?.setMatrix(place(r.x + Math.sin(a) * far, SEA_Y + 0.08, r.z + Math.cos(a) * far, a, long, 1, 0.5, k.m));
        h?.setParams(shown, 0, 0, 0);
      }
    }
    this.strokes?.end();
    const h = ship === null ? null : hullBy(k, ship);
    if (h) {
      let since = 99;
      for (const t of k.api.tolls) if (t.ship.endsWith(`-${ship}`)) since = Math.min(since, now - t.at);
      drawBell(k, h, since);
    }
    // (The stars, on whichever toll of the last seconds still holds.)
    for (const t of k.api.tolls) {
      const u = (now - t.at) / TOLL.daze;
      if (u >= 1) continue;
      const s = 1.35 * Math.min(1, u * 8, (1 - u) * 8);
      for (const id of t.foes) {
        const f = foes.find((q) => q.id === id);
        if (!f || f.taken >= f.hits) continue;
        const y = SEA_Y + (f.long && f.long > 4.5 ? 5.2 : 3.6);
        for (let i = 0; i < 3; i++) {
          const a = k.t * 2.6 + (i / 3) * Math.PI * 2;
          k.cast.put('star', starMesh, place(f.x + Math.sin(a) * 1.5, y + 0.12 * Math.sin(k.t * 5 + i * 2), f.z + Math.cos(a) * 1.5, k.t * 3 + i, s, s, s, k.m));
        }
      }
    }
  }
}
