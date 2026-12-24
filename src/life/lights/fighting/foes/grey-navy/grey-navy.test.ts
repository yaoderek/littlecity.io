// The Grey Court's navy (Fighting 15), through createEmpire as the game runs it (the fleet's test sea, ../../fleet/fleet.sea.ts):
// its ships are armed foes with broadsides that the duel fires and it moves itself; a patrol sees her, lays its guns on
// her weakest ship and fights at its station; its damage is saved; a beaten ship limps home, mends and comes back; a
// ship sunk is gone for good and leaves its wreckage, the first frigate teaching her gunnery; her mission; a lookout's
// call; a broken bag never throws; the world's patrols are laid on the Empire's chart only; its scenes open as the
// shell opens them. And the duel's part: a broadside's balls, a named ship aimed at, her ships mended ashore.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { foesOf, strikeFoe, tellHer } from '@/empire/lights/fighting/foes';
import duel, { DUEL } from '../../duel/duel.rules';
import { fleetSea } from '../../fleet/fleet.sea';
import wreckage from '../../wreckage/wreckage.rules';
import navy, { callPatrol, isNavy, mastsLost, NAVY, type Navy } from './grey-navy.rules';
import { barOf } from './grey-navy.show';
import patrolScene from './grey-patrol.scene';
import loneScene from './grey-patrol-lone.scene';
import limpingScene from './grey-limping.scene';
import hardScene from '../../sizing/hard-fight.scene';
import { FULL } from '../../../../../../tests/helpers/tier';

beforeAll(async () => {
  await loadContentRules();
});

const DT = 0.2;
const FIRST = { kind: 'first' as const, ship: null };

/** A sea with a patrol east of her (a ship of the line, two frigates), its harbour far to the north-east. */
function sea(o: { ships?: { id: number; kind: string }[]; saved?: Record<string, unknown>; taken?: number[] } = {}) {
  const w = fleetSea({ ships: o.ships ?? [], seed: 3, more: [navy, wreckage], dt: DT, saved: { content: { gun: { fitted: true } }, ...o.saved } });
  const n = contentOf(w.e, navy)!;
  n.lay('p', {
    route: [{ x: 140.5, z: 100.5 }, { x: 170.5, z: 100.5 }],
    harbour: { x: 185.5, z: 20.5 },
    water: { x: 120, z: 100, r: 75 },
    ships: [
      { kind: 'line', x: 140.5, z: 100.5, heading: 90, taken: o.taken?.[0] },
      { kind: 'frigate', x: 132.5, z: 94.5, heading: 90, taken: o.taken?.[1] },
      { kind: 'frigate', x: 132.5, z: 106.5, heading: 90, taken: o.taken?.[2] },
    ],
  });
  const her = { x: 60.5, z: 100.5, heading: 270, craft: FIRST };
  const ctx = w.ctx();
  const run = (s: number, each?: () => void): void => {
    for (let i = 0; i < Math.round(s / DT); i++) {
      each?.();
      tellHer(ctx, her);
      w.run(DT);
    }
  };
  return { w, n, her, ctx, run, d: contentOf(w.e, duel)! };
}

/** `k` balls of hers strike its ship `id`. */
const strike = (_n: Navy, ctx: Parameters<typeof strikeFoe>[0], id: string, k: number): void => {
  for (let i = 0; i < k; i++) strikeFoe(ctx, `grey-navy-${id}`);
};

