// (Sea 25) The helm's invisible stops, measured. Owner: Sea. A tool, never loaded by the game.
//
// Derek, 2026-12-16: "Fix the boat hitboxes. It's genuinely so annoying when it gets stuck on some nonexistent thing."
// This sails her as the game sails her (the real voyage, src/empire/voyage/voyage.ts, over a real world: a prepared
// scene's or a seed's) from many points of open water round home and out into the first region, W held, straight on
// or turning, and logs every stop: where she came to rest with W held, what held her (land, a block built in the
// water, a wreck's keep-off, the world's edge, the lamp's end) and how much water lies between her hull as drawn and
// the nearest thing that is drawn. A stop with more than NOTHING columns of open water round her drawn hull is a stop
// against nothing.
//
//   sailStops(place, opts)   the runs and their stops (./stops.test.ts holds the count against nothing at 0)
//   tools: `node tools/sea-stops.mjs` prints the log (no browser)

import { FIRE_REACH, maskOf } from '@/empire/light';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import type { ShipKind } from '@/empire/lights-api';
import { drawnHullOf, hullGap, hullOf, type HullBox } from '@/empire/voyage/sailing';
import { builtOnWater, nearestClear } from '@/empire/voyage/solid';
import { createVoyage, EDGE, type VoyageRules } from '@/empire/voyage/voyage';
import type { CellKey } from '@/core/grid';
import type { Block } from '@/core/world';
import type { WorldPlan } from '@/world/big/empire-world';
import { wreckBox } from '@/empire/voyage/wreck';

/** Open water round her drawn hull (columns) past which a stop is a stop against nothing. */
export const NOTHING = 0.6;

export interface Place {
  name: string;
  seed: number;
  plan: WorldPlan;
  height: Uint8Array;
  material: Uint8Array;
  blocks: ReadonlyMap<CellKey, Block>;
}

/** (Sea 33) `chart`: the chart's soft line (the voyage's `edge`), where she is held and told; `edge`: the world's unseen last columns (never). */
export type Held = 'land' | 'built' | 'wreck' | 'edge' | 'chart' | 'lamp' | 'hull' | 'none';

export interface Stop {
  run: string;
  kind: CraftKind;
  x: number;
  z: number;
  heading: number;
  /** What held her: the solid thing nearest her hull's rectangle. */
  held: Held;
  /** The column of it, if a column. */
  at: string;
  /** Open water between her drawn hull and the nearest thing drawn (columns). */
  gap: number;
  nothing: boolean;
  /** (Platform 37) No helm brought her off it (`free` asked): W and the helm hard over either way, S, or S and then those. */
  stuck?: boolean;
}

export interface Sailed {
  runs: number;
  stops: Stop[];
  /** Stops against nothing, by what held her. */
  nothing: Partial<Record<Held, number>>;
}

const CALM = { dirX: 1, dirZ: 0, strength: 0.5 };

/**
 * Sails her from every `every`-th column of open water within `reach` of her berth, toward `headings` bearings, for
 * `seconds` each, straight on (W held) and, if `turning`, with the helm a half over too.
 */
