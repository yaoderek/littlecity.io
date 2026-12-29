// The last battle (Fighting 52): what she broke is broken for good, in any save; a gate falls three ways and no other, and the light
// waits for it; and a fleet of galleons does not get past the wall.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { key, keyX, keyY, keyZ, setMapSize, SIZE_X, type CellKey } from '@/core/grid';
import type { Block, World } from '@/core/world';
import { blowFoe, foesOf, strikeFoe, type FoeClaim } from '@/empire/lights/fighting/foes';
import { GREAT } from '@/empire/lights/lighthouses/tuning';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { packRuin } from '@/world/damage';
import { wonderOf } from '@/world/big/wonders';
import { MID, ORIGIN, placeOf, spotOf, turnTo } from '../../wonders/great-lighthouse.plan';
import grey from '../foes/grey-navy/grey-navy.rules';
import warships from '../foes/squadrons/squadrons.rules';
import { goesOn, type GoesOnOptions } from '../mate/goes-on.sea';
import wonderGuns, { ARMOUR, type WonderGun } from '../wonder-guns/wonder-guns.rules';
import { gateFoe, leafOf, winchFoe } from './gate';
import { lastBox, LAST_WORKS } from './last-guns';
import lastBattle, { OUTER_GATES, type LastBag } from './last-battle.rules';
import { gunsOfWorks } from './late-fleet';

const was = SIZE_X, GATE_HOME = OUTER_GATES.find((g) => g.id === 'gate-home')!;
beforeAll(() => setMapSize(1024));
afterAll(() => setMapSize(was));

const xz = (p: { x: number; z: number }): [number, number] => [p.x, p.z];
/** The ring's own blocks on the chart. */
function ring(): World {
  const blocks = new Map<CellKey, Block>();
  for (const [c, b] of wonderOf('great-lighthouse')!.blocks) if (b.kind === 'marble' || b.kind === 'cannon' || b.kind === 'house') blocks.set(key(ORIGIN.x + keyX(c as CellKey), keyY(c as CellKey), ORIGIN.z + keyZ(c as CellKey)), { ...b } as Block);
  return { blocks } as unknown as World;
}
function sea(kinds: readonly CraftKind[], bag?: LastBag, at = placeOf({ bearing: 225, r: 136 }), up?: GoesOnOptions['up']) {
  const s = goesOn({ kinds, ...(up ? { up } : {}), at: { ...at, heading: headingOf(MID.x - at.x, MID.z - at.z) }, slot: 'great-lighthouse', more: [warships, grey, lastBattle], content: { 'grey-navy': { laid: true }, ...(bag ? { 'last-battle': bag } : {}) } });
  s.c.world = ring();
  s.e.setLighthouses([{ n: GREAT.n, id: GREAT.id, x: MID.x, z: MID.z - 30, landmass: -1, kind: 'great', off: { x: MID.x, z: MID.z - 34 } } as never]);
  const wg = contentOf(s.e, wonderGuns)!, b = contentOf(s.e, lastBattle)!, seen = new WeakSet<object>();
  const gone = (guns: readonly WonderGun[]): void => {
    if (!guns.length) return;
    const blocks = new Map(s.c.world!.blocks);
    for (const g of guns) blocks.set(g.cell, { ...blocks.get(g.cell)!, ruin: packRuin({ stage: 3, cause: 'blast' }) });
    s.c.world = { ...s.c.world!, blocks };
  };
  /** What the page's blasts do to the guns struck down. */
  const falls = (): void => {
    for (const q of wg.blasts) {
      if (seen.has(q)) continue;
      seen.add(q);
      if (q.power === ARMOUR.last) gone(wg.standing().filter((g) => Math.hypot(g.x - q.x, g.z - q.z) < 0.5));
    }
  };
  return { ...s, b, wg, falls, gone };
}

