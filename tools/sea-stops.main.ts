// (Sea 25) The helm's stops, logged: see src/life/lights/sea/stops.ts. Run by ./sea-stops.mjs (no browser).
import '@/life/lights/towns/grow';
import { readyScene } from '@/app/lights-ready';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { sailStops, type Place } from '@/life/lights/sea/stops';

export function main(o: { scene: string; seed: number; kinds: string; reach: number; every: number; turning: boolean; all: boolean }, log: (l: string) => void): void {
  const r = readyScene(o.scene as Parameters<typeof readyScene>[0], o.seed, 1_700_000_000_000, []);
  const place: Place = { name: o.scene, seed: o.seed, plan: r.boot.plan, height: r.boot.terrain.height, material: r.boot.terrain.material, blocks: r.boot.world.blocks };
  const t0 = performance.now();
  const out = sailStops(place, { kinds: o.kinds.split(',') as CraftKind[], reach: o.reach, every: o.every, headings: 8, turning: o.turning });
  log(`${o.scene}, seed ${o.seed}: ${out.runs} runs, ${out.stops.length} stops in ${((performance.now() - t0) / 1000).toFixed(1)} s; against nothing: ${JSON.stringify(out.nothing)}`);
  const by: Record<string, number[]> = {};
  for (const s of out.stops) (by[s.held] ??= []).push(s.gap);
  for (const [k, g] of Object.entries(by)) {
    g.sort((a, b) => a - b);
    log(`  held by ${k}: ${g.length}, water to the nearest thing drawn: median ${g[g.length >> 1]!.toFixed(2)}, most ${g[g.length - 1]!.toFixed(2)}`);
  }
  for (const s of out.stops.filter((s) => o.all || s.nothing)) log(`  ${s.nothing ? 'NOTHING ' : ''}${s.run}: held by ${s.held} ${s.at} at ${s.x.toFixed(1)},${s.z.toFixed(1)}, heading ${s.heading.toFixed(0)}, ${s.gap.toFixed(2)} off what is drawn`);
}
