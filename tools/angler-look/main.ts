// The Angler's bench (Fighting 50): the bait beside a real light on a real rock, and the beast with a frigate and the
// battleship for size, by the game's own renderer. Driven by ../angler-look.mjs.
import { key, SEA_Y, setMapSize, columnIndex, type CellKey } from '@/core/grid';
import type { Block } from '@/core/world';
import type { InstanceHandle, LifeRuntime } from '@/life/api';
import { AnglerBody, Bait, type Held } from '@/life/lights/fighting/angler/angler.body';
import { heightOf, ISLE, rockOf } from '@/life/lights/fighting/angler/bait.meshes';
import { WarshipDrawing } from '@/life/lights/fighting/warships/warship.draw';
import { fly, place } from '@/life/motion/pose';
import { createLife } from '@/life/runtime';
import { applyCalendar } from '@/life/season';
import { ShipBody } from '@/life/ships/body';
import { createSignals, type TownSignals } from '@/life/signals';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { lampGlowMesh, towerMesh, towerSize } from '@/parts/lights/lighthouse';
import { createTownView } from '@/render/index';
import type { TownView } from '@/render/api';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { emptyWorld } from '@/world/world';
import { MAT } from '@/core/world';

const canvas = document.getElementById('town') as HTMLCanvasElement;
const SIZE = 160;
let view: TownView, life: LifeRuntime, signals: TownSignals, beast: AnglerBody, bait: Bait, ship: ShipBody, iron: WarshipDrawing, realGlow: InstanceHandle;
const REAL = { x: 40, z: 60 }, FALSE = { x: 54.5, z: 60.5 }, AT = { x: 82, z: 72 };
const frame = (): Promise<number> => new Promise((r) => requestAnimationFrame(r));
type Shot = { at: [number, number, number]; far: number; yaw: number; high: number; fov: number; beast?: Partial<Held> & { up?: number }; ship?: [number, number, number]; iron?: [number, number, number] };

const api = {
  open(): number {
    setMapSize(SIZE);
    const world = emptyWorld(5, 2), height = new Uint8Array(SIZE * SIZE), material = new Uint8Array(SIZE * SIZE);
    for (let z = -6; z <= 6; z++) for (let x = -6; x <= 6; x++) {
      const h = heightOf(x, z), i = columnIndex(REAL.x + x, REAL.z + z);
      height[i] = h;
      material[i] = h === 0 ? MAT.water : rockOf(x, z, h) ? MAT.rock : h === 1 ? MAT.sand : MAT.grass;
    }
    const put = (c: CellKey, b: Partial<Block>): void => void (world.blocks as Map<CellKey, Block>).set(c, { kind: 'house', color: 0, rot: 2, ...b, seq: world.nextSeq++ } as Block);
    for (const z of [4, 5]) put(key(REAL.x, 0, REAL.z + z), { kind: 'dock' });
    put(key(REAL.x - 3, 1, REAL.z - 1), { kind: 'tree' });
    const terrain = { seed: 0x5a11, height, material };
    view = createTownView(canvas, { preserveDrawingBuffer: true, pixelRatio: window.devicePixelRatio });
    view.resize(window.innerWidth, window.innerHeight);
    signals = createSignals(5);
    life = createLife(view.stage, signals);
    const shape = resolveShape(world, terrain as never, {}), dressing = resolveDressing(shape, {});
    view.setTown(shape, dressing);
    life.sync({ shape, dressing });
    view.stage.spawnMesh(towerMesh('harbour', 'lit'), place(REAL.x + 0.5, SEA_Y + ISLE.top, REAL.z + 0.5)).setParams(1);
    realGlow = view.stage.spawnMesh(lampGlowMesh(), place(0, -50, 0));
    view.setMist?.({ size: SIZE, bytes: new Uint8Array(SIZE * SIZE).fill(2), version: 1, lights: [[47, 60], [70, 60], [82, 90], [110, 70], [95, 45], [60, 95]].map(([x, z]) => ({ x: x!, z: z!, great: true })) });
    const t0 = performance.now();
    beast = new AnglerBody(view.stage);
    beast.make(true);
    bait = new Bait(view.stage);
    const took = performance.now() - t0;
    ship = new ShipBody(view.stage, 'frigate' as never, 2, fly(0, -50, 0, 0), 1, { style: EMPIRE_STYLE.hers });
    iron = new WarshipDrawing(view.stage, { id: 'b', i: 0, kind: 'battleship', side: 'iron', x: 0, z: 0, heading: 0, way: 0, hurt: 0, gone: [], guns: [], sunk: false, far: 10 } as never);
    return took;
  },
  async show(o: Shot, time: 'day' | 'dusk' | 'night'): Promise<void> {
    const a = (o.yaw * Math.PI) / 180, flat = Math.sqrt(Math.max(0.01, o.far ** 2 - o.high ** 2)), eye = [o.at[0] + Math.sin(a) * flat, o.at[1] + o.high, o.at[2] + Math.cos(a) * flat] as const;
    view.setEyeCamera({ eye: [...eye], yaw: o.yaw, pitch: (-Math.atan2(o.high, flat) * 180) / Math.PI, fov: o.fov });
    signals.hold(time);
    applyCalendar(signals, 'summer', 'clear', true);
    const night = time === 'day' ? 0 : time === 'dusk' ? 0.5 : 1;
    const real = { x: REAL.x + 0.5, y: SEA_Y, z: REAL.z + 0.5, yaw: 0, tilt: 0, roll: 0, lit: 1, jetty: true };
    bait.pose({ ...real, x: FALSE.x, z: FALSE.z }, night, 0);
    bait.rest(FALSE.x, SEA_Y, FALSE.z, 0);
    const s = 1.5, ya = a, pi = Math.atan2(o.high, flat), lx = real.x, ly = SEA_Y + ISLE.top + towerSize('harbour').lamp;
    realGlow.setMatrix(fly(lx, ly, real.z, ya, pi, 0, s));
    realGlow.setParams(0.6 + 0.25 * night, 0, -2);
    if (o.beast) {
      const q = o.beast, h: Held = { x: AT.x, y: SEA_Y + (q.up ?? 1), z: AT.z, yaw: 0, pitch: 0, roll: 0, jaw: 0.5, drinks: 0, fin: 0.2, tail: 0.2, look: [eye[0], eye[1], eye[2]], lids: 0.8, angry: false, foam: 1, wet: 0, lure: { x: AT.x, y: 17, z: AT.z + 17, yaw: 0.2, tilt: 0.12, roll: 0.1, lit: 1 }, ...q };
      beast.pose(h, night, 0);
    } else beast.hide();
    const m = o.ship ? fly(o.ship[0], SEA_Y, o.ship[1], o.ship[2]) : fly(0, -50, 0, 0);
    for (let i = 0; i < 40; i++) ship.trim(0.1, { lee: -0.35, along: 0.9, strength: 0.6 }, 1);
    ship.pose(m, 0.1);
    for (let i = 0; i < 60; i++) {
      const w = o.iron ?? [0, -500, 0];
      iron.draw({ id: 'b', i: 0, kind: 'battleship', side: 'iron', x: w[0], z: w[1], heading: w[2], way: 0, hurt: 0, gone: [], guns: [], sunk: false, far: 10 } as never, 1 / 30, signals);
    }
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
(window as unknown as { __angler: typeof api }).__angler = api;
