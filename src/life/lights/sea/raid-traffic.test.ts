// (Sea 37) No raider sails through another ship (Derek, 2026-12-22: "Raiders will also phase through other ships. This
// is unacceptable."). Every kind of raider the rules sail, each through a crowd: her ships moored and lying still, a
// trader and a caller crossing, a mate of its own; its hull is held against every other at every tick, and it must get
// somewhere (none lies there for good). The raid's own boats and an assault's longships, which sail a way laid for
// them, are ./raid-lanes.test.ts. Every hull in the crowd is told as the shell tells it (`tellHulls`).
import { describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { foesOf, tellHer } from '@/empire/lights/fighting/foes';
import { bumpsOf, tellHulls } from '@/empire/lights/fighting/hulls';
import { contentOf, defineRules, type ContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf, drawnHullOf, hullGap, type Afloat, type HullBox } from '@/empire/voyage/sailing';
import duel, { DUEL, boxOfFoe } from '@/life/lights/fighting/duel/duel.rules';
import navy from '@/life/lights/fighting/foes/grey-navy/grey-navy.rules';
import hulk from '@/life/lights/fighting/foes/hulk/hulk.rules';
import iron from '@/life/lights/fighting/foes/iron-fleet/iron-fleet.rules';
import longship from '@/life/lights/fighting/foes/longship/longship.rules';
import pairs from '@/life/lights/fighting/foes/red-pair/red-pair.rules';
import sloop from '@/life/lights/fighting/foes/sloop/sloop.rules';
import warship from '@/life/lights/fighting/foes/warship/warship.rules';
import routeRaid, { type Trader } from '@/life/lights/home/routes/route-raid.rules';
import gun from './acts/gun.rules';

const SEA = 200, DT = 0.1;
/** Hulls may touch (a boarding), never overlap: this much is rounding (columns). */
const TOUCH = 0.001;
const COG = drawnHullOf('cog');
const WATERS = { x: 100, z: 100, r: 90 };

/* eslint-disable @typescript-eslint/no-explicit-any */
type Rules = ContentRules<any, any>;

/** The crowd in the way between (60, 100) and (140, 100): five of her ships lying about, a trader and a caller crossing. */
function crowd(): { hulls: Afloat[]; step(dt: number): void } {
  const at = (what: string, x: number, z: number, heading: number, [long, beam]: readonly [number, number] = COG): Afloat => ({ what, x, z, heading, long, beam });
  const hulls = [
    at('ship:11', 84, 100, 0), at('ship:12', 93, 95.5, 90), at('ship:13', 92, 104, 40), at('ship:14', 100, 99, 0), at('ship:15', 108, 102.5, 120),
    at('trader', 96, 84, 180), at('caller:0', 104, 122, 0, [7, 2.2]),
  ];
  const go: Record<string, number> = { trader: 1.1, 'caller:0': 0.8 };
  return {
    hulls,
    step(dt) {
      for (const h of hulls) {
        const v = go[h.what];
        if (!v) continue;
        const [dx, dz] = directionOf(h.heading), nx = h.x + dx * v * dt, nz = h.z + dz * v * dt;
        // (They give way, as the Keeper has them: neither sails into a hull.)
        if (foesNow().some((f) => hullGap({ ...h, x: nx + dx * 0.5, z: nz + dz * 0.5 }, f) < 0.3)) continue;
        [h.x, h.z] = [nx, nz];
        if (h.z > 126 || h.z < 74) h.heading = (h.heading + 180) % 360;
      }
    },
  };
}
let foesNow: () => HullBox[] = () => [];

interface Run {
  /** Deepest any raider lay in any hull (columns; 0: never), when and whose. */
  deepest: number;
  where: string;
  /** Columns the raiders made good in all, and the longest any lay still with her far off (seconds). */
  sailed: number;
  still: number;
  bumps: number;
}

function sail(rules: Rules[], lay: (e: ReturnType<typeof createEmpire>, ctx: Ctx) => void, seconds: number, o: { her?: { x: number; z: number; to?: number } | null; duel?: boolean } = {}): Run {
  let kept: Ctx | null = null;
  const probe = defineRules<Record<string, never>, null>({ name: 'probe', read: () => ({}), install: ({ ctx }) => ((kept = ctx), { api: null }) });
  const content = [duel, gun, probe, ...rules];
  const base = createEmpire(1, null, 0, content).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, gold: 400, ships: [{ id: 1, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null }], content: { gun: { fitted: true } } }, 0, content);
  e.setFire(4, 4);
  e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA);
  const ctx = kept!;
  e.tick(0, 0);
  const c = crowd(), her = o.her === undefined ? { x: 116, z: 100 } : o.her;
  const mine: Afloat | null = her ? { what: 'ship:1', x: her.x, z: her.z, heading: 0, long: COG[0], beam: COG[1] } : null;
  tellHulls(ctx, () => (mine ? [...c.hulls, mine] : c.hulls));
  lay(e, ctx);
  foesNow = () => foesOf(ctx).filter((f) => f.afloat).map((f) => boxOfFoe(f));
  const out: Run = { deepest: 0, where: '', sailed: 0, still: 0, bumps: 0 };
  const was = new Map<string, { x: number; z: number; still: number }>();
  let play = 0;
  const seen = new Set<string>();
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    play = Math.round((play + DT) * 1000) / 1000;
    c.step(DT);
    // (She sails on north past the crowd, as far as `to`, and stops short of a hull as the voyage has her do.)
    if (mine && her?.to !== undefined && mine.z > her.to) {
      const z = mine.z - 0.9 * DT;
      if (foesNow().concat(c.hulls).every((f) => hullGap({ ...mine, z }, f) >= 0.08 || hullGap({ ...mine, z }, f) >= hullGap(mine, f))) mine.z = z;
    }
    if (mine) tellHer(ctx, { x: mine.x, z: mine.z, heading: mine.heading, craft: { kind: 'cog', ship: 1 } });
    e.tick(play * 1000, play);
    const foes = foesOf(ctx).filter((f) => f.afloat).map((f) => ({ what: f.id, ...boxOfFoe(f) }));
    const all = [...foes, ...c.hulls, ...(mine ? [mine] : [])];
    for (const f of foes) {
      for (const h of all) {
        if (h === f) continue;
        const g = hullGap(f, h);
        if (g < -TOUCH && -g > out.deepest) [out.deepest, out.where] = [-g, `${f.what} in ${h.what} at ${play} s`];
      }
      const w = was.get(f.what);
      if (w) {
        const d = Math.hypot(f.x - w.x, f.z - w.z);
        out.sailed += d;
        w.still = d < 0.002 ? w.still + DT : 0;
        // (Fighting 32: past DUEL.apart, 25 now, one the duel sails has broken off, and lies where it is.)
        const off = mine ? Math.hypot(f.x - mine.x, f.z - mine.z) : Infinity;
        if (off > 22 && !(mine && o.duel && off > DUEL.apart)) out.still = Math.max(out.still, w.still);
        [w.x, w.z] = [f.x, f.z];
      } else was.set(f.what, { x: f.x, z: f.z, still: 0 });
    }
    for (const b of bumpsOf(ctx)) seen.add(`${b.what}${b.at}`);
  }
  out.bumps = seen.size;
  return out;
}

