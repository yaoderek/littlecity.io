// The big world's test page (World 02, "a world that big draws fast"): a big map with eight showcase
// wonders stamped in as stand-ins for the hand-made ones, drawn by the town view as the Empire draws it,
// so the numbers that matter can be read: load time, frame time, draw calls, the geometry held on the
// graphics card, at her helm and from above, and over a long sail across the whole world.
// Driven by ./stream.mjs (through tools/turn.sh gpu). Nothing here is part of the game.

import { MAP_DEFAULT, setMapSize, SIZE_X } from '@/core/grid';
import type { Terrain, World } from '@/core/world';
import { createLife } from '@/life/runtime';
import { createSignals, type TownSignals } from '@/life/signals';
import { applyCalendar } from '@/life/season';
import type { LifeRuntime } from '@/life/api';
import { createTownView } from '@/render/index';
import { standInMask } from '@/render/mist';
import type { EyePose, TownView } from '@/render/api';
import { createDistrictResolver } from '@/resolve/districts';
import { generateOneWorld, withMapSize, type OneWorld } from '@/townmaker/oneworld';
import type { Recipe } from '../../../server/showcase-kit';
import { FANTASY } from '../../../server/showcase-fantasy';
import { WATER } from '../../../server/showcase-water';
import { WONDERS } from '../../../server/showcase-wonders';
import { STONE } from '../../../server/showcase-stone';
import { CHINA } from '../../../server/showcase-china';

/** The eight stand-in wonders: the showcase's biggest builds. */
export const STAND_INS = ['world-tree', 'babel', 'upside-down', 'sky-village', 'angkor', 'star-fort', 'great-wall', 'hanging-temple'] as const;

const canvas = document.getElementById('town') as HTMLCanvasElement;
let view: TownView | null = null;
let life: LifeRuntime | null = null;
let signals: TownSignals | null = null;
let ow: OneWorld | null = null;

