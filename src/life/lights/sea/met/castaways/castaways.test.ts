// Castaways: a raft of 2 or 3 people (by the seed) drifting with the wind at 0.3 columns a second; in reach,
// "Take them aboard" (a free act) takes them, and they are saved aboard; at her next berth at the home pier they
// join the town as settlers and one points the way (the nearest unseen find or dead lighthouse is marked seen);
// sailed past, the raft is gone and dealt again later; nobody is lost through a save or a sunk boat; old saves
// meet nothing new; a broken bag never throws; its prepared scene opens.
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import type { EmpireEvents } from '@/empire/lights-api';
import { contentOf, loadContentRules, type ContentRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { addLines } from '@/i18n';
import type { Find } from '@/world/big/finds';
import act from '../../acts/castaways.act';
import type { ActWorld } from '../../acts';
import deck, { type Her } from '../deck/deck.rules';
import squall from '../squall/squall.rules';
import lines from './castaways.lines';
import scene from './castaways.scene';
import castaways, { CAST } from './castaways.rules';
import { FULL } from '../../../../../../tests/helpers/tier';

addLines(lines.byLang);

const HOME = { x: 500, z: 500 };
const people = (e: object) => (e as { snapshot(): { people: number } }).snapshot().people;

function sea(seed: number, saved: Record<string, unknown> = {}, content: readonly ContentRules[] = [deck, castaways]) {
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, ...saved }, 0, content);
  e.setWater(() => true);
  e.setLighthouses([
    { n: 1, id: 'beacon', x: 560, z: 500, kind: 'headland', off: { x: 556, z: 500 } },
    { n: 2, id: 'l2', x: 400, z: 480, kind: 'headland', off: { x: 404, z: 480 } },
  ]);
  const finds = [
    { id: 'beacon', kind: 'beacon', x: 560, z: 500 },
    { id: 'wreck-a', kind: 'wreck', x: 530, z: 520 },
    { id: 'ruin-b', kind: 'ruin', x: 300, z: 300 },
  ] as Find[];
  e.setFinds(finds);
  const events: EmpireEvents['found'][] = [];
  e.on('found', (p) => events.push(p));
  const d = contentOf(e, deck)!;
  const c = contentOf(e, castaways)!;
  const her: Her = { x: HOME.x + 60, z: HOME.z, heading: 90, kind: 'first', helm: true, home: HOME, docked: false, wind: { x: 0, z: 1 }, dark: () => 40 };
  return { e, d, c, her, events };
}
/** A raft dealt at once at `at` (as a scene does). */
function raftAt(s: ReturnType<typeof sea>, at: { x: number; z: number }) {
  expect(s.d.prepare('castaways', at)).toBe(true);
  s.d.step(0.1, s.her);
  return s.c.raft!;
}
/** Back at the home pier, the helm left. */
function home(s: ReturnType<typeof sea>) {
  Object.assign(s.her, { x: HOME.x, z: HOME.z, helm: false, docked: true });
  s.d.step(0.1, s.her);
}

