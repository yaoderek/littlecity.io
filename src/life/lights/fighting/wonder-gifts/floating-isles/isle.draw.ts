// The Sky Anchor's isle as it is seen (Fighting 31, 33). It rides high over her on its chain, its windmill turning, and hangs back a little as
// she sails; sent, it flies out over anything on a chain that pays out link by link, a ring on the water where it is bound, hangs over its
// mark, and lets go: the bomb falls, and where it bursts the sea stands up in a column with a ring running out as wide as it hurts. Then
// the chain is wound in with a clatter and the next bomb is hung.
import { SEA_Y } from '@/core/grid';
import type { Foe } from '@/empire/lights/fighting/foes';
import { hitAt, splashAt } from '@/life/lights/fighting/blast/hit';
import { soundAt } from '@/life/lights/sound/hooks';
import { easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { ARCS, fireLobeMesh, shockRingMesh, smokeMesh } from '@/life/mischief/meshes';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { airborne } from '@/gen/airborne';
import { lump } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { winchAt } from '@/parts/actors/ships/items/sky-anchor';
import { linkMesh } from '../../wonder-fights/iron.meshes';
import { spray } from '../../wonder-fights/water';
import { discMesh } from '../../serpent/serpent.meshes';
import { hullBy, out, type Hull, type Kit, type P3 } from '../draw';
import { bombMesh, ISLE_POINT, isleMesh, MILL_HUB, millSailsMesh } from './isle.meshes';
import { ISLE, type Bomb } from './isle';

/** Its green's radius (columns), how high its foot rides over her mastheads at home, and its green over the sea when out. */
export const SIZE = 1.9;
const HOME_UP = 0.7, OUT_UP = 7.4, LINK = 0.6, BOMB = 0.55;
const from: P3 = [0, 0, 0];

/** A chain from `a` to `b`, its links as many as it is long: it pays out. A little slack in it while it is long. */
export function drawChain(k: Kit, a: P3, b: P3, slack: number): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz), n = Math.min(64, Math.max(1, Math.round(d / (0.92 * LINK))));
  const sag = (u: number): number => -slack * 4 * u * (1 - u);
  for (let i = 0; i < n; i++) {
    const u = i / n, v = (i + 1) / n, y0 = a[1] + dy * u + sag(u), y1 = a[1] + dy * v + sag(v), flat = Math.hypot(dx, dz) / n;
    // (Four pools of sixteen: a chain is never longer.)
    k.cast.put(`link${i >> 4}`, () => linkMesh(1), fly(a[0] + dx * (u + v) / 2, (y0 + y1) / 2, a[2] + dz * (u + v) / 2, flat > 1e-4 ? Math.atan2(dx, dz) : 0, Math.atan2(y1 - y0, flat), i % 2 ? Math.PI / 2 : 0, LINK * 1.06, k.m));
  }
}

/** A puff of cloud, 1 in radius. */
const puffMesh = (): MeshData =>
  cached('sky-puff', () => {
    const b = new MeshBuilder({ ink: 'sky-puff' });
    b.setPattern(airborne(PATTERN.none)).setInk('puff').setColor('#ffffff');
    lump(b, 0, 0, 0, 1, 0.8, 1, { seg: 9, rings: 6 });
    lump(b, 0.7, -0.12, 0.2, 0.6, 0.5, 0.6, { seg: 8, rings: 5 });
    lump(b, -0.66, -0.1, -0.16, 0.64, 0.52, 0.6, { seg: 8, rings: 5 });
    return b.build();
  });
/** Little clouds let go at a point, out and up, then gone. */
export function puffs(k: Kit, x: number, y: number, z: number, n: number, wide: number, big: number, life = 1.5): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + x, r = wide * (0.5 + 0.5 * ((i * 7) % 5) / 4);
    k.fx.play('sky-puff', puffMesh, life, (u, m) => {
      const s = big * (0.7 + 0.3 * ((i * 3) % 4) / 3) * Math.min(1, u * 7, (1 - u) * 2.2) + 0.002, o = r * easeOut(u);
      place(x + Math.sin(a) * o, y + 0.5 * u, z + Math.cos(a) * o, a, s, s, s, m);
    }, (i % 4) * 0.05);
  }
}

