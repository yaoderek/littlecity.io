// (Fighting 17) Every ship of hers takes hits and can sink, a ship following her as well as hers at the helm: a foe's
// broadside laid on a ship of her fleet hits it, and at its last hit it settles over DUEL.down seconds, seen by no foe,
// then leaves her ships for good; a Red Sails pair's second brig rakes another ship of hers; the kraken's blows go
// round her ships. Through createEmpire as the game runs it (the fleet's test sea, ./fleet.sea.ts).
import { beforeAll, describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { claimShips, foesOf, shipsSeen, tellHer, type FoeArms, type FoeClaim } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import deck, { type Her } from '../../sea/met/deck/deck.rules';
import duel, { DUEL, hullOf } from '../duel/duel.rules';
import kraken, { KRAKEN } from '../kraken/kraken.rules';
import pairs from '../foes/red-pair/red-pair.rules';
import wreckage from '../wreckage/wreckage.rules';
import { fleetSea } from './fleet.sea';

beforeAll(async () => {
  await loadContentRules();
});

const FIRST = { kind: 'first' as const, ship: null };
/** A broadside of four, laid fast: a Grey Court frigate's kind of gun. */
const SIDE: FoeArms = { reach: 14, lay: 1, wait: 3, reload: 3, volley: 4 };

/** One armed foe that lays its broadside on the ship of hers `prefer` names, its side to her, holding its place. */
function broadsider(at: { x: number; z: number; heading: number }, prefer: string) {
  return defineRules<{ taken: number }, null>({
    name: 'broadsider',
    read: () => ({ taken: 0 }),
    install({ ctx }) {
      const claim: FoeClaim = { id: 'broadsider-1', ...at, hits: 99, taken: 0, afloat: true, armed: SIDE, moves: 'drift', long: 5, beam: 1.6, prefer };
      ctx.claimFoes('broadsider', () => [claim], () => undefined);
      return { api: null };
    },
  });
}

describe('her fleet takes hits and sinks (Fighting 17)', () => {
  test('a ship following her takes a broadside laid on her, and at her last hit settles and leaves her ships for good', () => {
    // Her first boat at the helm at (60, 100), a cog of hers lying 6 columns off her starboard; the foe 10 off the cog.
    const w = fleetSea({ ships: [{ id: 4, kind: 'cog' }], more: [broadsider({ x: 70.5, z: 110.5, heading: 0 }, 'cog-4')] });
    const ctx = w.ctx(), d = contentOf(w.e, duel)!;
    const her = { x: 60.5, z: 100.5, heading: 0, craft: FIRST };
    w.f.lay(4, 60.5, 110.5, 0);
    const cog = { kind: 'cog', ship: 4 };
    expect(shipsSeen((tellHer(ctx, her), ctx)).map((o) => o.key)).toEqual(['first', 'cog-4']);
    let firstHit = -1, sunkAt = -1;
    const shares: number[] = [];
    for (let i = 0; i < 600 && sunkAt < 0; i++) {
      tellHer(ctx, her);
      w.run(0.1);
      const h = d.hull(cog);
      if (firstHit < 0 && h.hits > 0) firstHit = w.now();
      if (h.sunk) sunkAt = w.now();
    }
    // Hit, then sunk once its hits ran out; her own boat untouched (it was laid on the cog).
    expect(firstHit).toBeGreaterThan(0);
    expect(sunkAt).toBeGreaterThan(firstHit);
    expect(d.hull(FIRST).hits).toBe(0);
    expect(d.told.find((x) => x.what === 'fleet-sunk')).toMatchObject({ sunk: { key: 'cog-4', kind: 'cog' } });
    expect(hullOf('cog')).toBe(DUEL.hulls.cog);
    // Going down: still among her ships, seen by no foe, settling.
    const ships = (): { id: number }[] => (w.e.snapshot() as unknown as { ships: { id: number }[] }).ships;
    expect(ships().map((s) => s.id)).toEqual([4]);
    expect(shipsSeen(ctx).map((o) => o.key)).toEqual(['first']);
    for (let t = 0; t < DUEL.down + 0.5; t += 0.5) {
      tellHer(ctx, her);
      shares.push(d.goingShare('cog-4') ?? -1);
      w.run(0.5);
    }
    expect(shares[0]).toBeGreaterThanOrEqual(0);
    expect(shares[1]!).toBeGreaterThan(shares[0]!);
    // Under: gone for good.
    expect(ships()).toEqual([]);
    expect(d.goingShare('cog-4')).toBeNull();
    expect(d.hull(cog).sunk).toBe(true);
  });

  test('a ship of hers saved going down is lost after the load, never whole again', () => {
    const going = { key: 'cog-4', kind: 'cog', ship: 4, x: 60.5, z: 110.5, heading: 0, at: 0 };
    const w = fleetSea({ ships: [{ id: 4, kind: 'cog' }], saved: { content: { gun: { fitted: true }, duel: { going: [going], hits: {} } } } });
    const d = contentOf(w.e, duel)!;
    expect(d.hull({ kind: 'cog', ship: 4 }).sunk).toBe(true);
    w.run(DUEL.down + 0.2);
    expect((w.e.snapshot() as unknown as { ships: unknown[] }).ships).toEqual([]);
  });

  test('a Red Sails pair: the leader rakes her, its mate another ship of hers', () => {
    const w = fleetSea({ ships: [{ id: 4, kind: 'cog' }], seed: 3, more: [pairs, wreckage], dt: 0.2, saved: { content: { gun: { fitted: true } } } });
    const rp = contentOf(w.e, pairs)!;
    rp.lay('p', {
      route: [{ x: 100.5, z: 100.5 }, { x: 130.5, z: 100.5 }],
      cove: { x: 185.5, z: 20.5 },
      water: { x: 100, z: 100, r: 90 },
      brigs: [
        { x: 100.5, z: 96.5, heading: 90 },
        { x: 100.5, z: 112.5, heading: 90 },
      ],
    });
    const ctx = w.ctx(), d = contentOf(w.e, duel)!;
    const her = { x: 80.5, z: 96.5, heading: 0, craft: FIRST };
    w.f.lay(4, 80.5, 112.5, 0);
    const preferred = new Set<string>();
    let cogHits = 0, fought = false;
    for (let i = 0; i < 300; i++) {
      tellHer(ctx, her);
      w.run(0.2);
      fought ||= rp.pairs.p!.fight;
      for (const f of foesOf(ctx)) if (f.id.startsWith('red-pair') && f.prefer) preferred.add(`${f.id}>${f.prefer}`);
      cogHits = Math.max(cogHits, d.hull({ kind: 'cog', ship: 4 }).hits);
    }
    // (Fighting 19: her boat sunk, command passes to the cog, which nobody takes here, so the pair fights the cog to
    // the end, not just to her boat's last hit.)
    expect(fought).toBe(true);
    expect([...preferred].some((p) => p.endsWith('>first'))).toBe(true);
    expect([...preferred].some((p) => p.endsWith('>cog-4'))).toBe(true);
    expect(cogHits).toBeGreaterThan(0);
  }, 60_000);

  test('the kraken’s blows go round her ships: a ship of her fleet lying near her is struck too', () => {
    let kept: Ctx | null = null;
    const spy = { ...kraken, install: (kit: Parameters<typeof kraken.install>[0]) => ((kept = kit.ctx), kraken.install(kit)) } as typeof kraken;
    const content = [deck, duel, wreckage, spy];
    const base = createEmpire(3, null, 0, content).snapshot() as Record<string, unknown>;
    const ships = [{ id: 4, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null }];
    const e = createEmpire(3, { ...base, chapter: 3, boatRepaired: true, ships, content: { kraken: { sails: 2 }, gun: { fitted: true, shots: 0 } } }, 0, content);
    e.setWater(() => true);
    e.setLighthouses([]);
    const dk = contentOf(e, deck)!, k = contentOf(e, spy)!, d = contentOf(e, duel)!;
    const her: Her = { x: 380, z: 300, heading: 0, kind: 'first', helm: true, home: { x: 300, z: 300 }, docked: false, wind: { x: 1, z: 0 }, dark: () => 10 };
    let play = 0;
    const run = (seconds: number): void => {
      for (let i = 0; i < Math.round(seconds * 10); i++) {
        play = Math.round((play + 0.1) * 10) / 10;
        e.tick(play * 1000, play);
        dk.step(0.1, her);
      }
    };
    dk.prepare('kraken');
    run(0.1);
    expect(k.now).not.toBeNull();
    // A cog of hers lies to 2.5 columns off her beam, inside its arms' reach.
    claimShips(kept!, 'test', () => [{ craft: { kind: 'cog', ship: 4 }, x: her.x + 2.5, z: her.z, heading: 0 }]);
    run(KRAKEN.churn + KRAKEN.stagger * 6 + KRAKEN.rise + 0.2);
    // (Fighting 18: struck, swept or held and squeezed; a cog may go down under it, its hits then let go.)
    let most = 0;
    for (let t = 0; t < KRAKEN.first + KRAKEN.rear + KRAKEN.slam + 0.5 + KRAKEN.every * 4; t += 0.1) {
      run(0.1);
      const h = d.hull({ kind: 'cog', ship: 4 });
      most = Math.max(most, h.sunk ? 1 : h.hits);
    }
    expect(most).toBeGreaterThan(0);
  });
});