describe('castaways', () => {
  beforeAll(async () => {
    await loadContentRules();
  });

  test('a raft of 2 or 3 people, by the seed, drifting the way the wind blows at 0.3 columns a second', () => {
    const counts = new Set<number>();
    for (let seed = 1; seed <= 12; seed++) {
      const a = sea(seed), b = sea(seed);
      const r = raftAt(a, { x: 540.5, z: 500.5 });
      expect(raftAt(b, { x: 540.5, z: 500.5 }).n).toBe(r.n);
      counts.add(r.n);
      const from = { x: r.x, z: r.z };
      for (let i = 0; i < 10; i++) a.d.step(1, a.her);
      expect(a.c.raft!.x).toBeCloseTo(from.x, 6);
      expect(a.c.raft!.z - from.z).toBeCloseTo(CAST.drift * 10, 6);
    }
    expect([...counts].sort()).toEqual([CAST.few, CAST.many]);
  });

  test('the act offers "Take them aboard" over the raft, free; in reach they come aboard, and are saved aboard', () => {
    const s = sea(2);
    const r = raftAt(s, { x: 540.5, z: 500.5 });
    const n = r.n;
    const w = { empire: s.e } as unknown as ActWorld;
    const [target] = act.targets(w);
    expect(target).toMatchObject({ id: 'castaways', reach: CAST.reach });
    expect(act.word(w, target!)).toBe('Take them aboard');
    expect(act.can(w, target!)).toBe(true);
    // Out of reach: nothing.
    expect(act.do(w, target!)).toBe(false);
    s.her.x = r.x + 3;
    s.her.z = r.z;
    s.d.step(0.1, s.her);
    expect(act.do(w, target!)).toBe(true);
    expect(s.c.raft).toBeNull();
    expect(s.c.aboard).toBe(n);
    expect(act.targets(w)).toEqual([]);
    // The deck: over, its 25 seconds begin.
    s.d.step(0.1, s.her);
    expect(s.d.now).toBeNull();
    // Saved aboard (and nobody comes ashore anywhere but the home pier).
    const back = createEmpire(2, JSON.parse(JSON.stringify(s.e.snapshot())), 0, [deck, castaways]);
    expect(contentOf(back, castaways)!.aboard).toBe(n);
    expect(people(back)).toBe(people(s.e));
  });

  test('at her next berth at the home pier: settlers, and one points out the nearest find or dead lighthouse not yet seen', () => {
    const s = sea(3);
    const r = raftAt(s, { x: 540.5, z: 500.5 });
    s.her.x = r.x;
    s.her.z = r.z;
    s.d.step(0.1, s.her);
    expect(s.c.take()).toBe(true);
    const before = people(s.e);
    // Left at the helm out at sea: still aboard.
    s.her.helm = false;
    s.d.step(0.1, s.her);
    expect(s.c.aboard).toBe(r.n);
    home(s);
    expect(people(s.e)).toBe(before + r.n);
    expect(s.c.aboard).toBe(0);
    expect(s.c.landings).toBe(1);
    // The nearest to the home pier: the wreck at (530, 520).
    expect(s.c.last).toEqual({ n: r.n, pointed: 'wreck-a' });
    expect(s.events).toEqual([{ id: 'wreck-a', kind: 'wreck', x: 530, z: 520 }]);
    expect(s.e.finds().seen).toContain('wreck-a');
    // Once only.
    home(s);
    expect(people(s.e)).toBe(before + r.n);
    // Next time, with the wreck and the beacon seen: the dead lighthouse l2 (100 away) before the ruin (283).
    const t = sea(4, { seen: ['wreck-a', 'beacon'] });
    const q = raftAt(t, { x: 540.5, z: 500.5 });
    Object.assign(t.her, { x: q.x, z: q.z });
    t.d.step(0.1, t.her);
    t.c.take();
    home(t);
    expect(t.c.last!.pointed).toBe('l2');
    expect(t.e.finds().seen).toContain('l2');
  });

  test('sailed past, the raft is gone, and castaways are dealt again later', () => {
    const s = sea(5, {}, [deck, squall, castaways]);
    const r = raftAt(s, { x: 580.5, z: 500.5 });
    expect(r).toBeTruthy();
    // She sails on east past it.
    const [fx, fz] = directionOf(s.her.heading);
    for (let t = 0; t < 120 && s.c.raft; t += 0.25) {
      s.her.x += fx * 2.5 * 0.25;
      s.her.z += fz * 2.5 * 0.25;
      s.d.step(0.25, s.her);
    }
    expect(s.c.raft).toBeNull();
    expect(s.c.aboard).toBe(0);
    let again = false;
    for (let t = 0; t < 3000 && !again; t += 0.25) {
      // (Round and round in open water, far from home.)
      s.her.heading = (s.her.heading + 0.5) % 360;
      const [gx, gz] = directionOf(s.her.heading);
      s.her.x += gx * 2.5 * 0.25;
      s.her.z += gz * 2.5 * 0.25;
      s.d.step(0.25, s.her);
      if (s.c.raft) again = true;
    }
    expect(again).toBe(true);
  });

  test('nobody is lost: through a save, or a sunk boat (home in the dinghy, ashore at the pier all the same)', () => {
    const s = sea(6);
    const r = raftAt(s, { x: 540.5, z: 500.5 });
    Object.assign(s.her, { x: r.x, z: r.z });
    s.d.step(0.1, s.her);
    s.c.take();
    const before = people(s.e);
    // She sinks; the dinghy rows home; the game is closed and opened again on the way.
    s.her.kind = 'dinghy';
    for (let i = 0; i < 20; i++) s.d.step(0.5, s.her);
    const back = createEmpire(6, JSON.parse(JSON.stringify(s.e.snapshot())), 0, [deck, castaways]);
    back.setWater(() => true);
    const c = contentOf(back, castaways)!;
    expect(c.aboard).toBe(r.n);
    contentOf(back, deck)!.step(0.1, { ...s.her, x: HOME.x, z: HOME.z, helm: false, docked: true });
    expect(c.aboard).toBe(0);
    expect(people(back)).toBe(before + r.n);
  });

  test('old saves load and meet nothing new until she next sails', () => {
    const dir = new URL('../../../../../empire/lights/', import.meta.url);
    for (const f of ['sea/fixtures/save-2026-12-13.json', 'sea/fixtures/save-route-2026-12-13.json', 'lighthouses/fixtures/save-neither.json', 'lighthouses/fixtures/save-beacon-lit.json', 'lighthouses/fixtures/save-chain-broken.json', 'lighthouses/fixtures/save-red-sails-beaten.json']) {
      const old = JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as Record<string, unknown>;
      const e = createEmpire(1, old, 0, [deck, squall, castaways]);
      e.setWater(() => true);
      const d = contentOf(e, deck)!, c = contentOf(e, castaways)!, q = contentOf(e, squall)!;
      const was = people(e);
      // Lying at home, the helm left: an hour of frames.
      const her: Her = { x: HOME.x, z: HOME.z, heading: 0, kind: 'first', helm: false, home: HOME, docked: true, wind: { x: 1, z: 0 }, dark: () => 40 };
      for (let i = 0; i < 3600; i++) d.step(1, her);
      expect([d.now, d.voyages, c.raft, c.aboard, q.now, q.spar, people(e)]).toEqual([null, 0, null, 0, null, null, was]);
    }
  });

  test('a broken or missing bag never throws', () => {
    expect(castaways.read(undefined)).toEqual({ aboard: 0, landings: 0, last: null });
    expect(castaways.read({ aboard: -3, landings: 'x', last: { n: 0 } })).toEqual({ aboard: 0, landings: 0, last: null });
    expect(castaways.read({ aboard: 2.7, last: { n: 3, pointed: 5 } })).toEqual({ aboard: 2, landings: 0, last: { n: 3, pointed: null } });
    for (const bag of [null, 'castaways', 7, [], { aboard: Infinity, last: 'x' }]) {
      const base = createEmpire(1, null, 0, [deck, castaways]).snapshot() as Record<string, unknown>;
      expect(() => createEmpire(1, { ...base, content: { castaways: bag } }, 0, [deck, castaways])).not.toThrow();
    }
  });

  test.runIf(FULL)('its scene opens as the shell opens it: a raft 20 columns ahead of the fitted boat, dealt at once at the helm', () => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    const lying = r.boot.state.voyage as { x: number; z: number; heading: number };
    expect(lying).toBeTruthy();
    expect(r.look).toMatchObject({ x: lying.x, z: lying.z, on: 'boat' });
    const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { content: { deck: { prepared: { name: string; at: { x: number; z: number } } } } };
    const p = saved.content.deck.prepared;
    expect(p.name).toBe('castaways');
    const d = Math.hypot(p.at.x - lying.x, p.at.z - lying.z);
    expect(d).toBeGreaterThan(19);
    expect(d).toBeLessThan(21.5);
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });
});
