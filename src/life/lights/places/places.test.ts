// (World 07) The places' rules and their act: each pays once, the chart is bought, the hermit names the next find,
// and every word is in the nine languages.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, it } from 'vitest';
import { setMapSize } from '@/core/grid';
import { createEmpire } from '@/empire/lights/empire';
import places, { dealOf } from '@/empire/lights/places/places.rules';
import { CHART_PRICE } from '@/empire/lights/places/tuning';
import { placePay, stageOf } from '@/empire/lights/sea/pay';
import { contentOf } from '@/empire/lights/shared/content';
import { addLines, t } from '@/i18n';
import { checkLines, isContentLines, type ContentLines } from '@/i18n/content';
import act from '@/life/lights/sea/acts/place.act';
import type { ActWorld } from '@/life/lights/sea/acts/act';
import { REGIONS } from '@/world/big/regions';
import { LOOKOUT, TOWERS } from '@/world/big/towers';

afterAll(() => setMapSize(48));

const lineFiles = import.meta.glob<{ default: ContentLines }>('./**/*.lines.ts', { eager: true });
for (const m of Object.values(lineFiles)) addLines(m.default.byLang);

function her() {
  const empire = createEmpire(7, null, 0, [places]);
  const api = contentOf(empire, places)!;
  return { empire, api };
}

describe('the places', () => {
  it('every lines file has all nine languages, the same details, and a name for every place', () => {
    for (const [file, m] of Object.entries(lineFiles)) {
      expect(isContentLines(m.default), file).toBe(true);
      expect(checkLines(m.default, new Set()), file).toEqual([]);
    }
    for (const r of REGIONS) {
      expect(t(`${r.id}.name`)).not.toBe(`${r.id}.name`);
      for (const p of r.places) expect(t(`${r.id}.${p.id}`), p.id).not.toBe(`${r.id}.${p.id}`);
    }
    for (const k of ['fishing-village', 'trading-post', 'lone-house', 'wreck', 'small-island', 'ruin', 'shrine', 'watchtower', 'greenhaven']) expect(t(`${k}.tag`, { gold: 1 }), k).not.toBe(`${k}.tag`);
  });

  it('each pays once, at its place', () => {
    const { empire, api } = her();
    // (World 11) Every region's place, and the lookout towers (no deal at any).
    expect(api.all().length).toBe(REGIONS.reduce((n, r) => n + r.places.length, 0) + TOWERS.length);
    expect(api.all().filter((p) => p.kind === LOOKOUT).every((p) => api.deal(p.id) === null)).toBe(true);
    const earned: { gold: number }[] = [];
    empire.on('earned', (e) => void earned.push(e as { gold: number }));
    const gold = () => empire.gold;
    const fire = (empire.snapshot() as unknown as { fire: { x: number | null; z: number | null } }).fire;
    const pays = (p: { x: number; z: number }, d: Parameters<typeof placePay>[0]): number => placePay(d, stageOf({ fire }, p.x, p.z)).gold;
    const village = api.all().find((p) => p.kind === 'fishing-village')!;
    const g0 = gold();
    expect(api.visit(village.id)).toMatchObject({ deal: 'village', gold: pays(village, 'village') });
    expect(gold() - g0).toBe(pays(village, 'village'));
    expect(earned.length).toBeGreaterThan(0);
    expect(api.visit(village.id)).toBeNull();
    expect(api.deal(village.id)).toBeNull();
    for (const p of api.all()) {
      const d = dealOf(p);
      if (!d || d === 'chart' || d === 'hermit' || d === 'harbour' || p.id === village.id) continue;
      const before = gold();
      expect(api.visit(p.id)?.gold, p.id).toBe(pays(p, d));
      expect(gold() - before, p.id).toBe(pays(p, d));
      expect(api.visit(p.id), p.id).toBeNull();
    }
  });

  it('the chart is bought for its price and marks the region', () => {
    const { empire, api } = her();
    const post = api.all().find((p) => p.kind === 'trading-post')!;
    const broke = api.lack(post.id);
    if (empire.gold < CHART_PRICE) {
      expect(broke).toEqual({ gold: CHART_PRICE - empire.gold });
      expect(api.visit(post.id)).toBeNull();
    }
    // Paid enough by the places themselves.
    const relic = api.all().find((p) => p.kind === 'ruin')!;
    api.visit(relic.id);
    expect(empire.gold).toBeGreaterThanOrEqual(CHART_PRICE);
    const others = api.all().filter((p) => p.region === post.region && p.id !== relic.id);
    expect(others.some((p) => !api.marked(p.id))).toBe(true);
    const g = empire.gold;
    expect(api.visit(post.id)).toMatchObject({ deal: 'chart' });
    expect(empire.gold).toBe(g - CHART_PRICE);
    for (const p of others) expect(api.marked(p.id), p.id).toBe(true);
  });

  it('the hermit names the nearest find she has not taken, then the next', () => {
    const { api } = her();
    const hermit = api.all().find((p) => p.kind === 'lone-house')!;
    const a = api.visit(hermit.id)!.named!;
    const b = api.visit(hermit.id)!.named!;
    expect(a).toBeTruthy();
    expect(b).not.toBe(a);
    expect(api.marked(a)).toBe(true);
    const near = (id: string) => {
      const p = api.all().find((q) => q.id === id)!;
      return Math.hypot(p.x - hermit.x, p.z - hermit.z);
    };
    expect(near(a)).toBeLessThanOrEqual(near(b));
  });

  it('the act rings a place near her boat, says its name, and does it', () => {
    const { empire, api } = her();
    const village = api.all().find((p) => p.kind === 'fishing-village')!;
    const pier = village.marks.find((m) => m.kind === 'pier')!;
    const told: string[] = [];
    const w = {
      empire,
      voyage: { boat: { x: pier.x + 2, z: pier.z, heading: 0, speed: 0, throttle: 0 } },
      finds: [],
      status: () => ({ found: true, done: false }),
      mist: () => 2,
      town: () => false,
      tell: (l: string) => void told.push(l),
    } as unknown as ActWorld;
    const target = act.targets(w).find((q) => q.id === `place:${village.id}`)!;
    expect(target).toBeTruthy();
    expect(act.word(w, target)).toContain(t(`greenwood.${village.id}`));
    expect(act.can(w, target)).toBe(true);
    expect(act.do(w, target)).toBe(true);
    expect(told[0]).toMatch(/headman/);
    expect(act.targets(w).some((q) => q.id === target.id)).toBe(false);
  });
});
