// What is round the listener, and what is heard of it (Look 06, part 5): the town's voices, the birds, the wind in the
// leaves, the sea on sand and on rock, the hearth; and now and then a hen, a cart, a saw where she has just built.
// Owner: Look.
//
// Read off the town as it stands: a few dozen columns round the ear are looked at twice a second (never the whole map),
// and what most of them are says how loud each thing is. Where there is a tree, a house or a shore among them, its
// sound comes from there.

import { CELL_H, columnIndex, inColumnBounds, key, keyX, keyZ, type CellKey } from '@/core/grid';
import type { StructureKind } from '@/core/kinds';
import { MAT, type Terrain } from '@/core/world';
import type { Empire } from '@/empire/lights-api';
import type { Signals, Town } from '@/life/api';
import type { LoopId, SoundId } from './bank';
import type { Desk, Ear } from './desk';
import type { Weather } from './facts';
import type { Asked, At } from './hooks';

/** Round the ear: shares of the land about it, the near counting most (0–1), and one place of each. */
export interface About {
  town: number;
  trees: number;
  sand: number;
  rock: number;
  /** Open ground: grass with nothing on it. */
  green: number;
  house: At | null;
  tree: At | null;
  shore: At | null;
}
export type Ground = Pick<Terrain, 'height' | 'material'>;
export interface Standing {
  structureAt: ReadonlyMap<CellKey, number>;
  structures: ReadonlyMap<number, { kind: StructureKind }>;
}

/** Columns looked at, how far out from close in and from high up, and how far off one counts half. */
const LOOK = { n: 84, near: 16, far: 40, half: 7 } as const;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** Not people's: nobody is heard there. */
const QUIET: ReadonlySet<StructureKind> = new Set(['tree', 'path', 'garden', 'field', 'fence', 'wall', 'arch', 'stairs', 'pillar', 'dock', 'cannon', 'longgun', 'greatgun', 'mortar', 'greatmortar', 'flag', 'monument', 'seafort']);
const STEP = [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]] as const;

/** `turn`: another set of columns each time, so that nothing small is missed for long. */
export function lookAbout(ear: Pick<Ear, 'x' | 'z' | 'far'>, ground: Ground, town: Standing | null, turn = 0): About {
  const out: About = { town: 0, trees: 0, sand: 0, rock: 0, green: 0, house: null, tree: null, shore: null };
  const reach = LOOK.near + (LOOK.far - LOOK.near) * ear.far, half = LOOK.half * (reach / LOOK.near);
  let all = 0;
  const heightAt = (x: number, z: number): number => (inColumnBounds(x, z) ? ground.height[columnIndex(x, z)]! : 0);
  for (let i = 0; i < LOOK.n; i++) {
    const r = reach * Math.sqrt((i + 0.5) / LOOK.n), a = i * GOLDEN + turn;
    const x = Math.floor(ear.x + Math.cos(a) * r), z = Math.floor(ear.z + Math.sin(a) * r);
    const w = 1 / (1 + (r / half) ** 2);
    all += w;
    if (!inColumnBounds(x, z)) continue;
    const h = heightAt(x, z);
    if (h === 0) {
      // Water: is this its edge, and of what?
      for (const [dx, dz] of STEP) {
        const lx = Math.round(x + dx), lz = Math.round(z + dz), l = heightAt(lx, lz);
        if (l === 0) continue;
        const sand = l === 1 && ground.material[columnIndex(lx, lz)] === MAT.sand;
        if (sand) out.sand += w;
        else out.rock += w * (l > 1 ? 1 : 0.5);
        out.shore ??= { x: lx, z: lz, y: 0 };
        break;
      }
    }
    const id = town?.structureAt.get(key(x, h, z)), kind = id === undefined ? undefined : town!.structures.get(id)?.kind;
    if (kind === 'tree') {
      out.trees += w;
      out.tree ??= { x: x + 0.5, z: z + 0.5, y: h * CELL_H + 0.6 };
    } else if (kind && !QUIET.has(kind)) {
      out.town += w;
      out.house ??= { x: x + 0.5, z: z + 0.5, y: h * CELL_H };
    } else if (!kind && h > 0 && ground.material[columnIndex(x, z)] === MAT.grass) out.green += w;
  }
  for (const k of ['town', 'trees', 'sand', 'rock', 'green'] as const) out[k] /= all;
  return out;
}