const api = <T>(e: ReturnType<typeof createEmpire>, r: Rules): T => contentOf(e, r) as T;
/** Her ship among the crowd, a hull of hers between her and them, sailing off north. */
const CHASED = { her: { x: 88, z: 100.5, to: 72 }, duel: true };
const ROUTE = [{ x: 140, z: 100 }, { x: 60, z: 100 }];

const KINDS: { name: string; run: () => Run; still?: number }[] = [
  { name: 'black sloop', run: () => sail([sloop], (e) => api<any>(e, sloop).lay('t', 74, 101, 270, WATERS), 90, CHASED) },
  { name: 'longships, three together', run: () => sail([longship], (e) => api<any>(e, longship).lay('t', [{ x: 74, z: 98, heading: 270 }, { x: 74, z: 102, heading: 270 }, { x: 69, z: 100, heading: 270 }], WATERS), 90, CHASED) },
  { name: 'warship', run: () => sail([warship], (e) => api<any>(e, warship).lay('t', 74, 101, 270, WATERS), 90, CHASED) },
  { name: 'Red Sails pair, on patrol', run: () => sail([pairs], (e) => api<any>(e, pairs).lay('t', { route: ROUTE, cove: { x: 60, z: 100 }, water: WATERS, brigs: [{ x: 66, z: 100, heading: 270 }, { x: 62, z: 103, heading: 270 }] }), 120, { her: null }) },
  { name: 'Red Sails pair, at her', run: () => sail([pairs], (e) => api<any>(e, pairs).lay('t', { route: ROUTE, cove: { x: 60, z: 100 }, water: WATERS, brigs: [{ x: 66, z: 100, heading: 270 }, { x: 62, z: 103, heading: 270 }] }), 90) },
  { name: 'Grey Court patrol', run: () => sail([navy], (e) => api<any>(e, navy).lay('t', { route: ROUTE, harbour: { x: 60, z: 100 }, water: WATERS, ships: [{ kind: 'frigate', x: 66, z: 100, heading: 270 }, { kind: 'frigate', x: 61, z: 103, heading: 270 }, { kind: 'line', x: 58, z: 98, heading: 270 }] }), 120, { her: null }) },
  { name: 'Grey Court, at her', run: () => sail([navy], (e) => api<any>(e, navy).lay('t', { route: ROUTE, harbour: { x: 60, z: 100 }, water: WATERS, ships: [{ kind: 'frigate', x: 66, z: 100, heading: 270 }, { kind: 'frigate', x: 61, z: 103, heading: 270 }, { kind: 'line', x: 58, z: 98, heading: 270 }] }), 90) },
  { name: 'Iron Fleet, on patrol', run: () => sail([iron], (e) => api<any>(e, iron).lay('t', { route: ROUTE, berth: { x: 60, z: 100 }, water: WATERS, ships: [{ kind: 'ironclad', x: 66, z: 100, heading: 270 }, { kind: 'turret', x: 60, z: 103, heading: 270 }] }), 120, { her: null }) },
  { name: 'Iron Fleet, at her', run: () => sail([iron], (e) => api<any>(e, iron).lay('t', { route: ROUTE, berth: { x: 60, z: 100 }, water: WATERS, ships: [{ kind: 'ironclad', x: 66, z: 100, heading: 270 }, { kind: 'turret', x: 60, z: 103, heading: 270 }] }), 90) },
  { name: 'hulk adrift', still: Infinity, run: () => sail([hulk], (e) => api<any>(e, hulk).lay(87, 99.6, 0), 600, { her: null }) },
];

