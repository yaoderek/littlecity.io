// The sea life's water (Look 03). A splash is a crown of white water: a ring of tongues thrown up and outward round
// a low boil, drawn as the Free game draws its own white water (the harbour spout's foam, one pen line round it,
// src/life/mischief/meshes.ts), popping up, hanging a moment and slumping back as its foot spreads, with the Free
// game's rings running out from it (src/life/boats/afloat.ts), a few drops flung clear and, for a great one, the
// Free game's puffs of mist. A whale's blow is the Free game's puff too, the one its chimney smoke is made of: a jet
// of small white puffs thrown up fast, leaning with the wind, shrinking away as they hang. Each plays once and is gone.

import { SEA_Y } from '@/core/grid';
import { compose, rotationY, rotationZ, scaling, translation } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall, smoothLathe } from '@/gen/soft';
import type { LifeStage, SpawnSpec } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { fxOf } from '@/life/fx/fx';
import type { Fx } from '@/life/lights/sea/acts/gun.show';
import { easeOut, pop } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';

/**
 * A crown of white water, 1 across at its foot and about 1 tall, its foot at the origin: `tongues` of water leaning
 * outward, tall and short in turn, round a low boil. One ink group: one outline round the whole splash.
 */
export function crownMesh(tongues: number): MeshData {
  return cached(`sealife-crown3-${tongues}`, () => {
    const b = new MeshBuilder({ ink: 'sealife-crown' });
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.foam)).setInk('crown');
    // The boil at its foot.
    smoothBall(b, 0, 0.02, 0, 0.4, 0.2, 0.4, 12, 5);
    for (let i = 0; i < tongues; i++) {
      const a = (i / tongues) * Math.PI * 2 + 0.4 * Math.sin(i * 2.3);
      const tall = i % 2 ? 0.42 : 0.7;
      const lean = 0.85 + 0.2 * Math.sin(i * 1.7);
      // A tongue: fat at its foot, a waist, a round head flung outward.
      b.at(compose(rotationY(a), translation(0.2, 0, 0), rotationZ(-lean), scaling(1, tall, 1)), () =>
        smoothLathe(b, [[0.17, 0], [0.15, 0.3], [0.13, 0.6], [0.14, 0.82], [0.1, 0.96], [0, 1.02]], { segments: 7 }));
    }
    // White water is bright all round: its skin faces the sky more than its shape says, so no side of it falls to grey.
    const mesh = b.build();
    const n = mesh.normal;
    for (let i = 0; i < n.length; i += 3) {
      const x = n[i]! * 0.3, y = n[i + 1]! * 0.3 + 0.85, z = n[i + 2]! * 0.3;
      const l = Math.hypot(x, y, z) || 1;
      n[i] = x / l;
      n[i + 1] = y / l;
      n[i + 2] = z / l;
    }
    return mesh;
  });
}
const smallCrown = (): MeshData => crownMesh(6);
const greatCrown = (): MeshData => crownMesh(11);

/** One drop of white water, about 0.1 across. */
function dropMesh(): MeshData {
  return cached('sealife-drop', () => {
    const b = new MeshBuilder({ ink: 'sealife-drop' });
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.foam)).setInk('drop');
    smoothBall(b, 0, 0, 0, 0.05, 0.062, 0.05, 7, 4);
    return b.build();
  });
}

const MIST_PUFFS: readonly SpawnSpec[] = [0, 1, 2, 3].map((look) => ({ actor: 'puff', variant: 'mist', params: { look } }) as SpawnSpec);

/**
 * White water thrown up at (x, z): a crown `size` columns across and about as tall, drops flung clear of it, a ring
 * running out. From 1 up it is the great crown, with a second ring and puffs of mist rolling off it. `yaw`: the way
 * the thing that made it was going (the drops fly on that way).
 */
