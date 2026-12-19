// The dock card (Slice 05): her ships' names and where each one is, and its two prepared scenes, opened as the shell
// opens them. The card itself is looked at in the browser.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { loadContentRules } from '@/empire/lights/shared/content';
import { addLines } from '@/i18n';
import { dockKindWord, dockName, whereWords } from '@/ui/lights/dock';
import dockLines from '@/ui/lights/dock.lines';
import nameLines from './names.lines';
import { UPGRADE_PRICE } from '@/empire/lights/sea/upgrades';
import { fleetSea, HOME } from '../fighting/fleet/fleet.sea';
import { dockShips } from './dock';
import dockCard from './dock-card.scene';
import dockFleet from './dock-fleet.scene';

addLines(dockLines.byLang);
// (Sea 34) Her names moved to ./names.lines.ts.
addLines(nameLines.byLang);
const NOW = 1_700_000_000_000;

beforeAll(async () => {
  await loadContentRules();
});

describe('her ships on the card', () => {
  test('names: the first boat is the Hope; a shipyard ship a sea bird by her id, a number after the twelfth', () => {
    expect(dockName('first')).toBe('Hope');
    expect(dockName(1)).toBe('Gull');
    expect(dockName(2)).toBe('Tern');
    expect(dockName(12)).toBe('Robin');
    expect(dockName(13)).toBe('Gull 2');
    expect(dockKindWord('first')).toBe('Your first boat');
    expect(whereWords('following')).toBe('Following you');
    expect(whereWords('dock')).toBe('At the dock');
  });

  test('where each is: lying at the home pier, at the dock; a ship on a route, on a route; first boat first', () => {
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'skiff' }] });
    const squares = [{ x: HOME.x, z: HOME.z }];
    expect(dockShips(w.e, squares).map((s) => [s.ship, s.kind, s.where])).toEqual([
      ['first', 'first', 'dock'],
      [1, 'cog', 'dock'],
      [2, 'skiff', 'dock'],
    ]);
  });
});

describe("the dock card's scenes", () => {
  test('dock-card: her boat mended at her pier of Docks, gold and blocks for a few upgrades', { timeout: 120_000 }, () => {
    const r = readyScene(dockCard.from, 7, NOW, [], dockCard);
    const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
    expect(e.boat.repaired).toBe(true);
    expect(e.gold).toBeGreaterThanOrEqual(1500);
    expect(e.blocks).toBeGreaterThanOrEqual(120);
    expect(e.gold).toBeGreaterThanOrEqual(UPGRADE_PRICE[0]!.gold * 3 + UPGRADE_PRICE[1]!.gold);
    expect([...r.boot.world.blocks.values()].filter((b) => b.kind === 'dock').length).toBeGreaterThanOrEqual(3);
    expect(e.upgrades!('first')).toEqual({ hull: 0, guns: 0, sails: 0 });
    expect(e.upgrade!('first', 'hull')).toBeNull();
    expect(r.up).toBeTypeOf('function');
  });

  test('dock-fleet: three cogs at the quay, the first upgraded once in each; gold and blocks left', { timeout: 120_000 }, () => {
    const r = readyScene(dockFleet.from, 7, NOW, [], dockFleet);
    const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
    const cogs = e.ships().filter((s) => s.state === 'idle');
    expect(cogs.length).toBeGreaterThanOrEqual(3);
    const [a, ...rest] = [...cogs].sort((x, y) => x.id - y.id);
    expect(e.upgrades!(a!.id)).toEqual({ hull: 1, guns: 1, sails: 1 });
    for (const s of rest) expect(e.upgrades!(s.id)).toEqual({ hull: 0, guns: 0, sails: 0 });
    expect(e.gold).toBeGreaterThanOrEqual(1500);
    expect(r.up).toBeTypeOf('function');
  });
});
