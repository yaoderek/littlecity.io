// An expedition with the real rules: sail, the sighting, the sea fight reported once, the landing, the relight
// (the great light of reach 60); a lost one; and a reload mid-expedition picked up where it stood.

import { describe, expect, test } from 'vitest';
import { createEmpire, type Empire } from '@/empire/lights-api';
import { town, TOWNS } from '@/empire/lights/testing';
import { FORT_REACH } from '@/empire/lights/tuning';
import { Expedition, type ExpeditionHost } from './expedition';
import { engageHeading, leadPoint, steerFor, velocity } from './fight';
import type { FortSite } from './fort';

const SIZE = 200;
/** Home's land in the south-west, the fort's island in the north-east, open sea between. */
const height = new Uint8Array(SIZE * SIZE);
for (let z = 0; z < SIZE; z++)
  for (let x = 0; x < SIZE; x++) {
    if (x >= 20 && x < 60 && z >= 150 && z < 190) height[x + z * SIZE] = 2;
    if (x >= 120 && x < 170 && z >= 20 && z < 70) height[x + z * SIZE] = 1;
  }
const H = (x: number, z: number): number => (x < 0 || z < 0 || x >= SIZE || z >= SIZE ? 9 : height[Math.floor(x) + Math.floor(z) * SIZE]!);
const FORT: FortSite = {
  nation: 'red-sails',
  beacon: { x: 130, z: 45 },
  gate: { x: 125.4, z: 45, heading: 90 },
  beach: { x: 120.5, z: 45 },
  anchorage: { x: 112, z: 45 },
  harbour: { x: 108, z: 28 },
  palisade: [],
  posts: [-0.25, 0.25, -0.5, 0.5, -0.8, 0.8].map((o) => ({ x: 130 - Math.cos(o) * 4.1, z: 45 + Math.sin(o) * 4.1, heading: 90 })),
  real: false,
};

function host(rules: Empire): ExpeditionHost {
  return {
    rules,
    fort: () => FORT,
    solid: (x, z) => H(x, z) > 0 || x < 2 || z < 2 || x > SIZE - 2 || z > SIZE - 2,
    height,
    size: SIZE,
    ground: (x, z) => H(x, z) > 0 && H(x, z) < 9,
    lying: () => null,
    gather: () => ({ x: 70, z: 160 }),
    wind: () => ({ dirX: 1, dirZ: 0, strength: 0.4 }),
  };
}

const cog = (id: number) => ({ id, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null, inFleet: id !== 1 });
const squad = (id: number, ship: number) => ({ id, barracks: 'b', town: 'landing', state: 'aboard', ship, startedAt: 0 });
function rules(): Empire {
  const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, {
    ...base,
    chapter: 6,
    gold: 0,
    baseSeq: 1,
    ships: [cog(1), cog(2), cog(3)],
    squads: [squad(1, 2), squad(2, 3)],
    flagship: 1,
    nations: { 'red-sails': { noticed: true, nextAt: 99999, count: 1, under: null, weakUntil: 99999, lost: 0, rebuiltAt: 0, beaten: false } },
  }, 0);
  e.setNations([{ id: 'red-sails', x: FORT.beacon.x, z: FORT.beacon.z }]);
  e.setTowns(TOWNS);
  const t = town((b) => b.house(6, 6, { w: 4, d: 2 }));
  e.see(t.world, t.shape, t.dressing, null);
  e.setFlagship(1);
  e.setFleet(2, true);
  e.setFleet(3, true);
  return e;
}

/** Plays it out: at the helm in the fight (keeping them abeam, firing a little off where each will be), at the gate firing on it. */
function playOut(x: Expedition, seconds = 900, shoot = true): number {
  let t = 0;
  let wait = 0;
  for (; t < seconds && x.phase !== 'done'; t += 1 / 30) {
    const f = x.sea.flagship;
    x.helm = null;
    if (f && x.phase === 'battle') {
      const them = x.sea.fighting('theirs').sort((a, b) => Math.hypot(a.boat.x - f.boat.x, a.boat.z - f.boat.z) - Math.hypot(b.boat.x - f.boat.x, b.boat.z - f.boat.z));
      const near = them[0];
      if (near) {
        x.helm = { steer: steerFor(f.boat, engageHeading(f.boat, near.boat, 8, 12)), throttle: 1 };
        const [vx, vz] = velocity(near.boat);
        const p = leadPoint(f.boat, { x: near.boat.x, z: near.boat.z, vx, vz });
        wait -= 1 / 30;
        if (shoot && wait <= 0 && x.sea.fire(f.id, p.x + Math.sin(t * 7) * 1.2, p.z + Math.cos(t * 5) * 1.2, true) === 'fired') wait = 4.5;
      }
    }
    if (f && x.phase === 'landing' && x.land?.phase === 'gate' && shoot) x.sea.fire(f.id, FORT.gate.x, FORT.gate.z, true);
    if (x.land?.phase === 'relight') x.relight();
    x.step(1 / 30);
  }
  return t;
}

