// The hunt (Platform 37): a player who does anything at any moment, against the Empire's real rules, headless. Run by
// tools/hunt.mjs. A prepared scene is opened as the page opens it, then for so many seconds of play she sails, fires, is
// hit, builds, turns, burns, mends, undoes, buys, sells, sends home, goes away and comes back, all drawn from a seed; and
// now and then the town is saved and opened again in the middle of it. What is looked for:
//   threw     the rules threw
//   numbers   gold or Blocks no number, gold below nothing, any number in the save that is none
//   refused   an act answered no and took gold or Blocks all the same
//   save      opened again, the save says something else than was saved, or it stops working within some seconds
//   grows     a list in the save that only ever grows

import '@/life/lights/towns/grow';
import { key, keyX, keyZ, type CellKey } from '@/core/grid';
import type { Edit } from '@/core/world';
import { EVERY_KIND, type PlacedKind } from '@/core/kinds';
import { rand } from '@/core/rand';
import { createGame } from '@/app/game';
import { goodStart } from './hunt.start';
import { lightsOf, maskOf } from '@/empire/light';
import { createEmpire, SPECIAL_PIECES, type Empire } from '@/empire/lights-api';
import { atHelmOf, foesOf, strikeFoe, tellHer, letHerGo, type FoeCraft } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, foundRules, loadContentRules, type ContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { GEAR_IDS } from '@/empire/lights/sea/gear';
import { SHIP_KINDS } from '@/empire/lights/sea/tuning';
import { fleetOf } from '@/life/lights/fighting/fleet/fleet.rules';
import { hurtShip } from '@/life/lights/fighting/duel/duel.rules';
import { skyAt } from '@/empire/lights/sky';
import { damagedCells } from '@/resolve/ruins';
import { packRuin } from '@/world/damage';
import { setDressFocus } from '@/resolve/districts';

export interface Found { kind: string; what: string; at: number; last: string[] }
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- (every content's API and every save are asked blind)
type Any = any;

const clone = <T>(x: T): T => structuredClone(x);
/** Every number in a save that is none, by its path. */
function broken(x: unknown, path = '', out: string[] = []): string[] {
  if (/\.loot\.[xz]$/.test(path)) return out; // (none: the ship with her gold is not on the water yet)
  if (typeof x === 'number' && Number.isNaN(x)) out.push(`${path} = ${x}`);
  else if (typeof x === 'function' || typeof x === 'symbol') out.push(`${path} is no data`);
  else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) broken(v, `${path}.${k}`, out);
  return out;
}
/** Where two saves differ (paths, a few). */
function differs(a: unknown, b: unknown, path = '', out: string[] = []): string[] {
  if (out.length > 40 || Object.is(a, b)) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) differs((a as Any)[k], (b as Any)[k], `${path}.${k}`, out);
    return out;
  }
  const none = (v: unknown): boolean => v === undefined || v === null || v === false || v === 0;
  if (none(a) && none(b)) return out;
  if (/\.unlocked\.|\.order$|\.fight$|\.loot\.ship$/.test(path)) return out; // (the order of a list; fights are taken up anew)
  if (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-6) return out;
  const s = (v: unknown): string => (JSON.stringify(v) ?? 'undefined').slice(0, 90);
  out.push(`${path}: ${s(a)} -> ${s(b)}`);
  return out;
}

