// New games on many starts (Platform 37), run by tools/hunt-sea.mjs, no browser: is all there is to sail to reached by
// water, do the ways and the races cross land, does any foe lie or sail on it, does her boat come free of every shore.
import '@/life/lights/towns/grow';
import { bootLights } from '@/app/lights';
import { createGame } from '@/app/game';
import { maskOf } from '@/empire/light';
import { createEmpire } from '@/empire/lights-api';
import { blowFoe, foesOf, tellHer } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, foundRules, loadContentRules, type ContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { skyAt } from '@/empire/lights/sky';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { drawnHullOf, hullOf } from '@/empire/voyage/sailing';
import { layRound } from '@/empire/voyage/keepoff';
import { builtOnWater, depthIn } from '@/empire/voyage/solid';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { SeaRoute } from '@/life/lights/towns/trader';
import { sailStops } from '@/life/lights/sea/stops';
import { BOARD, COURSES, grid } from '@/life/lights/sea/race/courses';
import { traderWay } from '@/world/big/towns';
import { pierOf } from '@/life/lights/places/guarded.rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- (every content's API is asked blind)
type Any = any;
const NOW = 1_800_000_000_000;

export async function sea(seed: number, seconds: number, log: (l: string) => void): Promise<void> {
  await loadContentRules();
  const boot = (await bootLights(new URLSearchParams(`empire=new&seed=${seed}`), NOW))!;
  const { plan, terrain, world } = boot, size = plan.size, height = terrain.height;
  const atSea = builtOnWater(world.blocks.keys(), height, size, world.blocks);
  const { solid, mask } = solidOf(size, height, atSea, plan.finds.filter((f) => f.kind === 'wreck'), seed);
  const berth = berthOf(plan, solid, null), fire = plan.landing.fire;
  const near = (x: number, z: number): string => {
    const own = (plan.towns ?? []).find((t) => Math.hypot(t.x - x, t.z - z) < 40)?.name, isle = [...(plan.isles ?? [])].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    return `${Math.round(x)},${Math.round(z)}${own ? ` by ${own}` : ''}${isle && Math.hypot(isle.x - x, isle.z - z) < 30 ? ` by the ${isle.kind} at ${isle.x},${isle.z}` : ''}`;
  };
  const bad = (what: string, l: readonly string[]): void => log(`${l.length ? 'BAD ' : 'ok  '}${what}${l.length ? `: ${l.length}: ${l.slice(0, 40).join(' ; ')}` : ''}`);

  // ── the water she can come to, for a small boat and for the broadest ──
  const flood = (room: number): Uint8Array => {
    const open = new Uint8Array(size * size), got = new Uint8Array(size * size), R = Math.ceil(room);
    for (let z = R; z < size - R; z++) for (let x = R; x < size - R; x++) {
      let ok = !mask[x + z * size];
      for (let dz = -R; ok && dz <= R; dz++) for (let dx = -R; ok && dx <= R; dx++) if (Math.hypot(Math.max(0, Math.abs(dx) - 0.5), Math.max(0, Math.abs(dz) - 0.5)) < room && mask[x + dx + (z + dz) * size]) ok = false;
      if (ok) open[x + z * size] = 1;
    }
    let from = -1, best = Infinity;
    for (let c = 0; c < open.length; c++) if (open[c]) { const d = Math.hypot((c % size) - berth.x, ((c / size) | 0) - berth.z); if (d < best) [best, from] = [d, c]; }
    const todo = [from];
    got[from] = 1;
    while (todo.length) { const c = todo.pop()!; for (const n of [c - 1, c + 1, c - size, c + size]) if (open[n] && !got[n]) { got[n] = 1; todo.push(n); } }
    return got;
  };
  const beam = (k: CraftKind): number => hullOf(k)[1] / 2;
  const small = flood(beam('first') + 0.1), broad = flood(beam('ironclad') + 0.1);
  const off = (got: Uint8Array, x: number, z: number, r = 40): number => { let d = Infinity; for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const cx = Math.floor(x) + dx, cz = Math.floor(z) + dz; if (cx >= 0 && cz >= 0 && cx < size && cz < size && got[cx + cz * size]) d = Math.min(d, Math.hypot(cx + 0.5 - x, cz + 0.5 - z)); } return d; };

  // ── the rules, on this world ──
  let ctx!: Ctx;
  const spy = defineRules<object, undefined>({ name: 'aaa-spy', read: () => ({}), install: (k) => ((ctx = k.ctx), {}) }) as ContentRules;
  const rules = [...foundRules(), spy], e = createEmpire(world.seed, null, NOW, rules);
  e.setFire(fire.x, fire.z);
  e.setFinds(plan.finds);
  e.setLighthouses(plan.lighthouses ?? []);
  e.setTowns(plan.towns ?? []);
  e.setNations((plan.nations ?? []).map((q) => ({ id: q.id, x: q.x, z: q.z })));
  e.setWater((x, z) => x >= 0 && z >= 0 && x < size && z < size && height[x + z * size] === 0, (x, z) => (x >= 0 && z >= 0 && x < size && z < size ? height[x + z * size]! : 0));
  // (What is built is told as the page tells it: the piers are solid to them.)
  const greats = [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: 10 }] as Any[], field = maskOf(size, greats, boot.seen), game = createGame({ world, terrain }, { show: () => undefined });
  let dressing: Any = null;
  for (let i = 0; i < 2; i++) { dressing = game.poll()?.dressing ?? dressing; e.see(game.world, game.shape, dressing, field); }
  const api = (name: string): Any => ((q) => q && contentOf(e, q))(rules.find((q) => q.name === name)) as Any;
  api('ashore')?.begin(plan.isles, fire, (x: number, z: number) => height[Math.floor(x) + Math.floor(z) * size] ?? 0);

  // ── what can be reached ──
  const reach = (what: string, l: readonly { id: string; x: number; z: number; r: number }[]): void => {
    for (const [who, got] of [['the first boat', small], ['the ironclad', broad]] as const) {
      const far = l.map((q) => ({ q, d: off(got, q.x, q.z) })).filter(({ q, d }) => d > q.r);
      bad(`${what} (${l.length}) in reach of ${who}`, far.map(({ q, d }) => `${q.id} at ${near(q.x, q.z)}: ${d.toFixed(1)} of ${q.r}`));
    }
  };
  reach('finds', plan.finds.map((f) => ({ id: `${f.kind} ${f.id}`, x: f.x + 0.5, z: f.z + 0.5, r: 6 })));
  reach('stops ashore', ((api('ashore')?.stops ?? []) as Any[]).map((q) => ({ id: `${q.what}${q.afloat ? ' afloat' : ''}`, x: q.x, z: q.z, r: q.afloat ? 8 : q.what === 'wreck' ? 9 : 11 })));
  log(`     islands ${plan.isles?.length ?? 0}, with a stop ${((api('ashore')?.stops ?? []) as Any[]).length}`);
  reach('towns', (plan.towns ?? []).map((t) => ({ id: t.name, x: t.berth.x + 0.5, z: t.berth.z + 0.5, r: 2 })));
  reach('lighthouses', (plan.lighthouses ?? []).map((l) => ({ id: l.id, x: l.off.x + 0.5, z: l.off.z + 0.5, r: 3 })));
  const forts = plan.nations ?? [];
  if (!forts.length) bad('the Red Sails', ['none']);
  reach('the fort', forts.flatMap((n) => [{ id: 'its landing', x: n.landing.x + 0.5, z: n.landing.z + 0.5, r: 3 }, { id: "its harbour's mouth", x: n.mouth.x + 0.5, z: n.mouth.z + 0.5, r: 2 }, ...n.outposts.map((o) => ({ id: 'an outpost', x: o.x + 0.5, z: o.z + 0.5, r: 12 }))]));
  bad("the fort's ships lie clear", forts.flatMap((n) => n.berths.map((b, i) => ({ i, b, d: depthIn(solid, { x: b.x, z: b.z, heading: ((b.yaw * 180) / Math.PI + 180 + 360) % 360, long: 4.4, beam: 1.3 }) }))).filter((q) => q.d > 0.35).map((q) => `berth ${q.i} ${q.d.toFixed(1)} in at ${near(q.b.x, q.b.z)}`));
  reach('places', (plan.places ?? []).map((p) => ({ id: `${p.kind} ${p.id}`, x: pierOf(p).x + 0.5, z: pierOf(p).z + 0.5, r: 7 })));

  // ── the ways of merchants and the races ──
  const col = (p: { x: number; z: number }): number => Math.floor(p.x) + Math.floor(p.z) * size, blocks = new Set(atSea);
  const ends = [{ name: 'home', at: berth as { x: number; z: number } }, ...(plan.towns ?? []).map((t) => ({ name: t.name, at: t.berth }))];
  const aground: string[] = [];
  let laid = 0;
  for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) for (const kind of ['cog', 'ironclad'] as const) {
    const a = ends[i]!, b = ends[j]!, cols = traderWay(height, size, blocks, col(a.at), col(b.at));
    if (!cols || cols.length < 2) { aground.push(`no way ${a.name} to ${b.name}`); continue; }
    const [long, wide] = drawnHullOf(kind), way = layRound(SeaRoute.fromColumns([col(a.at), ...cols], size), solid, long, wide);
    if (!way) { aground.push(`${kind}: none laid ${a.name} to ${b.name}`); continue; }
    laid++;
    const w = way as Any, at = (s: number): Any => (w.way ?? w).at(s), n = ((w.way ?? w).length as number);
    let worst = 0, where = '';
    for (let s = 4; s < n - 4; s += 0.5) { const p = at(s), d = depthIn(solid, { x: p.x, z: p.z, heading: ((p.yaw * 180) / Math.PI + 180 + 360) % 360, long, beam: wide }); if (d > worst) [worst, where] = [d, near(p.x, p.z)]; }
    if (worst > 0.3) aground.push(`${kind} ${a.name} to ${b.name}: ${worst.toFixed(1)} into land at ${where}`);
  }
  bad(`merchants' ways (${laid})`, aground);
  const race: string[] = [];
  for (const c of [...COURSES, ...BOARD]) {
    c.line.forEach((p, i) => { const q = c.line[(i + 1) % c.line.length]!; if (i === c.line.length - 1 && Math.hypot(q.x - p.x, q.z - p.z) > 12) return; for (let k = 0; k < 4; k++) { const x = p.x + ((q.x - p.x) * k) / 4, z = p.z + ((q.z - p.z) * k) / 4; if (solid(x, z)) race.push(`${c.id}: its line on land at ${near(x, z)}`); } });
    for (const g of c.gates) if (solid(g.x, g.z)) race.push(`${c.id}: a gate on land at ${near(g.x, g.z)}`);
    for (const s of [...grid(c, 5), ...c.rest]) if (solid(s.x, s.z)) race.push(`${c.id}: a boat's place on land at ${near(s.x, s.z)}`);
    if (off(small, c.gates[0]!.x, c.gates[0]!.z, 6) > 3) race.push(`${c.id}: its start is out of reach`);
  }
  bad(`races (${COURSES.length + BOARD.length})`, race);

  // The fort's fight by the rules: its longships laid clear, coming out to her, and once they are down the Red Sails beaten.
  if (forts[0]) {
    api('red-fort')?.settle(forts[0]);
    const theirs = (): ReturnType<typeof foesOf> => foesOf(ctx).filter((f) => f.id.includes('red-fort') && f.afloat), wrong: string[] = [], m = forts[0].mouth, her = { x: m.x + 0.5, z: m.z + 0.5 };
    let t = 0;
    const go = (sec: number): void => { for (let i = 0; i < sec * 10; i++) { t += 0.1; tellHer(ctx, { ...her, heading: 0, craft: { kind: 'frigate', ship: null } as Any }); e.tick(NOW + t * 1000, t); if (i % 5 === 0) for (const f of theirs()) { const d = depthIn(solid, { x: f.x, z: f.z, heading: f.heading ?? 0, long: f.long ?? 4.4, beam: f.beam ?? 1.3 }); if (d > 0.35 && !wrong.some((w) => w.startsWith(f.id))) wrong.push(`${f.id} ${d.toFixed(1)} in after ${t.toFixed(0)} s at ${near(f.x, f.z)}`); } } };
    go(0.2);
    const laid = theirs().map((f) => ({ id: f.id, x: f.x, z: f.z }));
    go(20);
    const out = laid.filter((l) => theirs().some((f) => f.id === l.id && Math.hypot(f.x - l.x, f.z - l.z) > 2)).length;
    for (const f of theirs()) blowFoe(ctx, f.id, 99);
    go(1);
    if (laid.length !== 5) wrong.push(`${laid.length} ships laid`);
    if (!out) wrong.push('none came out');
    if (!api('red-fort')?.beaten()) wrong.push('not beaten with all sunk');
    bad(`the fort's fight (${laid.length} ships, ${out} came out)`, wrong);
  }
  if (!seconds) return;

  // ── the foes, as they are laid and as they sail with her near ──
  const seen = new Set<string>(), land = new Map<string, string>(), moved = new Map<string, [number, number]>();
  let play = 0, now = NOW;
  const look = (when: string): void => {
    for (const f of foesOf(ctx)) {
      seen.add(f.id);
      if (!f.afloat || f.passes || !f.long) continue; // (a gun ashore has no hull)
      const long = f.long ?? 2 * (f.r || 0.9), wide = f.beam ?? Math.min(long, 1.6), d = depthIn(solid, { x: f.x, z: f.z, heading: f.heading ?? 0, long, beam: wide });
      if (d > 0.35 && !land.has(f.id)) land.set(f.id, `${f.id} ${when}, ${d.toFixed(1)} in, heading ${Math.round(f.heading ?? 0)}, hull ${long.toFixed(1)}x${wide.toFixed(1)}, moves ${(f as Any).moves}, ${f.x.toFixed(1)},${f.z.toFixed(1)} at ${near(f.x, f.z)}`);
      const o = moved.get(f.id);
      if (!o) moved.set(f.id, [f.x, f.z]);
    }
  };
  const run = (s: number, her: { x: number; z: number } | null, when: string): void => {
    for (let t = 0; t < s; t += 0.1) {
      play += 0.1;
      now += 100;
      if (her) tellHer(ctx, { x: her.x, z: her.z, heading: 0, craft: { kind: 'frigate', ship: null } as Any });
      const k = skyAt(play);
      e.sky(k.part, k.progress);
      e.tick(now, play);
      if (Math.round(t * 10) % 5 === 0) look(when);
    }
  };
  run(3, null, 'as laid');
  // She lies for a while by every foe in turn that is not yet seen near, the farthest apart first.
  const still: string[] = [];
  const spots: { x: number; z: number }[] = [];
  for (const f of foesOf(ctx)) if (f.afloat && f.long && spots.every((s) => Math.hypot(s.x - f.x, s.z - f.z) > 45)) spots.push({ x: f.x, z: f.z });
  for (const t of plan.towns ?? []) spots.push(t.berth);
  const each = Math.max(6, seconds / Math.max(1, spots.length));
  for (const s of spots) {
    let at = { x: s.x, z: s.z }, d = Infinity;
    for (let c = 0; c < broad.length; c++) if (broad[c]) { const q = Math.hypot((c % size) - s.x, ((c / size) | 0) - s.z); if (q > 9 && q < d) [d, at] = [q, { x: (c % size) + 0.5, z: ((c / size) | 0) + 0.5 }]; }
    const hunting = foesOf(ctx).filter((f) => f.afloat && f.long && f.moves === 'hunt' && !f.passes && Math.hypot(f.x - at.x, f.z - at.z) < 40).map((f) => ({ id: f.id, x: f.x, z: f.z }));
    run(each, at, `with her at ${Math.round(at.x)},${Math.round(at.z)}`);
    for (const h of hunting) { const f = foesOf(ctx).find((q) => q.id === h.id); if (f && Math.hypot(f.x - h.x, f.z - h.z) < 2 && Math.hypot(f.x - at.x, f.z - at.z) > 15) still.push(`${h.id} at ${near(f.x, f.z)}, she ${Math.round(Math.hypot(f.x - at.x, f.z - at.z))} off`); }
  }
  bad('hunters that never set out', still);
  bad(`foes afloat (${seen.size} seen, ${spots.length} places, ${Math.round(play)} s)`, [...land.values()]);
}

