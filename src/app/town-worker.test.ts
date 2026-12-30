// Platform 33: a big world's pieces drawn by the town worker are the page's own, byte for byte. The worker's host runs
// here, every message copied on its way in and out as a worker's is.
import { afterEach, expect, test } from 'vitest';
import '@/life/lights/towns/grow';
import { setMapSize, SIZE_X } from '@/core/grid';
import { allGenerators, allParts } from '@/gen/discover';
import { VertexPool } from '@/render/pool';
import { districtJob, runDistrict } from '@/resolve/district-work';
import { createDistrictResolver, setDressFocus } from '@/resolve/districts';
import type { Structure } from '@/resolve/plan';
import { generateEmpireWorld } from '@/world/big/empire-world';
import { OwnLand } from '@/resolve/own-land';
import { createTownHost, type FromTown } from './town-work';
import { createTownWorker, type TownPort } from './town-worker';

afterEach(() => {
  setDressFocus(null);
  setMapSize(48);
});

/** A worker here: a message in is answered at the next `run`. */
function hostPort(): TownPort & { run(): void; posts: number; kept: number; read: number } {
  const host = createTownHost();
  const queue: (() => void)[] = [];
  let answer: (read: () => FromTown) => void = () => {};
  const p = {
    posts: 0,
    kept: 0,
    read: 0,
    post(m: Parameters<TownPort['post']>[0]) {
      p.posts++;
      if (m.t !== 'style' && m.of === null) p.kept++;
      const copy = structuredClone(m);
      queue.push(() => {
        for (const r of host.handle(copy)) answer(() => (p.read++, structuredClone(r)));
      });
    },
    onAnswer(fn: typeof answer) {
      answer = fn;
    },
    onError() {},
    close() {},
    run() {
      for (const f of queue.splice(0)) f();
    },
  };
  return p;
}

test('pieces drawn by the town worker are the page’s, and what it cannot draw it says so', () => {
  const w = generateEmpireWorld(1, { landing: 1 });
  setDressFocus(null);
  const r = createDistrictResolver(w.terrain);
  const shape = r.update(w.world);
  const port = hostPort();
  const town = createTownWorker((id) => r.districtOf!(id), () => port)!;
  // One of each kind there is in each of a few districts.
  const want: Structure[] = [];
  const seen = new Map<string, number>();
  for (const s of shape.structures.values()) {
    const k = `${s.kind}:${r.districtOf!(s.id)!.no % 5}`;
    if ((seen.get(k) ?? 0) >= 3) continue;
    seen.set(k, (seen.get(k) ?? 0) + 1);
    want.push(s);
  }
  expect(new Set(want.map((s) => s.kind)).size).toBeGreaterThan(4);
  const gens = allGenerators(), parts = allParts();
  let left = [...want];
  for (let frame = 0; left.length > 0 && frame < 2000; frame++) {
    left = left.filter((s) => {
      const said = town.pieces.ask(s);
      expect(said).not.toBe('no');
      if (said === 'waits') return true;
      const got = town.pieces.take(s)!, mine = gens.build(s, shape, parts);
      const a = new VertexPool(), b = new VertexPool();
      const ea = a.putPacked('s', got.hash, got.packed, 0), eb = b.put('s', s.hash, mine.mesh, 0);
      const same = (x: ArrayLike<number>, y: ArrayLike<number>, n: number): boolean => {
        for (let i = 0; i < n; i++) if (x[i] !== y[i]) return false;
        return true;
      };
      const n = eb.count;
      expect([s.kind, ea.count, ea.hash, ea.x, ea.r, same(a.position, b.position, n * 3), same(a.normal, b.normal, n * 4), same(a.color, b.color, n * 4), same(a.ink, b.ink, n * 2)])
        .toEqual([s.kind, n, s.hash, eb.x, eb.r, true, true, true, true]);
      expect(Object.keys(got.anchors)).toEqual(Object.keys(mine.anchors));
      for (const id in mine.anchors) expect(Array.from(got.anchors[id]!)).toEqual(Array.from(mine.anchors[id]!));
      return false;
    });
    town.pieces.step();
    port.run();
  }
  expect(left).toEqual([]);
  // The plans it keeps are used again, and are the ones the page thinks it keeps (else it would have failed).
  const again = want.at(-1)!;
  expect(town.pieces.ask(again)).toBe('waits');
  town.pieces.step();
  port.run();
  town.pieces.step();
  expect(port.kept).toBe(1);
  expect(town.pieces.take(again)?.hash).toBe(again.hash);
  expect(town.districts.broken).toBe(false);
  // Nobody's structure is drawn here.
  expect(town.pieces.ask({ ...want[0]!, id: 123456789 })).toBe('no');
}, 60_000);

