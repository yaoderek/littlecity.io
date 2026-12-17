// The chain's three prepared scenes opened as the shell opens them (src/app/lights-ready.ts `readyScene`, seed 7):
// three lit, the next is number 4, a far one pointed out, 1,500 gold; where the boat lies in each; and the names.
import { describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire, type Empire } from '@/empire/lights-api';
import { hullFits } from '@/empire/voyage/sailing';
import { addLines } from '@/i18n';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { FIND_REACH } from '@/world/big/finds';
import type { ActWorld } from '@/life/lights/sea/acts/act';
import relight from '@/life/lights/sea/acts/relight.act';
import { GREAT, chaseOf, lighthouseName, nameOf, relightTakes, relightWord } from './chain';
import lines from './chain.lines';
import great, { GREAT_OFF } from './chain-great.scene';
import off from './chain-off.scene';
import scene, { CHAIN_SCENE } from './chain.scene';

addLines(lines.byLang);

const NOW = 1_700_000_000_000;
type Scene = Parameters<typeof readyScene>[4];

function opened(s: NonNullable<Scene>) {
  const r = readyScene(s.from, 7, NOW, [], s);
  const { plan, terrain, state } = r.boot;
  const e: Empire = createEmpire(7, state.empire, NOW);
  e.setFire(plan.landing.fire.x, plan.landing.fire.z);
  e.setFinds(plan.finds);
  e.setLighthouses(plan.lighthouses ?? []);
  const boat = state.voyage as { x: number; z: number; heading: number };
  const afloat = hullFits(solidOf(EMPIRE_SIZE, terrain.height, []).solid, boat.x, boat.z, boat.heading);
  const at = (n: number) => e.lighthouses().find((l) => l.n === n)!;
  const from = (n: number) => Math.hypot(boat.x - (at(n).x + 0.5), boat.z - (at(n).z + 0.5));
  return { r, e, boat, afloat, at, from };
}

describe("The chain's scenes", () => {
  test('chain: three lit, the next is number 4, a far one pointed out, 1,500 gold, at the helm 24 columns off it', () => {
    const { r, e, boat, afloat, at, from } = opened(scene);
    expect(e.lighthouses().filter((l) => l.state === 'lit').map((l) => l.n)).toEqual([1, 2, 3]);
    expect(e.nextLighthouse()).toMatchObject({ id: 'beacon-4', x: at(4).x, z: at(4).z });
    const far = e.farLighthouse();
    expect(far).not.toBeNull();
    expect(e.lighthouses().find((l) => l.id === far!.id)!.n).toBeGreaterThan(4);
    expect(far!.id).not.toBe(GREAT.id);
    expect(chaseOf(e)).toEqual({ next: 'beacon-4', far: far!.id });
    expect(e.gold).toBe(CHAIN_SCENE.gold);
    expect(e.gold).toBe(1500);
    // Its own price, which she can pay.
    expect(e.lighthousePrice('beacon-4')).toEqual({ gold: 1200 });
    expect(e.relightBlock('beacon-4')).toBeNull();
    // Where she lies: afloat, about 24 columns off it, her bow to it, and it is found (the map marks it).
    expect(afloat).toBe(true);
    expect(from(4)).toBeGreaterThan(CHAIN_SCENE.off - 3);
    expect(from(4)).toBeLessThan(CHAIN_SCENE.off + 13);
    const dx = at(4).x + 0.5 - boat.x, dz = at(4).z + 0.5 - boat.z;
    const r0 = (boat.heading * Math.PI) / 180;
    expect((-Math.sin(r0) * dx - Math.cos(r0) * dz) / Math.hypot(dx, dz)).toBeGreaterThan(0.999);
    expect((e.snapshot() as { seen: string[] }).seen).toContain('beacon-4');
    expect(r.look).toMatchObject({ x: boat.x, z: boat.z, on: 'boat' });
    expect(r.up).toBeTypeOf('function'); // the helm is taken and the answering light played
  });

  test('chain-off: lying within reach of number 4, afloat, with the gold to relight it', () => {
    const { r, e, afloat, from } = opened(off);
    expect(e.nextLighthouse()).toMatchObject({ id: 'beacon-4' });
    expect(e.farLighthouse()).not.toBeNull();
    expect(e.gold).toBe(1500);
    expect(afloat).toBe(true);
    expect(from(4)).toBeLessThanOrEqual(FIND_REACH);
    expect(r.up).toBeTypeOf('function');
    expect(e.relight('beacon-4')).not.toBeNull();
    expect(e.gold).toBe(300);
  });

  test('chain-great: at the helm within far sight of the Great one, her bow to it', () => {
    const { e, afloat, from } = opened(great);
    expect(e.lighthouses().find((l) => l.n === GREAT.n)).toMatchObject({ id: GREAT.id, state: 'dead' });
    expect(afloat).toBe(true);
    expect(from(GREAT.n)).toBeGreaterThan(GREAT_OFF - 3);
    expect(from(GREAT.n)).toBeLessThan(e.farSight());
  });
});