const up = (share: number, full: number): number => Math.min(1, share / full);

/** How loud each loop of the place is. `high`: how high over it all she looks from, 0–1. `calm`: no raid is on. */
export function bedOf(a: About, w: Pick<Weather, 'wind' | 'rain' | 'rough' | 'storm'>, o: { light: number; cold: number; helm: boolean; high: number; calm: boolean; fire: number }): Partial<Record<LoopId, number>> {
  const near = 1 - 0.65 * o.high, dry = Math.max(0, 1 - 1.4 * w.rain), warm = Math.max(0, 1 - 1.6 * o.cold);
  // (Under a raid the guns have it: only the sea and the fire go on.)
  const hush = o.calm ? 1 : 0;
  const shore = (1 + 0.7 * w.rough) * near;
  return {
    murmur: o.calm ? 0.95 * up(a.town, 0.03) * (0.28 + 0.72 * o.light) * (1 - 0.5 * w.rain) * near : 0,
    birds: hush * 0.8 * up(a.trees + 0.12 * a.green, 0.1) * o.light * dry * (1 - 0.7 * o.cold) * near * (o.helm ? 0.6 : 1),
    crickets: hush * 0.7 * up(a.green + a.trees, 0.3) * (1 - o.light) ** 2 * dry * warm * near,
    leaves: hush * 1.1 * up(a.trees, 0.08) * (0.12 + 0.88 * w.wind) * near,
    // (One shore at a time: the nearer kind.)
    surf: a.sand >= a.rock ? 0.95 * up(a.sand, 0.08) * shore : 0,
    rocks: a.rock > a.sand ? 0.9 * up(a.rock, 0.1) * shore : 0,
    fire: 1.1 * o.fire * near,
  };
}

const LOOPED: readonly LoopId[] = ['murmur', 'birds', 'crickets', 'leaves', 'surf', 'rocks', 'fire'];
/** Below this a loop is let be (its file is not fetched for it). */
const LEAST = 0.03;
/** Where she has just built the hammers go on this long (seconds), at this many places at once. */
const BUILT = { for: 9, at: 2 } as const;
/** An animal is heard this near (columns). */
const HERD = 24;

export interface Around {
  /** The town as it is now. */
  sync(next: Town): void;
  /** Something was set down here: the hammers come. */
  built(cell: CellKey): void;
  /** Often (`dt` since the last): the loops and what is now and then. */
  step(dt: number, d: Desk, e: Empire, w: Weather, signals: Signals, o: { helm: boolean; calm: boolean }): void;
  readonly about: About | null;
}

