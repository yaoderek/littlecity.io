// The block works laid whole, the market post's square and its arrow (Home 18: ./stamp.ts, ./market-ui.ts, market/spot.ts).
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { Stage, town } from '@/app/lights-ready';
import { key, keyX, keyZ, setMapSize } from '@/core/grid';
import { loadContentRules } from '@/empire/lights/shared/content';
import { beachKeepOff, postSpot } from '@/life/lights/home/market/spot';
import { layWorks, lotFor } from '@/app/ready/works-lots';
import blockWorks from '@/life/lights/home/scenes/block-works.scene';
import marketPost, { pier } from '@/life/lights/home/scenes/market-post.scene';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { arrowOf } from './market-ui';
import { stampWorks } from './stamp';

beforeAll(async () => void (await loadContentRules()));
afterAll(() => setMapSize(48));

describe('the market post', () => {
  test('one arrow: up when dear, down when cheap, level when the price is the usual one', () => {
    expect([arrowOf(0.5), arrowOf(-0.5), arrowOf(0), arrowOf(0.05)]).toEqual(['up', 'down', 'level', 'level']);
  });
  test('it stands by the pier clear of the wreck, the cargo and the fire, and stays where it is while that is bare', () => {
    const st = new Stage(7);
    town(st);
    expect(postSpot(st.look().shape.world, st.g.terrain, [])).toBeNull();
    pier(st);
    const { shape } = st.look();
    const off = beachKeepOff(st.g.terrain, st.g.plan.landing, st.seed);
    const c = postSpot(shape.world, shape.facts.terrain, st.e.producers(), null, off)!;
    expect(c).not.toBeNull();
    for (const o of off) expect(Math.hypot(keyX(c) + 0.9 - o.x, keyZ(c) + 0.5 - o.z)).toBeGreaterThanOrEqual(o.r);
    const p = st.e.producers().find((x) => x.kind === 'pier')!;
    expect(Math.hypot(keyX(c) - keyX(p.at), keyZ(c) - keyZ(p.at))).toBeLessThan(13);
    expect(postSpot(shape.world, shape.facts.terrain, st.e.producers(), c, off)).toBe(c);
  }, 120_000);
});

describe('a works laid whole', () => {
  test('any of its squares may be the one pointed at; what is laid is that works, working; the water takes none', () => {
    const st = new Stage(7);
    town(st);
    st.grant({ gold: 9000, blocks: 300 });
    while (st.feedFire());
    st.look();
    const saw = lotFor(st, 'sawpit', st.fire.x, st.fire.z)!, kiln = lotFor(st, 'brickworks', st.fire.x, st.fire.z, { off: [saw.house, ...saw.yard], apart: 6 })!;
    const { shape } = st.look();
    for (const s of [saw, kiln]) for (const c of [s.house, ...s.yard]) expect(stampWorks(s.kind, c, st.b.world, st.g.terrain, shape.facts).no).toBeNull();
    const sea = st.g.terrain.height.findIndex((h, i) => h === 0 && i > EMPIRE_SIZE * 4 && i % EMPIRE_SIZE > 4 && i % EMPIRE_SIZE < EMPIRE_SIZE - 4);
    expect(stampWorks('sawpit', key(sea % EMPIRE_SIZE, 0, Math.floor(sea / EMPIRE_SIZE)), st.b.world, st.g.terrain, shape.facts).no).not.toBeNull();
    // (layWorks throws when the rules do not see it working.)
    expect(layWorks(st, saw)).toBe(`sawpit@${saw.house}`);
    expect(layWorks(st, kiln)).toBe(`brickworks@${kiln.house}`);
  }, 120_000);
});

describe('the scenes', () => {
  test.each([['block-works', blockWorks], ['market-post', marketPost]] as const)('%s opens on its new thing', (_id, scene) => {
    // (The scene's own part on its town; the whole opening is looked at in the browser, testing/home18.mjs.)
    const st = new Stage(7);
    town(st);
    scene.make({ st, state: {}, look: { x: 0, z: 0, zoom: 3 } } as unknown as Parameters<typeof scene.make>[0]);
    st.look();
    const e = st.e;
    if (scene === marketPost) expect([e.market().offered, e.market().stands]).toEqual([true, false]);
    else expect(new Set(e.producers().filter((p) => p.work).map((p) => p.kind))).toEqual(new Set(['brickworks', 'quarry', 'sawpit']));
  }, 120_000);
});
