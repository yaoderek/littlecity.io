// What each light gives, felt where it acts (Lighthouses 10): her ships' hulls, pace, reach and shot, the raids kept
// off, a hit mended at sea, enemy ships shown from far off; each power with its picture and its words; and the towers'
// own numbers (./towers.ts): the wonders' lamps read from the world, the lighting's lamp and beam.
import { beforeAll, describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { powerSvg } from './powers.art';
import { createEmpire, type Empire } from '@/empire/lights-api';
import { lightOfPower, POWERS, type PowerId } from '@/empire/lights/lighthouses/powers';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import duel from '@/life/lights/fighting/duel/duel.rules';
import gun from '@/life/lights/sea/acts/gun.rules';
import { slotBox, slotOf } from '@/world/big/chart';
import { watchedFoes } from './chart';
import powerLines from './powers.lines';
import { beamAt, lampAt, LIGHTING, towerLook, wonderLamps } from './towers';

let base: Record<string, unknown>;
beforeAll(async () => {
  await loadContentRules();
  base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
});
const withPowers = (ps: readonly PowerId[] = [], over: Record<string, unknown> = {}): Empire => createEmpire(1, { ...base, chapter: 4, boatRepaired: true, relit: ps.map((p) => ({ id: lightOfPower(p), x: 10, z: 10 })), ...over }, 0);
const COG = { kind: 'cog', ship: 3 } as const;
const n = (p: PowerId): number => POWERS[lightOfPower(p)]!.n;

describe("a light's power", () => {
  test('hulls (iron), pace (wind) and reach (the spire) are more by its number, for every ship of hers', () => {
    const plain = withPowers(), all = withPowers(['iron', 'wind', 'range']);
    const of = (e: Empire) => contentOf(e, duel)!;
    for (const craft of [COG, { kind: 'first', ship: null }] as const) {
      expect(of(all).hull(craft).of).toBe(Math.round(of(plain).hull(craft).of * n('iron')));
      expect(of(all).hull(craft).of).toBeGreaterThan(of(plain).hull(craft).of);
      expect(of(all).craftPace(craft)).toBeCloseTo(of(plain).craftPace(craft) * n('wind'), 6);
      expect(contentOf(all, gun)!.reach(craft)).toBe(contentOf(plain, gun)!.reach(craft) + n('range'));
    }
  });

  test('the raids come so many times as seldom (the Colossus)', () => {
    const next = (ps: readonly PowerId[]): number => {
      const e = withPowers(ps, { raid: { nextAt: null, count: 1, nextId: 2, under: { id: 1, startedAt: 0, first: false }, owed: false, answered: true } });
      e.raidOver(1, { repelled: true, burnt: 0, stolen: false });
      return e.raidDue!;
    };
    expect(next(['guard']) / next([])).toBeCloseTo(n('guard'), 6);
  });

  test('enemy ships afloat within its reach of her are shown, none while it is dark', () => {
    const foe = (id: string, x: number, more: object = {}) => ({ id, x, z: 0, hits: 4, taken: 0, afloat: true, ...more });
    const foes = () => [foe('near', 100), foe('far', n('watch') + 1), foe('sunk', 20, { taken: 4 }), foe('tower', 20, { afloat: false }), foe('hers', 20, { town: 'pen' })] as unknown as ReturnType<Empire['foes']>;
    expect(watchedFoes({ foes, lightPower: () => n('watch') }, { x: 0, z: 0 }).map((f) => f.id)).toEqual(['near']);
    expect(watchedFoes({ foes, lightPower: () => null }, { x: 0, z: 0 })).toEqual([]);
  });

  test('each has a picture and its words in all nine languages, five words or so', () => {
    for (const { power } of Object.values(POWERS)) {
      expect(powerSvg(power), power).toContain('<svg');
      for (const lang of ['en', 'zh', 'es', 'fr', 'pt', 'ja', 'ko', 'de', 'tr'] as const) expect((powerLines.byLang[lang] as Record<string, string>)[`power.${power}`], `${lang} ${power}`).toBeTruthy();
      expect((powerLines.byLang.en as Record<string, string>)[`power.${power}`]!.split(' ').length, power).toBeLessThanOrEqual(6);
    }
  });
});

describe('the towers', () => {
  test('which stands where; none for a wonder or a fort', () => {
    expect([towerLook({ id: 'beacon', kind: 'headland' }), towerLook({ id: 'beacon-3', kind: 'headland' }), towerLook({ id: 'beacon-4', kind: 'rock' }), towerLook({ id: 'beacon-5', kind: 'mole' }), towerLook({ id: 'great', kind: 'great' })]).toEqual(['stripes', 'stone', 'rock', 'harbour', 'great']);
    expect(towerLook({ id: 'wonder-colossus', kind: 'wonder' })).toBeNull();
    expect(towerLook({ id: 'fort:red-sails', kind: 'fort' })).toBeNull();
  });

  test("a wonder's lamp: its highest Lighthouse block, wherever she looks from", () => {
    const [x0, z0] = slotBox(slotOf('colossus')!);
    const lamps = wonderLamps([
      [key(x0 + 5, 3, z0 + 5), { kind: 'lighthouse' }],
      [key(x0 + 9, 20, z0 + 7), { kind: 'lighthouse' }],
      [key(x0 + 9, 30, z0 + 7), { kind: 'house' }],
    ]);
    expect([...lamps.keys()]).toEqual(['colossus']);
    expect(lamps.get('colossus')).toMatchObject({ x: x0 + 9.5, z: z0 + 7.5 });
  });

  test('the lighting: dark, the spark, a flare, then burning steady; the beam out and swept once round before the view goes back', () => {
    expect(lampAt(0)).toEqual({ glow: 0, spark: 0, lit: false });
    expect(lampAt(LIGHTING.catch - 0.05).spark).toBeGreaterThan(0.5);
    expect(lampAt(LIGHTING.flare).glow).toBeGreaterThan(2);
    expect(lampAt(LIGHTING.over)).toMatchObject({ glow: 1, lit: true });
    expect(beamAt(0).out).toBe(0);
    expect(beamAt(LIGHTING.over)).toEqual({ out: 1, ahead: -0 });
    expect(beamAt(LIGHTING.beam).ahead).toBeCloseTo(-Math.PI * 2);
    expect(LIGHTING.over).toBeLessThan(6);
  });
});