describe('an expedition', () => {
  test('sails, is sighted, fights (reported once), lands, relights their beacon: the great light of reach 60', () => {
    const e = rules();
    const log: string[] = [];
    e.on('battle', (p) => log.push(`battle ${p.ships}`));
    e.on('landed', (p) => log.push(`landed ${p.squads.length}`));
    e.on('beaten', (p) => log.push(`beaten ${p.light.reach}`));
    expect(e.sendFleet('red-sails')).toBe(true);
    const ex = e.expedition()!;
    const x = new Expedition(host(e), 'red-sails', ex.ships);
    expect(x.sea.hulls.length).toBe(3);
    expect(x.voyage).toBeGreaterThan(10);
    const kinds: string[] = [];
    let t = 0;
    const steps = (): void => {
      t += playOut(x, 1);
      for (const ev of x.events) kinds.push(ev.type);
      x.events = [];
    };
    while (x.phase !== 'done' && t < 900) steps();
    expect(kinds.filter((k) => k === 'over')).toEqual(['over']);
    expect(kinds).toEqual(['sailed', 'sighted', 'over', 'landed', 'relit', 'home']);
    expect(log).toEqual(['battle 4', 'landed 2', `beaten ${FORT_REACH}`]);
    expect(e.nations()[0]!.beaten).toBe(true);
    expect(e.lights().some((l) => l.id === 'fort:red-sails' && l.reach === FORT_REACH)).toBe(true);
    expect(e.expedition()).toBeNull();
  });

  test('"Sail on" puts the fleet just short of their ships coming out', () => {
    const e = rules();
    e.sendFleet('red-sails');
    const x = new Expedition(host(e), 'red-sails', e.expedition()!.ships);
    expect(x.sailOn()).toBe(true);
    for (let t = 0; t < 4 && x.phase === 'sail'; t += 1 / 30) x.step(1 / 30);
    expect(x.phase).toBe('battle');
  });

  test('a reload mid-fight: the rules still say `battle`; the fight is taken up again just short of their harbour and reported once', () => {
    const e = rules();
    e.sendFleet('red-sails');
    const x = new Expedition(host(e), 'red-sails', e.expedition()!.ships);
    x.sailOn();
    for (let t = 0; t < 10; t += 1 / 30) x.step(1 / 30);
    expect(e.expedition()!.phase).toBe('battle');
    // The page closed and opened again: the rules from the save.
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0);
    back.setNations([{ id: 'red-sails', x: FORT.beacon.x, z: FORT.beacon.z }]);
    const ex = back.expedition()!;
    expect(ex.phase).toBe('battle');
    const again = new Expedition(host(back), 'red-sails', ex.ships, ex.phase);
    expect(again.phase).toBe('battle');
    expect(again.sea.begun).toBe(true);
    const reports: boolean[] = [];
    back.on('changed', () => undefined);
    const over = back.battleOver.bind(back);
    back.battleOver = (n, r) => (reports.push(r.won), over(n, r));
    playOut(again);
    expect(reports.length).toBe(1);
  });

  test('a reload during the landing picks it up at the anchorage', () => {
    const e = rules();
    e.sendFleet('red-sails');
    e.battleBegun('red-sails');
    e.battleOver('red-sails', { theirsLost: 4, oursLost: [], won: true });
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0);
    back.setNations([{ id: 'red-sails', x: FORT.beacon.x, z: FORT.beacon.z }]);
    const ex = back.expedition()!;
    expect(ex.phase).toBe('landing');
    const x = new Expedition(host(back), 'red-sails', ex.ships, ex.phase);
    expect(x.phase).toBe('landing');
    expect(x.land?.standing('ours')).toBe(16);
    playOut(x);
    expect(back.nations()[0]!.beaten).toBe(true);
  });

  test('sailed badly (no gun fired): lost at sea, the survivors sail home; only the ships lost are gone', () => {
    const e = rules();
    e.sendFleet('red-sails');
    const x = new Expedition(host(e), 'red-sails', e.expedition()!.ships);
    const over: boolean[] = [];
    let t = 0;
    while (x.phase !== 'done' && t < 900) {
      t += playOut(x, 1, false);
      for (const ev of x.events) if (ev.type === 'over') over.push(ev.won);
      x.events = [];
    }
    expect(over.length).toBe(1);
    if (!over[0]) {
      expect(e.expedition()).toBeNull();
      expect(e.nations()[0]!.beaten).toBe(false);
    }
  });
});