describe('Sea 37: raiders through a crowd', () => {
  for (const k of KINDS)
    test(`${k.name}: never in another hull, and never stuck`, { timeout: 120_000 }, () => {
      const r = k.run();
      expect(r.deepest, r.where).toBe(0);
      if (k.still !== Infinity) {
        expect(r.sailed).toBeGreaterThan(20);
        expect(r.still).toBeLessThan(k.still ?? 8);
      }
    });

  test('her ship pressed against one: shouldered off her, never into the raider or the ship beside it', () => {
    for (const other of ['mate', 'ship'] as const)
      for (const side of [1, -1]) {
        let kept: Ctx | null = null;
        const probe = defineRules<Record<string, never>, null>({ name: 'probe', read: () => ({}), install: ({ ctx }) => ((kept = ctx), { api: null }) });
        const content = [duel, gun, longship, probe];
        const base = createEmpire(1, null, 0, content).snapshot() as Record<string, unknown>;
        const e = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, ships: [{ id: 1, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null }], content: { gun: { fitted: true } } }, 0, content);
        e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA);
        const ctx = kept!;
        e.tick(0, 0);
        const beside: Afloat = { what: 'ship:9', x: 100 + side * 1.4, z: 100, heading: 0, long: COG[0], beam: COG[1] };
        tellHulls(ctx, () => (other === 'ship' ? [beside] : []));
        // (Her side lies a little in the longship's, as a turn of hers leaves it; the other lies close on its far side.)
        const foes = [{ x: 100, z: 100, heading: 0 }, ...(other === 'mate' ? [{ x: 100 + side * 1.1, z: 100, heading: 0 }] : [])];
        contentOf(e, longship)!.lay('t', foes, WATERS);
        const her = { x: 100 - side * 1.0, z: 100, heading: 0 };
        for (let t = 0.1; t < 4; t += 0.1) {
          tellHer(ctx, { ...her, craft: { kind: 'cog', ship: 1 } });
          e.tick(t * 1000, t);
          const now = foesOf(ctx).filter((f) => f.afloat).map((f) => boxOfFoe(f));
          for (const [k, f] of now.entries()) for (const h of [...now.slice(k + 1), ...(other === 'ship' ? [beside] : [])]) expect(hullGap(f, h), `${other} ${side} at ${t.toFixed(1)}`).toBeGreaterThanOrEqual(-TOUCH);
        }
      }
  });

  test('run against at sail, a hulk is bumped once and shoved off her; a touch at no pace is none', () => {
    for (const pace of [2, 0.2]) {
      let kept: Ctx | null = null;
      const probe = defineRules<Record<string, never>, null>({ name: 'probe', read: () => ({}), install: ({ ctx }) => ((kept = ctx), { api: null }) });
      const e = createEmpire(1, null, 0, [duel, gun, hulk, probe]);
      e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA);
      const ctx = kept!;
      e.tick(0, 0);
      contentOf(e, hulk)!.lay(100, 100, 90);
      const her = { x: 100, z: 104, heading: 0 }, box = (z = her.z): HullBox => ({ ...her, z, long: COG[0], beam: COG[1] });
      const at = () => boxOfFoe(foesOf(ctx).find((f) => f.id.startsWith('hulk'))!);
      const start = at().z;
      for (let t = 0.1; t < 5; t += 0.1) {
        if (hullGap(box(her.z - pace * 0.1), at()) >= 0.05) her.z -= pace * 0.1;
        tellHer(ctx, { ...her, craft: { kind: 'cog', ship: 1 } });
        e.tick(t * 1000, t);
        expect(hullGap(box(), at())).toBeGreaterThanOrEqual(0);
        if (pace === 2 && t < 1.6 && bumpsOf(ctx).length) expect(bumpsOf(ctx)).toHaveLength(1);
      }
      if (pace === 2) {
        expect(bumpsOf(ctx).length).toBeGreaterThan(0);
        expect(start - at().z).toBeGreaterThan(0.2);
      } else expect(bumpsOf(ctx)).toHaveLength(0);
    }
  });

  test('sloop on her trade routes: at a ship on a route through a crowd; alongside it touches, never overlaps', { timeout: 120_000 }, () => {
    let kept: Ctx | null = null;
    const probe = defineRules<Record<string, never>, null>({ name: 'probe', read: () => ({}), install: ({ ctx }) => ((kept = ctx), { api: null }) });
    const e = createEmpire(1, null, 0, [routeRaid, probe]);
    e.setFire(4, 4);
    e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA);
    e.tick(0, 0);
    const ctx = kept!, c = crowd(), r = contentOf(e, routeRaid)!;
    Object.assign(ctx.realm, { open: () => true, routes: () => [{ ship: 1, robbed: 0 }], harbours: () => [], rob: () => undefined });
    const t: Trader = { ship: 1, x: 112, z: 92, yaw: Math.PI / 2, sailing: true, guard: null };
    const prey = (): Afloat => ({ what: 'ship:1', x: t.x, z: t.z, heading: ((t.yaw * 180) / Math.PI + 180) % 360, long: COG[0], beam: COG[1] });
    tellHulls(ctx, () => [...c.hulls, prey()]);
    foesNow = () => foesOf(ctx).map((f) => boxOfFoe(f));
    expect(r.come(t, 40, -Math.PI / 2)).toBe(true);
    let play = 0, deepest = 0, where = '', beside = Infinity, robbed = false;
    for (let i = 0; i < 1500 && r.raider; i++) {
      play = Math.round((play + 0.05) * 1000) / 1000;
      c.step(0.05);
      if (r.raider.phase === 'hunts') t.x += 0.35 * 0.05;
      e.tick(play * 1000, play);
      const did = r.step(0.05, [t]);
      robbed ||= did.end === 'robbed';
      for (const f of foesOf(ctx))
        for (const h of [...c.hulls, prey()]) {
          const g = hullGap(boxOfFoe(f), h);
          if (h.what === 'ship:1' && r.raider?.phase === 'alongside') beside = Math.min(beside, g);
          if (g < -TOUCH && -g > deepest) [deepest, where] = [-g, `${h.what} at ${play} s, ${r.raider?.phase}`];
        }
    }
    expect(deepest, where).toBe(0);
    expect(robbed).toBe(true);
    // (Hulls touching, as a boarding looks: no gap of water between them.)
    expect(beside).toBeLessThan(0.12);
  });
});