export function sailStops(place: Place, opts: { kinds?: readonly CraftKind[]; reach?: number; every?: number; headings?: number; seconds?: number; turning?: boolean; at?: { x: number; z: number }; free?: boolean } = {}): Sailed {
  const { plan, height, material } = place;
  const size = plan.size;
  const kinds = opts.kinds ?? ['first', 'cog'];
  const reach = opts.reach ?? 60;
  const every = opts.every ?? 5;
  const headings = opts.headings ?? 8;
  const seconds = opts.seconds ?? 8;
  const fire = plan.landing.fire;
  const field = maskOf(size, [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: FIRE_REACH }], new Uint8Array(size * size));
  const ships: { id: number; kind: ShipKind }[] = kinds.filter((k): k is ShipKind => k !== 'first' && k !== 'dinghy').map((kind, i) => ({ id: i + 1, kind }));
  const rules: VoyageRules = {
    chapter: 3,
    gold: 0,
    boat: { repaired: true, cost: 20 },
    found: () => false,
    relight: () => null,
    finds: () => ({ seen: [], relit: [] }),
    ships: () => ships.map((s) => ({ ...s, state: 'idle' })),
  };
  const atSea = builtOnWater(place.blocks.keys(), height, size, place.blocks);
  const built = new Set(atSea);
  const v = createVoyage({ plan, height, material, atSea, field, rules, saved: null });
  const home = opts.at ?? { x: v.berth.x, z: v.berth.z };
  const solid = v.solid;
  // What is drawn: land and what is built (whole columns), and each wreck's hull as the finds draw it.
  const wrecks = plan.finds.filter((f) => f.kind === 'wreck').map((f) => wreckBox(height, size, f, place.seed));
  const cellBox = (cx: number, cz: number): HullBox => ({ x: cx + 0.5, z: cz + 0.5, heading: 0, long: 1, beam: 1 });
  const drawnGap = (her: HullBox): number => {
    let g = Infinity;
    const r = Math.ceil(Math.hypot(her.long, her.beam) / 2 + 3);
    for (let dz = -r; dz <= r; dz++)
      for (let dx = -r; dx <= r; dx++) {
        const cx = Math.floor(her.x) + dx, cz = Math.floor(her.z) + dz;
        if (cx < 0 || cz < 0 || cx >= size || cz >= size) continue;
        const c = cx + cz * size;
        if (height[c]! > 0 || built.has(c)) g = Math.min(g, hullGap(her, cellBox(cx, cz)));
      }
    for (const w of wrecks) if (Math.abs(w.x - her.x) < 12 && Math.abs(w.z - her.z) < 12) g = Math.min(g, hullGap(her, w));
    return g;
  };
  const heldBy = (her: HullBox): { held: Held; at: string } => {
    let best: { held: Held; at: string; g: number } = { held: 'none', at: '', g: Infinity };
    const r = Math.ceil(Math.hypot(her.long, her.beam) / 2 + 2);
    for (let dz = -r; dz <= r; dz++)
      for (let dx = -r; dx <= r; dx++) {
        const cx = Math.floor(her.x) + dx, cz = Math.floor(her.z) + dz;
        if (!solid(cx + 0.5, cz + 0.5)) continue;
        const g = hullGap(her, cellBox(cx, cz));
        if (g >= best.g) continue;
        const c = cx + cz * size;
        const edge = cx < EDGE || cz < EDGE || cx >= size - EDGE || cz >= size - EDGE;
        const held: Held = edge ? 'edge' : height[c]! > 0 ? 'land' : built.has(c) ? 'built' : 'wreck';
        best = { held, at: `${cx},${cz}`, g };
      }
    return best;
  };
  const out: Sailed = { runs: 0, stops: [], nothing: {} };
  for (const kind of kinds) {
    v.takeHelm(false);
    const ship = ships.find((s) => s.kind === kind);
    if (!v.takeHelm(kind === 'first' ? true : ship!.id)) throw new Error(`no helm for the ${kind}`);
    const [long, beam] = hullOf(kind);
    const [dl, db] = drawnHullOf(kind);
    for (let z = Math.floor(home.z - reach); z <= home.z + reach; z += every)
      for (let x = Math.floor(home.x - reach); x <= home.x + reach; x += every) {
        if (Math.hypot(x - home.x, z - home.z) > reach || x < EDGE + 2 || z < EDGE + 2 || x >= size - EDGE - 2 || z >= size - EDGE - 2) continue;
        for (let h = 0; h < headings; h++)
          for (const steer of opts.turning ? [0, 0.5] : [0]) {
            const heading = (h * 360) / headings;
            const at = nearestClear(solid, { x: x + 0.5, z: z + 0.5, heading, long, beam }, 0);
            if (!at) continue;
            const boat = v.boat;
            Object.assign(boat, { x: at.x, z: at.z, heading, speed: 0, throttle: 0, run: 0 });
            v.throttle = 1;
            v.steer = steer;
            out.runs++;
            const run = `${kind} from ${x},${z} at ${heading}°${steer ? ' turning' : ''}`;
            let still = 0;
            let last = { x: boat.x, z: boat.z };
            for (let s = 0; s < seconds; s += 0.1) {
              v.step(0.1, CALM);
              const made = Math.hypot(boat.x - last.x, boat.z - last.z);
              last = { x: boat.x, z: boat.z };
              // (Stopped, or crawling at under a fifth of her way once she has had two seconds to gather it.)
              still = made < 0.02 || (s > 2 && made < 0.1 * CRAFT[kind].top * 0.2) ? still + 0.1 : 0;
              if (still < 0.5) continue;
              const her: HullBox = { x: boat.x, z: boat.z, heading: boat.heading, long, beam };
              const drawn: HullBox = { ...her, long: dl, beam: db };
              // (Sea 33: the chart's edge holds her at its soft line, `edge`; a rough patch's taking, with wrecks off.)
              const lamp = v.taking >= 0.99 || v.edge >= 0.99;
              const by = lamp ? { held: v.edge >= 0.99 ? ('chart' as const) : ('lamp' as const), at: '' } : heldBy(her);
              const gap = drawnGap(drawn);
              const nothing = !lamp && gap > NOTHING;
              out.stops.push({ run, kind, x: boat.x, z: boat.z, heading: boat.heading, held: by.held, at: by.at, gap, nothing });
              if (opts.free && !lamp) {
                const held = { x: boat.x, z: boat.z, heading: boat.heading }, off = (): number => Math.hypot(boat.x - held.x, boat.z - held.z);
                const tries = [[1, 1], [1, -1], [-1, 0], [-1, 1], [-1, -1], [1, 1, 3], [1, -1, 3], [1, 1, 5], [1, -1, 5]].some(([throttle, helm, astern = 0]) => {
                  Object.assign(boat, { ...held, speed: 0, throttle: 0, run: 0 });
                  for (let q = 0; q < 14; q += 0.1) {
                    // (`astern`: so many seconds of S first, as anyone does.)
                    v.throttle = q < astern ? -1 : throttle!;
                    v.steer = q < astern ? 0 : helm!;
                    v.step(0.1, CALM);
                    if (off() > 4) return true;
                  }
                  return false;
                });
                if (!tries) out.stops[out.stops.length - 1]!.stuck = true;
              }
              if (nothing) out.nothing[by.held] = (out.nothing[by.held] ?? 0) + 1;
              break;
            }
          }
      }
  }
  v.takeHelm(false);
  return out;
}