describe('the last battle', () => {
  test('a broken bag, and an old save’s, read as nothing done', () => {
    for (const junk of [undefined, null, 4, [], { act: 9, broken: 3, hurt: { a: 'x' }, waves: -2 }]) expect(lastBattle.read(junk)).toEqual({ act: 1, broken: [], hurt: {}, waves: 0 });
    expect(lastBattle.read({ broken: ['gate-east'], waves: 7 })).toEqual({ act: 2, broken: ['gate-east'], hurt: {}, waves: 3 });
  });

  test('a gate falls to a bomb on its winch, to shells, or to guns once its two citadels are silent; the light waits for it; and it is down in the save for good', () => {
    const s = sea(['ironclad']), foe = gateFoe(GATE_HOME);
    s.run(4);
    expect(s.wg.all.length).toBe(54);
    expect(s.e.relightBlock(GREAT.id)).toBe('held');
    for (let i = 0; i < 30; i++) strikeFoe(s.c, foe);
    expect(s.b.gates()[0]).toMatchObject({ taken: 0, open: false, down: false });
    blowFoe(s.c, foe, 60);
    expect(s.b.gates()[0]!.taken).toBe(60);
    s.b.down(gunsOfWorks(GATE_HOME.citadels));
    s.run(0.2);
    for (let i = 0; i < 359; i++) strikeFoe(s.c, foe);
    expect(s.b.broken('gate-home')).toBe(false);
    strikeFoe(s.c, foe);
    expect(s.b.broken('gate-home')).toBe(true);
    s.run(0.2);
    expect(foesOf(s.c).some((f) => f.id === foe)).toBe(false);
    expect(s.e.relightBlock(GREAT.id)).toBeNull();
    // (The save again, its ring laid anew: what is down is given back to be taken out.)
    const bag = lastBattle.read(JSON.parse(JSON.stringify((s.e.snapshot() as { content: Record<string, unknown> }).content['last-battle'])));
    const t = sea(['ironclad'], bag);
    t.run(4);
    expect(t.b.act).toBe(2);
    expect(t.b.again().gates.map((g) => g.id)).toEqual(['gate-home']);
    expect(t.b.again().guns.length).toBe(6);
    const u = sea(['carrier']);
    u.run(4);
    blowFoe(u.c, winchFoe(GATE_HOME), 1);
    expect(u.b.broken('gate-home')).toBe(true);
  });

  test('four galleons do not get past the wall, and its fleets come out one at a time', () => {
    const s = sea(['galleon', 'galleon', 'galleon', 'galleon']);
    s.player();
    let most = 0;
    const lost = (): number => s.ships.length - s.left();
    s.run(420, s.falls, () => {
      most = Math.max(most, (contentOf(s.e, warships)!.now?.sent ? 1 : 0) + (contentOf(s.e, grey)!.ships().some((q) => !q.sunk) ? 1 : 0));
      return lost() > 0;
    });
    expect(most).toBe(1);
    expect(lost()).toBeGreaterThan(0);
    expect(s.b.act).toBe(1);
  }, 120_000);

  test('a middling captain with a full late fleet: sunk at the wall at first, through it in the end, in ten minutes to twenty-five', () => {
    const KINDS = ['ironclad', 'ironclad', 'ironclad', 'galleon', 'galleon', 'frigate', 'frigate'] as const;
    let bag: LastBag | undefined, time = 0, sorties = 0;
    while (sorties < 6 && bag?.act !== 2) {
      sorties++;
      const s = sea(KINDS, bag, placeOf({ bearing: 205, r: 134 }), { hull: 3, guns: 3, sails: 3 });
      s.run(3.2);
      s.gone(s.b.again().guns);
      // (What comes at her first, then the gate's two citadels, then the gate; round the wall to what sleeps yet.)
      s.player((all) => {
        const at = GATE_HOME.citadels.find((q) => gunsOfWorks([q]).some((g) => !s.b.broken(g)));
        const to = spotOf(...(at ? xz(LAST_WORKS.find((w) => w.id === at)!) : xz(leafOf(GATE_HOME)))).bearing, from = spotOf(s.boat.x, s.boat.z).bearing, by = turnTo(from, to);
        const way = { ...placeOf({ bearing: from + Math.sign(by) * Math.min(Math.abs(by), 16), r: 122 }), id: 'way', hits: 1, taken: 0 } as unknown as FoeClaim;
        return all.find((f) => f.afloat && f.armed && Math.hypot(f.x - s.boat.x, f.z - s.boat.z) < 26) ?? all.find((f) => !f.waits && GATE_HOME.citadels.some((q) => f.id.startsWith(`wgun-${lastBox(q)}`))) ?? all.find((f) => f.id === gateFoe(GATE_HOME) && !f.waits) ?? way;
      });
      s.run(500, s.falls, () => {
        if (s.lost.has(s.craft.ship)) s.next();
        return s.b.act === 2 || s.lost.size === KINDS.length;
      });
      time += s.now() - 5000;
      bag = lastBattle.read(JSON.parse(JSON.stringify((s.e.snapshot() as unknown as { content: Record<string, unknown> }).content['last-battle'])));
    }
    expect(bag!.act).toBe(2);
    expect(sorties).toBeGreaterThan(1);
    expect(time / 60).toBeGreaterThan(10);
    expect(time / 60).toBeLessThan(25);
  }, 240_000);
});
