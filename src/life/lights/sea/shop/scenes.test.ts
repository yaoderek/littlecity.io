// The ship's card's and the mortar's prepared scenes (Sea 29), opened as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, foundRules, loadContentRules } from '@/empire/lights/shared/content';
import shop from './shop.rules';
import shipCard, { firstCog } from './ship-card.scene';
import shipShop from './ship-shop.scene';
import mortarScene from '../mortar/mortar.scene';
import fireShot from './fire-shot.scene';

const NOW = 1_700_000_000_000;

beforeAll(async () => {
  await loadContentRules();
});

const open = (scene: typeof shipCard) => {
  const r = readyScene(scene.from, 7, NOW, [], scene);
  const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW, foundRules());
  return { r, e, sh: contentOf(e, shop)! };
};

describe('the ship card scenes', () => {
  test('ship-card: the Gull upgraded once in hull and guns, a net and a lamp fitted, long guns in store', { timeout: 120_000 }, () => {
    const { r, e, sh } = open(shipCard);
    const gull = firstCog(e.ships())!;
    expect(gull).not.toBeNull();
    expect(e.upgrades!(gull)).toEqual({ hull: 1, guns: 1, sails: 0 });
    expect(sh.on(gull)).toEqual(['net', 'lamp']);
    expect(sh.stock('long')).toBe(1);
    expect(e.gold).toBeGreaterThanOrEqual(2000);
    expect(r.up).toBeTypeOf('function');
  });

  test('ship-shop: the net unlocked, one in store, the rest locked; gold to unlock a few', { timeout: 120_000 }, () => {
    const { r, e, sh } = open(shipShop);
    expect(sh.open('net')).toBe(true);
    expect(sh.stock('net')).toBe(1);
    expect(sh.open('lamp')).toBe(false);
    expect(e.gold).toBeGreaterThanOrEqual(1500);
    expect(r.up).toBeTypeOf('function');
  });

  test('mortar: her galleon off the tower with a mortar fitted', { timeout: 120_000 }, () => {
    const { r, e, sh } = open(mortarScene as typeof shipCard);
    const galleon = e.ships().find((s) => s.kind === 'galleon');
    expect(galleon).toBeDefined();
    expect(sh.on(galleon!.id)).toContain('mortar');
    expect((r.boot.state as { voyage?: { craft?: unknown } }).voyage?.craft).toBe(galleon!.id);
    expect(r.up).toBeTypeOf('function');
  });

  test('fire-shot: her first boat with fire shot fitted, the hulk off her bow', { timeout: 120_000 }, () => {
    const { r, sh } = open(fireShot as typeof shipCard);
    expect(sh.on('first')).toEqual(['fire']);
    expect(r.up).toBeTypeOf('function');
  });
});