export async function hunt(o: { scene: string; seed: number; seconds: number; wild: boolean }): Promise<{ found: Found[]; did: Record<string, number>; gold: number; played: number }> {
  await loadContentRules();
  const boot = (await goodStart(o.scene))!;
  const fire = boot.plan.landing.fire, size = boot.plan.size;
  const found: Found[] = [], did: Record<string, number> = {}, last: string[] = [];
  let ctx!: Ctx;
  const spy: ContentRules = defineRules<object, undefined>({ name: 'aaa-spy', read: () => ({}), install: (k) => ((ctx = k.ctx), {}) }) as ContentRules;
  const rules = [...foundRules(), spy];
  let n = 0;
  const r = (): number => rand(o.seed, 'hunt', n++);
  const pick = <T>(l: readonly T[]): T | undefined => l[Math.floor(r() * l.length)];
  let play = typeof boot.state.play === 'number' ? (boot.state.play as number) : 0, now = 1_800_000_000_000;
  const seenKinds = new Set<string>();
  const tell = (kind: string, what: string): void => {
    const id = `${kind}|${what.replace(/\d+(\.\d+)?/g, '#').slice(0, 160)}`;
    if (seenKinds.has(id)) return;
    seenKinds.add(id);
    found.push({ kind, what, at: Math.round(play), last: last.slice(-6) });
  };
  const safe = <T>(name: string, run: () => T): T | undefined => {
    try {
      return run();
    } catch (e) {
      tell('threw', `${name}: ${(e as Error).stack?.split('\n').slice(0, 4).join(' | ')}`);
      return undefined;
    }
  };
  const mineBox = (w: Any, box: readonly number[], base: number): boolean => {
    for (const b of w.blocks) if (b[1].seq >= base && keyX(b[0]) >= box[0]! && keyX(b[0]) < box[2]! && keyZ(b[0]) >= box[1]! && keyZ(b[0]) < box[3]!) return true;
    return false;
  };
  const base = (): number => ((boot.state.empire as Any)?.baseSeq ?? boot.world.nextSeq) as number;
  setDressFocus({ lazyShapes: true, shapeNear: 60, at: () => fire, keep: (w, box) => mineBox(w, box, base()), keepVersion: () => 1 });

  const greats = [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: 10 }] as Any[];
  let e!: Empire;
  const make = (state: unknown): Empire => {
    const m = createEmpire(boot.world.seed, state, now, rules);
    m.setFire(fire.x, fire.z);
    m.setFinds(boot.plan.finds);
    m.setLighthouses(boot.plan.lighthouses ?? []);
    for (const l of m.lights()) if (!greats.some((g) => g.id === l.id)) greats.push(l);
    m.setTowns(boot.plan.towns ?? []);
    m.setNations((boot.plan.nations ?? []).map((q) => ({ id: q.id, x: q.x, z: q.z })));
    for (const w of ['relit', 'beaten'] as const) m.on(w, (q) => void (greats.some((g) => g.id === q.light.id) || greats.push(q.light)));
    const h = boot.terrain.height;
    m.setWater((x, z) => x >= 0 && z >= 0 && x < size && z < size && h[x + z * size] === 0, (x, z) => (x >= 0 && z >= 0 && x < size && z < size ? h[x + z * size]! : 0));
    return m;
  };
  e = make(clone(boot.state.empire ?? null));
  greats[0].reach = (e as Any).fire?.reach ?? 10;
  const field = maskOf(size, greats, boot.seen);
  let dressing: Any = null;
  const game = createGame({ world: boot.world, terrain: boot.terrain }, { show: () => undefined });
  const look = (): void => {
    field.setLights(lightsOf(game.world, game.shape, greats, (boot.plan.towns ?? []) as Any));
    const got = game.poll();
    if (got) dressing = got.dressing;
    safe('see', () => e.see(game.world, game.shape, dressing, field));
  };
  look();
  look();

  const her = { x: fire.x, z: fire.z, heading: 0, craft: null as FoeCraft | null, to: null as { x: number; z: number } | null };
  const step = (dt: number): void => {
    play += dt;
    now += dt * 1000;
    const k = skyAt(play);
    if (her.craft) {
      if (!her.to || Math.hypot(her.to.x - her.x, her.to.z - her.z) < 3) {
        const foe = pick(safe('foes', () => foesOf(ctx)) ?? []), f = pick(boot.plan.finds), t = pick(boot.plan.towns ?? []);
        her.to = (r() < 0.6 && foe) || (r() < 0.5 ? f : t) || null;
      }
      if (her.to) {
        const d = Math.hypot(her.to.x - her.x, her.to.z - her.z) || 1, go = Math.min(d, 5 * dt);
        her.x += ((her.to.x - her.x) / d) * go;
        her.z += ((her.to.z - her.z) / d) * go;
        her.heading = ((Math.atan2(-(her.to.x - her.x), -(her.to.z - her.z)) * 180) / Math.PI + 360) % 360 || 0;
      }
      safe('helm', () => tellHer(ctx, { x: her.x, z: her.z, heading: her.heading, craft: her.craft! }));
    }
    safe('sky', () => e.sky(k.part, k.progress));
    safe('tick', () => e.tick(now, play));
    if (!(ctx.s.gold >= 0)) tell('numbers', `gold is ${ctx.s.gold}`);
    if (!Number.isFinite(e.blocks)) tell('numbers', `Blocks are ${e.blocks}`);
  };

  const apis = (): [string, Any][] => rules.flatMap((q) => { const a = contentOf(e, q); return a && typeof a === 'object' ? [[q.name, a] as [string, Any]] : []; });
  const api = (name: string): Any => contentOf(e, rules.find((q) => q.name === name)!) as Any;
  const ship = (): Any => pick(['first', ...ctx.s.ships.map((x) => x.id)]);
  const near = (d: number): { x: number; z: number } => ({ x: Math.floor(fire.x + (r() - 0.5) * 2 * d), z: Math.floor(fire.z + (r() - 0.5) * 2 * d) });
  const foe = (): Any => pick(foesOf(ctx));
  const hers = (): CellKey[] => [...(e.pieces?.(game.world) ?? [])];
  /** An act of the rules that answers whether it was done: refused, it takes nothing. */
  const ask = (name: string, run: () => unknown): unknown => {
    const g = ctx.s.gold, b = e.blocks, got = safe(name, run);
    if ((got === false || got === null || (typeof got === 'string' && !/^(sent|home)$/.test(got))) && (ctx.s.gold < g - 1e-9 || e.blocks < b)) tell('refused', `${name} answered ${String(got)}: gold ${g} to ${ctx.s.gold}, Blocks ${b} to ${e.blocks}`);
    return got;
  };
  const edit = (edits: Edit[]): void => {
    const ok = safe('allows', () => e.allows(edits));
    if (!ok?.ok) return;
    if (game.editAll(ok.edits)) look();
  };
  const top = (x: number, z: number): number => { let y = boot.terrain.height[x + z * size] ?? 0; while (y < 30 && game.world.blocks.has(key(x, y, z))) y++; return y; };
  const save = (): void => {
    const was = clone(e.snapshot()) as Any, bad = broken(was);
    if (bad.length) tell('numbers', `in the save: ${bad.slice(0, 5).join('; ')}`);
    const g = ctx.s.gold, b = e.blocks, specials = e.specials().map((q) => `${q.piece}:${q.held}`).join(), ships = e.ships().map((q) => `${q.id}${q.kind}${q.state}${q.inFleet}`).join();
    const next = safe('open', () => make(clone(was)));
    if (!next) return;
    e = next;
    her.craft = null;
    look();
    const is = clone(e.snapshot()) as Any;
    const d = differs(was, is).filter((q) => !q.startsWith('.now') && !q.startsWith('.content.aaa-spy'));
    for (const q of d) tell('save', q);
    if (Math.abs(ctx.s.gold - g) > 1e-6) tell('save', `gold ${g} to ${ctx.s.gold}`);
    if (e.blocks !== b) tell('save', `Blocks ${b} to ${e.blocks}`);
    const sp = e.specials().map((q) => `${q.piece}:${q.held}`).join();
    if (sp !== specials) tell('save', `in hand ${specials} to ${sp}`);
    const sh = e.ships().map((q) => `${q.id}${q.kind}${q.state}${q.inFleet}`).join();
    if (sh !== ships) tell('save', `ships ${ships} to ${sh}`);
  };

  const pool = (): unknown => pick<() => unknown>([ship, ship, () => foe()?.id, () => pick(boot.plan.finds)?.id, () => pick(boot.plan.towns ?? [])?.id, () => pick(hers()), () => ({ x: her.x + r() * 20 - 10, z: her.z + r() * 20 - 10, y: 1, struck: null }), () => pick(GEAR_IDS), () => r() < 0.5, () => Math.floor(r() * 4), () => null])!();
  const acts: Record<string, [number, () => void]> = {
    helm: [3, () => { const v = pick((fleetOf(ctx)?.ships() ?? []) as Any[]); if (!v) return; if (her.craft) letHerGo(ctx); Object.assign(her, { x: v.x, z: v.z, heading: v.heading, craft: { kind: v.kind, ship: v.ship === 'first' ? null : v.ship }, to: null }); }],
    leaveHelm: [1, () => { if (!her.craft) return; safe('lies', () => fleetOf(ctx)?.lies(her.craft!.ship ?? 'first', her.x, her.z, her.heading)); her.craft = null; safe('let go', () => letHerGo(ctx)); }],
    shoot: [8, () => { const f = foe(); if (f) for (let i = 0; i < 1 + r() * 6; i++) safe('strike', () => strikeFoe(ctx, f.id)); }],
    hurt: [4, () => { const v = pick((fleetOf(ctx)?.ships() ?? []) as Any[]); if (v) safe('hurt', () => hurtShip(ctx, { kind: v.kind, ship: v.ship === 'first' ? null : v.ship }, 1 + r() * (r() < 0.1 ? 40 : 3))); }],
    missile: [2, () => { const m = api('missile'); ask('missile buy', () => m.buy()); if (safe('launch', () => m.launch())) { const f = foe() ?? her; for (let i = 0; i < 8; i++) step(0.5); safe('blast', () => m.blast({ x: f.x, y: 1, z: f.z })); if (r() < 0.8) safe('home', () => m.home()); } }],
    mortar: [2, () => { const f = foe(); if (f) safe('mortar', () => api('mortar').fire({ x: f.x, z: f.z })); }],
    rocket: [2, () => { const w = api('firework'), f = foe(); safe('buy', () => api('shop').buy('firework')); if (safe('light', () => w.light())) safe('burst', () => w.burst({ x: f?.x ?? her.x, y: 1, z: f?.z ?? her.z, struck: pick(['sea', 'land', 'block', 'hull', null]) })); }],
    plane: [1, () => { const g = api('planes'), k = pick(['glider', 'biplane', 'blimp']); ask('build plane', () => g.build(k)); ask('hurry plane', () => g.hurry(k)); if (safe('fly', () => g.launch(k))) { safe('bomb', () => g.bomb({ x: her.x + 9, z: her.z })); if (r() < 0.7) safe('back', () => g.back(k, pick(['strip', 'fetched', 'lost']))); } }],
    sell: [1, () => void ask('sell ship', () => { const s = ship(); return s === 'first' ? undefined : api('sell-ship').sell(s, e); })],
    sendHome: [2, () => void ask('send home', () => (r() < 0.5 ? api('homeward').sendAll() : api('homeward').send(ship())))],
    fleet: [3, () => { const f = fleetOf(ctx), s = ship(); if (f) safe('fleet', () => pick<() => unknown>([() => f.loose(s), () => f.tie(s, her.x, her.z, 0), () => f.focus(foe()?.id ?? null), () => f.sendTo(s, 'home'), () => f.send(s, null), () => e.setFleet(typeof s === 'number' ? s : 0, r() < 0.5)])!()); }],
    build: [3, () => { const y = pick(e.yards()), k = pick(SHIP_KINDS); if (!y || !k) return; ask('unlock ship', () => e.unlockShip(k as Any)); ask('build ship', () => e.buildShip(y.key, k as Any)); }],
    upgrade: [2, () => void ask('upgrade', () => { const w = e.upgrade?.(ship(), pick(['hull', 'guns', 'sails'])!); return w === null ? undefined : w; })],
    gear: [4, () => { const s = api('shop'), g = pick(GEAR_IDS)!, to = ship(); safe('gear', () => pick<() => unknown>([() => s.unlock(g), () => s.buy(g, to), () => s.fit(g, to), () => s.unfit(g, to), () => s.put(g, to, pick(s.on(to)) ?? null)])!()); }],
    trade: [3, () => { const s = ship(); if (typeof s !== 'number') return; const w = pick(e.realm.ways(s)); if (w && r() < 0.6) ask('route', () => e.realm.send(s, w.from, w.to)); else if (r() < 0.4) ask('recall', () => e.recall(s)); else ask('escort', () => e.realm.escort(s, r() < 0.3 ? null : (ship() as number))); }],
    raid: [2, () => { const id = e.raiding; if (id !== null) ask('raid over', () => void e.raidOver(id, { repelled: r() < 0.5, burnt: Math.floor(r() * 3), stolen: r() < 0.5 })); else safe('raid due', () => { if (ctx.s.raid.nextAt !== null) ctx.s.raid.nextAt = ctx.s.played; }); }],
    hold: [1, () => safe('hold', () => e.holdRaids(pick(['away', 'helm', 'fight'])!, r() < 0.4))],
    touch: [6, () => safe('touch', () => e.touched(play))],
    gather: [4, () => { const q = pick(e.ripe()); if (q) { const g = safe('gather', () => e.gather(q.key, 'tap')); if (g) for (let i = 0; i < g.stops.length; i++) safe('carried', () => e.carried(g.id, i)); } }],
    buy: [3, () => { ask('blocks', () => e.buyBlocks(1 + Math.floor(r() * 9))); ask('special', () => e.buySpecial(pick(SPECIAL_PIECES)!)); }],
    sellBlocks: [1, () => void ask('sell blocks', () => e.sellBlocks(1 + Math.floor(r() * 5)))],
    deal: [2, () => { const q = api('stall'); ask('stall buy', () => q.buy('home', Math.floor(r() * 4)).why === null); const f = pick(q.finds() as { kind: string; id: string }[]); if (f && r() < 0.3) ask('stall sell', () => q.sell('home', f) > 0); if (r() < 0.1) ask('stall rest', () => q.sellRest('home') > 0); }],
    towns: [1, () => { const t = pick(e.towns()); if (t) { safe('meet', () => e.meet(t.id)); ask('join', () => e.askToJoin(t.id)); } }],
    finds: [2, () => { const f = pick(boot.plan.finds)!; safe('found', () => e.found(f.id)); safe('salvage', () => e.salvage(f.id)); ask('relight', () => e.relight(f.id)); ask('ruin', () => api('ruins').mend(f.id, true)); }],
    place: [8, () => { const p = near(24), kind = pick(EVERY_KIND as readonly PlacedKind[])!; edit([{ type: 'placeBlock', cell: key(p.x, top(p.x, p.z), p.z), kind, rot: Math.floor(r() * 4), color: 0 } as Any]); }],
    floor: [3, () => { const p = near(20), f = pick(['path', 'plaza', 'garden'] as const)!; edit([0, 1, 2, 3].map((i) => ({ type: 'placeFloor', cell: key(p.x + i, boot.terrain.height[p.x + i + p.z * size] ?? 0, p.z), floor: f }) as Any)); }],
    erase: [4, () => { const c = pick(hers()); if (c !== undefined && game.editAll([{ type: 'eraseBlock', cell: c }])) look(); }],
    burn: [2, () => { const l = hers(); const cells = Array.from({ length: 4 }, () => pick(l)).filter((c): c is CellKey => c !== undefined); if (game.amend(cells.map((cell) => ({ type: 'setRuin', cell, ruin: packRuin({ stage: 1 + Math.floor(r() * 3) } as Any) }) as Any))) look(); }],
    mend: [3, () => { const mine = new Set(hers()), l = damagedCells(game.world).filter((c) => mine.has(c)).slice(0, 6); if (l.length && ask('pay mend', () => e.payMend(l.length, pick(['blocks', 'gold'] as const)!)) && game.amend(l.map((cell) => ({ type: 'repair', cell })))) look(); }],
    undo: [4, () => { const way = r() < 0.6 ? 'undo' : 'redo', to = game.peek!(way as Any); if (to && safe('affords', () => e.affords!(to))?.ok && (way === 'undo' ? game.undo() : game.redo())) look(); }],
    gunUp: [2, () => { const g = api('town-guns'), at = pick(safe('guns', () => g.guns()) as Any[] ?? []); if (at) { const to = safe('gun up', () => g.pay(at.cell)); if (to && game.amendThrough([{ type: 'setKind', cell: at.cell, kind: to as Any }])) look(); } }],
    away: [0.6, () => { now += (60 + r() * 20_000) * 1000; }],
    grant: [1, () => { ctx.s.gold += 3000; ctx.s.blocksIn += 60; }],
    save: [2, save],
    jobs: [2, () => { const j = api('jobs'); safe('jobs', () => (r() < 0.3 ? j.hurry() : j.act())); }],
  };
  if (o.wild)
    acts.wild = [14, () => {
      const a = pick(apis())!, names = Object.keys(Object.getOwnPropertyDescriptors(a[1])).filter((k) => typeof Object.getOwnPropertyDescriptor(a[1], k)!.value === 'function');
      const f = pick(names);
      if (!f || /^(berths|hulls|drawn|arm|way|sell|begin)$/.test(f)) return;
      const args = Array.from({ length: a[1][f].length }, pool);
      last.push(`${a[0]}.${f}(${JSON.stringify(args).slice(1, 90)})`);
      try { a[1][f](...args); } catch { /* asked nonsense: only what it leaves behind counts */ }
    }];
  const list = Object.entries(acts), sum = list.reduce((q, [, [w]]) => q + w, 0), end = play + o.seconds;
  const sizes = (): Record<string, number> => { const out: Record<string, number> = {}; const walk = (x: Any, p: string, d: number): void => { if (!x || typeof x !== 'object' || d > 4) return; const k = Object.keys(x); out[p] = k.length; if (!Array.isArray(x)) for (const q of k) walk(x[q], `${p}.${q}`, d + 1); }; walk(ctx.s, '', 0); return out; };
  const first = sizes();
  while (play < end && found.length < 60) {
    let k = r() * sum;
    const [name, [, run]] = list.find(([, [w]]) => (k -= w) <= 0) ?? list[0]!;
    last.push(name);
    if (last.length > 12) last.shift();
    did[name] = (did[name] ?? 0) + 1;
    safe(name, run);
    if (!(ctx.s.gold >= 0)) tell('numbers', `gold is ${ctx.s.gold} after ${name}`);
    for (let i = 0, m = 1 + Math.floor(r() * 6); i < m; i++) step(0.05 + r() * 0.2);
    void atHelmOf(ctx);
  }
  save();
  const then = sizes();
  for (const [p, m] of Object.entries(then)) if (m > 200 && m > (first[p] ?? 0) * 3) tell('grows', `${p}: ${first[p] ?? 0} to ${m}`);
  return { found, did, gold: Math.round(ctx.s.gold), played: Math.round(play) };
}