const frame = (): Promise<number> => new Promise((r) => requestAnimationFrame(r));
const heap = (): number => ((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0) / 1048576;

function stamps(): { world: World; terrain: Terrain; id: string; blocks: number }[] {
  const all = new Map<string, Recipe>([...FANTASY, ...WATER, ...WONDERS, ...STONE, ...CHINA].map((r) => [r.id, r]));
  return withMapSize(MAP_DEFAULT, () =>
    STAND_INS.map((id) => {
      const { b } = all.get(id)!.make();
      return { world: b.world, terrain: b.terrain, id, blocks: b.world.blocks.size };
    }),
  );
}

/** CPU milliseconds of the last step: life, and the view (of which building what streams in). */
let lastStep = { life: 0, view: 0, spread: 0 };
function step(dt: number): void {
  const t0 = performance.now();
  life!.update(signals!.advance(dt));
  const t1 = performance.now();
  view!.render(signals!);
  lastStep = { life: t1 - t0, view: performance.now() - t1, spread: view!.spreadMs?.() ?? 0 };
}

/** Frame gaps (ms) over `seconds`, the view's numbers at the end, and the heap before and after. */
async function measure(
  seconds: number,
  move?: (t: number) => void,
): Promise<{ gaps: number[]; slow: { gap: number; life: number; view: number; spread: number }[]; stats: ReturnType<TownView['stats']>; heap: [number, number] }> {
  const gaps: number[] = [];
  const slow: { gap: number; life: number; view: number; spread: number }[] = [];
  const h0 = heap();
  let last = await frame();
  const t0 = last;
  while (last - t0 < seconds * 1000) {
    move?.((last - t0) / 1000);
    step(1 / 60);
    const now = await frame();
    gaps.push(now - last);
    if (now - last > 50) slow.push({ gap: now - last, ...lastStep });
    last = now;
  }
  return { gaps, slow, stats: view!.stats(), heap: [h0, heap()] };
}

const api = {
  /** Builds the world and draws its first frame. Times: the stand-ins (test set-up only), then what a player waits for. */
  async load(size = 256, opts: { mist?: boolean; whole?: boolean } = {}) {
    (globalThis as { __lcWhole?: boolean }).__lcWhole = opts.whole === true;
    const t0 = performance.now();
    const st = stamps();
    const t1 = performance.now();
    setMapSize(size);
    ow = generateOneWorld(7, size, 0, st);
    const t2 = performance.now();
    const resolver = createDistrictResolver(ow.terrain);
    const shape = resolver.update(ow.world);
    const dressing = resolver.poll()!.dressing;
    const t3 = performance.now();
    view = createTownView(canvas, { preserveDrawingBuffer: true, pixelRatio: 1 });
    view.resize(window.innerWidth, window.innerHeight);
    signals = createSignals(7);
    signals.hold('day');
    applyCalendar(signals, 'summer', 'clear', true);
    life = createLife(view.stage, signals);
    view.setTown(shape, dressing);
    life.sync({ shape, dressing });
    const home = ow.lands[0]!;
    if (opts.mist) view.setMist?.(standInMask(size, home.x0 + 24, home.z0 + 24, 30));
    const t4 = performance.now();
    step(1 / 60);
    while (view.started?.() === false) {
      await new Promise((r) => setTimeout(r, 20));
      step(1 / 60);
    }
    await frame();
    const t5 = performance.now();
    return {
      size: SIZE_X,
      wonders: st.map((s) => ({ id: s.id, blocks: s.blocks })),
      lands: ow.lands.map((l) => ({ id: l.id, x0: l.x0, z0: l.z0, side: l.side, town: l.town })),
      blocks: ow.world.blocks.size,
      structures: shape.structures.size,
      big: [...shape.structures.values()].filter((s) => s.cells.length >= 150).map((s) => s.cells.length),
      props: dressing.props.length,
      ms: { standIns: t1 - t0, world: t2 - t1, resolve: t3 - t2, view: t4 - t3, firstFrame: t5 - t4, load: t5 - t1 },
      heap: heap(),
    };
  },

  /** Her helm: the chase eye 9 back and 5 up, looking along `yaw` from (x, z). */
  helm(x: number, z: number, yaw: number) {
    const y = (yaw * Math.PI) / 180;
    const eye: EyePose = { eye: [x + Math.sin(y) * 9, 5, z + Math.cos(y) * 9], yaw, pitch: -8, fov: 56 };
    view!.setEyeCamera(eye);
  },
  /** From above: the builder's camera over (x, z), zoomed out. */
  above(x: number, z: number, zoom = 0.25) {
    view!.setEyeCamera(null);
    view!.setCamera({ yaw: 30, pitch: 40, zoom, target: [x, 0, z] });
  },
  /** Holds still for `seconds` and measures. */
  measure: (seconds: number) => measure(seconds),
  /**
   * Sails from (x0, z0) to (x1, z1) at `speed` columns a second, the eye at her helm, and measures; the heap and the
   * geometry held are sampled every `every` seconds.
   */
  async sail(x0: number, z0: number, x1: number, z1: number, speed: number, every = 10) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const yaw = (Math.atan2(-(x1 - x0), -(z1 - z0)) * 180) / Math.PI;
    const samples: { t: number; heap: number; gpu: unknown }[] = [];
    // Put her at the start and let the world settle there first (that is a jump, not sailing).
    api.helm(x0, z0, yaw);
    for (let i = 0; i < 30; i++) {
      step(1 / 60);
      await frame();
    }
    let next = 0;
    const r = await measure(len / speed, (t) => {
      const f = Math.min(1, (t * speed) / len);
      api.helm(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, yaw);
      if (t >= next) {
        samples.push({ t, heap: heap(), gpu: (view!.stats() as { gpu?: unknown }).gpu ?? null });
        next += every;
      }
    });
    return { ...r, samples };
  },
  stats: () => view!.stats(),
  lands: () => ow!.lands.map((l) => ({ id: l.id, x0: l.x0, z0: l.z0, side: l.side })),
};

declare global {
  interface Window {
    __stream?: typeof api;
  }
}
window.__stream = api;