test('a worker that fails is not asked again', () => {
  setMapSize(256);
  let answer: (read: () => FromTown) => void = () => {};
  const port: TownPort = { post: () => {}, onAnswer: (fn) => void (answer = fn), onError: () => {}, close: () => {} };
  const s = { id: 7, hash: 1, cells: [1], edges: [], kind: 'house', color: 0, seed: 1 } as unknown as Structure;
  const none = { blocks: new Map(), floors: new Map(), edges: new Map() } as never;
  const told: string[] = [];
  const town = createTownWorker(() => ({ no: 1, spec: { box: [0, 0, 8, 8], own: new Int32Array(0) }, world: none, terrain: new OwnLand(1, 65536, new Int32Array(0), new Uint8Array(0), new Uint8Array(0)) }), () => port, (why) => told.push(why))!;
  expect(town.pieces.ask(s)).toBe('waits');
  town.pieces.step();
  expect(town.pieces.ask(s)).toBe('waits');
  answer(() => ({ t: 'failed', why: 'no' }));
  town.pieces.step();
  expect(town.pieces.ask(s)).toBe('no');
  expect(town.districts.free()).toBe(0);
  town.districts.giveUp('another shape for a district');
  expect(told).toEqual(['failed']);
});

test('a worker that has worked and rests is changed for a fresh one, and draws on as before', () => {
  const w = generateEmpireWorld(1, { landing: 1 });
  setDressFocus(null);
  const r = createDistrictResolver(w.terrain);
  const shape = r.update(w.world);
  const ports: (ReturnType<typeof hostPort> & { closed?: boolean })[] = [];
  const town = createTownWorker((id) => r.districtOf!(id), () => {
    const p: (typeof ports)[number] = hostPort();
    p.close = () => void (p.closed = true);
    ports.push(p);
    return p;
  })!;
  const houses = [...shape.structures.values()].filter((s) => s.kind === 'house');
  /** Draws these, one at a time; the frames it took are not frames of rest. */
  const draw = (ss: readonly Structure[]): void => {
    for (const s of ss)
      for (let frame = 0; ; frame++) {
        expect(frame).toBeLessThan(20);
        const said = town.pieces.ask(s);
        expect(said).not.toBe('no');
        if (said === 'here') {
          const mine = allGenerators().build(s, shape, allParts());
          expect(town.pieces.take(s)!.packed.position).toEqual(Float32Array.from(mine.mesh.position));
          break;
        }
        town.pieces.step();
        ports.at(-1)!.run();
      }
  };
  const rest = (frames: number): void => {
    for (let i = 0; i < frames; i++) town.pieces.step();
  };
  // Little done: it stays, however long it rests.
  draw(houses.slice(0, 2));
  rest(400);
  expect(ports.length).toBe(1);
  // A batch done, but no rest yet: it stays.
  draw(houses.slice(2, 16));
  rest(60);
  expect(ports.length).toBe(1);
  rest(100);
  expect(ports.map((p) => !!p.closed)).toEqual([true, false]);
  // The fresh one is sent its district whole, and draws the same; at rest from the start it is not changed again.
  rest(400);
  expect(ports.length).toBe(2);
  draw(houses.slice(16, 19));
  expect(ports[1]!.posts).toBeGreaterThan(0);
});

test('a district’s plan is read a piece at a time, and one nobody wants any more is not read at all', () => {
  const w = generateEmpireWorld(1, { landing: 1 });
  setDressFocus(null);
  const r = createDistrictResolver(w.terrain);
  const shape = r.update(w.world);
  const port = hostPort();
  const town = createTownWorker((id) => r.districtOf!(id), () => port)!;
  const big = [...shape.structures.values()].map((s) => r.districtOf!(s.id)!).reduce((a, b) => (b.world.blocks.size > a.world.blocks.size ? b : a));
  const all = (): boolean => true, one = (): boolean => false;
  town.districts.post(1, true, big, {});
  town.districts.post(2, false, big, {});
  expect(town.districts.free()).toBe(0);
  expect(town.districts.take(all, all)).toBe(null);
  port.run();
  // One piece a call, for the first, which is the page's own dressing.
  let calls = 1, got = town.districts.take(all, one);
  for (; !got; calls++) got = town.districts.take(all, one);
  expect(calls).toBeGreaterThan(1);
  expect(port.read).toBe(calls + 2);
  const mine = runDistrict(districtJob(1, true, SIZE_X, big, {}));
  expect([got.id, got.hash, got.dressing!.hash]).toEqual([1, mine.hash, mine.dressing!.hash]);
  expect(town.districts.free()).toBe(1);
  // The second is not wanted: gone at once.
  const read = port.read;
  expect(town.districts.take(() => false, all)).toBe(null);
  expect(port.read).toBe(read);
  expect(town.districts.free()).toBe(2);
});
