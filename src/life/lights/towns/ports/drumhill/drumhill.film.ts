// Match day at Drumhill (World 26): the village has filled the stands. Three passes and a shot: a goal, the whole ground
// on its feet, and coins thrown for the ship that came to watch. Owner: World.

import { CELL_H, keyX, keyY, keyZ } from '@/core/grid';
import { hash, Many, setStillThere } from '@/life/lights/films/wonders/stagecraft';
import { momentOf, soundAt } from '@/life/lights/sound/hooks';
import { ballMesh } from '@/parts/field/balls';
import { coinMesh } from '@/parts/lights/coins';
import { nearPlace } from '@/world/big/near-places';
import { defineDeed } from '../deed-film';
import { fan, player } from './match.meshes';

const LONG = 11.5, SHOT = 4.7, GOAL = 5.15;
/** The figures are drawn a little larger than life: they are seen from across the ground. */
const BIG = 1.3;
const LOOKS = 10;

type Key = readonly [t: number, x: number, z: number];
/** Along its keys at `t`, eased between them. */
function along(keys: readonly Key[], t: number): { x: number; z: number } {
  const last = keys[keys.length - 1]!;
  if (t <= keys[0]![0]) return { x: keys[0]![1], z: keys[0]![2] };
  for (let i = 0; i + 1 < keys.length; i++) {
    const a = keys[i]!, b = keys[i + 1]!;
    if (t < b[0]) {
      const u = (t - a[0]) / (b[0] - a[0]);
      return { x: a[1] + (b[1] - a[1]) * u, z: a[2] + (b[2] - a[2]) * u };
    }
  }
  return { x: last[1], z: last[2] };
}
/** The ball: from one of the red team to the next, and in under the bar. */
const BALL: readonly Key[] = [[-2, 42.5, 38], [0.4, 44.4, 37.2], [1.5, 47, 41.2], [2, 47.6, 41.2], [2.9, 50.4, 36.8], [3.4, 51.1, 37], [4.2, 52.4, 40.6], [SHOT, 52.8, 40.5], [GOAL, 55.2, 38.7], [6, 55.1, 38.8]];
const HOP: readonly (readonly [from: number, to: number, high: number])[] = [[0.4, 1.5, 0.25], [2, 2.9, 0.7], [3.4, 4.2, 0.35], [SHOT, GOAL, 0.42]];
const REDS: readonly (readonly Key[])[] = [
  [[-2, 42.2, 38], [0.4, 44.2, 37.2], [3, 48.4, 38.4], [5.3, 51.2, 38.6], [6.2, 51.2, 38.9]],
  [[-2, 43.4, 41.4], [1.5, 46.8, 41.3], [2, 47.4, 41.2], [4.6, 51.4, 41.8], [6.3, 50.9, 40.2]],
  [[-2, 46.4, 36], [2.9, 50.2, 36.8], [3.4, 50.9, 37], [5.2, 53, 37.4], [6.2, 51.9, 38.6]],
  [[-2, 47.4, 41], [2, 49.4, 40.2], [4.2, 52.2, 40.7], [SHOT, 52.6, 40.5], [5.4, 52.6, 40.4], [6.2, 51.6, 39.6]],
  [[-2, 41.8, 40.2], [5.2, 48.4, 39.4], [6.4, 50.4, 39.3]],
];
const YELLOWS: readonly (readonly Key[])[] = [
  [[-2, 45.4, 38.6], [1, 46.2, 39.2], [2.6, 48.8, 38.2], [4.8, 51.8, 39.4], [7, 51, 38]],
  [[-2, 49, 38], [1.6, 48.6, 40.2], [3.6, 51.4, 38.4], [5, 52.6, 39.4], [7, 52.4, 37.6]],
  [[-2, 51, 41], [2.4, 51, 40.8], [4.4, 53, 41.2], [7, 53.4, 39.6]],
  [[-2, 51.6, 37], [2.6, 51.6, 37.4], [4.6, 53.4, 38], [7, 53.8, 37]],
  // (The keeper.)
  [[-2, 54.5, 39], [3.4, 54.5, 38.6], [4.4, 54.4, 39.6], [5.2, 54.3, 40.2], [7, 54.4, 39.8]],
];