describe('the Grey Court navy', () => {
  test('its ships are armed foes: broadsides that outrange her gun, moved by itself, sized as drawn', () => {
    const s = sea();
    const foes = foesOf(s.ctx).filter((f) => isNavy(f.id));
    expect(foes.map((f) => f.id).sort()).toEqual(['grey-navy-p-0', 'grey-navy-p-1', 'grey-navy-p-2']);
    // (The health bar knows them by the same names: her target and her last hit pick the right ship.)
    expect(barOf(s.n.inSight(140, 100))!.ships!.map((x) => x.id).sort()).toEqual(foes.map((f) => f.id).sort());
    for (const f of foes) {
      expect(f.moves).toBe('drift');
      expect(f.armed!.volley).toBeGreaterThanOrEqual(4);
      expect(f.armed!.reach).toBeGreaterThan(15);
      expect(f.long! > 5 && f.beam! > 1.5).toBe(true);
    }
    const line = foes.find((f) => f.id.endsWith('-0'))!, frigate = foes.find((f) => f.id.endsWith('-1'))!;
    expect(line.hits).toBeGreaterThan(frigate.hits);
    expect(line.long!).toBeGreaterThan(frigate.long!);
  });

  test('it sees her and comes on; at its station its side is to her and its broadside falls on her; she runs and it gives up', () => {
    const s = sea();
    s.run(1);
    expect(s.n.patrols.p!.fight).toBe(false);
    // She sails in east until it sees her.
    s.run(30, () => {
      if (!s.n.patrols.p!.fight) s.her.x += 2.6 * DT;
    });
    expect(s.n.patrols.p!.fight).toBe(true);
    expect(s.n.mission()?.patrol).toBe('p');
    // A broadside: several balls of one ship in the air or fallen.
    s.run(20);
    const byFoe = new Map<string, number>();
    for (const f of s.d.falls) byFoe.set(f.foe, (byFoe.get(f.foe) ?? 0) + 1);
    expect(Math.max(0, ...byFoe.values())).toBeGreaterThanOrEqual(4);
    expect(s.d.hull(FIRST).hits > 0 || s.d.hull(FIRST).sunk || !!s.d.sinking).toBe(true);
  });

  test('a lone first boat that runs gets away: the fight is over out of its waters', () => {
    const s = sea();
    s.her.x = 110.5;
    s.run(1);
    expect(s.n.patrols.p!.fight).toBe(true);
    s.her.heading = 90;
    s.run(36, () => void (s.her.x = Math.max(2, s.her.x - 2.6 * DT)));
    expect(s.n.patrols.p!.fight).toBe(false);
    expect(s.d.hull(FIRST).sunk).toBe(false);
  });

  test('its guns are laid on her weakest ship it sees', () => {
    const s = sea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'cog' }] });
    s.w.f.lay(1, 112.5, 94.5, 270);
    s.w.f.lay(2, 112.5, 106.5, 270);
    s.d.wounded({ kind: 'cog', ship: 2 }, 2);
    s.her.x = 20.5;
    s.run(2);
    const claims = foesOf(s.ctx).filter((f) => isNavy(f.id));
    expect(claims.every((f) => f.prefer === 'cog-2')).toBe(true);
  });

  test('damage stays: its hits are saved and read back; masts go as it is hit', () => {
    const s = sea();
    strike(s.n, s.ctx, 'p-1', 30);
    expect(s.n.ship('p-1')!.taken).toBe(30);
    expect(s.n.ship('p-1')!.masts).toBe(mastsLost(30, NAVY.kinds.frigate.hits));
    expect(mastsLost(30, 60)).toBe(1);
    const snap = JSON.parse(JSON.stringify(s.w.e.snapshot())) as Record<string, unknown>;
    const again = fleetSea({ ships: [], seed: 3, more: [navy], saved: snap });
    expect(contentOf(again.e, navy)!.ship('p-1')!.taken).toBe(30);
  });

  test('beaten, a ship limps to its harbour, mends there, and sails back to its patrol', () => {
    const of = NAVY.kinds.frigate.hits;
    const s = sea({ taken: [0, Math.ceil(of * (1 - NAVY.withdraw)) - 1, 0] });
    strike(s.n, s.ctx, 'p-1', 1);
    s.run(0.4);
    expect(s.n.ship('p-1')!.mode).toBe('home');
    expect(s.n.told.some((t) => t.what === 'withdraws' && t.ship === 'p-1')).toBe(true);
    s.run(240);
    const sh = s.n.ship('p-1')!;
    expect(['mend', 'rejoin', 'line']).toContain(sh.mode);
    expect(Math.hypot(sh.x - 185.5, sh.z - 20.5) < 30 || sh.mode !== 'mend').toBe(true);
    s.run(NAVY.mend * of + 120);
    expect(s.n.ship('p-1')!.taken).toBe(0);
    expect(s.n.ship('p-1')!.mode).toBe('line');
  }, 60_000);

  test('sunk for good: its wreckage floats, the first frigate teaches her gunnery, her mission moves on', () => {
    const s = sea({ ships: [{ id: 1, kind: 'cog' }] });
    s.w.f.lay(1, 100.5, 100.5, 270);
    s.her.x = 104.5;
    s.run(0.6);
    expect(s.n.mission()).toMatchObject({ patrol: 'p', frigates: 2, of: 2, line: true });
    const before = contentOf(s.w.e, wreckage)!.afloat.length;
    strike(s.n, s.ctx, 'p-1', NAVY.kinds.frigate.hits);
    s.run(0.2);
    expect(s.n.ship('p-1')!.sunk).toBe(true);
    expect(foesOf(s.ctx).some((f) => f.id === 'grey-navy-p-1')).toBe(false);
    expect(contentOf(s.w.e, wreckage)!.afloat.length - before).toBe(NAVY.kinds.frigate.wreck.pieces);
    expect(s.n.told.some((t) => t.what === 'gunnery')).toBe(true);
    expect(s.n.mission()).toMatchObject({ frigates: 1, of: 2 });
    strike(s.n, s.ctx, 'p-2', NAVY.kinds.frigate.hits);
    strike(s.n, s.ctx, 'p-0', NAVY.kinds.line.hits);
    expect(s.n.mission()).toBeNull();
  });

  test('a lookout calls the nearest patrol free to come: it sails there off its route', () => {
    const s = sea();
    expect(callPatrol(s.ctx, 120.5, 40.5)).toBe(true);
    expect(s.n.patrols.p!.called).toMatchObject({ x: 120.5, z: 40.5 });
    s.her.x = 2;
    const was = s.n.ship('p-0')!;
    s.run(10);
    const now = s.n.ship('p-0')!;
    expect(Math.hypot(now.x - 120.5, now.z - 40.5)).toBeLessThan(Math.hypot(was.x - 120.5, was.z - 40.5) - 5);
  });

  test('a broken bag reads as nothing; the world’s patrols are laid only on the Empire’s chart', () => {
    for (const junk of [null, 3, 'x', { patrols: 5, ships: { a: { kind: 'zz' } } }, { patrols: { p: { route: [] } } }]) {
      const w = fleetSea({ ships: [], more: [navy], saved: { content: { 'grey-navy': junk } } });
      const n = contentOf(w.e, navy)!;
      expect(n.ships()).toEqual([]);
      w.run(1);
      expect(n.laid).toBe(false);
    }
  });

  test('the duel: her ships mend while she is ashore, not at the helm', () => {
    const s = sea({ ships: [{ id: 1, kind: 'cog' }] });
    s.her.x = 2;
    s.run(0.4);
    s.d.wounded({ kind: 'cog', ship: 1 }, 2);
    s.run(DUEL.mend + 1);
    expect(s.d.hull({ kind: 'cog', ship: 1 }).hits).toBe(2);
    s.w.run(DUEL.mend * 2 + 1);
    expect(s.d.hull({ kind: 'cog', ship: 1 }).hits).toBe(0);
  });

  test.runIf(FULL)('its scenes open as the shell opens them: at her helm in the Court’s water, the patrol laid ahead', () => {
    for (const sc of [patrolScene, hardScene, loneScene, limpingScene]) {
      const r = readyScene(sc.from, 7, 1_700_000_000_000, [], sc);
      expect(r.look).toMatchObject({ on: 'boat' });
      const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { content: Record<string, { ships?: Record<string, { kind: string; x: number; z: number; mode: string; taken: number }> }> };
      const ships = Object.values(saved.content['grey-navy']?.ships ?? {});
      expect(ships.length).toBeGreaterThanOrEqual(3);
      const near = ships.filter((sh) => Math.hypot(sh.x - r.look.x, sh.z - r.look.z) < NAVY.sight + 20);
      expect(near.length, sc.id).toBeGreaterThanOrEqual(1);
      if (sc === limpingScene) expect(near.some((sh) => sh.mode === 'home' && sh.taken > 0)).toBe(true);
      let took = 0;
      r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
      expect(took).toBe(1);
    }
  }, 240_000);
});
