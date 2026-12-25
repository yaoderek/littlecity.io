// The Boatyard's scenes open as they say (Sea 43): the yard of its level, the boats, each at her helm; and the yard's rules on
// a real shore: what it costs, what it builds, a Dock taken away and put back.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { keyX, keyZ, setMapSize } from '@/core/grid';
import { LEVELS, SLIP } from '@/empire/lights/sea/boatyard';
import { BOATS, BOAT_KINDS, type BoatKind } from '@/empire/lights/sea/boats';
import { createEmpire } from '@/empire/lights/empire';
import { loadContentRules } from '@/empire/lights/shared/content';
import { SPECIAL } from '@/empire/lights/shared/tuning';
import { thingSpots } from '../boatyard.show';
import { layBoatyard } from '@/app/ready/boatyard-kit';
import boatyard from './boatyard.scene';

const helms = import.meta.glob('./boat-*.scene.ts', { eager: true, import: 'default' }) as Record<string, typeof boatyard>;
const NOW = 1_760_000_000_000;
beforeAll(async () => void (await loadContentRules()));
afterAll(() => setMapSize(48));

/** The scene as made, with the stage it was made on kept for a look. */
function open(scene: typeof boatyard, seed = 7) {
  let st: Parameters<typeof scene.make>[0]['st'] | null = null;
  const r = readyScene(scene.from, seed, NOW, [], { ...scene, make: (kit) => ((st = kit.st), scene.make(kit)) });
  return { r, st: st!, saved: createEmpire(seed, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW) };
}

describe('the Boatyard', () => {
  test('ready=boatyard: a yard of the third level, a sloop and a catamaran of hers, gold for any boat; things on the Docks built onto it', { timeout: 60_000 }, () => {
    const { st, saved } = open(boatyard);
    const [y] = st.e.boatyards();
    expect(y).toMatchObject({ slip: 3, building: null });
    expect(y!.offers.map((o) => o.kind)).toEqual(BOAT_KINDS);
    expect(y!.offers.filter((o) => BOATS[o.kind as BoatKind].level <= 3).every((o) => o.can)).toBe(true);
    expect(saved.ships().map((s) => s.kind)).toEqual(expect.arrayContaining(['sloop', 'catamaran']));
    const spots = thingSpots(y!);
    expect(spots.length).toBe(Math.floor(y!.onto.length / 2));
    expect(spots.every((c) => y!.onto.includes(c))).toBe(true);
    // It is no shipyard: the shipyards beside it are what they were, and its Docks no slip of theirs.
    expect(st.e.yards().every((o) => !(o.pieces ?? []).some((p) => p.cols.some((c) => y!.onto.some((d) => keyX(d) === c.x && keyZ(d) === c.z))))).toBe(true);
  });

  test('it costs its gold and nothing else; it grows by the Docks joined to it; a Dock of its slip gone, it builds nothing until it is back', { timeout: 60_000 }, () => {
    const { st } = open({ ...boatyard, make: ({ look }) => look });
    st.grant({ setGold: SPECIAL.boatyard.price, setBlocks: 12 });
    st.look();
    const docks = st.e.dockPrice!();
    const y = layBoatyard(st, st.fire.x, st.fire.z, 1)!;
    expect(y).toMatchObject({ slip: 1, more: LEVELS[1] });
    expect(st.e.blocks).toBe(12);
    expect(st.e.dockPrice!()).toBe(docks);
    st.grant({ gold: 5000, blocks: 100 });
    expect(st.e.buildShip(y.key, 'explorer')).toBe(false);
    expect(st.e.buildShip(y.key, 'skiff')).toBe(false);
    expect(st.e.yards().some((s) => st.e.buildShip(s.key, 'sloop'))).toBe(false);
    expect(st.e.buildShip(y.key, 'sloop')).toBe(true);
    expect(st.e.buildShip(y.key, 'sloop')).toBe(false);
    for (let i = 0; i < 200 && st.e.ships().some((s) => s.state === 'building'); i++) st.tick(0.25);
    expect(st.e.ships().filter((s) => s.kind === 'sloop' && s.state === 'idle')).toHaveLength(1);
    const p = y.pieces!.find((q) => q.kind === 'slip')!;
    expect(p.cols).toHaveLength(SLIP * 2);
    const end = p.cols[p.cols.length - 1]!;
    st.b.erase(end.x, 0, end.z);
    st.look();
    expect(st.e.boatyards()[0]).toMatchObject({ slip: 0, more: 1 });
    expect(st.e.buildShip(y.key, 'sloop')).toBe(false);
    st.b.block('dock', end.x, 0, end.z);
    st.look();
    expect(st.e.boatyards()[0]).toMatchObject({ slip: 1 });
  });

  test.each(Object.entries(helms))('%s: at her helm in open water', { timeout: 60_000 }, (_file, scene) => {
    const kind = scene.id.slice('boat-'.length) as BoatKind;
    expect(BOAT_KINDS).toContain(kind);
    const { r, saved } = open(scene);
    const v = r.boot.state.voyage as { craft: number; ships: Record<string, unknown> };
    expect(saved.ships().find((s) => s.id === v.craft)?.kind).toBe(kind);
    expect(v.ships[v.craft]).toBeDefined();
  });
  test('every boat has a scene at her helm', () => {
    expect(Object.values(helms).map((s) => s.id).sort()).toEqual(BOAT_KINDS.map((k) => `boat-${k}`).sort());
  });
});