/** The isle with its green at y, turned `yaw`, `size` its green's radius, its mill going; its bomb under it if it is hung (0 to 1: being hoisted). */
export function drawIsle(k: Kit, x: number, y: number, z: number, hung: number, o: { size?: number; yaw?: number; lean?: number; spin?: number } = {}): void {
  const size = o.size ?? SIZE;
  fly(x, y, z, (o.yaw ?? 0.5) + 0.1 * Math.sin(k.t * 0.5), 0.03 * Math.sin(k.t * 1.1) + (o.lean ?? 0), 0.03 * Math.cos(k.t * 0.9), size, k.m);
  k.cast.put('isle', isleMesh, k.m);
  k.cast.put('isle-sails', millSailsMesh, mulInto(k.m3, k.m, fly(MILL_HUB[0], MILL_HUB[1], MILL_HUB[2], 0, 0, -k.t * (o.spin ?? 1.3), 1, k.m2)));
  if (hung > 0.02) k.cast.put('bomb', bombMesh, place(x, footOf(y, size) - 0.05 - BOMB, z, 0.4, BOMB * hung, BOMB * hung, BOMB * hung, k.m));
}

/** The foot of the isle, where its chain is made fast (its green at y). */
export const footOf = (y: number, size = SIZE): number => y + ISLE_POINT * size - 0.05;

function burst(k: Kit, b: Bomb, foes: readonly Foe[]): void {
  const { fx, stage } = k, { x, z } = b;
  splashAt(fx, stage, x, z, 2.7);
  spray(fx, x, z, 20, 8.5, 3, 1.5);
  for (let i = 0; i < ARCS; i++) {
    const a = (i / ARCS) * Math.PI * 2;
    fx.play('m-ring', shockRingMesh, 0.7, (t, m) => {
      const r = 0.5 + (ISLE.burst - 0.5) * easeOut(t);
      place(x, SEA_Y + 0.06, z, -a, r, 1, r, m);
    });
  }
  if (b.foes?.length) for (let i = 0; i < 5; i++) {
    const a = i * 1.26;
    fx.play(`m-fire${i % 3}1`, () => fireLobeMesh(i % 3, 1), 0.9, (t, m) => {
      const s = 1.15 * (t < 0.15 ? t / 0.15 : 1 - easeOut((t - 0.15) / 0.85));
      place(x + Math.cos(a) * (0.4 + t), SEA_Y + 0.7 + 1.9 * easeOut(t), z + Math.sin(a) * (0.4 + t), a, s, s, s, m);
    }, i * 0.03);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + 0.6;
    fx.play(`m-smoke${i % 3}0`, () => smokeMesh(false, i % 3, 0), 2, (t, m) => {
      const s = 1.15 * (t < 0.2 ? t / 0.2 : 1 - easeOut(Math.max(0, t - 0.4) / 0.6));
      place(x + Math.cos(a) * (0.6 + 1.6 * easeOut(t)), SEA_Y + 0.9 + 2.2 * easeOut(t), z + Math.sin(a) * (0.6 + 1.6 * easeOut(t)), a, s, s * 0.8, s, m);
    }, 0.12);
  }
  b.foes?.forEach((id, i) => {
    const f = foes.find((q) => q.id === id);
    if (f) hitAt(fx, stage, f.x, SEA_Y + 0.7, f.z, { kill: f.taken >= f.hits, ship: i === 0 });
  });
  soundAt(stage, 'cannon', b, { rate: 0.62, gain: 1.5 });
  soundAt(stage, 'splash-big', b, { gain: 1.1, wait: 0.05 });
}

interface Ride {
  /** Where it hangs, and how high over home it is (0 to 1: out). */
  x: number;
  z: number;
  up: number;
  yaw: number;
  phase: string;
}

export class Isles {
  private readonly rides = new Map<number, Ride>();
  private readonly burstAt = new WeakSet<Bomb>();

  /** `ship`: the one it rides over (null: none has it), `come`: how far it has come down to her as it is fitted (1: there). */
  draw(k: Kit, ship: number | null, come: number, foes: readonly Foe[]): void {
    const now = k.api.now, h = ship === null ? null : hullBy(k, ship);
    for (const id of this.rides.keys()) if (id !== ship) this.rides.delete(id);
    if (h && ship !== null && come > 0) this.over(k, ship, h, come, now);
    for (const b of k.api.bombs) {
      if (!b.foes) {
        const u = Math.max(0, Math.min(1, (now - b.at) / ISLE.fall)), y0 = footOf(SEA_Y + OUT_UP) - BOMB;
        k.cast.put('bomb', bombMesh, place(b.x, y0 + (SEA_Y - y0) * u * u, b.z, 0.4, BOMB, BOMB * (1 + 0.15 * u), BOMB, k.m));
        // Its shadow on the water, drawing in: where it will be.
        k.cast.put('drop', discMesh, place(b.x, SEA_Y + 0.05, b.z, 0, 1.9 - 1.2 * u, 1, 1.9 - 1.2 * u, k.m), 0.3 + 0.4 * u);
      } else if (!this.burstAt.has(b)) {
        this.burstAt.add(b);
        if (now - b.lands < 1) burst(k, b, foes);
      }
    }
  }

