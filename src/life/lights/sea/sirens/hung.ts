// Other fleets' ships as they hang on the Sirens' rocks (Sea 55): the game's own hulls, their masts broken, their paint gone grey with
// salt, weed on their sides and a rag of sail still flying. Owner: Sea.

import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { fin, mix } from '@/life/lights/sea/life/sealife.meshes';
import { drawCog } from '@/parts/actors/ships/cog.part';
import { drawFrigate } from '@/parts/actors/ships/frigate.part';
import { drawGalleon } from '@/parts/actors/ships/galleon.part';
import { shipPaint } from '@/parts/actors/ships/paint';
import { GREY_LOOK, rigOf } from '@/parts/actors/ships/rig';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import type { Hung } from './place';

/** Her colours after some years of it: greyer, and green toward her keel. */
function weathered(m: MeshData): MeshData {
  const color = m.color.slice();
  for (let i = 0; i < m.position.length / 3; i++) {
    const y = m.position[i * 3 + 1]!, c = mix(mix([color[i * 3]!, color[i * 3 + 1]!, color[i * 3 + 2]!], '#8d8a92', 0.36), '#3f6f58', y < 0.25 ? 0.42 : 0);
    color.set(c, i * 3);
  }
  return { ...m, color };
}

export function hullPieces(what: Hung['what']): readonly MeshData[] {
  const hull = cached(`siren-hung-${what}`, () => {
    const b = new MeshBuilder({ ink: `siren-hung-${what}` });
    b.setPattern(PATTERN.none);
    if (what === 'frigate') drawFrigate(b, rigOf('frigate', GREY_LOOK.frigate), shipPaint(GREY_LOOK.frigate, 'galleon'), { grey: 'frigate', lost: 5 });
    else if (what === 'cog') drawCog(b, rigOf('cog', 3), shipPaint(3, 'cog'));
    else drawGalleon(b, rigOf('galleon', 1), shipPaint(1, 'galleon'));
    return weathered(b.build());
  });
  const rags = cached(`siren-rags-${what}`, () => {
    const b = new MeshBuilder({ ink: `siren-rags-${what}` });
    b.setPattern(PATTERN.none);
    // Torn cloth off her yard, and lines hanging from it.
    const top = what === 'cog' ? 2.3 : 2.9, z = what === 'cog' ? 0 : 0.2, w = what === 'cog' ? 0.8 : 1;
    const p = (x: number, y: number, d = 0): Vec3 => [x * w, top - y, z + d];
    b.setInk('rag0');
    fin(b, [p(-1, 0), p(-0.95, 0.7, 0.1), p(-0.7, 1.35, 0.2), p(-0.62, 0.8, 0.16), p(-0.4, 1.05, 0.2), p(-0.25, 0.4, 0.1), p(-0.1, 0)], '#d9d0bd', '#b9b0a2');
    b.setInk('rag1');
    fin(b, [p(0.15, 0), p(0.2, 0.5, 0.1), p(0.45, 0.35, 0.1), p(0.62, 1.2, 0.2), p(0.8, 0.6, 0.12), p(0.98, 0)], '#cfc5b2', '#b0a798');
    b.setInk('line').setColor('#6d6258');
    for (const [x, l] of [[-0.8, 1.7], [0.05, 1.5], [0.9, 1.9]] as const) tube(b, [p(x, 0), p(x + 0.08, l * 0.5, 0.1), p(x, l, 0.05)], 0.018, { seg: 4 });
    return b.build();
  });
  return [hull, rags];
}
