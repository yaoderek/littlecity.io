// Command passes (Fighting 19): her ship at the helm sunk with a ship of hers out with her, the nearest takes command
// (the duel's `pass`; her ship going down settles as a ship of her fleet does, wreckage and all), and she is carried
// home only when none is left. Through createEmpire as the game runs it (the fleet's test sea), and the scene opens as
// the shell opens it.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { shipsSeen, tellHer } from '@/empire/lights/fighting/foes';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import duel, { DUEL, hullOf } from '../duel/duel.rules';
import { fleetSea } from '../fleet/fleet.sea';
import scene from './command-passes.scene';
import { helmOf } from './command.show';
import { FULL } from '../../../../../tests/helpers/tier';

beforeAll(async () => {
  await loadContentRules();
});

const COG = (ship: number) => ({ kind: 'cog', ship });

describe('command passes (Fighting 19)', () => {
  test('her ship at the helm sunk, the nearest ship of hers out with her takes command; it settles where it was', () => {
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'cog' }, { id: 3, kind: 'cog' }] });
    const ctx = w.ctx(), d = contentOf(w.e, duel)!;
    // At the helm of cog 1 far out at sea; cog 2 six columns off, cog 3 twenty.
    const her = { x: 120.5, z: 100.5, heading: 0, craft: COG(1) };
    w.f.lay(2, 126.5, 100.5, 0);
    w.f.lay(3, 120.5, 120.5, 0);
    tellHer(ctx, her);
    w.run(0.2, () => tellHer(ctx, her));
    expect(shipsSeen(ctx).map((o) => o.key)).toEqual(expect.arrayContaining(['cog-1', 'cog-2', 'cog-3']));
    d.wounded(COG(1), hullOf('cog'));
    // Not carried home: command passes to the nearest, cog 2.
    expect(d.sinking).toBeNull();
    expect(d.pass).toMatchObject({ from: 'cog-1', to: 'cog-2' });
    expect(d.told.find((x) => x.what === 'fleet-sunk')).toMatchObject({ sunk: { key: 'cog-1' }, to: 'cog-2' });
    expect(helmOf('cog-2')).toBe(2);
    expect(helmOf('first')).toBe(true);
    // The shell takes it: she is at cog 2's helm; cog 1 goes down where it was, and leaves her ships.
    d.passDone();
    const at2 = { x: 126.5, z: 100.5, heading: 0, craft: COG(2) };
    for (let i = 0; i < (DUEL.down + 1) * 10; i++) w.run(0.1, () => tellHer(ctx, at2));
    expect(d.pass).toBeNull();
    expect(d.came).toBeNull();
    const ships = (w.e.snapshot() as unknown as { ships: { id: number }[] }).ships.map((s) => s.id);
    expect(ships).toEqual([2, 3]);
    expect(d.hull(COG(1)).sunk).toBe(true);
  });

  test('with no ship of hers out with her, she goes down and is carried home as before', () => {
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }] });
    const ctx = w.ctx(), d = contentOf(w.e, duel)!;
    const her = { x: 120.5, z: 100.5, heading: 0, craft: COG(1) };
    w.run(0.2, () => tellHer(ctx, her));
    d.wounded(COG(1), hullOf('cog'));
    expect(d.pass).toBeNull();
    expect(d.sinking).toMatchObject({ key: 'cog-1' });
  });

  test('a pass the shell never takes lets her be carried home', () => {
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'cog' }] });
    const ctx = w.ctx(), d = contentOf(w.e, duel)!;
    const her = { x: 120.5, z: 100.5, heading: 0, craft: COG(1) };
    w.f.lay(2, 126.5, 100.5, 0);
    w.run(0.2, () => tellHer(ctx, her));
    d.wounded(COG(1), hullOf('cog'));
    expect(d.pass).not.toBeNull();
    w.run(DUEL.passWait + 0.5, () => tellHer(ctx, her));
    expect(d.pass).toBeNull();
    expect(d.came).not.toBeNull();
  });

  test.runIf(FULL)('its scene opens as the shell opens it: at her helm, one hit from her last, two ships of hers with her', () => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    expect(r.look).toMatchObject({ on: 'boat' });
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
    const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { ships: { id: number; kind: string }[]; content: { duel?: { hits?: Record<string, number> } } };
    expect(saved.ships.map((s) => s.kind)).toEqual(['frigate', 'galleon', 'frigate']);
    const first = saved.ships[0]!;
    expect(saved.content.duel?.hits?.[`frigate-${first.id}`]).toBeGreaterThan(0);
  }, 240_000);
});
