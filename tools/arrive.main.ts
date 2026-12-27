// What becomes of a ship that comes under a guarded place's guns (Fighting 45), by the rules alone, run by tools/arrive.mjs:
// 
// `lies` she lies just inside their reach and nobody steers; `close` the same, 12 columns off; `turns N` she sails straight in and
// turns away N seconds after she came in reach; `fights` as `close`, a ball of hers on the nearest gun every 2 seconds; `in` she sails in and stops at the shore. Hits taken, and when she went down.
import '@/life/lights/towns/grow';
import { bootLights } from '@/app/lights';
import { createGame } from '@/app/game';
import { maskOf } from '@/empire/light';
import { createEmpire } from '@/empire/lights-api';
import { strikeFoe, tellHer } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, foundRules, loadContentRules, type ContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { drawnHullOf, stepBoat, type Boat } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { builtOnWater } from '@/empire/voyage/solid';
import duel from '@/life/lights/fighting/duel/duel.rules';
import wonderGuns, { WGUN, type WonderGun } from '@/life/lights/fighting/wonder-guns/wonder-guns.rules';

const NOW = 1_800_000_000_000, DT = 0.1;
const RULES = ['duel', 'wonder-guns', 'wonder-fights', 'iron-city', 'colossus-fight', 'cathedral-fight', 'floating-isles-fight'];
const headingTo = (dx: number, dz: number): number => ((Math.atan2(-dx, -dz) * 180) / Math.PI + 360) % 360;