/** The land round a point as letters (its height, `o` built, `.` water), for looking at one spot. */
export async function map(seed: number, x: number, z: number, r: number, log: (l: string) => void): Promise<void> {
  const { plan, terrain, world } = (await bootLights(new URLSearchParams(`empire=new&seed=${seed}`), NOW))!, size = plan.size;
  const built = new Set(builtOnWater(world.blocks.keys(), terrain.height, size, world.blocks));
  for (let cz = z - r; cz <= z + r; cz++) log(`${String(cz).padStart(5)} ${Array.from({ length: 2 * r + 1 }, (_, i) => { const c = x - r + i + cz * size, h = terrain.height[c]!; return x - r + i === x && cz === z ? 'X' : h ? String(Math.min(9, h)) : built.has(c) ? 'o' : '.'; }).join('')}`);
}

/** Her boats set down all over the near sea, W held: where one stops and no helm brings it off, or it stops against nothing. */
export async function boats(seed: number, kinds: string, every: number, log: (l: string) => void): Promise<void> {
  const { plan, terrain, world } = (await bootLights(new URLSearchParams(`empire=new&seed=${seed}`), NOW))!;
  const place = { name: 'new', seed, plan, height: terrain.height, material: terrain.material, blocks: world.blocks };
  const fire = plan.landing.fire, out = sailStops(place, { kinds: kinds.split(',') as CraftKind[], at: { x: fire.x + 40, z: fire.z + 40 }, reach: 95, every, headings: 3, seconds: 9, turning: false, free: true });
  const stuck = out.stops.filter((q) => q.stuck), none = out.stops.filter((q) => q.nothing);
  log(`${stuck.length || none.length ? 'BAD ' : 'ok  '}boats: ${out.runs} runs, ${out.stops.length} stops, never off ${stuck.length}, against nothing ${none.length}`);
  for (const q of [...stuck.slice(0, 12), ...none.slice(0, 6)]) log(`     ${q.stuck ? 'STUCK' : 'nothing'} ${q.kind} at ${q.x.toFixed(1)},${q.z.toFixed(1)} heading ${Math.round(q.heading)}, by ${q.held} ${q.at}, gap ${q.gap.toFixed(2)}; ${q.run}`);
}