/** Where the crowd stands: on the lip of every stall of the stands, on the stairs between, all looking at the pitch. */
function seats(): { x: number; y: number; z: number; yaw: number }[] {
  const out: { x: number; y: number; z: number; yaw: number }[] = [];
  for (const [c, b] of nearPlace('drumhill').blocks) {
    if (b.kind !== 'stall' && b.kind !== 'stairs') continue;
    const x = keyX(c), z = keyZ(c), y = keyY(c), side = z < 35 ? 0 : x < 40 ? 1 : x > 55 ? 3 : 2;
    if (x < 36 || x > 60 || z < 30 || z > 45) continue;
    if (b.kind === 'stairs') {
      if (y > 2 && hash(x, z) < 0.8) out.push({ x: x + 0.3 + 0.4 * hash(z, x), y: (y + 0.5) * CELL_H, z: z + 0.5, yaw: (side * Math.PI) / 2 });
      continue;
    }
    for (const along of [0.2, 0.52, 0.84]) {
      const j = along + 0.12 * (hash(x * 3 + along, z) - 0.5), front = 0.93;
      out.push({ x: x + (side === 1 ? front : side === 3 ? 1 - front : j), y: y * CELL_H, z: z + (side === 0 ? front : side === 2 ? 1 - front : j), yaw: (side * Math.PI) / 2 });
    }
  }
  return out;
}