export function splash(fx: Fx, stage: LifeStage, x: number, z: number, size: number, delay = 0, yaw = 0): void {
  const great = size >= 1;
  const life = 0.55 + 0.4 * Math.min(2.2, size);
  const turn = x * 3.1 + z * 1.7;
  fx.play(great ? 'life-crown-great' : 'life-crown', great ? greatCrown : smallCrown, life, (t, m) => {
    // Up at once past its height and back (a pop), a moment hanging, then slumping as its foot spreads.
    const up = t < 0.22 ? pop(t / 0.22) : 1 - ((t - 0.22) / 0.78) ** 1.7;
    const wide = size * (0.55 + 0.75 * easeOut(t));
    place(x, SEA_Y - 0.02 - 0.05 * size * t, z, turn, wide, Math.max(0.01, size * 1.05 * up), wide, m);
  }, delay);
  // Drops flung clear: up and out, and on the way it was going; each falls back into the sea.
  const drops = great ? 9 : size > 0.35 ? 4 : 2;
  for (let i = 0; i < drops; i++) {
    const a = turn + (i / drops) * Math.PI * 2;
    const out = size * (0.9 + 0.5 * Math.sin(i * 2.1 + turn)), up = size * (2.6 + 0.9 * Math.cos(i * 1.3 + turn));
    const s = (great ? 1.6 : 1) * (0.8 + 0.5 * Math.abs(Math.sin(i * 3.3 + turn))) * Math.min(1.6, 0.6 + size);
    const fwdX = Math.sin(yaw) * size * 0.6, fwdZ = Math.cos(yaw) * size * 0.6;
    fx.play('life-drop', dropMesh, 0.5 + 0.22 * Math.min(2, size), (t, m) => {
      const y = up * t - up * 1.25 * t * t;
      place(x + (Math.cos(a) * out + fwdX) * t, SEA_Y + size * 0.3 + Math.max(-0.4, y), z + (Math.sin(a) * out + fwdZ) * t, 0, s * (1 - 0.5 * t), s * (1 + 0.4 * t), s * (1 - 0.5 * t), m);
    }, delay + 0.05);
  }
  wakeRing(stage, x, z, 0.3 * size, 2.6, 0.9 + 0.5 * Math.min(2, size));
  if (!great) return;
  wakeRing(stage, x, z, 0.5 * size, 3.4, 2.4);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + x;
    fxOf(stage).play(MIST_PUFFS[i % 4]!, 1.7, (t, m) => {
      const s = size * (0.3 + t * 0.5), out = size * (0.3 + t * 0.7);
      place(x + Math.cos(a) * out, SEA_Y + size * (0.15 + 0.5 * Math.sin(t * Math.PI)), z + Math.sin(a) * out, a, s, s, s, m);
    }, { delay: delay + 0.12, glow: (t) => 0.7 * (1 - t) });
  }
}

const PUFFS: readonly SpawnSpec[] = [0, 1, 2, 3].map((look) => ({ actor: 'puff', params: { look } }) as SpawnSpec);

/**
 * A whale's blow from (x, y, z): a jet of small white puffs `tall` high, thrown up and a little forward along `yaw`,
 * carried off on the wind (wx, wz: its drift, columns a second) as they shrink away.
 */
export function blow(stage: LifeStage, x: number, y: number, z: number, yaw: number, tall: number, wx: number, wz: number): void {
  const fx = fxOf(stage);
  const fwd = [Math.sin(yaw), Math.cos(yaw)] as const;
  const n = 7;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    // The later puffs climb highest and are the biggest: together a column narrow at its foot and bushy at its head.
    const high = tall * (0.18 + 0.82 * k), lean = tall * 0.14 * k;
    const side = (i % 2 ? 1 : -1) * tall * 0.09 * k;
    const life = 1.3 + 0.8 * k;
    fx.play(PUFFS[i % 4]!, life, (t, m) => {
      const up = easeOut(Math.min(1, t * 3));
      // Out of nothing as it leaves the blowhole, full as it hangs, shrinking away to nothing.
      const s = tall * (0.1 + 0.2 * k) * Math.min(1, t * 9) * (t < 0.45 ? 1 : 1 - ((t - 0.45) / 0.55) ** 1.5);
      const drift = t * life;
      place(x + fwd[0] * lean * up + fwd[1] * side * up + wx * drift, y + high * up + 0.08 * tall * t, z + fwd[1] * lean * up - fwd[0] * side * up + wz * drift, i * 1.3, Math.max(0.001, s), Math.max(0.001, s * 1.1), Math.max(0.001, s), m);
    }, { delay: (n - 1 - i) * 0.03 });
  }
}