export async function arrive(seed: number, kinds: string[], ways: string[], only: string[] | null, runs: number, log: (l: string) => void): Promise<void> {
  await loadContentRules();
  const boot = (await bootLights(new URLSearchParams(`empire=new&seed=${seed}`), NOW))!, { plan, terrain, world } = boot, size = plan.size, height = terrain.height;
  const { solid } = solidOf(size, height, builtOnWater(world.blocks.keys(), height, size, world.blocks), [], seed);
  const fire = plan.landing.fire;
  const field = maskOf(size, [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: 10 }] as never, boot.seen), game = createGame({ world, terrain }, { show: () => undefined });
  const dressing = game.poll()?.dressing ?? null;
  const begin = (n: number) => {
    let ctx!: Ctx;
    const spy = defineRules<object, undefined>({ name: 'aaa-spy', read: () => ({}), install: (k) => ((ctx = k.ctx), {}) }) as ContentRules;
    const e = createEmpire(world.seed + n, null, NOW, [...foundRules().filter((q) => RULES.includes(q.name)), spy]);
    e.setFire(fire.x, fire.z);
    e.setWater((x, z) => x >= 0 && z >= 0 && x < size && z < size && height[x + z * size] === 0, (x, z) => (x >= 0 && z >= 0 && x < size && z < size ? height[x + z * size]! : 0));
    e.see(game.world, game.shape, dressing as never, field);
    e.tick(NOW, 5000);
    return { e, ctx, play: 5000 };
  };
  const first = begin(0);
  for (let i = 0; i < 40; i++) first.e.tick(NOW + i * 100, (first.play += 0.1));
  const guns = contentOf(first.e, wonderGuns)!.standing(), places = new Map<string, WonderGun[]>();
  for (const g of guns) { const id = g.wonder.replace(/^iron-city.*/, 'iron-city'); places.set(id, [...(places.get(id) ?? []), g]); }
  const reachOf = (g: WonderGun): number => g.arms?.reach ?? WGUN.reach;
  for (const [id, gs] of places) {
    if (only && !only.some((o) => id.includes(o))) continue;
    const cx = gs.reduce((a, g) => a + g.x, 0) / gs.length, cz = gs.reduce((a, g) => a + g.z, 0) / gs.length;
    const inside = (x: number, z: number): number => Math.max(...gs.map((g) => reachOf(g) - Math.hypot(g.x - x, g.z - z)));
    // In from the side toward home, on water all the way to 12 columns inside.
    let from: { x: number; z: number; dx: number; dz: number } | null = null;
    const base = Math.atan2(fire.z - cz, fire.x - cx);
    for (let k = 0; k < 48 && !from; k++) {
      const a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 24), dx = -Math.cos(a), dz = -Math.sin(a);
      let r = 140;
      while (r > 0 && inside(cx - dx * r, cz - dz * r) < 0) r -= 0.5;
      let wet = true;
      for (let q = -6; q <= 11; q++) if (solid(cx - dx * (r - q), cz - dz * (r - q)) || solid(cx - dx * (r - q) + dz * 2, cz - dz * (r - q) - dx * 2) || solid(cx - dx * (r - q) - dz * 2, cz - dz * (r - q) + dx * 2)) wet = false;
      if (wet) from = { x: cx - dx * r, z: cz - dz * r, dx, dz };
    }
    if (!from) { log(`${id}: no way in`); continue; }
    const { x: fx, z: fz, dx, dz } = from;
    for (const kind of kinds) for (const way of ways) {
      const ends: string[] = [];
      for (let n = 1; n <= runs; n++) {
        const { e, ctx } = begin(n), du = contentOf(e, duel)!, craft = { kind: kind as CraftKind, ship: kind === 'first' ? null : 9 };
        let play = 5000;
        const lies = way === 'lies' || way === 'close' || way === 'fights', k = way === 'lies' ? 2 : way === 'close' || way === 'fights' ? 10 : -5;
        const boat = { x: fx + dx * k, z: fz + dz * k, heading: headingTo(dx, dz), speed: lies ? 0 : CRAFT[craft.kind].top, steer: 0, throttle: 0 } as unknown as Boat;
        let came: number | null = null, down: number | null = null, t = 0, hits = 0, firstHit: number | null = null, astern = -9;
        const turn = way.startsWith('turns') ? Number(way.slice(5)) : Infinity;
        for (; t < 75; t += DT) {
          const near = inside(boat.x, boat.z);
          if (came === null && near > 0) came = t;
          if (came !== null && t - came > 3 && near < -1) break;
          const since = came === null ? 0 : t - came, want = since >= turn ? headingTo(-dx, -dz) : headingTo(dx, dz);
          const off = ((((want - boat.heading) % 360) + 540) % 360) - 180;
          // (Aground as she turns: she backs off first, as anybody would.)
          if (since >= turn && Math.abs(boat.speed) < 1.1 && t > astern + 3) astern = t + 4;
          const backs = t < astern;
          Object.assign(boat, { throttle: lies ? 0 : backs ? -1 : 1 });
          stepBoat(boat, backs ? 0 : Math.max(-1, Math.min(1, -off / 10)), { dirX: 1, dirZ: 0, strength: 0 } as never, solid, DT, { top: CRAFT[craft.kind].top, turn: CRAFT[craft.kind].turn, momentum: true, hull: drawnHullOf(craft.kind) } as never);
          play += DT;
          tellHer(ctx, { x: boat.x, z: boat.z, heading: boat.heading, craft });
          e.tick(NOW + play * 1000, play);
          if (way === 'fights' && Math.round(t * 10) % 20 === 19) strikeFoe(ctx, gs.reduce((p, g) => (Math.hypot(g.x - boat.x, g.z - boat.z) < Math.hypot(p.x - boat.x, p.z - boat.z) ? g : p)).id);
          if (process.env.TRACE && Math.round(t * 10) % 20 === 0) log(`   ${since.toFixed(0)}s at ${boat.x.toFixed(1)},${boat.z.toFixed(1)} heading ${boat.heading.toFixed(0)} speed ${boat.speed.toFixed(1)} inside ${inside(boat.x, boat.z).toFixed(1)} hits ${du.hull(craft).hits}`);
          const h = du.hull(craft);
          if (h.hits > 0 && firstHit === null) firstHit = since;
          if (h.sunk || du.sinking) { down = since; break; }
          hits = h.hits;
        }
        ends.push(down !== null ? `sunk ${down.toFixed(0)}s (hit ${(firstHit ?? down).toFixed(0)})` : `${hits} hits`);
      }
      log(`${id.padEnd(18)} ${String(gs.length).padStart(2)} guns  ${kind.padEnd(8)} ${way.padEnd(8)} ${ends.join(' | ')}`);
    }
  }
}