describe("The chain's names", () => {
  test('eleven names by number, and by id', () => {
    expect(Array.from({ length: 11 }, (_, i) => nameOf(i + 1))).toEqual(['Firstlight', 'The Dry Lamp', 'The Fallen Tower', "Wreckers' Rock", 'The Mole Light', 'The Red Fort', 'The Iron Wall', 'The Anchorage', 'The Sealed Light', 'The Gate', 'The Great Lighthouse']);
    expect(nameOf(0)).toBe('');
    // (Slice 01c) 12 to 20: the wonders' lights, in the chart's order; (World 13) 21 the Iron City's.
    expect(nameOf(12)).toBe('The World Tree');
    expect(nameOf(20)).toBe('The Floating Isles');
    expect(nameOf(21)).toBe('The Iron City');
    expect(nameOf(22)).toBe('');
    const { e } = opened(scene);
    expect(lighthouseName(e, 'wonder-world-tree')).toBe('The World Tree');
    expect(lighthouseName(e, 'beacon-4')).toBe("Wreckers' Rock");
    expect(lighthouseName(e, 'fort:red-sails')).toBe('The Red Fort');
    expect(lighthouseName(e, GREAT.id)).toBe('The Great Lighthouse');
    expect(lighthouseName(e, 'wreck-1')).toBeNull();
    expect(lighthouseName(null, 'beacon')).toBeNull();
    expect(lighthouseName({ lighthouses: () => { throw new Error('x'); } }, 'beacon')).toBeNull();
  });

  test('the word at the helm (Slice 01): Light it, with its own price', () => {
    const { e } = opened(off);
    const gold = e.lighthousePrice('beacon-4')!.gold;
    expect(relightWord(e, 'beacon-4', gold)).toBe('Light it · 1,200 gold');
    expect(relightTakes(e, 'beacon-4', gold)).toBe('Need 1,200 gold');
    expect(relightWord(e, 'wreck-1', 900)).toBeNull();
    // The act's own word (src/life/lights/sea/acts/relight.act.ts): the one she lies off, not the next one's price.
    const w = { empire: e } as unknown as ActWorld;
    expect(relight.word(w, { id: 'beacon-4', x: 0, z: 0, reach: 6 })).toBe('Light it · 1,200 gold');
    expect(relight.word(w, { id: 'beacon-5', x: 0, z: 0, reach: 6 })).toBe('Light it · 1,500 gold');
    // A beacon of no chain keeps the plain word.
    const bare = { empire: { lighthouses: () => [], lighthousePrice: () => null, beaconPrice: 900 } } as unknown as ActWorld;
    expect(relight.word(bare, { id: 'beacon', x: 0, z: 0, reach: 6 })).toBe('Relight · 900 gold');
  });
});
