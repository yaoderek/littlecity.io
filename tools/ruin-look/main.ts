// The ruins' bench (Home 35): a ruin and the same mended on a lawn, among the Free game's own best buildings, by the
// game's own renderer. Driven by ../ruin-look.mjs.
import { translation } from '@/core/mat4';
import { CELL_H } from '@/core/grid';
import type { InstanceHandle, LifeRuntime } from '@/life/api';
import { createLife } from '@/life/runtime';
import { applyCalendar } from '@/life/season';
import { createSignals, type TownSignals } from '@/life/signals';
import { RUIN_ART, type RuinKind } from '@/parts/lights/ruins';
import { createTownView } from '@/render/index';
import type { TownView } from '@/render/api';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { buildScenario, scenario, scenarioResolveOptions } from '@/scenario';

const scn = scenario({
  name: 'ruin-look',
  about: 'The ruins beside the game’s own buildings.',
  seed: 5,
  terrain: (t) => void t.flat(1),
  build(b) {
    // A lighthouse, a tower, a marble temple, a tall house, a windmill, trees.
    b.stack('lighthouse', 7, 9, { floors: 5 });
    b.tower(24, 8, { floors: 4 });
    b.stack('marble', 25, 20, { w: 3, d: 3, floors: 2 });
    b.house(6, 20, { w: 2, d: 2, floors: 3, color: 1 });
    b.house(8, 21, { w: 1, d: 1, floors: 2, color: 0 });
    b.stack('windmill', 27, 13, { floors: 2 });
    for (const [x, z] of [[12, 6], [13, 7], [20, 6], [4, 14], [5, 15], [28, 26], [13, 26], [11, 25], [21, 26]] as const) b.put('tree', x, z);
  },
});

const canvas = document.getElementById('town') as HTMLCanvasElement;
let view: TownView, life: LifeRuntime, signals: TownSignals;
const held: InstanceHandle[] = [];
const frame = (): Promise<number> => new Promise((r) => requestAnimationFrame(r));

const api = {
  open(): void {
    view = createTownView(canvas, { preserveDrawingBuffer: true, pixelRatio: window.devicePixelRatio });
    view.resize(window.innerWidth, window.innerHeight);
    signals = createSignals(5);
    life = createLife(view.stage, signals);
    const built = buildScenario(scn), opts = scenarioResolveOptions(scn);
    const shape = resolveShape(built.world, built.terrain, opts), dressing = resolveDressing(shape, opts);
    view.setTown(shape, dressing);
    life.sync({ shape, dressing });
  },
  /** The kind as it is found at (13, 15) and mended at (19, 15). */
  put(kind: RuinKind): number[] {
    for (const h of held.splice(0)) h.release();
    const art = RUIN_ART[kind], y = CELL_H;
    const ruin = art.ruin(), whole = art.whole();
    held.push(view.stage.spawnMesh(ruin, translation(12.5, y, 15.5)), view.stage.spawnMesh(whole, translation(19.5, y, 15.5)));
    if (art.mover) held.push(view.stage.spawnMesh(art.mover.mesh(), translation(19.5 + art.mover.at[0], y + art.mover.at[1], 15.5 + art.mover.at[2])));
    for (const h of held) h.setParams(1);
    return [ruin.position.length / 9, whole.position.length / 9];
  },
  async show(cam: { yaw: number; pitch: number; zoom: number; x: number; z: number; y?: number }, time: 'day' | 'dusk' | 'night'): Promise<void> {
    view.setCamera({ yaw: cam.yaw, pitch: cam.pitch, zoom: cam.zoom, target: [cam.x, cam.y ?? 2, cam.z] } as never);
    signals.hold(time);
    applyCalendar(signals, 'summer', 'clear', true);
    for (let i = 0; i < 60; i++) life.update(signals.advance(1 / 30));
    view.render(signals);
    while (view.started?.() === false) {
      await new Promise((r) => setTimeout(r, 30));
      view.render(signals);
    }
    await frame();
    view.render(signals);
    await frame();
  },
};
(window as unknown as { __ruin: typeof api }).__ruin = api;