export default defineDeed({
  id: 'drumhill',
  seconds: LONG,
  named: 8.2,
  still: 6.4,
  shots: [
    { till: 6.9, from: [[43.4, 4.3, 43.2], [51.4, 2.3, 38], 42], to: [[46.6, 3.9, 43], [54, 2.4, 38.4], 42] },
    { till: LONG, into: 2.2, move: 'rest', from: [[46, 9, 53], [48.5, 3, 36], 46], to: [[47, 17, 74], [48, 3.4, 36], 46] },
  ],
  plays(k, x0, z0) {
    const at = seats(), level = 2 * CELL_H, pitch = { x: x0 + 48, z: z0 + 39 };
    const many = (mesh: ReturnType<typeof fan>, n: number): Many => new Many(k.stage, mesh, n);
    const each = Math.ceil(at.length / LOOKS);
    const calm = Array.from({ length: LOOKS }, (_, i) => many(fan(i, 'clap', 0.3 * (i % 3)), each)), up = Array.from({ length: LOOKS }, (_, i) => many(fan(i, i % 4 ? 'panic' : 'wave', 0.13 * (i % 5)), each));
    const teams = ([REDS, YELLOWS] as const).map((men, team) => men.map((_, i) => ({
      run: [0, 0.25, 0.5, 0.75].map((p) => many(player(team as 0 | 1, i, 'run', p), 1)),
      still: many(player(team as 0 | 1, i, 'ready', 0), 1),
      glad: many(player(team as 0 | 1, i, 'panic', 0.13 * i), 1),
    })));
    const ball = many(ballMesh('football', 0.1), 1), coins = many(coinMesh(), 60);
    let left: number | null = null, told = 0;
    const CUES: readonly (readonly [number, () => void])[] = [
      [0.1, () => soundAt(k.stage, 'war-drum', pitch, { gain: 0.8 })],
      [0.5, () => soundAt(k.stage, 'cheer', pitch, { gain: 0.5, rate: 0.94 })],
      [3, () => soundAt(k.stage, 'cheer', pitch, { gain: 0.6 })],
      [GOAL, () => soundAt(k.stage, 'cheer', pitch, { gain: 1.1 })],
      [GOAL + 0.3, () => momentOf(k.stage, 'light')],
      [GOAL + 0.9, () => soundAt(k.stage, 'cheer', pitch, { gain: 1, rate: 1.08 })],
      [GOAL + 1.6, () => soundAt(k.stage, 'coin', pitch, { gain: 1 })],
      [GOAL + 2.4, () => soundAt(k.stage, 'cheer', pitch, { gain: 0.9, rate: 0.92 })],
    ];
    return {
      step(t) {
        const glad = t > GOAL;
        at.forEach((p, i) => {
          const look = i % LOOKS, n = Math.floor(i / LOOKS), h = hash(i, 3), jump = glad ? 0.2 * Math.abs(Math.sin((t - GOAL) * (5.4 + h) + h * 6)) : 0.035 * Math.abs(Math.sin(t * (3 + h) + h * 6));
          (glad ? calm : up)[look]!.hide(n);
          (glad ? up : calm)[look]!.put(n, x0 + p.x, p.y + jump, z0 + p.z, p.yaw + 0.4 * (h - 0.5), BIG, BIG, BIG);
        });
        teams.forEach((men, team) => men.forEach((m, i) => {
          const keys = (team ? YELLOWS : REDS)[i]!, a = along(keys, t), b = along(keys, t + 0.12), v = Math.hypot(b.x - a.x, b.z - a.z) / 0.12, won = !team && t > keys[keys.length - 1]![0] - 0.9;
          const yaw = v > 0.3 ? Math.atan2(b.x - a.x, b.z - a.z) : won ? 0.2 * Math.sin(i) : Math.atan2(along(BALL, t).x - a.x, along(BALL, t).z - a.z), step = v > 0.3 ? Math.floor((t * 2.1 + i * 0.3) * 4) % 4 : -1;
          const put = (q: Many, on: boolean, y = 0): void => (on ? q.put(0, x0 + a.x, level + 0.02 + y, z0 + a.z, yaw, BIG, BIG, BIG) : q.hide(0));
          m.run.forEach((q, s) => put(q, s === (step + 4) % 4 && step >= 0));
          put(m.still, step < 0 && !won);
          put(m.glad, step < 0 && won, 0.18 * Math.abs(Math.sin(t * 6 + i)));
        }));
        const c = along(BALL, t), hop = HOP.find(([a, b]) => t > a && t < b), u = hop ? (t - hop[0]) / (hop[1] - hop[0]) : 0;
        ball.turn(0, x0 + c.x, level + 0.13 + (hop ? hop[2] * 4 * u * (1 - u) : 0), z0 + c.z, 0, t * 7, 0, 1);
        // Coins, from every side of the stands, over the gate toward her.
        for (let i = 0; i < coins.n; i++) {
          const from = at[(i * 37) % at.length]!, on = GOAL + 1.2 + 3.4 * hash(i, 5), w = (t - on) / 1.9;
          if (w <= 0 || w >= 1) coins.hide(i);
          else {
            const tx = 48 + 7 * (hash(i, 7) - 0.5), tz = 62 + 9 * hash(i, 9);
            coins.turn(i, x0 + from.x + (tx - from.x) * w, from.y + 0.6 + (1.2 - from.y) * w + 7 * 4 * w * (1 - w) * 0.8, z0 + from.z + (tz - from.z) * w, i, t * 6 + i, t * 3, 0.42);
          }
        }
        if (k.still || t < 0) return;
        for (; told < CUES.length && t >= CUES[told]![0]; told++) CUES[told]![1]();
        if (t > LONG) setStillThere(Math.max(0, 1 - (t - (left ??= t)) / 1.4));
      },
      close() {
        for (const q of [...calm, ...up, ...teams.flat().flatMap((m) => [...m.run, m.still, m.glad]), ball, coins]) q.release();
        setStillThere(1);
      },
    };
  },
});
