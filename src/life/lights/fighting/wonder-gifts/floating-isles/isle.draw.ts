// The isle ship's isle as it is seen (Fighting 31). It rides over her winch on a short chain with its bomb hung under it; sent, it flies out
// on a chain that pays out link by link, hangs over its mark, and lets go: the bomb falls, and where it bursts the sea stands up in
// a column with a ring running out as wide as it hurts. Then the chain is wound in with a clatter and the next bomb is hung.
import { SEA_Y } from '@/core/grid';
import type { Foe } from '@/empire/lights/fighting/foes';
import { hitAt, splashAt } from '@/life/lights/fighting/blast/hit';
import { soundAt } from '@/life/lights/sound/hooks';
import { easeOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { ARCS, fireLobeMesh, shockRingMesh, smokeMesh } from '@/life/mischief/meshes';
import { WINCH_AT } from '@/parts/actors/ships/gifts/isleship/isleship';
import { linkMesh } from '../../wonder-fights/iron.meshes';
import { spray } from '../../wonder-fights/water';
import { discMesh } from '../../serpent/serpent.meshes';
import { hullBy, out, type Kit, type P3 } from '../draw';
import { bombMesh, ISLE_POINT, isleMesh } from './isle.meshes';
import { ISLE, type Bomb } from './isle';

/** Its green's radius (columns), how high its green rides over the winch at home, and over the sea when out. */
export const SIZE = 1.15, HOME_UP = 3.5, OUT_UP = 6.6;
const LINK = 0.5, BOMB = 0.36;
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

/** The isle with its green at y, turning a little; its bomb under it if it is hung (0 to 1: being hoisted). */
export function drawIsle(k: Kit, x: number, y: number, z: number, hung: number): void {
  k.cast.put('isle', isleMesh, fly(x, y, z, 0.5 + 0.12 * Math.sin(k.t * 0.5), 0.03 * Math.sin(k.t * 1.1), 0.03 * Math.cos(k.t * 0.9), SIZE, k.m));
  if (hung > 0.02) k.cast.put('bomb', bombMesh, place(x, y + ISLE_POINT * SIZE - 0.1 - BOMB, z, 0.4, BOMB * hung, BOMB * hung, BOMB * hung, k.m));
}

/** The foot of the isle, where its chain is made fast (its green at y). */
export const footOf = (y: number): number => y + ISLE_POINT * SIZE - 0.05;

function burst(k: Kit, b: Bomb, foes: readonly Foe[]): void {
  const { fx, stage } = k, { x, z } = b;
  splashAt(fx, stage, x, z, 2.7);
  spray(fx, x, z, 14, 7, 2.6, 1.4);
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

export class Isles {
  private readonly high = new Map<number, number>();
  private readonly hung = new Map<number, number>();
  private readonly phase = new Map<number, string>();
  private readonly burstAt = new WeakSet<Bomb>();

  draw(k: Kit, ships: readonly number[], foes: readonly Foe[]): void {
    const now = k.api.now;
    for (const id of ships) {
      const h = hullBy(k, id);
      if (!h) continue;
      out(h.m, WINCH_AT[0], WINCH_AT[1] + 0.2, WINCH_AT[2], from);
      const i = k.api.isle(`isleship-${id}`), home = !i || i.phase === 'home';
      if (i && this.phase.get(id) !== i.phase) {
        if (i.phase === 'out') soundAt(k.stage, 'rope', { x: from[0], z: from[2] }, { gain: 1.3, rate: 0.9 });
        if (i.phase === 'back') soundAt(k.stage, 'rope', { x: from[0], z: from[2] }, { gain: 0.9, rate: 1.3 });
        this.phase.set(id, i.phase);
      }
      // (Up as it leaves, down as it comes home over her.)
      const near = home ? 0 : Math.min(1, Math.hypot(i.x - from[0], i.z - from[2]) / 4);
      const want = home ? 0 : i.phase === 'back' ? near : 1, was = this.high.get(id) ?? want, up = was + (want - was) * (1 - Math.exp(-2.6 * k.dt));
      this.high.set(id, up);
      const x = home ? from[0] : i.x + (from[0] - i.x) * Math.max(0, 1 - near * 2), z = home ? from[2] : i.z + (from[2] - i.z) * Math.max(0, 1 - near * 2);
      const y = (from[1] + HOME_UP) * (1 - up) + (SEA_Y + OUT_UP) * up + 0.1 * Math.sin(k.t * 1.2 + id);
      // The next bomb is hung in the last second and a half of its loading.
      const wants = !i ? 1 : home ? Math.max(0, Math.min(1, 1 - (i.ready - now) / 1.5)) : i.dropped ? 0 : 1;
      this.hung.set(id, wants);
      drawIsle(k, x, y, z, wants);
      drawChain(k, from, [x, footOf(y), z], Math.min(1.4, Math.hypot(x - from[0], z - from[2]) * 0.09));
    }
    for (const b of k.api.bombs) {
      if (!b.foes) {
        const u = Math.max(0, Math.min(1, (now - b.at) / ISLE.fall)), y0 = footOf(SEA_Y + OUT_UP) - BOMB;
        k.cast.put('bomb', bombMesh, place(b.x, y0 + (SEA_Y - y0) * u * u, b.z, 0.4, BOMB, BOMB * (1 + 0.15 * u), BOMB, k.m));
        // Its shadow on the water, drawing in: where it will be.
        k.cast.put('drop', discMesh, place(b.x, SEA_Y + 0.05, b.z, 0, 1.5 - u, 1, 1.5 - u, k.m), 0.3 + 0.4 * u);
      } else if (!this.burstAt.has(b)) {
        this.burstAt.add(b);
        if (now - b.lands < 1) burst(k, b, foes);
      }
    }
  }
}
