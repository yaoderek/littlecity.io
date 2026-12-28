// The planes' bench (Fighting 48): the runway and the three planes on a bare shore beside a house, an old boathouse and a
// frigate, by the game's own renderer. Driven by ../plane-look.mjs.
import { CELL_H, key, SEA_Y, setMapSize, type CellKey } from '@/core/grid';
import { multiply, translation } from '@/core/mat4';
import type { Block } from '@/core/world';
import type { InstanceHandle, LifeRuntime } from '@/life/api';
import { fly } from '@/life/motion/pose';
import { createLife } from '@/life/runtime';
import { applyCalendar } from '@/life/season';
import { ShipBody } from '@/life/ships/body';
import { createSignals, type TownSignals } from '@/life/signals';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { planeBombMesh, planeMesh, PLANES, propMesh, type PlaneKind } from '@/parts/lights/planes/planes';
import { RUNWAY_FLOOR, runwayMesh } from '@/parts/lights/planes/runway';
import { craneMesh, sailMesh, timberMesh, waysMesh } from '@/parts/lights/shipyard-pieces';
import { createTownView } from '@/render/index';
import type { TownView } from '@/render/api';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { emptyWorld } from '@/world/world';

const canvas = document.getElementById('town') as HTMLCanvasElement;
const SIZE = 48, SHORE = 27;
let view: TownView, life: LifeRuntime, signals: TownSignals;
const held: InstanceHandle[] = [];
const frame = (): Promise<number> => new Promise((r) => requestAnimationFrame(r));

/** A plane with its nose toward `yaw` (0: +Z), its middle at a point. */
function put(kind: PlaneKind, x: number, y: number, z: number, yaw: number, pitch = 0, roll = 0): void {
  const m = fly(x, y, z, yaw, pitch, roll), d = PLANES[kind];
  const add = (mesh: Parameters<TownView['stage']['spawnMesh']>[0], at: ArrayLike<number>): void => {
    const h = view.stage.spawnMesh(mesh, at as never);
    h.setParams(1);
    held.push(h);
  };
  add(planeMesh(kind), m);
  for (const p of d.props) add(propMesh(kind), multiply(m, fly(p.at[0], p.at[1], p.at[2], 0, 0, 0.6)));
  for (const p of d.bombs) add(planeBombMesh(), multiply(m, fly(p[0], p[1], p[2], 0, 0, 0, d.bombSize)));
}

const api = {
  open(): number[] {
    setMapSize(SIZE);
    const world = emptyWorld(5, 2), height = new Uint8Array(SIZE * SIZE), material = new Uint8Array(SIZE * SIZE);
    for (let z = 0; z < SHORE; z++) for (let x = 0; x < SIZE; x++) height[x + z * SIZE] = 1;
    const put1 = (c: CellKey, b: Partial<Block>): void => void (world.blocks as Map<CellKey, Block>).set(c, { kind: 'house', color: 0, rot: 2, ...b, seq: world.nextSeq++ } as Block);
    // (Houses by it, one storey and two.)
    for (const [x, z, n, c] of [[13, 13, 1, 0], [14, 13, 2, 0], [13, 16, 1, 3], [13, 17, 2, 3], [31, 12, 2, 1], [32, 12, 1, 1]] as const) for (let y = 1; y <= n; y++) put1(key(x, y, z), { color: c });
    // The shipyard as she builds it: slip, quay, timber shed, sail loft.
    for (let z = 0; z < 6; z++) for (const x of [33, 34]) put1(key(x, 0, SHORE + z), { kind: 'dock' });
    for (let z = 0; z < 2; z++) for (let x = 35; x < 39; x++) put1(key(x, 0, SHORE + z), { kind: 'dock' });
    for (const z of [SHORE - 1, SHORE - 2]) {
      for (const x of [33, 34]) put1(key(x, 1, z), { color: 6 });
      for (const x of [35, 36]) for (const y of [1, 2]) put1(key(x, y, z), { color: 4 });
    }
    const terrain = { seed: 5, height, material };
    view = createTownView(canvas, { preserveDrawingBuffer: true, pixelRatio: window.devicePixelRatio });
    view.resize(window.innerWidth, window.innerHeight);
    signals = createSignals(5);
    life = createLife(view.stage, signals);
    const shape = resolveShape(world, terrain as never, {}), dressing = resolveDressing(shape, {});
    view.setTown(shape, dressing);
    life.sync({ shape, dressing });
    const y = CELL_H, floor = y + RUNWAY_FLOOR;
    held.push(view.stage.spawnMesh(runwayMesh(), translation(20.5, y, 12)));
    for (const [q, x, h, z] of [[waysMesh(6), 34, 0, SHORE], [craneMesh(), 38.4, y, SHORE + 1.4], [sailMesh(), 38.6, y, SHORE - 1.4], [timberMesh(), 32, y, SHORE - 1.2]] as const) held.push(view.stage.spawnMesh(q, translation(x, h, z)));
    put('biplane', 20.5, floor + PLANES.biplane.stands, 17.2, 0);
    put('glider', 25.2, y + PLANES.glider.stands, 16.6, 0.5);
    put('blimp', 26.6, y + PLANES.blimp.stands, 21.6, 0.75);
    const m = fly(26.5, SEA_Y, SHORE + 4.6, Math.PI / 2 + 0.1);
    const ship = new ShipBody(view.stage, 'frigate' as never, 2, m, 1, { style: EMPIRE_STYLE.hers });
    for (let i = 0; i < 40; i++) ship.trim(0.1, { lee: -0.35, along: 0.9, strength: 0.6 }, 1);
    ship.pose(m, 0.1);
    // (Three more in the air, over the sea, to be seen from below and behind.)
    put('glider', 36, 7, 36, 0.4, 0.15, 0.4);
    put('biplane', 40, 6.4, 36, 0.4, 0.1, -0.45);
    put('blimp', 38, 9.6, 40, 0.4);
    return [runwayMesh(), ...(['glider', 'biplane', 'blimp'] as const).map(planeMesh)].map((q) => q.position.length / 9);
  },
  async show(o: { at: [number, number, number]; far: number; yaw: number; high: number; fov: number }, time: 'day' | 'dusk' | 'night'): Promise<void> {
    const a = (o.yaw * Math.PI) / 180, flat = Math.sqrt(Math.max(0.01, o.far ** 2 - o.high ** 2));
    view.setEyeCamera({ eye: [o.at[0] + Math.sin(a) * flat, o.at[1] + o.high, o.at[2] + Math.cos(a) * flat], yaw: o.yaw, pitch: (-Math.atan2(o.high, flat) * 180) / Math.PI, fov: o.fov });
    signals.hold(time);
    applyCalendar(signals, 'summer', 'clear', true);
    for (let i = 0; i < 30; i++) life.update(signals.advance(1 / 30));
    for (let i = 0; i < 4; i++) {
      view.render(signals);
      await frame();
    }
    while (view.started?.() === false) {
      await new Promise((r) => setTimeout(r, 30));
      view.render(signals);
    }
    for (let i = 0; i < 3; i++) {
      view.render(signals);
      await frame();
    }
  },
};
(window as unknown as { __planes: typeof api }).__planes = api;
