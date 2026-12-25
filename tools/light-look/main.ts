// The great lighthouses' bench (Lighthouses 11): a wonder on its own map with a drawn tower on it, by the game's own renderer,
// from an eye at sea or from above. Driven by ../light-look.mjs.
import { CELL_H, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { translation } from '@/core/mat4';
import type { InstanceHandle, LifeRuntime } from '@/life/api';
import { makeGreatLighthouse } from '@/life/lights/wonders/great-lighthouse';
import { makeIronCity } from '@/life/lights/wonders/iron-city';
import { makeWorldTree } from '@/life/lights/wonders/world-tree';
import { createLife } from '@/life/runtime';
import { applyCalendar } from '@/life/season';
import { createSignals, type TownSignals } from '@/life/signals';
import * as sketched from '@/parts/lights/great/sketches';
import { chainMesh, type ChainLook } from '@/parts/lights/great/chain';
import { pharosMesh } from '@/parts/lights/great/pharos';
const chain = (look: ChainLook) => (lit: boolean) => chainMesh(look, lit ? 'lit' : 'dead');
const sketches = { ...sketched, first: chain('stripes'), fallen: chain('stone'), rock: chain('rock'), final: (lit: boolean) => pharosMesh(lit ? 'lit' : 'dead') };
import { createTownView } from '@/render/index';
import type { TownView } from '@/render/api';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { emptyWorld } from '@/world/world';

const canvas = document.getElementById('town') as HTMLCanvasElement;
let view: TownView, life: LifeRuntime, signals: TownSignals, held: InstanceHandle[] = [], across = 80;
const frame = (): Promise<number> => new Promise((r) => requestAnimationFrame(r));
const MAKE = { great: makeGreatLighthouse, iron: makeIronCity, tree: makeWorldTree };

const api = {
  /** Opens a wonder's own map; `bare`: without what stands on the Great Lighthouse's plateau. */
  open(of: keyof typeof MAKE, bare: boolean): void {
    const w = MAKE[of]();
    across = w.across;
    setMapSize(across);
    const world = emptyWorld(5, 2), c = (across - 1) / 2;
    world.blocks = new Map(w.blocks.filter(([k]) => !bare || !(Math.hypot(keyX(k) - c, keyZ(k) - c) < 9.9 && keyY(k) >= 16)));
    world.floors = new Map(w.floors);
    world.edges = new Map(w.edges);
    const terrain = { seed: 5, height: w.height, material: w.material };
    view = createTownView(canvas, { preserveDrawingBuffer: true, pixelRatio: window.devicePixelRatio });
    view.resize(window.innerWidth, window.innerHeight);
    signals = createSignals(5);
    life = createLife(view.stage, signals);
    const shape = resolveShape(world, terrain, {}), dressing = resolveDressing(shape, {});
    view.setTown(shape, dressing);
    life.sync({ shape, dressing });
  },
  put(name: string, lit: boolean): number {
    for (const h of held.splice(0)) h.release();
    const m = (sketches as unknown as Record<string, (lit: boolean) => { position: Float32Array }>)[name]!(lit);
    const h = view.stage.spawnMesh(m as never, translation(across / 2, 16 * CELL_H, across / 2));
    h.setParams(1);
    held = [h];
    return m.position.length / 9;
  },
  /** From `far` columns off its middle at yaw (degrees), the eye `high`, looking at height `at`. */
  async show(o: { far: number; yaw: number; high: number; at: number; fov: number }, time: 'day' | 'dusk' | 'night'): Promise<void> {
    const a = (o.yaw * Math.PI) / 180, c = across / 2;
    view.setEyeCamera({ eye: [c + Math.sin(a) * o.far, o.high, c + Math.cos(a) * o.far], yaw: o.yaw, pitch: (Math.atan2(o.at - o.high, o.far) * 180) / Math.PI, fov: o.fov });
    signals.hold(time);
    applyCalendar(signals, 'summer', 'clear', true);
    for (let i = 0; i < 40; i++) life.update(signals.advance(1 / 30));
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
(window as unknown as { __light: typeof api }).__light = api;
