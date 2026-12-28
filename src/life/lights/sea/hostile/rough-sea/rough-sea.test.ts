// Rough water and storms (Sea 30): the patches lie in the outer seas far from home, wander and come and go; a storm
// builds round her after a while in rough water (never near home, never twice within its rest), is told coming, then
// rages: lightning strikes her ships in it, each told first, then a hull hit (the duel's); out of it, nothing strikes,
// and far enough out it ends; a broken bag never throws; the scenes open as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { claimShips, tellHer } from '@/empire/lights/fighting/foes';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { generateEmpireWorld, LANDING } from '@/world/big/empire-world';
import { CRAFT } from '@/empire/lights/sea/tuning';
import duel from '../../../fighting/duel/duel.rules';
import roughScene from './rough-sea.scene';
import stormScene from './storm.scene';
import roughSea, { patchAt, patchStrength, ROUGH, STORM } from './rough-sea.rules';
import { FULL } from '../../../../../../tests/helpers/tier';

function sea(seed = 3, fire: { x: number; z: number } | null = null) {
  let ctx: Ctx | null = null;
  const spy = { ...roughSea, install: (kit: Parameters<typeof roughSea.install>[0]) => ((ctx = kit.ctx), roughSea.install(kit)) } as typeof roughSea;
  const content = [duel, spy];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, ...(fire ? { fire: { level: 1, ...fire } } : {}) }, 0, content);
  e.setWater(() => true);
  e.setLighthouses([]);
  const r = contentOf(e, spy)!;
  let play = 0;
  const run = (seconds: number, each?: () => void): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      each?.();
      play = Math.round((play + 0.1) * 10) / 10;
      e.tick(play * 1000, play);
    }
  };
  const hits = (key: string): number => ((e.snapshot() as { content: { duel?: { hits?: Record<string, number> } } }).content.duel?.hits?.[key] ?? 0);
  return { e, r, run, ctx: () => ctx!, hits };
}

