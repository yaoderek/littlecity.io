// (Platform 17) A new Empire's start in Node: the world made, the game's first shape and its first dressing round
// the fire, timed by part, and which districts the first dressing dresses (tools/p17-start.mjs).
import { generateEmpireWorld, LANDING } from '@/world/big/empire-world';
import { createDistrictResolver, districtsOf, setDressFocus } from '@/resolve/districts';
import { islandOf } from '@/terrain/land';
import '@/life/lights/towns/grow';

export function main(seed = 7, reps = 2): void {
  for (let i = 0; i < reps; i++) {
    const t0 = performance.now();
    const g = generateEmpireWorld(seed, { landing: LANDING });
    console.log(`generateEmpireWorld ${(performance.now() - t0).toFixed(0)} ms (${g.world.blocks.size} blocks)`);
  }
  const g = generateEmpireWorld(seed, { landing: LANDING });
  const fire = g.plan.landing.fire;
  const near0 = Number(process.env.NEAR ?? 120);
  setDressFocus({ lazyShapes: true, dressNear: near0, at: () => ({ x: fire.x, z: fire.z }), keep: () => false, keepVersion: () => -1 });
  const r = createDistrictResolver(g.terrain);
  let t = performance.now();
  const shape = r.update(g.world);
  console.log(`first shape ${(performance.now() - t).toFixed(0)} ms, ${shape.structures.size} structures`);
  const { list } = districtsOf(g.world, islandOf(g.world, g.terrain));
  const near = list.map((d) => ({ box: d.box, n: d.own.length, d: Math.hypot(Math.max(d.box[0] - fire.x, 0, fire.x - d.box[2]), Math.max(d.box[1] - fire.z, 0, fire.z - d.box[3])) })).filter((x) => x.d < 260).sort((a, b) => a.d - b.d);
  console.log('districts near the fire', fire.x, fire.z, near.map((x) => `[${x.box.join(',')}] ${x.n} cols at ${x.d.toFixed(0)}`).join('\n  '));
  t = performance.now();
  const d = r.poll();
  console.log(`first dressing (near ${near0}) ${(performance.now() - t).toFixed(0)} ms, ${d?.dressing.props.length ?? 0} props`);
  const t2 = performance.now();
  for (let i = 0; i < 6; i++) r.poll();
  console.log(`six polls after ${(performance.now() - t2).toFixed(0)} ms`);
}