export function createAround(play: (id: SoundId, at: At | null, o?: Asked) => void, some: () => number): Around {
  let town: Town | null = null, herd: { x: number; z: number; sheep: boolean }[] | null = null;
  let about: About | null = null;
  let lookIn = 0, turn = 0, farmIn = 7, cartIn = 12, workIn = 1.2, dawn: boolean | null = null, dusk: boolean | null = null;
  let sites: { at: At; till: number }[] = [], now = 0;
  const between = (a: number, b: number): number => a + (b - a) * some();
  /** The sheep and hens of the dressing (found once each time the town changes, when first asked for). */
  const animals = (): NonNullable<typeof herd> => {
    if (herd) return herd;
    herd = [];
    for (const a of town?.dressing?.actors ?? []) {
      if (!a.at || !('cell' in a.at) || (a.type !== 'sheep' && a.type !== 'chicken')) continue;
      herd.push({ x: keyX(a.at.cell) + 0.5, z: keyZ(a.at.cell) + 0.5, sheep: a.type === 'sheep' });
    }
    return herd;
  };

  const farm = (d: Desk, a: About, light: number, warm: boolean): void => {
    const near = animals().filter((h) => Math.hypot(h.x - d.ear.x, h.z - d.ear.z) < HERD);
    const r = some();
    if (light > 0.5) {
      const h = near[Math.floor(some() * near.length)];
      if (h && r < 0.75) play(h.sheep ? 'sheep' : 'hen', h);
      else if (a.house && a.town > 0.02) play(r < 0.45 ? 'horse' : 'dog', a.house, { gain: 0.8 });
    } else if (light < 0.2) {
      if (a.tree && r < 0.55) play('owl', a.tree);
      else if (a.shore && a.green > 0.1 && warm && r < 0.8) for (let i = 0; i < 3; i++) play('frog', a.shore, { wait: i * 0.9 + 0.3 * some() });
      else if (a.house) play('dog', a.house, { gain: 0.6 });
    }
  };

  return {
    get about() {
      return about;
    },
    sync(next) {
      if (next.dressing !== town?.dressing && next.dressing) herd = null;
      town = next.dressing ? next : { shape: next.shape, dressing: town?.dressing ?? null };
    },
    built(cell) {
      if (sites.length < BUILT.at) sites.push({ at: { x: keyX(cell) + 0.5, z: keyZ(cell) + 0.5 }, till: now + BUILT.for });
      else sites[0]!.till = Math.max(sites[0]!.till, now + BUILT.for / 2);
    },
    step(dt, d, e, w, signals, o) {
      if (!town) return;
      now += dt;
      const t = signals.time, light = t.light, cold = signals.season?.cold ?? 0;
      lookIn -= dt;
      if (lookIn <= 0) {
        lookIn = 0.5;
        turn += 0.7;
        const fresh = lookAbout(d.ear, town.shape.terrain, town.shape, turn);
        // (Eased: the next look's columns are others, and the voices must not flicker with them.)
        if (about) for (const k of ['town', 'trees', 'sand', 'rock', 'green'] as const) fresh[k] = about[k] + (fresh[k] - about[k]) * 0.4;
        about = fresh;
        const hearth = e.litWater().find((l) => l.id === 'fire');
        const fire = hearth && !o.helm ? 1 / (1 + (Math.hypot(hearth.x - d.ear.x, hearth.z - d.ear.z) / 5) ** 2) * (1 - 0.6 * light) : 0;
        const high = Math.max(d.ear.far, Math.min(1, d.ear.y / 14));
        const want = bedOf(about, w, { light, cold, helm: o.helm, high, calm: o.calm, fire });
        for (const id of LOOPED) {
          const level = want[id] ?? 0;
          d.loop(id, level < LEAST ? 0 : level, 2.4);
        }
      }
      if (!about) return;

      // ── now and then ──
      const close = d.ear.far < 0.8;
      if (!o.helm && close && o.calm) {
        // (The morning's first: the rooster; the evening's: the bell.)
        if (dawn === false && t.isDawn && about.town > 0.01) for (const wait of [1.5, 9]) play('rooster', about.house, { wait, gain: wait > 2 ? 0.6 : 1 });
        if (dusk === false && t.isDusk && about.town > 0.02) for (const wait of [1, 3.6, 6.2]) play('bell', about.house, { wait, gain: 0.7, rate: 0.8 });
        farmIn -= dt;
        if (farmIn <= 0) {
          farmIn = between(8, 22);
          if (w.rain < 0.5) farm(d, about, light, cold < 0.4);
        }
        cartIn -= dt;
        if (cartIn <= 0) {
          cartIn = between(22, 50);
          if (light > 0.4 && about.house && about.town > 0.03) play('cart', about.house);
        }
      }
      dawn = t.isDawn;
      dusk = t.isDusk;
      // Where she has just built: a few strokes, a saw.
      sites = sites.filter((s) => s.till > now);
      workIn -= dt;
      if (workIn <= 0) {
        workIn = between(1.6, 3.4);
        const s = sites[Math.floor(some() * sites.length)];
        if (s && close) {
          if (some() < 0.25) play('saw', s.at, { gain: 0.8 });
          else for (let i = 0, n = 2 + Math.floor(some() * 3); i < n; i++) play('hammer', s.at, { wait: i * 0.4 + 0.05 * some(), gain: 0.6 + 0.25 * some() });
        }
      }
    },
  };
}
