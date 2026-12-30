// Who is at the match (World 26): the village's people on the stands and the two teams, in the game's own figures. Owner: World.

import { rand } from '@/core/rand';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { assemblePerson, buildPerson, lookOf, PIECES, rigOf, type Look } from '@/parts/people/person';
import { poseOf, rigMatrices, type Pose, type PoseName } from '@/parts/people/pose';
import { cached } from '@/parts/lights/art';

/** `glad`: both arms flung up and wide, the face between them seen. */
type How = PoseName | 'glad';
const poseIn = (pose: How, phase: number): Pose =>
  pose === 'glad' ? { ...poseOf('stand', 0), armL: 0.25, armR: 0.25, outL: 2.2 + 0.4 * Math.sin(phase * 9), outR: 2.2 - 0.4 * Math.sin(phase * 9), legL: 0.25, legR: -0.2 } : poseOf(pose, phase);

function figure(id: string, look: Look, pose: How, phase: number): MeshData {
  return cached(`match-${id}-${pose}-${phase}`, () => {
    const m = rigMatrices(look, poseIn(pose, phase), new Float32Array(80), 0, rigOf(look)), b = new MeshBuilder({ ink: `match-${id}` });
    assemblePerson(buildPerson(look, `match-${id}`), PIECES.map((_, k) => m.subarray(k * 16, k * 16 + 16)), b);
    return b.build();
  });
}
/** One of the crowd's looks, in a pose. */
export const fan = (i: number, pose: How, phase: number): MeshData => figure(`fan${i}`, lookOf((rand(0xd2a7, 'fan', i) * 1e9) >>> 0, i % 5 === 4), pose, phase);

const SHIRTS = [{ top: '#d9483b', bottom: '#fdf3df' }, { top: '#f2c230', bottom: '#34559c' }] as const;
/** One of a team's looks. */
export const player = (team: 0 | 1, i: number, pose: How, phase: number): MeshData =>
  figure(`team${team}${i}`, { ...lookOf((rand(0xd2a7, 'team', team, i) * 1e9) >>> 0, false), ...SHIRTS[team], hat: 'none', dress: false }, pose, phase);

const FEAST = ['#e8503f', '#f6c53a', '#4f9bd8', '#fdf6e6', '#f08a3c', '#e77fa8', '#58b27a', '#f9dc8a'];
/** The same people in their brightest, for the arena's stands (../marmora/crowd.show.ts): they are seen from the harbour. */
export const feaster = (i: number, pose: How, phase: number): MeshData => {
  const hue = FEAST[i % FEAST.length]!;
  return figure(`feast${i}`, { ...lookOf((rand(0xd2a7, 'fan', i) * 1e9) >>> 0, false), top: hue, bottom: hue, hat: 'none', dress: true }, pose, phase);
};