describe('rough water and storms', () => {
  beforeAll(async () => {
    await loadContentRules();
  });

  test('the patches lie far from home, wander and come and go', () => {
    const g = generateEmpireWorld(7, { landing: LANDING });
    for (let i = 0; i < ROUGH.anchors.length; i++) {
      const a = ROUGH.anchors[i]!;
      expect(Math.hypot(a.x - g.plan.landing.x, a.z - g.plan.landing.z)).toBeGreaterThan(300);
      let up = 0, calm = 0, far = 0;
      for (let t = 0; t < ROUGH.spell * 2; t += 10) {
        const k = patchStrength(7, i, t);
        expect(k).toBeGreaterThanOrEqual(0);
        expect(k).toBeLessThanOrEqual(1);
        if (k >= 1) up++;
        if (k <= 0) calm++;
        const p = patchAt(7, i, t);
        far = Math.max(far, Math.hypot(p.x - a.x, p.z - a.z));
      }
      expect(up).toBeGreaterThan(0);
      expect(calm).toBeGreaterThan(0);
      expect(far).toBeGreaterThan(ROUGH.wander * 0.5);
      expect(far).toBeLessThanOrEqual(ROUGH.wander * 1.3);
    }
  }, 60_000);

  test('a storm builds round her in rough water, is told, then rages: each strike told, then a hit', () => {
    const s = sea();
    const her = { x: 0, z: 0, heading: 0, craft: { kind: 'frigate', ship: 1 } };
    // In the heart of a patch held there.
    const a = ROUGH.anchors[2]!;
    Object.assign(her, { x: a.x, z: a.z });
    s.r.prepareRough(her.x, her.z);
    const cog = { craft: { kind: 'cog', ship: 2 }, x: her.x + 3, z: her.z + 4, heading: 0 };
    claimShips(s.ctx(), 'test', () => [cog]);
    const tell = (): void => tellHer(s.ctx(), her);
    expect(s.r.roughAt(her.x, her.z)).toBeGreaterThan(0.9);
    // (A held patch keeps storms off for a while: its rest.)
    s.run(STORM.after + 2, tell);
    expect(s.r.storm).toBeNull();
    // Long enough after: it builds.
    for (let t = 0; t < STORM.rest && !s.r.storm; t += 0.1) s.run(0.1, tell);
    expect(s.r.storm).not.toBeNull();
    expect(s.r.storm!.phase).toBe('gathering');
    expect(s.r.stormAt(her.x, her.z)).toBeLessThan(1);
    s.run(STORM.gather + 0.5, tell);
    expect(s.r.storm!.phase).toBe('raging');
    expect(s.r.stormAt(her.x, her.z)).toBeGreaterThan(0.9);
    // Strikes: told first (no bolt yet), then the bolt and a hit.
    s.run(STORM.first + 0.2, tell);
    expect(s.r.strikes.length).toBe(1);
    expect(s.r.strikes[0]!.bolt).toBeNull();
    s.run(STORM.tell + 0.2, tell);
    expect(s.r.strikes[0]!.bolt).not.toBeNull();
    expect(s.hits('frigate-1') + s.hits('cog-2')).toBeGreaterThan(0);
    // Rare: in a whole storm a strike or three.
    s.run(STORM.rage, tell);
    expect(s.r.struck).toBeLessThanOrEqual(3);
  });

  test('out of the storm nothing strikes; far enough out it ends; never near home', () => {
    const s = sea();
    const a = ROUGH.anchors[2]!;
    const her = { x: a.x, z: a.z, heading: 0, craft: { kind: 'frigate', ship: 1 } };
    s.r.prepareStorm(null, true);
    s.run(3.5, () => tellHer(s.ctx(), her));
    expect(s.r.storm?.phase).toBe('raging');
    // She sails out of it at once.
    Object.assign(her, { x: a.x + STORM.r + 20 });
    s.run(20, () => tellHer(s.ctx(), her));
    expect(s.r.struck).toBe(0);
    Object.assign(her, { x: a.x + STORM.r + STORM.left + 5 });
    s.run(STORM.dies + 0.5, () => tellHer(s.ctx(), her));
    expect(s.r.storm).toBeNull();
    // Near home, rough or not, none builds.
    const h = sea(3, { x: 60, z: 60 });
    h.r.prepareRough(40, 40);
    h.run(STORM.rest + STORM.after + 30, () => tellHer(h.ctx(), { x: 40, z: 40, heading: 0 }));
    expect(h.r.storm).toBeNull();
  });

  /** A storm raging over her, and her ship lying `side` on to its seas (else end on) till it is over; what she took. */
  function lies(kind: string, side: boolean): { met: number[]; hits: number; sunk: boolean } {
    const s = sea(), a = ROUGH.anchors[2]!, ship = kind === 'first' ? null : 1;
    const her = { x: a.x, z: a.z, heading: 0, craft: { kind, ship } }, met = new Map<number, number>();
    // (Seas run east.)
    s.r.blows(1, 0);
    s.r.prepareStorm(null, true);
    s.run(100, () => {
      her.heading = side ? 0 : 90;
      tellHer(s.ctx(), her);
      if (s.r.sea?.met != null) met.set(s.r.sea.n, s.r.sea.met);
    });
    const d = (s.e.snapshot() as { content: { duel?: { sinking?: unknown; firstLost?: boolean } } }).content.duel;
    return { met: [...met.values()], hits: s.hits(kind === 'first' ? 'first' : `${kind}-1`), sunk: !!d?.sinking || !!d?.firstLost };
  }
  test('great seas: end on she rides them all, side on each has her; the first boat is hurt and never lost', () => {
    const on = lies('frigate', false), side = lies('frigate', true), first = lies('first', true);
    expect(on.met.length).toBeGreaterThan(2);
    expect(on.met.every((k) => k === 0)).toBe(true);
    expect(side.met.every((k) => k === 1)).toBe(true);
    expect(side.hits).toBeGreaterThan(on.hits + 1);
    expect(first.met.length).toBeGreaterThan(3);
    expect(first.sunk).toBe(false);
  });

  test('every ship gets out of a storm, even straight up its wind', () => {
    for (const [kind, c] of Object.entries(CRAFT)) {
      if (kind === 'dinghy') continue;
      const s = sea(), a = ROUGH.anchors[2]!, her = { x: a.x, z: a.z, heading: 0, craft: { kind: 'frigate', ship: 1 } };
      s.r.blows(1, 0);
      s.r.prepareStorm({ x: a.x, z: a.z }, true);
      s.run(3, () => tellHer(s.ctx(), her));
      let out = 0;
      s.run(80, () => {
        if (out || !s.r.storm) return;
        const w = s.r.shoveAt(her.x, her.z);
        her.x += (w.vx - c.top * (1 - (1 - ROUGH.slow) * s.r.roughAt(her.x, her.z))) * 0.1;
        tellHer(s.ctx(), her);
        if (s.r.stormAt(her.x, her.z) === 0) out = 1;
      });
      expect(out, kind).toBe(1);
    }
  });

  test('a broken bag never throws', () => {
    for (const bad of [null, 7, 'x', { ended: 'soon', storms: -2, held: { i: 99 } }, { held: { i: 1, x: 'a', z: 1, until: 3 }, prepStorm: 5 }])
      expect(() => roughSea.read(bad)).not.toThrow();
  });

  test.runIf(FULL)('the scenes open as the shell opens them: in rough water, and a storm all but gathered', () => {
    for (const sc of [roughScene, stormScene]) {
      const r = readyScene(sc.from, 7, 1_700_000_000_000, [], sc);
      expect(r.look).toMatchObject({ on: 'boat' });
      const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { content: { 'rough-sea'?: { held?: unknown; prepStorm?: { soon?: boolean } } } };
      expect(saved.content['rough-sea']?.held).toBeTruthy();
      if (sc === stormScene) expect(saved.content['rough-sea']?.prepStorm?.soon).toBe(true);
    }
  }, 60_000);
});