  private over(k: Kit, ship: number, h: Hull, come: number, now: number): void {
    const w = winchAt(h.rig), top = Math.max(...h.rig.masts.map((m) => m.head));
    out(h.m, 0, w.y, w.z, from);
    const i = k.api.isle(`${h.rig.kind}-${ship}`), home = !i || i.phase === 'home', heading = Math.atan2(h.m[8]!, h.m[10]!);
    let r = this.rides.get(ship);
    if (!r) this.rides.set(ship, (r = { x: from[0], z: from[2], up: 0, yaw: heading, phase: 'home' }));
    if (i && r.phase !== i.phase) {
      if (i.phase === 'out') {
        soundAt(k.stage, 'rope', { x: from[0], z: from[2] }, { gain: 1.4, rate: 0.9 });
        puffs(k, r.x, from[1] + top, r.z, 7, 2, 0.6);
      }
      if (i.phase === 'back') soundAt(k.stage, 'rope', { x: from[0], z: from[2] }, { gain: 0.9, rate: 1.3 });
      r.phase = i.phase;
    }
    // (Over her it hangs back as she sails, like a kite; out, it is where the rules have it. Up as it leaves, down as it comes home.)
    const [tx, tz] = home ? [from[0], from[2]] : [i.x, i.z], ease = 1 - Math.exp(-(home ? 2.2 : 7) * k.dt), far = Math.hypot(tx - r.x, tz - r.z);
    if (far > 14 && home) [r.x, r.z] = [tx, tz];
    const px = r.x, pz = r.z;
    r.x += (tx - r.x) * ease;
    r.z += (tz - r.z) * ease;
    const away = Math.min(1, Math.hypot(r.x - from[0], r.z - from[2]) / 4), want = home || i.phase === 'back' ? 0 : 1;
    r.up += (want * away - r.up) * (1 - Math.exp(-2.6 * k.dt));
    const homeY = from[1] - w.y + top + HOME_UP - ISLE_POINT * SIZE, y = homeY * (1 - r.up) + Math.max(homeY, SEA_Y + OUT_UP) * r.up + 0.14 * Math.sin(k.t * 1.2 + ship) + 11 * (1 - easeOut(Math.min(1, come)));
    let turn = heading - r.yaw;
    turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
    r.yaw += turn * (1 - Math.exp(-1.1 * k.dt));
    // The next bomb is hung in the last second and a half of its loading.
    const hung = !i ? 1 : home ? Math.max(0, Math.min(1, 1 - (i.ready - now) / 1.5)) : i.dropped ? 0 : 1, pace = k.dt > 0 ? Math.hypot(r.x - px, r.z - pz) / k.dt : 0;
    drawIsle(k, r.x, y, r.z, hung * Math.min(1, come), { yaw: r.yaw, spin: 1.3, lean: Math.min(0.14, pace * 0.02) });
    drawChain(k, from, [r.x, footOf(y), r.z], Math.min(1.4, Math.hypot(r.x - from[0], r.z - from[2]) * 0.09));
    // Where it is bound: a ring on the water, as wide as the bomb hurts, till it has let go.
    if (i && !i.dropped && (i.phase === 'out' || i.phase === 'over')) {
      const s = ISLE.burst * (1 + 0.04 * Math.sin(k.t * 7));
      for (let a = 0; a < ARCS; a++) k.cast.put(`isle-mark${a >> 4}`, shockRingMesh, place(i.tx, SEA_Y + 0.07, i.tz, -(a / ARCS) * Math.PI * 2, s, 0.5, s, k.m));
      k.cast.put('drop', discMesh, place(r.x, SEA_Y + 0.05, r.z, 0, SIZE, 1, SIZE, k.m), 0.22);
    }
  }
}
