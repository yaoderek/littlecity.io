// Who is at the match (World 26): the village's people on the stands and the two teams, in the game's own figures. Owner: World.

import { rand } from '@/core/rand';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { assemblePerson, buildPerson, lookOf, PIECES, rigOf, type Look } from '@/parts/people/person';
import { poseOf, rigMatrices, type PoseName } from '@/parts/people/pose';
import { cached } from '@/parts/lights/art';

function figure(id: string, look: Look, pose: PoseName, phase: number): MeshData {
  return cached(`match-${id}-${pose}-${phase}`, () => {
    const m = rigMatrices(look, poseOf(pose, phase), new Float32Array(80), 0, rigOf(look)), b = new MeshBuilder({ ink: `match-${id}` });
    assemblePerson(buildPerson(look, `match-${id}`), PIECES.map((_, k) => m.subarray(k * 16, k * 16 + 16)), b);
    return b.build();
  });
}
/** One of the crowd's looks, in a pose. */
export const fan = (i: number, pose: PoseName, phase: number): MeshData => figure(`fan${i}`, lookOf((rand(0xd2a7, 'fan', i) * 1e9) >>> 0, i % 5 === 4), pose, phase);

const SHIRTS = [{ top: '#d9483b', bottom: '#fdf3df' }, { top: '#f2c230', bottom: '#34559c' }] as const;
/** One of a team's looks. */
export const player = (team: 0 | 1, i: number, pose: PoseName, phase: number): MeshData =>
  figure(`team${team}${i}`, { ...lookOf((rand(0xd2a7, 'team', team, i) * 1e9) >>> 0, false), ...SHIRTS[team], hat: 'none', dress: false }, pose, phase);
