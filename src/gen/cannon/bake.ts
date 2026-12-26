// A gun of her town's baked at rest (Fighting 40): turned to the aim its rule pinned, its muzzle told. The Cannon's own
// generator is ./cannon.gen.ts; the others are made here.

import type { GunPiece } from '@/core/guns';
import { compose, type Mat4Like } from '@/core/mat4';
import { rand } from '@/core/rand';
import { defineGenerator } from '@/gen/api';
import { MeshBuilder } from '@/gen/mesh';
import { muzzleSocketId, readAim } from '@/rules/roles/cannon-aim';
import { cannonFrame } from './cannon.gen';
import { drawGun, gunMuzzle } from './parts';

export const gunGenerator = (kind: GunPiece): ReturnType<typeof defineGenerator> =>
  defineGenerator({
    kind,
    build(s, plan) {
      const anchors: Record<string, Mat4Like> = {};
      const b = new MeshBuilder({ ink: s.id });
      const aim = readAim(plan.tags.get(s.id)) ?? 8;
      for (const cell of s.cells) {
        const frame = cannonFrame(cell, aim);
        b.at(frame, () => drawGun(b, kind, { seed: s.seed, color: s.color, wobble: rand(s.seed, 'cannon', 'lean') }));
        anchors[muzzleSocketId(cell)] = compose(frame, gunMuzzle(kind));
      }
      return { mesh: b.build(), anchors };
    },
  });
