// Chapter 3 at sea, put together for the shell (CONTRACTS Stage 2). Owner: Voyage.
//
// The shell (src/app/main.ts, marked) calls `startSea` once the empire, its jobs and the interface are up,
// `frame(dt)` once a frame and `dispose()` with the empire. It:
//
//   - makes the boat (src/empire/voyage/voyage.ts) over the empire's rules and the light field, where she
//     was saved (`state.voyage`), and keeps her saved as she moves;
//   - gives the town's life what to draw (./show.ts, ./boat.system.ts);
//   - registers the helm (src/empire/jobs/helm.ts) with the jobs' frame;
//   - shows the bubbles (paper bubbles in ink, like the hand buttons): "Repair the boat" with its price
//     over the wreck in chapter 3; a ship's wheel over the mended boat (take the helm); "Relight" with its
//     price over her when she lies off a dead beacon. None at map zoom, while a job runs or flying;
//   - at the helm, offers the one act in reach (./acts: one ring on the water round the nearest thing in reach of
//     her, one word above it; E, Enter or a click does it, a click on another thing in reach moves the ring), and
//     writes the name of each find over it as it is first seen (out of the helm the Finds owner rings the bell
//     and writes "Found!" over it, from the rules' same `found` event);
//   - keeps the boat's lamp on the light field where she lies (`setBoat`: what she is beside shows in
//     colour; the shell leaves it out of what may be built);
//   - gives the finds' card where she lies (`boat()`) and "Sail there" (`sail(find)`: the helm, her course
//     set toward it; she steers herself until the player steers);
//   - (Sea, order 03) tells the mist's shaders of the sea (render/cloud.ts `setSeaLook`: where the water is lit,
//     how heavy the sea is) and of her lamp (render/mist.ts `setLampReach`), and at the helm draws what stands
//     above the mist (./horizon.ts): dead and lit towers within far sight (90 columns; 180 while Space is held
//     with the glass aboard), home's glow, and the answering light when a beacon is relit, which also marks the
//     next lighthouse on the map (the rules' `found`).

import { CELL_H, key, keyX, keyY, keyZ, SEA_Y } from '@/core/grid';
import type { World } from '@/core/world';
import type { Empire } from '@/empire/lights-api';
import type { EmpireJobs } from '@/empire/jobs';
import { KIT, KIT_PIECES, type KitPiece } from '@/empire/lights/sea/tuning';
import { aimHoldStep, aimHoldTurn, aimOnFoe, HELM_VIEW, helmJob, type HelmJob } from '@/empire/jobs/helm';
import { GLIDE_IN } from '@/empire/jobs/glide';
import type { Job } from '@/empire/jobs/types';
import type { BoatStep } from '@/empire/lights/sea/steps';
import { createVoyage, solidOf, type Voyage } from '@/empire/voyage/voyage';
import { builtOnWater } from '@/empire/voyage/solid';
import { deepestIn, directionOf, headingOf, HULL_GAP, hullFits, hullOf as craftHull, type Afloat, type Boat, type HullBox, type SeaWind } from '@/empire/voyage/sailing';
import { FOE_HULL } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import { t } from '@/i18n';
import type { TownView } from '@/render/api';
import { setSeaLook, SEA_LIGHTS } from '@/render/cloud';
import { setLampReach } from '@/render/mist';
import { flatStart } from '@/render/sea/plan';
import type { WorldPlan } from '@/world/big/empire-world';
import { distanceToLand, FIND_REACH, seaPath, type Find } from '@/world/big/finds';
import { drawnBoat, hullOf, repairing, rowerOut, seaMarks, torchAt } from './boat.system';
import { findsOf } from '../finds/finds';
import { findTop, tapBubble } from '../finds/finds.system';
import { GREAT, GREAT_TALL, lighthouseName, relightTakes, relightWord } from '../lighthouses/chain';
import { carryWord } from '../lighthouses/carry';
import { CARRIED, pierLoads, pierSpot, type PierLoad } from '../lighthouses/price';
import priceLines from '../lighthouses/price.lines';
import chainHoldLines from '../lighthouses/chain.lines';
import { chainLoading } from '@/empire/lights/lighthouses/rules';
import { addTapTargets, hitSphere, tapAt as townTap, type Ray } from '../taps';
import type { EyePose } from '@/render/api';
import { allActs, offered, ringed, type ActWorld, type Offer } from './acts';
import type { ActTarget } from './acts/act';
import { priceOf } from './acts/relight.act';
import { CURSOR, cursorTurn, eyeRay, eyeToScreen as projectEye, turnEye } from './eye';
import gun, { type Gun } from './acts/gun.rules';
import gunLines from './acts/gun.lines';
import { cornersOf, createFightView, edgeOf, FIGHT, hides, secondOf, type Held, type Second } from './fight-view';
import { createHorizon, type Horizon, type Standing } from './horizon';
import duel, { boxOfFoe, type Duel } from '@/life/lights/fighting/duel/duel.rules';
import { fleetOf } from '../ships/fleet.system';
import { townsLife } from '../towns/towns.system';
import deck from './met/deck/deck.rules';
import firstBoat from './firstboat.lines';
import kitLines from './kit.lines';
import { groundUnder, landingFor, underMist } from './landfall';
import landfallLines from './landfall.lines';
import { HOP, SAID, useSea, type KitCrate, type SeaLine, type SeaShow, type WreckPose } from './show';
import { setAtHelm } from '../at-helm/at-helm';
import { setBringingIn } from './brought-in';
import { mountTurnback } from './turnback';
import './sea.css';
import { flagOn } from '../flag.system';
import { outline, standAll, type Box, type Pt, type Spot } from './tag-spots';

/** Below this zoom (or once the flat map takes over) the view is a map: no bubbles. */
const MAP_ZOOM = 0.5;

export interface SeaHost {
  view: TownView;
  parent: HTMLElement;
  plan: WorldPlan;
  height: Uint8Array;
  material: Uint8Array;
  /** The record's state: the boat is kept in `state.voyage`. */
  state: Record<string, unknown>;
  empire: Empire;
  /** The light field (the Light owner's LightField). */
  field: { look(x: number, z: number, radius?: number): boolean; seen(x: number, z: number): boolean; readonly version: number };
  jobs: EmpireJobs;
  /** Where the wreck lies on the beach (the town's beach.ts), or null. */
  wreck: WreckPose | null;
  world(): World;
  wind(x: number, z: number): SeaWind;
  /** The boat's lamp on the light field (null: none, while she is wrecked). */
  setBoat(at: { x: number; z: number } | null): void;
  /** The boat moved: save the empire soon. */
  keep(): void;
  /** One short line to the player (the interface's toast). */
  tell(line: string): void;
  /** The interface is put away (a glide, a job). */
  hidden(): boolean;
}

export interface Sea {
  readonly voyage: Voyage;
  readonly helm: HelmJob;
  frame(dt: number): void;
  /** Takes the helm (as the wheel bubble does). */
  takeHelm(): boolean;
  /** Where she lies (world columns), or null while she is wrecked: the finds' card. */
  boat(): { x: number; z: number } | null;
  /** "Sail there": the helm, her course set toward the find. */
  sail(find: Find): boolean;
  /** For tests and pictures: what stands above the mist as last drawn, far sight now, the sea's marks. */
  /** For pictures only: the answering light played from home's fire to the nearest dead beacon. */
  rehearse(): void;
  debug(): {
    standing: ReturnType<Horizon['drawn']>;
    sight: number;
    answering: ReturnType<Horizon['answering']>;
    marks: ReturnType<typeof seaMarks>;
    /** At the helm: the act that wears the ring (its word as written), and everything in reach. */
    act: { id: string; name: string; word: string; can: boolean } | null;
    reach: string[];
    /** (Order 10) The view in a fight: what it holds, whether it is still easing, and her and each held foe as boxes on the screen. */
    /** (Fighting 10b) The cursor's look: degrees the view is turned round her (+: to her left), its speed now (−1 … 1), the cursor. (10c) hold: 1, the circle on a foe stills the turn. */
    look: { yaw: number; rate: number; hold: number; cursor: { x: number; y: number; over: boolean } | null };
    /** (Fighting 10b) The circle as drawn: where, its radius, the weapon, seconds to load, how far drawn round (1: loaded), held at the reach. */
    aim: { x: number; z: number; r: number; gun: string; loaded: number; part: number; atReach: boolean } | null;
    /** (Fighting 10b, for pictures) The foes afloat: where each lies and its heading. */
    foes: { id: string; x: number; z: number; heading?: number | null }[];
    /** (Fighting 10b, for the fight's tally) The falls of the last seconds, hers and the foes', the foes' rings, and her hull. */
    falls: { hers: { at: number; hit: boolean }[]; theirs: { at: number; hit: boolean }[]; rings: { foe: string; x: number; z: number; r: number; in: number; closing: boolean }[]; hull: { hits: number; of: number; crippled: boolean } | null };
    fight: { held: string; easing: boolean; mark: string | null; firing: string[]; her: [number, number, number, number] | null; foes: { id: string; box: [number, number, number, number] | null }[] };
    /** Where the world's finds lie (for pictures: she is put beside one). */
    finds: { id: string; kind: string; x: number; z: number }[];
  };
  dispose(): void;
}

/** The keys line (order 10): said once a session, till she has been this many seconds under way (faster than `way` columns a second). */
const KEYS = { seconds: 10, way: 0.3 } as const;
/** What this session has seen of the keys line (the page's own: a new sea in the same page does not say it again). */
const keysSaid = { seen: false, under: 0, done: false };
/** (Tests) A new session. */
export function resetKeysLine(): void {
  Object.assign(keysSaid, { seen: false, under: 0, done: false });
}
/** A show's line is kept this far under the screen's top (clear of the bar and "Leave") and above its bottom (the bottom line), CSS pixels. */
const SAY = { top: 64, bottom: 64 } as const;
/** The ring round a hull (order 10): water clear of its ends, how much of the act's own size is added, its points, and how high a hull hides the water behind it. */
const RING = { clear: 0.12, aim: 0.7, points: 64, hull: 0.75 } as const;

const WHEEL_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="1.6"/>' +
  '<path d="M12 2.5v7.9M12 13.6v7.9M2.5 12h7.9M13.6 12h7.9M5.3 5.3l5.6 5.6M13.1 13.1l5.6 5.6M18.7 5.3l-5.6 5.6M10.9 13.1l-5.6 5.6"/></svg>';
// (Sea 16) A small pier, drawn as the hammer is: its deck out over two piles, the water under it.
const PIER_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h15"/><path d="M3 13h15"/><path d="M7 13v6"/><path d="M14 13v6"/><path d="M3 20c2-1.4 4-1.4 6 0s4 1.4 6 0 4-1.4 6 0"/></svg>';
const HAMMER_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l8.5-8.5"/><path d="M11.5 4.5l3-1.5 6 6-1.5 3-2-2-2 2-3.5-3.5 2-2z"/></svg>';
const FLAME_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 2 1.2 3 2.2 3.4C11.4 8.8 11 6 12 3z"/><path d="M8 21h8"/></svg>';

/** A find's name as the player reads it when it comes out of the mist. */
export function findName(f: Pick<Find, 'kind' | 'id'>): string {
  switch (f.kind) {
    case 'wreck':
      return t('A wreck');
    case 'beacon':
      return t('A dead beacon');
    case 'ruin':
      return f.id === 'hut' ? t('A ruined hut') : t('Old ruins');
    case 'shoal':
      return t('A shoal');
    case 'fragment':
      return t('A bottle with a chart in it');
    case 'timber':
      return t('Good timber');
  }
}

export function startSea(host: SeaHost): Sea {
  const { view, empire, plan } = host;
  // (Sea 19) What is built on the water, at the water's level or above it (a span, its footing): solid to every craft.
  const atSeaOf = (w: World): number[] => builtOnWater(w.blocks.keys(), host.height, plan.size);
  let world = host.world();
  // (Lighthouses 04: the rower lands at a lighthouse's steps; they are cut below, once her berth is known.)
  let stepsFor: (id: string) => { x: number; z: number } | null = () => null;
  // (Sea 14) Every other craft on the water as it is drawn now, each its rectangle (the duel's for a foe): what her
  // helm meets as a shore. A prize is the size it says (its foe's last size, then the duel's hull if it says none);
  // the trader's cog lies the way the towns draw it (Sea 18).
  const foeSize = new Map<string, { long?: number; beam?: number; r: number }>();
  const hullsAfloat = (): Afloat[] => {
    const out: Afloat[] = [];
    const box = (what: string, b: HullBox): void => void out.push({ what, x: b.x, z: b.z, heading: b.heading, long: b.long, beam: b.beam });
    for (const f of empire.foes()) {
      if (!f.afloat) continue;
      foeSize.set(f.id, { r: f.r, ...(f.long ? { long: f.long } : {}), ...(f.beam ? { beam: f.beam } : {}) });
      box(`foe:${f.id}`, boxOfFoe(f));
    }
    for (const p of contentOf(empire, duel)?.prizes() ?? []) {
      if (out.some((o) => o.what === `foe:${p.id}`)) continue;
      box(`foe:${p.id}`, boxOfFoe({ x: p.x, z: p.z, heading: p.heading, ...(foeSize.get(p.id) ?? { r: FOE_HULL }), ...(p.long && p.beam ? { long: p.long, beam: p.beam } : {}) }));
    }
    for (const s of fleetOf(view.stage)) {
      const [long, beam] = craftHull(s.kind);
      out.push({ what: `ship:${s.id}`, x: s.x, z: s.z, heading: (s.yaw * 180) / Math.PI - 180, long, beam });
    }
    const tb = townsLife(view.stage)?.boat;
    if (tb) {
      const [long, beam] = craftHull('cog');
      out.push({ what: 'trader', x: tb.x, z: tb.z, heading: tb.heading, long, beam });
    }
    return out;
  };
  // (Sea 16) The wreck as it is drawn: the beach's pose, floated round to her berth once her pier stands. The
  // voyage floats the mended boat from where it is told the wreck lay: that is moved to her berth with it.
  const lies: WreckPose | null = host.wreck ? { ...host.wreck } : null;
  const laidFor: { x: number; z: number; yaw?: number } | null = host.wreck ? { x: host.wreck.x, z: host.wreck.z, yaw: host.wreck.yaw } : null;
  const voyage = createVoyage({
    hulls: hullsAfloat,
    plan,
    landing: (id) => stepsFor(id),
    height: host.height,
    material: host.material,
    atSea: atSeaOf(world),
    field: host.field,
    rules: empire,
    saved: host.state.voyage ?? null,
    wreck: laidFor,
  });
  // The kit aboard as it is seen (a bought piece is seen once it is carried aboard), and its crates on the pier.
  const kitAboard: Record<KitPiece, boolean> = { ...empire.kit };
  const crates: KitCrate[] = [];
  const show: SeaShow = { voyage, wreck: lies, brailed: false, kit: kitAboard, crates, seen: (x, z) => host.field.seen(Math.floor(x), Math.floor(z)) };
  useSea(view.stage, show);
  /** The free columns nearest her berth, the pier's own first (a dock over the water), else dry shore; never under her hull. */
  const byBerth = (w: World, n = 3): { x: number; y: number; z: number }[] => {
    const bx = voyage.berth.x, bz = voyage.berth.z;
    const found: { x: number; y: number; z: number; score: number }[] = [];
    for (let dz = -12; dz <= 12; dz++)
      for (let dx = -12; dx <= 12; dx++) {
        const x = Math.floor(bx) + dx, z = Math.floor(bz) + dz;
        if (x < 0 || z < 0 || x >= plan.size || z >= plan.size) continue;
        const d = Math.hypot(x + 0.5 - bx, z + 0.5 - bz);
        if (d < 1.9 || d > 12) continue;
        const h = host.height[x + z * plan.size] ?? 0;
        const dock = h === 0 && w.blocks.has(key(x, 0, z)) && !w.blocks.has(key(x, 1, z));
        const shore = h >= 1 && !w.blocks.has(key(x, h, z));
        if (!dock && !shore) continue;
        found.push({ x: x + 0.5, y: (dock ? 1 : h) * CELL_H, z: z + 0.5, score: d - (dock ? 5 : 0) });
      }
    found.sort((p, q) => p.score - q.score);
    return found.slice(0, n).map((f) => ({ x: f.x, y: f.y, z: f.z }));
  };
  /**
   * Where the three crates stand: the free columns nearest her berth (`byBerth`). Fewer than three such
   * columns: the rest by the wreck's beach.
   */
  const crateSpots = (w: World, n = 3): { x: number; y: number; z: number }[] => {
    const bx = voyage.berth.x, bz = voyage.berth.z;
    const out = byBerth(w, n);
    const wr = host.wreck;
    while (out.length < n) out.push({ x: (wr?.x ?? bx) + 1.2 + out.length * 0.7, y: wr?.y ?? SEA_Y, z: (wr?.z ?? bz) + 0.6 });
    return out;
  };
  /** (Order 10) The pier beside her berth as a show is told it: the nearest of those columns, and the way from it across her berth to open water. */
  let pierY = SEA_Y;
  /** (Sea 16j) Where the gun's price stands on the pier: the free column beside the kit's three crates, dry shore first. */
  let gunAt: { x: number; y: number; z: number } | null = null;
  /** (Sea 16j) What is built by the pier (houses, beacons, anything over the ground or the planks): its column, from the ground to its top. */
  let builtByPier: { x: number; z: number; y0: number; y1: number }[] = [];
  const layPier = (w: World): void => {
    const kit = crateSpots(w, 3);
    const near = (p: { x: number; z: number }): number => Math.min(...kit.map((c) => Math.hypot(c.x - p.x, c.z - p.z)));
    // (Dry shore before the pier's planks: a column on the planks stands among the berthed hulls.)
    const dry = (p: { x: number; z: number }): number => ((host.height[Math.floor(p.x) + Math.floor(p.z) * plan.size] ?? 0) >= 1 ? 0 : 3);
    const free = byBerth(w, 16).filter((p) => !kit.some((c) => c.x === p.x && c.z === p.z));
    gunAt = free.reduce<{ x: number; y: number; z: number } | null>((b, p) => (b && near(b) + dry(b) <= near(p) + dry(p) ? b : p), null) ?? crateSpots(w, 4)[3] ?? null;
    const cols = gunAt ? [...kit, gunAt] : kit;
    const at = byBerth(w)[0];
    const dx = at ? voyage.berth.x - at.x : 0, dz = at ? voyage.berth.z - at.z : 0;
    const d = Math.hypot(dx, dz);
    // (Sea 16j) The load's casks stand on the quay: the dry shore nearest the pier's column (not one the crates or
    // the gun's price use), inshore of every berth, so their tag stands over the planks and stone, not over ships.
    let quay: { x: number; z: number; y: number } | null = null;
    if (at && d > 1e-6) {
      let best = Infinity;
      for (let qz = -8; qz <= 8; qz++)
        for (let qx = -8; qx <= 8; qx++) {
          const x = Math.floor(at.x) + qx, z = Math.floor(at.z) + qz;
          if (x < 0 || z < 0 || x >= plan.size || z >= plan.size) continue;
          const h = host.height[x + z * plan.size] ?? 0;
          if (h < 1 || w.blocks.has(key(x, h, z))) continue;
          if (cols.some((c) => Math.floor(c.x) === x && Math.floor(c.z) === z)) continue;
          // (Nearest the pier's column, and away from her berth before toward it.)
          const far = Math.hypot(x + 0.5 - at.x, z + 0.5 - at.z) - 0.3 * Math.hypot(x + 0.5 - voyage.berth.x, z + 0.5 - voyage.berth.z);
          if (far < best) [best, quay] = [far, { x: x + 0.5, z: z + 0.5, y: h * CELL_H }];
        }
    }
    const builtCols = new Map<number, { x: number; z: number; y0: number; y1: number }>();
    if (at)
      for (const k of w.blocks.keys()) {
        const x = keyX(k), y = keyY(k), z = keyZ(k);
        if (Math.abs(x + 0.5 - at.x) > 10 || Math.abs(z + 0.5 - at.z) > 10) continue;
        const h = host.height[x + z * plan.size] ?? 0;
        // (The pier's own planks and the ground are not in the way: only what stands on them.)
        if (y < Math.max(h, 1)) continue;
        const c = x + z * plan.size, was = builtCols.get(c);
        if (was) [was.y0, was.y1] = [Math.min(was.y0, y), Math.max(was.y1, y)];
        else builtCols.set(c, { x, z, y0: y, y1: y });
      }
    builtByPier = [...builtCols.values()];
    show.pier = at && d > 1e-6 ? { x: at.x, z: at.z, seaward: { x: dx / d, z: dz / d }, quay: quay ? { x: quay.x, z: quay.z } : null } : null;
    pierY = (quay ?? at)?.y ?? SEA_Y;
  };
  const layCrates = (w: World): void => {
    const spots = crateSpots(w);
    KIT_PIECES.forEach((piece, i) => {
      const at = spots[i]!;
      const c = crates.find((q) => q.piece === piece);
      if (c) {
        if (c.carried === null) Object.assign(c, at);
      } else if (!kitAboard[piece]) crates.push({ piece, ...at, hop: null, carried: null });
    });
  };
  /** A click on her with no oil aboard: the oil's crate hops, and one line says why she lies. */
  const noOil = (): void => {
    const c = crates.find((q) => q.piece === 'oil');
    if (c && c.carried === null) c.hop = 0;
    // (Sea 16b) No line: the guide's note says it already ("She cannot leave the light without lamp oil").
  };

  // ── (Sea 16) the first boat, step by step: the rules' steps, and the wreck brought round to her pier ──
  let boatNow: BoatStep[] = empire.boatSteps();
  let boatIn = 0;
  const boatStep = (): BoatStep | null => boatNow.find((q) => !q.done) ?? null;
  /** How she lies afloat before the mend: low in the water, listing. */
  const AFLOAT = { y: SEA_Y - 0.2, roll: 0.16, pitch: -0.05 };
  const berthYaw = (): number => ((voyage.berth.heading + 180) * Math.PI) / 180;
  let atPier = false;
  /** (Sea 16b) The berth she was laid at: her pier changed (a Dock more, its head moved) before the mend, she is brought round again. */
  let laidAt: { x: number; z: number; heading: number } | null = null;
  let tow: { pts: { x: number; z: number }[]; lens: number[]; t: number; seconds: number; from: WreckPose } | null = null;
  let seaAge = 0, towIn = 0;
  /** Where the menders come from and stand: the free columns by her berth (the pier's own first), and the dry square nearest them all. */
  const layMend = (w: World): void => {
    const spots = byBerth(w);
    let foot: { x: number; y: number; z: number } | null = null, best = Infinity;
    if (spots.length)
      for (let dz = -8; dz <= 8; dz++)
        for (let dx = -8; dx <= 8; dx++) {
          const x = Math.floor(spots[0]!.x) + dx, z = Math.floor(spots[0]!.z) + dz;
          if (x < 0 || z < 0 || x >= plan.size || z >= plan.size) continue;
          const h = host.height[x + z * plan.size] ?? 0;
          if (h < 1 || w.blocks.has(key(x, h, z))) continue;
          const d = spots.reduce((n, q) => n + Math.hypot(x + 0.5 - q.x, z + 0.5 - q.z), 0);
          if (d < best) [best, foot] = [d, { x: x + 0.5, y: h * CELL_H, z: z + 0.5 }];
        }
    show.mend = foot ? { from: foot, spots } : null;
  };
  const layAtBerth = (): void => {
    if (!lies || !laidFor) return;
    const b = voyage.berth;
    Object.assign(lies, { x: b.x, y: AFLOAT.y, z: b.z, yaw: berthYaw(), pitch: AFLOAT.pitch, roll: AFLOAT.roll, afloat: true });
    // (The voyage floats her half a column astern of where the wreck lay: so, exactly at her berth.)
    const [fx, fz] = directionOf(b.heading);
    Object.assign(laidFor, { x: b.x + fx * 0.5, z: b.z + fz * 0.5, yaw: berthYaw() });
    atPier = true;
    laidAt = { x: b.x, z: b.z, heading: b.heading };
    tow = null;
    layMend(world);
  };
  /** Her way round: stern first down the sand on her own line to where she floats, then over open water to her berth. Null: no way. */
  const towWay = (): { x: number; z: number }[] | null => {
    if (!lies) return null;
    const h = ((((lies.yaw * 180) / Math.PI + 180) % 360) + 360) % 360;
    const [fx, fz] = directionOf(h);
    let f: { x: number; z: number } | null = null;
    for (let d = 0.5; d <= 9 && !f; d += 0.25) if (hullFits(voyage.solid, lies.x - fx * d, lies.z - fz * d, h)) f = { x: lies.x - fx * d, z: lies.z - fz * d };
    const size = plan.size, b = voyage.berth;
    const { mask } = solidOf(size, host.height, atSeaOf(world), plan.finds.filter((q) => q.kind === 'wreck'));
    const dl = distanceToLand(mask, size, 4);
    // (A wreck in a narrow inlet, no room for her hull on her own line: down the sand to the nearest open water.)
    for (let r = 1; r <= 9 && !f; r++) {
      let best = Infinity;
      const cx = Math.floor(lies.x), cz = Math.floor(lies.z);
      for (let z = cz - r; z <= cz + r; z++)
        for (let x = cx - r; x <= cx + r; x++) {
          const i = x + z * size, d = Math.hypot(x + 0.5 - lies.x, z + 0.5 - lies.z);
          if (x >= 0 && z >= 0 && x < size && z < size && dl[i]! >= 1 && d <= r && d < best) {
            best = d;
            f = { x: x + 0.5, z: z + 0.5 };
          }
        }
    }
    if (!f) return null;
    const a = Math.floor(f.x) + Math.floor(f.z) * size, goal = Math.floor(b.x) + Math.floor(b.z) * size;
    for (const clear of [2, 1]) {
      const p = seaPath(size, dl, (i) => dl[i]! >= clear || i === a || i === goal, a, (i) => i === goal);
      if (!p) continue;
      const pts = [{ x: lies.x, z: lies.z }, f];
      for (let k = 2; k < p.length - 2; k += 2) pts.push({ x: (p[k]! % size) + 0.5, z: Math.floor(p[k]! / size) + 0.5 });
      pts.push({ x: b.x, z: b.z });
      return pts;
    }
    return null;
  };
  const turnTo = (from: number, to: number, most: number): number => {
    const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    return from + Math.sign(d) * Math.min(Math.abs(d), most);
  };
  /** A frame of it: once her pier stands the wreck is floated round to her berth, watched, in at most six seconds. */
  const stepTow = (dt: number): void => {
    if (!lies || voyage.repaired) return;
    const b = voyage.berth;
    if (atPier && laidAt && (Math.hypot(b.x - laidAt.x, b.z - laidAt.z) > 0.05 || b.heading !== laidAt.heading)) [atPier, laidAt] = [false, null];
    if (atPier) return;
    seaAge += dt;
    if (!(boatNow.length > 0 && boatNow[0]!.done)) return;
    if (!tow) {
      // (A save opened with her pier standing: she lies there already.)
      if (seaAge < 1.2) return void layAtBerth();
      // (Home 06b8) Not while the Flag goes up: the view stays on her town's moment, and she is floated round after.
      if ((flagOn(view.stage)?.phase ?? null) !== null) return;
      if ((towIn -= dt) > 0) return;
      towIn = 0.5;
      const pts = towWay();
      if (!pts) return void layAtBerth();
      // (Never through another hull: she waits while one lies on her way.)
      if (hullsAfloat().some((o) => pts.some((q) => Math.hypot(o.x - q.x, o.z - q.z) < 3.5))) return;
      const lens = [0];
      for (let k = 1; k < pts.length; k++) lens.push(lens[k - 1]! + Math.hypot(pts[k]!.x - pts[k - 1]!.x, pts[k]!.z - pts[k - 1]!.z));
      tow = { pts, lens, t: 0, seconds: Math.max(3.2, Math.min(5.6, lens[lens.length - 1]! / 1.6)), from: { ...lies } };
      // The view eases (never snaps) to hold her way, if its middle is far from where she is watched.
      const c = view.getCamera();
      const mx = (lies.x + voyage.berth.x) / 2, mz = (lies.z + voyage.berth.z) / 2;
      if (host.jobs.frame.active === null && !view.getEyeCamera() && Math.hypot(c.target[0] - mx, c.target[2] - mz) > 5) easeView(mx, mz, c.zoom, 1.1);
      return;
    }
    const { pts, lens, from } = tow;
    const len = lens[lens.length - 1]!;
    tow.t = Math.min(1, tow.t + dt / tow.seconds);
    const s = tow.t * tow.t * (3 - 2 * tow.t) * len;
    let k = 1;
    while (k < lens.length - 1 && lens[k]! < s) k++;
    const p = pts[k - 1]!, q = pts[k]!;
    const u = Math.max(0, Math.min(1, (s - lens[k - 1]!) / (lens[k]! - lens[k - 1]! || 1)));
    lies.x = p.x + (q.x - p.x) * u;
    lies.z = p.z + (q.z - p.z) * u;
    // Down the sand she settles into the water; afloat her bow comes round along her way, and to her berth's at the end.
    const down = Math.max(0, Math.min(1, s / (lens[1]! || 1)));
    const e = down * down * (3 - 2 * down);
    lies.y = from.y + (AFLOAT.y - from.y) * e;
    lies.pitch = from.pitch + (AFLOAT.pitch - from.pitch) * e;
    lies.roll = from.roll + (AFLOAT.roll - from.roll) * e;
    const want = k === 1 ? from.yaw : len - s < 1.6 ? berthYaw() : ((headingOf(q.x - p.x, q.z - p.z) + 180) * Math.PI) / 180;
    lies.yaw = turnTo(lies.yaw, want, 2.6 * dt);
    if (down >= 1) lies.afloat = true;
    // (Her berth moved while she was on her way: on from where she is, to where it is now.)
    const end = pts[pts.length - 1]!;
    if (tow.t >= 1 && Math.hypot(end.x - voyage.berth.x, end.z - voyage.berth.z) > 0.05) return void (tow = null);
    if (tow.t >= 1 && Math.abs(Math.atan2(Math.sin(berthYaw() - lies.yaw), Math.cos(berthYaw() - lies.yaw))) < 0.03) layAtBerth();
  };

  // ── the helm ──
  const helm = helmJob();
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  host.jobs.frame.register(helm as Job<never>);
  const helmTarget = {
    voyage,
    aspect: () => view.canvas.clientWidth / Math.max(1, view.canvas.clientHeight),
    follow: (x: number, z: number) => view.setCamera({ target: [x, 0.5, z] }),
    brail: (on: boolean) => (show.brailed = on),
    ground: (x: number, z: number) => (x >= 0 && z >= 0 && x < plan.size && z < plan.size ? (host.height[x + z * plan.size] ?? 0) : 0),
    find: (id: string) => plan.finds.find((f) => f.id === id) ?? null,
    touch,
    click: (x: number, y: number, eye: EyePose) => helmClick(x, y, eye),
    act: () => void doOffer(ringedNow()),
    // (No line at the bottom for what is in reach: the ring's word carries the key.)
    inReach: () => null,
  };

  // ── at the helm: clicks act, E does the nearest thing in reach ──
  const W = (): number => view.canvas.clientWidth, H = (): number => view.canvas.clientHeight;
  const eyeToScreen = (p: { x: number; y: number; z: number }, eye: EyePose): [number, number] | null => projectEye(eye, [p.x, p.y, p.z], W(), H());
  // The acts (./acts, found by file name): the nearest thing in reach of her wears the one ring and the one word.
  // (Lighthouses 05: "Carry up" comes before the relight's own word for a lighthouse that still wants what she has aboard.)
  const acts = allActs();
  const actWorld: ActWorld = {
    empire,
    voyage,
    finds: plan.finds,
    status: (id) => findsOf(view.stage)?.rules.status(id) ?? { found: false, done: false },
    mist: (x, z) => findsOf(view.stage)?.mist(x, z) ?? 0,
    town: (id) => tapBubble(view.stage, id),
    tell: (line) => host.tell(line),
  };
  // The view in a fight (./fight-view.ts): laid over the helm's own eye while a foe wears the ring.
  const fight = createFightView();
  let fightHer: Held | null = null;
  let fightHeld: Held[] = [];
  let fightSecond: Second = { id: null, quiet: 0 };
  let fightMark: string | null = null;
  let fightFiring: string[] = [];
  /** (Fighting 10b) The foe the fight view holds: one in the gun's reach that lies in the look's way (kept till it is well off it). */
  let fightOn: string | null = null;
  // ── (Fighting 10b) the cursor leads the view ──
  // Where the mouse's cursor is over the canvas (CSS pixels), and whether it is over a card or a button (it then
  // turns nothing and draws no circle); null off the window. Each frame at a helm the helm's own eye is turned
  // round her by `look.yaw`, which the cursor near an edge swings (HELM_VIEW.turn at the very edge), eased.
  // (Fighting 10c) `hold` (0 … 1): the cursor's circle lies on a foe, and the edge turn eases to nothing (helm.ts).
  let cursor: { x: number; y: number; over: boolean } | null = null;
  // `frozen`: the eye as shown when the hold began and where she was then; while held the fight view's fit gives way to
  // it (moved with her), so nothing slides under a still cursor.
  const look = { yaw: 0, rate: 0, hold: 0, armed: false, at: 0, base: null as EyePose | null, shown: null as EyePose | null, frozen: null as { eye: EyePose; x: number; z: number } | null };
  /** The held eye moved with her since the hold began. */
  const heldEye = (f: { eye: EyePose; x: number; z: number }, b: { x: number; z: number }): EyePose => ({ ...f.eye, eye: [f.eye.eye[0] + b.x - f.x, f.eye.eye[1], f.eye.eye[2] + b.z - f.z] });
  /** Two eyes blended: `k` of the way from a to c (the shorter way round in yaw). */
  const blendEye = (a: EyePose, c: EyePose, k: number): EyePose => {
    if (k <= 0) return a;
    const dy = ((((c.yaw - a.yaw) % 360) + 540) % 360) - 180;
    return { eye: [a.eye[0] + (c.eye[0] - a.eye[0]) * k, a.eye[1] + (c.eye[1] - a.eye[1]) * k, a.eye[2] + (c.eye[2] - a.eye[2]) * k], yaw: a.yaw + dy * k, pitch: a.pitch + (c.pitch - a.pitch) * k, fov: a.fov + (c.fov - a.fov) * k };
  };
  const onCursor = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    const r = view.canvas.getBoundingClientRect();
    const el = e.target instanceof Element ? e.target : null;
    cursor = { x: e.clientX - r.left, y: e.clientY - r.top, over: !!el?.closest('button, a, input, select, textarea, .lc-card') };
    look.armed = true;
  };
  const offCursor = (e: PointerEvent): void => {
    if (!e.relatedTarget) cursor = null;
  };
  const lostCursor = (): void => void (cursor = null);
  document.addEventListener('pointermove', onCursor, { passive: true });
  document.addEventListener('pointerout', offCursor, { passive: true });
  window.addEventListener('blur', lostCursor);
  /** Two eyes the same (the helm's eye not stepped since it was turned). */
  const sameEye = (a: EyePose, c: EyePose): boolean => a.yaw === c.yaw && a.pitch === c.pitch && a.eye[0] === c.eye[0] && a.eye[1] === c.eye[1] && a.eye[2] === c.eye[2];
  /** A foe as the view holds it: its hull's box (a foe says its length; its beam and height are a hull's of that length). */
  const heldOf = (g: ActTarget): Held => {
    const long = g.long ?? 3;
    return { id: g.id, x: g.x, z: g.z, heading: g.heading ?? null, long, wide: long * 0.3, tall: Math.max(1.2, long * 0.36) };
  };
  /** (For pictures) The screen's box round some points as the eye shows them now (left, top, right, bottom), or null. */
  const screenBox = (pts: readonly (readonly [number, number, number])[]): [number, number, number, number] | null => {
    const eye = view.getEyeCamera();
    if (!eye) return null;
    const sp = pts.map((p) => projectEye(eye, p, W(), H()));
    if (sp.some((p) => !p)) return null;
    return [Math.min(...sp.map((p) => p![0])), Math.min(...sp.map((p) => p![1])), Math.max(...sp.map((p) => p![0])), Math.max(...sp.map((p) => p![1]))];
  };
  /** The ringed thing the player picked by a click, while it stays in reach. */
  let picked: string | null = null;
  let offers: Offer[] = [];
  const ringedNow = (): Offer | null => ringed(offers, picked);
  const doOffer = (o: Offer | null): boolean => {
    if (!o) return false;
    const done = o.act.do(actWorld, o.target);
    if (!done) no(wordB.el);
    return done;
  };
  /** What relighting the lighthouse she lies off costs: its own price in the chain. */
  const hereId = (): string | null => voyage.relighting?.id ?? voyage.reached?.id ?? null;
  const priceHere = (): number => {
    const id = hereId();
    return id ? priceOf({ empire }, id) : empire.beaconPrice;
  };
  /** The relight's word and its too-poor line for the one she lies off: its name and its own price (the chain's lines). */
  const relightHere = (): string => relightWord(empire, hereId() ?? '', priceHere()) ?? t('Relight · {gold} gold', { gold: priceHere() });
  const takesHere = (): string => relightTakes(empire, hereId() ?? '', priceHere()) ?? t('Relighting the beacon takes {gold} gold', { gold: priceHere() });
  /** Where a ray from the eye meets the water; one that never does (over the horizon) points far off along its way. */
  const waterAt = (ray: Ray): { x: number; z: number } | null => {
    const o = ray.origin as readonly number[], d = ray.dir as readonly number[];
    const k = d[1]! < -1e-4 ? (0.5 * CELL_H - o[1]!) / d[1]! : -1;
    if (k > 0) return { x: o[0]! + d[0]! * k, z: o[2]! + d[2]! * k };
    const l = Math.hypot(d[0]!, d[2]!);
    return l > 1e-6 ? { x: o[0]! + (d[0]! / l) * 400, z: o[2]! + (d[2]! / l) * 400 } : null;
  };
  /** (Fighting 10b) Fired at the circle: the circle swells once (read by the frame). */
  let aimFired = false;
  /**
   * A click on the open water at the helm (nothing tapped there): with a gun aboard it fires there (Fighting 10b,
   * the gun's `fireAt`: held inside her reach, as the cursor's circle shows). Unloaded, it does nothing: the
   * circle, still open, says why.
   */
  const onHelmClick = (point: { x: number; z: number } | null): void => {
    const g = contentOf(empire, gun);
    if (!point || !g || !g.aim(point)?.gun) return;
    if (g.fireAt(point)) aimFired = true;
  };
  const helmClick = (x: number, y: number, helmEye: EyePose): void => {
    // (What she clicks is what she sees: the eye as drawn, which in a fight is not the helm's own.)
    const eye = view.getEyeCamera() ?? helmEye;
    // A pill or a button of the interface's under the point (the finds' salvage and mend pills, a card's
    // buttons): it is under the job's layer, so it is clicked here.
    const r = view.canvas.getBoundingClientRect();
    for (const el of document.elementsFromPoint(r.left + x, r.top + y)) {
      if (el.closest('.lc-job')) continue;
      const b = el.closest('button');
      if (b && !b.closest('[data-ui="sea"]')) {
        b.click();
        return;
      }
      if (el === view.canvas) break;
    }
    // The word, or a thing in reach: on the ringed one it is done, on another the ring moves to it.
    const cur = ringedNow();
    const wr = wordB.el.getBoundingClientRect();
    if (cur && !wordB.el.hidden && r.left + x >= wr.left - 8 && r.left + x <= wr.right + 8 && r.top + y >= wr.top - 8 && r.top + y <= wr.bottom + 12) {
      doOffer(cur);
      return;
    }
    for (const o of offers) {
      const box = ringBox(o, eye);
      if (!box || x < box[0] - 10 || x > box[2] + 10 || y < box[1] - 10 || y > box[3] + 10) continue;
      if (o === cur) doOffer(o);
      else picked = o.target.id;
      return;
    }
    const ray: Ray = eyeRay(eye, x, y, W(), H());
    if (townTap(view.stage, ray)) return;
    onHelmClick(waterAt(ray));
  };
  // The view eased to a point and zoom (the repair, the relight), over `seconds`: never a jump.
  let glide: { from: { x: number; y: number; z: number; zoom: number }; to: { x: number; y: number; z: number; zoom: number }; t: number; seconds: number } | null = null;
  const easeView = (x: number, z: number, zoom: number, seconds: number, y = 0.5): void => {
    const c = view.getCamera();
    glide = { from: { x: c.target[0], y: c.target[1], z: c.target[2], zoom: c.zoom }, to: { x, y, z, zoom }, t: 0, seconds };
  };
  const stepView = (dt: number): void => {
    if (!glide || host.jobs.frame.active !== null) return;
    glide.t = Math.min(1, glide.t + dt / glide.seconds);
    const k = glide.t * glide.t * (3 - 2 * glide.t);
    const g = glide;
    view.setCamera({ target: [g.from.x + (g.to.x - g.from.x) * k, g.from.y + (g.to.y - g.from.y) * k, g.from.z + (g.to.z - g.from.z) * k], zoom: g.from.zoom + (g.to.zoom - g.from.zoom) * k });
    if (glide.t >= 1) glide = null;
  };
  /** Columns a screen's height shows at zoom 1 (the 48-column island). */
  const pxPerColumn = (zoom: number): number => (view.canvas.clientHeight / 48) * zoom;
  const takeHelm = (): boolean => {
    const ok = host.jobs.frame.start('helm', helmTarget);
    // (Sea 16) Her first helm is her casting off: the rules mark it, and no boat step is asked again.
    if (ok && voyage.craft.kind === 'first' && boatNow.length > 0 && empire.castOff('first', true) === null) {
      boatNow = empire.boatSteps();
      host.keep();
    }
    return ok;
  };

  // ── the layer: bubbles and names ──
  const layer = document.createElement('div');
  layer.className = 'lc-sea';
  layer.dataset.ui = 'sea';
  // Kept while a job runs: at the helm its pill is the way to act on what is in reach.
  layer.dataset.uiKeep = '';
  host.parent.appendChild(layer);
  // The keys, once a session (order 10): at her first helm, one line (the look of the frame's own line) that fades
  // after her first ten seconds under way. (`keysSaid`, the page's own; a save's old `seaKeys` is read no more.)
  const keysLine = document.createElement('div');
  keysLine.className = 'lc-card lc-job-hint lc-sea-keys';
  keysLine.dataset.ui = 'sea-keys';
  // (Fighting 10b) With a mouse the cursor turns the view and a click fires at its circle: the line says so, and
  // says the click only with a gun aboard (set as it comes up).
  const keysText = (): string => {
    if (touch) return t('The stick: up forward, down back, sideways to steer. Drag to look round.');
    const armed = (contentOf(empire, gun)?.fittedOn(voyage.craft as Parameters<Gun['fittedOn']>[0]).length ?? 0) > 0;
    return gunLines.line(armed ? 'gun.keys' : 'gun.keys-unarmed');
  };
  keysLine.textContent = keysText();
  layer.appendChild(keysLine);
  // (Sea 20) Near her lamp's reach: one note at the top, and the way to the nearest lit water (./turnback.ts).
  const turnback = mountTurnback(layer);
  let keysUp = false;
  let helmUp = false;
  type Bubble = { el: HTMLButtonElement; key: string };
  const bubble = (ui: string, svg: string, act: (b: HTMLButtonElement) => void): Bubble => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lc-sea-bubble';
    b.dataset.ui = ui;
    b.hidden = true;
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      act(b);
    });
    layer.appendChild(b);
    return { el: b, key: svg };
  };
  const no = (b: HTMLElement): void => {
    b.classList.remove('lc-sea-no');
    void b.offsetWidth;
    b.classList.add('lc-sea-no');
  };
  // (Sea 16) With no pier of hers the wreck wears a small drawn pier, and a click says what she needs.
  // (Sea 16b) The note says she needs a pier; the click says where: the marked squares.
  const pierB = bubble('sea-pier', PIER_SVG, () => host.tell(firstBoat.line('firstboat.pier-where')));
  // Lying at her pier she wears the hammer with its price on a tag, as a kit crate's.
  const repairB = bubble('sea-repair', `<i></i>${HAMMER_SVG}`, (b) => {
    if (empire.repairBoat()) {
      boatNow = empire.boatSteps();
      // The repair is watched: the view comes to the wreck if it is small or off the middle.
      const w = lies;
      const c = view.getCamera();
      if (w && (pxPerColumn(c.zoom) * 3.2 < 120 || Math.hypot(c.target[0] - w.x, c.target[2] - w.z) > 6)) easeView(w.x, w.z, Math.max(c.zoom, 120 / 3.2 / (view.canvas.clientHeight / 48)), 0.6);
      return;
    }
    // (Sea 16b) A shake, no line: the guide's note and the tag say the price and how much is short already.
    no(b);
  });
  repairB.el.classList.add('lc-sea-tag', 'lc-sea-mend');
  repairB.el.style.setProperty('--lift', '16px');
  const wheelB = bubble('sea-helm', WHEEL_SVG, () => void takeHelm());
  wheelB.el.title = t('Take the helm');
  wheelB.el.setAttribute('aria-label', t('Take the helm'));
  // The crates' tags: a name and a price on a stalk over each crate; a click buys it.
  const tagOf = (piece: KitPiece): Bubble => {
    const b = bubble(`sea-kit-${piece}`, '<i></i>', (el) => {
      const c = crates.find((q) => q.piece === piece);
      if (!c || c.carried !== null) return;
      if (empire.fitOut(piece)) {
        c.carried = 0;
        host.keep();
        return;
      }
      no(el);
      const short = Math.ceil(KIT[piece] - empire.gold);
      // (Sea 16b) The oil's is the guide's note already ("Earn … more gold for it"): a shake alone.
      if (piece === 'oil' && boatStep()?.step === 'oil') return;
      host.tell(short > 0 ? firstBoat.line('firstboat.kit-short', { name: tagName(piece), short }) : t('Not enough gold'));
    });
    b.el.classList.add('lc-sea-tag');
    return b;
  };
  const tags: Record<KitPiece, Bubble> = { oil: tagOf('oil'), glass: tagOf('glass'), grapnel: tagOf('grapnel') };
  const tagName = (piece: KitPiece): string => kitLines.line(piece === 'oil' ? 'kit.oil' : piece === 'glass' ? 'kit.glass' : 'kit.grapnel');
  // A click on her as she lies: the helm, or (no oil aboard) the oil's crate hops.
  const offHerTap = addTapTargets(view.stage, () => herTap);
  const herTap = [
    {
      hit: (o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }): number | null => {
        const h = hullOf(view.stage);
        if (!h || !voyage.repaired || voyage.launching || voyage.relighting || host.jobs.frame.active !== null) return null;
        return hitSphere(o, d, { x: h.x, y: h.y + 0.5, z: h.z }, 1.15);
      },
      act: (): void => {
        if (kitAboard.oil) void takeHelm();
        else noOil();
      },
    },
  ];
  // (Lighthouses 05) The price on the pier's end: a tag on the casks and on the blocks, as on a kit crate; a
  // click on the tag or on the thing loads one boatload aboard her.
  let pierHas: PierLoad[] = [];
  let pierIn = 0;
  const byPier = (): boolean => !!show.pier && Math.hypot(voyage.boat.x - show.pier.x, voyage.boat.z - show.pier.z) <= 12;
  const loadNow = (what: PierLoad['what'], el: HTMLElement | null): void => {
    if (empire.load(what) > 0) {
      pierIn = 0;
      host.keep();
      return;
    }
    if (el) no(el);
    // Neighbours 02b: a town's load in the hold is said as itself, not as a shortage.
    if (chainLoading(empire).loadWhy(what) === 'hold') host.tell(chainHoldLines.line('chain.hold-full'));
    else host.tell(what === 'oil' ? t('Not enough gold') : priceLines.line('price.no-blocks'));
  };
  const loadTag = (what: PierLoad['what']): Bubble => {
    const b = bubble(`sea-load-${what}`, '<i></i>', (el) => loadNow(what, el));
    b.el.classList.add('lc-sea-tag');
    return b;
  };
  const loadTags: Record<PierLoad['what'], Bubble> = { oil: loadTag('oil'), blocks: loadTag('blocks') };
  // (Sea 16i) Each pier tag's spot over its crate (tag-spots.ts): the one it keeps, and the one it is drawn at
  // now, eased toward it.
  const pierTags = new Set<HTMLElement>([...Object.values(tags), ...Object.values(loadTags)].map((b) => b.el));
  const keptSpot = new Map<HTMLElement, Spot>();
  const drawnSpot = new Map<HTMLElement, Spot>();
  /** May a boatload go aboard now: she lies by the pier, nobody at her helm, the town's view. */
  const loading = (): boolean => voyage.repaired && !voyage.helm && !voyage.launching && !voyage.relighting && host.jobs.frame.active === null && byPier();
  const pierTap = CARRIED.map((what) => ({
    hit: (o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }): number | null => {
      const l = pierHas.find((q) => q.what === what);
      if (!l || l.n <= 0 || !show.pier || !loading()) return null;
      const at = pierSpot(show.pier, what, pierHas.length > 1);
      return hitSphere(o, d, { x: at.x, y: pierY + 0.2, z: at.z }, 0.34);
    },
    act: (): void => loadNow(what, loadTags[what].el),
  }));
  const offPierTap = addTapTargets(view.stage, () => pierTap);
  // (Lighthouses 05) Lying off a lighthouse that still wants what is aboard: "Carry up 2 casks", where the relight's pill stands.
  const carryB = bubble('sea-carry', '', (b) => {
    const why = voyage.carryUp();
    if (why === null) return;
    no(b);
    if (why === 'moving') host.tell(t('Let her lie still first'));
  });
  const relightB = bubble('sea-relight', FLAME_SVG, (b) => {
    const why = voyage.relight();
    if (why === null) {
      // Boat and lamp held in view together, about 500 pixels apart.
      const r = voyage.relighting;
      if (r) {
        const d = Math.max(4, Math.hypot(r.lamp.x - voyage.boat.x, r.lamp.z - voyage.boat.z));
        // Looking a little up the tower, so its lamp is in the picture with her.
        const lampLevel = (host.height[Math.floor(r.lamp.x) + Math.floor(r.lamp.z) * plan.size] ?? 1) + 2.5;
        easeView((r.lamp.x + voyage.boat.x) / 2, (r.lamp.z + voyage.boat.z) / 2, Math.max(1, Math.min(2, 500 / d / (view.canvas.clientHeight / 48))), 0.8, lampLevel / 2);
      }
      return;
    }
    no(b);
    if (why === 'gold') host.tell(takesHere());
    else if (why === 'moving') host.tell(t('Let her lie still first'));
  });
  // The relighting settler's lantern: a warm point that never shrinks under 10 pixels, so he is followed.
  const torch = document.createElement('div');
  torch.className = 'lc-sea-torch';
  torch.hidden = true;
  layer.appendChild(torch);
  // At the helm, the one thing in reach: a ring drawn on the water round it (through the helm's eye) and one
  // word above it, in the sea's paper; the ring swells once as it comes to a thing.
  const NS = 'http://www.w3.org/2000/svg';
  const ringSvg = document.createElementNS(NS, 'svg');
  ringSvg.setAttribute('class', 'lc-sea-ring');
  ringSvg.dataset.ui = 'sea-ring';
  const ringUnder = document.createElementNS(NS, 'path');
  ringUnder.setAttribute('class', 'lc-sea-ring-under');
  const ringLine = document.createElementNS(NS, 'path');
  ringLine.setAttribute('class', 'lc-sea-ring-line');
  ringSvg.append(ringUnder, ringLine);
  layer.appendChild(ringSvg);
  // (Fighting 10b) With a gun aboard, the water under the cursor wears one circle, the size of where the balls
  // may fall (the gun's `aim`), in the ring's pencil. Past the gun's reach it stops at the reach, and a faint arc
  // of the reach shows there. While the crew loads it is drawn open, closing as they load: whole, it is loaded.
  const aimSvg = document.createElementNS(NS, 'svg');
  aimSvg.setAttribute('class', 'lc-sea-ring lc-sea-aim');
  aimSvg.dataset.ui = 'sea-aim';
  const aimReach = document.createElementNS(NS, 'path');
  aimReach.setAttribute('class', 'lc-sea-aim-reach');
  const aimUnder = document.createElementNS(NS, 'path');
  aimUnder.setAttribute('class', 'lc-sea-ring-under');
  // (Fighting 10c) Loading, the whole circle also wears the ink outline at half strength, so it is found on bright water.
  const aimGhost = document.createElementNS(NS, 'path');
  aimGhost.setAttribute('class', 'lc-sea-aim-ghost');
  const aimLine = document.createElementNS(NS, 'path');
  aimLine.setAttribute('class', 'lc-sea-ring-line');
  aimSvg.append(aimReach, aimUnder, aimGhost, aimLine);
  layer.appendChild(aimSvg);
  /** What the circle drew last (for pictures and tests): where, how big, how far loaded (1: loaded), at the reach. */
  let aimDrawn: { x: number; z: number; r: number; gun: string; loaded: number; part: number; atReach: boolean } | null = null;
  /** (Fighting 10c) The circle under the cursor as an eye would show it (its middle, radius, held at the reach), or null. */
  const circleThrough = (eye: EyePose): { x: number; z: number; r: number; atReach: boolean } | null => {
    const g = cursor && !cursor.over ? contentOf(empire, gun) : null;
    const want = g && cursor ? waterAt(eyeRay(eye, cursor.x, cursor.y, W(), H())) : null;
    const a = g && want ? g.aim(want) : null;
    if (!g || !want || !a || !a.gun) return null;
    const b = voyage.boat;
    return { x: a.x, z: a.z, r: a.r, atReach: Math.hypot(want.x - b.x, want.z - b.z) > g.reach(voyage.craft as Parameters<Gun['reach']>[0]) + 1e-3 };
  };
  /** A line through water points as the eye sees them (null: some behind the eye). */
  const waterLine = (eye: EyePose, pts: readonly (readonly [number, number])[], close: boolean): string | null => {
    let d = '';
    for (let i = 0; i < pts.length; i++) {
      const p = projectEye(eye, [pts[i]![0], SEA_Y + 0.05, pts[i]![1]], W(), H());
      if (!p) return null;
      d += `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    }
    return close ? `${d}Z` : d;
  };
  /** Points round a middle from angle a0 through `sweep` radians, `n` steps. */
  const arcOf = (x: number, z: number, r: number, a0: number, sweep: number, n: number): [number, number][] =>
    Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(a0 + (sweep * i) / n) * r, z + Math.sin(a0 + (sweep * i) / n) * r] as [number, number]);
  /** The circle under the cursor, drawn through the eye in use; hidden with no gun, no cursor, or the cursor on a card. */
  const drawAim = (eye: EyePose | null, on: boolean): void => {
    const g = on && eye && cursor && !cursor.over ? contentOf(empire, gun) : null;
    const want = g && eye && cursor ? waterAt(eyeRay(eye, cursor.x, cursor.y, W(), H())) : null;
    const a = g && want ? g.aim(want) : null;
    if (!g || !eye || !want || !a || !a.gun) {
      aimSvg.style.display = 'none';
      aimDrawn = null;
      show.aim = null;
      return;
    }
    const kind = g.kinds.find((k) => k.name === a.gun);
    const whole = kind ? (kind.handReload ?? kind.reload) : 1;
    const part = a.loaded <= 1e-6 ? 1 : Math.max(0, Math.min(1, 1 - a.loaded / Math.max(0.1, whole)));
    const b = voyage.boat;
    const reach = g.reach(voyage.craft as Parameters<Gun['reach']>[0]);
    const atReach = Math.hypot(want.x - b.x, want.z - b.z) > reach + 1e-3;
    // (Open from the circle's far side as the eye looks, round clockwise as seen from above.)
    const far = Math.atan2(-Math.cos((eye.yaw * Math.PI) / 180), -Math.sin((eye.yaw * Math.PI) / 180));
    const ring = waterLine(eye, arcOf(a.x, a.z, a.r, far, Math.PI * 2, 48), true);
    const open = part >= 1 ? ring : waterLine(eye, arcOf(a.x, a.z, a.r, far, Math.PI * 2 * part, Math.max(2, Math.ceil(48 * part))), false);
    if (!ring || !open) {
      aimSvg.style.display = 'none';
      aimDrawn = null;
      show.aim = null;
      return;
    }
    const bearing = Math.atan2(a.z - b.z, a.x - b.x);
    const edge = atReach ? waterLine(eye, arcOf(b.x, b.z, reach, bearing - 0.5, 1, 20), false) : null;
    aimReach.setAttribute('d', edge ?? '');
    aimUnder.setAttribute('d', ring);
    aimGhost.setAttribute('d', part < 1 ? ring : '');
    aimLine.setAttribute('d', part > 0.004 ? open : '');
    aimSvg.classList.toggle('lc-sea-aim-loading', part < 1);
    if (aimFired) {
      aimFired = false;
      aimSvg.classList.remove('lc-sea-ring-on');
      void aimSvg.getBoundingClientRect();
      aimSvg.classList.add('lc-sea-ring-on');
    }
    aimSvg.style.display = 'block';
    aimDrawn = { x: a.x, z: a.z, r: a.r, gun: a.gun, loaded: a.loaded, part, atReach };
    show.aim = { x: a.x, z: a.z };
  };
  // The mark at the screen's edge for a foe that fires at her from out of the view (order 10): a small arrowhead.
  const edgeMark = document.createElement('div');
  edgeMark.className = 'lc-sea-edge';
  edgeMark.dataset.ui = 'sea-edge';
  edgeMark.hidden = true;
  const edgeSvg = document.createElementNS(NS, 'svg');
  edgeSvg.setAttribute('viewBox', '-13 -13 26 26');
  const edgePath = document.createElementNS(NS, 'path');
  edgePath.setAttribute('d', 'M -9 -9 L 11 0 L -9 9 L -4 0 Z');
  edgeSvg.appendChild(edgePath);
  edgeMark.appendChild(edgeSvg);
  layer.appendChild(edgeMark);
  const wordB = bubble('sea-act', '', () => void doOffer(ringedNow()));
  wordB.el.classList.add('lc-sea-word');
  const setWord = (text: string, can: boolean): void => {
    const k = `${text}|${can ? 1 : 0}`;
    if (wordB.el.dataset.k === k) return;
    wordB.el.dataset.k = k;
    wordB.el.replaceChildren();
    if (can && !touch) {
      const key = document.createElement('kbd');
      key.textContent = 'E';
      wordB.el.appendChild(key);
    }
    const s = document.createElement('b');
    s.textContent = text;
    wordB.el.appendChild(s);
    wordB.el.classList.toggle('lc-sea-lacking', !can);
  };
  /**
   * The ring's radius on the water (order 10). Round a hull (a foe says its length) it lies clear of the hull's
   * ends and the act's own size beyond, so it is never across her and still draws tight and opens as the act's
   * size changes, a frame at a time; round anything else it is the act's size.
   */
  const ringRadius = (g: ActTarget): number => (g.long !== undefined ? g.long / 2 + RING.clear + (g.r ?? 1.5) * RING.aim : (g.r ?? 1.5));
  /**
   * The ring round a target as the eye sees it: its points on the screen, or null (some of it behind the eye).
   * `hidden`: the points that lie behind the foe's own hull or her ship as the eye looks (the ring is on the
   * water, so it is not drawn there).
   */
  const ringPoints = (o: Offer, eye: EyePose, hidden?: boolean[]): [number, number][] | null => {
    const rad = ringRadius(o.target);
    const y = Math.max(groundAt(o.target.x, o.target.z), SEA_Y) + 0.05;
    const pts: [number, number][] = [];
    const n = o.target.long !== undefined ? RING.points : 32;
    // (The hulls as they hide the water behind them: to their gunwales, not to a masthead or a rib's tip.)
    const hulls = hidden && o.target.long !== undefined ? [{ ...heldOf(o.target), tall: RING.hull }, ...(fightHer ? [{ ...fightHer, long: 3.2, wide: 1.3, tall: RING.hull }] : [])] : [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const at: [number, number, number] = [o.target.x + Math.cos(a) * rad, y, o.target.z + Math.sin(a) * rad];
      const p = projectEye(eye, at, W(), H());
      if (!p) return null;
      pts.push(p);
      hidden?.push(hulls.some((q) => hides(eye.eye, at, q)));
    }
    return pts;
  };
  /** The ring's line: the runs of it that are seen. */
  const ringPath = (pts: readonly [number, number][], hidden: readonly boolean[]): string => {
    const at = (i: number): string => `${pts[i]![0].toFixed(1)} ${pts[i]![1].toFixed(1)}`;
    const first = hidden.indexOf(true);
    if (first < 0) return `M${pts.map((_, i) => at(i)).join('L')}Z`;
    let d = '', pen = false;
    for (let k = 1; k <= pts.length; k++) {
      const i = (first + k) % pts.length;
      if (hidden[i]) pen = false;
      else {
        d += `${pen ? 'L' : 'M'}${at(i)}`;
        pen = true;
      }
    }
    return d;
  };
  /** The screen's box round a target's ring (left, top, right, bottom), or null. */
  const ringBox = (o: Offer, eye: EyePose): [number, number, number, number] | null => {
    const pts = ringPoints(o, eye);
    if (!pts) return null;
    const top = findTop(view.stage, o.target.id);
    const tp = top ? projectEye(eye, [top.x, top.y, top.z], W(), H()) : null;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return [Math.min(...xs), Math.min(...ys, tp ? tp[1] : Infinity), Math.max(...xs), Math.max(...ys)];
  };
  let ringWas: string | null = null;
  // A find's name, written over it through the helm's eye as it is first seen: a few seconds, then gone.
  const naming: { el: HTMLElement; at: { x: number; y: number; z: number }; age: number }[] = [];
  // What the shows say (order 10, ./show.ts `say`): each line a pill of the sea's own over its place on the
  // water, moved each frame as the view in use sees it and kept wholly on the screen.
  const spoken: { el: HTMLElement; at: { x: number; y: number; z: number }; age: number; life: number; lift: number; follow: SeaLine['follow']; off: { x: number; y: number; z: number } | null }[] = [];
  show.say = (l) => {
    const el = document.createElement('div');
    el.className = l.name ? 'lc-sea-name' : 'lc-sea-bubble lc-sea-pop';
    el.dataset.ui = l.ui;
    el.style.pointerEvents = 'none';
    if (l.name) el.textContent = l.text;
    else {
      const b = document.createElement('b');
      b.textContent = l.text;
      el.appendChild(b);
    }
    // (Placed by the next frame.)
    el.hidden = true;
    layer.appendChild(el);
    // (A line that rides with a ship keeps its offset from her as it was said.)
    const ship = l.follow?.() ?? null;
    const off = ship ? { x: l.x - ship.x, y: l.y - ship.y, z: l.z - ship.z } : null;
    const q = { el, at: { x: l.x, y: l.y, z: l.z }, age: 0, life: l.life ?? SAID, lift: l.name ? 14 : 8, follow: off ? l.follow : undefined, off };
    spoken.push(q);
    return () => {
      el.remove();
      const i = spoken.indexOf(q);
      if (i >= 0) spoken.splice(i, 1);
    };
  };
  /** The sea's pills over the town are hidden (as the last frame found). */
  let pillsAway = true;
  show.hidden = () => pillsAway;
  layPier(world);
  const fill = (b: Bubble, text: string | null): void => {
    const k = `${b.key}|${text ?? ''}`;
    if (b.el.dataset.k === k) return;
    b.el.dataset.k = k;
    b.el.innerHTML = b.key;
    if (text) {
      const s = document.createElement('b');
      s.textContent = text;
      b.el.appendChild(s);
    }
    b.el.classList.toggle('lc-sea-icon-only', !text);
  };
  /**
   * (Sea 16b) Where the squares the guide marks now stand on the screen (its ghost's squares and its arrow,
   * src/ui/lights/guide): the middle across and the top of them all, in the canvas's pixels (`r`: its box), or null when none is marked.
   */
  const markedBox = (r: DOMRect): { x: number; top: number } | null => {
    let top = Infinity, left = Infinity, right = -Infinity;
    for (const p of document.querySelectorAll<SVGPolygonElement>('[data-ui="tutor-ghost"] polygon')) {
      const b = p.getBoundingClientRect();
      if (!(b.width > 0 && b.height > 0)) continue;
      [top, left, right] = [Math.min(top, b.top - r.top), Math.min(left, b.left - r.left), Math.max(right, b.right - r.left)];
    }
    if (!Number.isFinite(top)) return null;
    // (And above the guide's arrow on them.)
    const a = document.querySelector<HTMLElement>('[data-ui="tutor-point"]:not([hidden])')?.getBoundingClientRect();
    if (a && a.height > 0 && a.right - r.left > left && a.left - r.left < right) top = Math.min(top, a.top - r.top);
    return { x: (left + right) / 2, top };
  };
  const place = (b: Bubble, at: { x: number; y: number; z: number } | null, on: boolean, top = -40, lift = 0, screen: readonly [number, number] | null = null): void => {
    if (!on || !at) {
      b.el.hidden = true;
      return;
    }
    // (`screen`: stood there on the screen instead, canvas pixels.)
    const [x, y0] = screen ?? view.worldToScreen([at.x, at.y, at.z]);
    // (`top`: kept under the top's bar while the thing itself is on the screen. `lift`: raised on its stalk.)
    const y = Math.max(y0, top) - lift;
    const r = view.canvas.getBoundingClientRect();
    if (x < -40 || y0 < -40 || x > r.width + 40 || y > r.height + 40) {
      b.el.hidden = true;
      return;
    }
    if (b.el.hidden) {
      b.el.hidden = false;
      b.el.classList.remove('lc-sea-pop');
      void b.el.offsetWidth;
      b.el.classList.add('lc-sea-pop');
    }
    b.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };
  // ── what stands above the mist (./horizon.ts), and the sea as the mist's shaders are told it ──
  const horizon = createHorizon(layer);
  const beacons = plan.finds.filter((f) => f.kind === 'beacon');
  const groundAt = (x: number, z: number): number => (host.height[Math.floor(x) + Math.floor(z) * plan.size] ?? 0) * CELL_H;
  /** The cloud's top, where a far shape's foot stands (world height). */
  const CLOUD_TOP = 1.1;
  /** (Lighthouses 05b) A contested lighthouse's far shape has thinned away this many columns farther off: it is never painted over the work at its foot. */
  const AT_WORK = 9;
  const standing = (): Standing[] => {
    const lit = empire.litWater();
    const out: Standing[] = [];
    const atWork = new Set(empire.lighthouses().filter((l) => l.state === 'contested').map((l) => l.id));
    for (const f of beacons) {
      // (Lighthouses 04: the Great one stands twice a lesser one's height above the mist, as it does in the world.)
      const top = Math.max(groundAt(f.x, f.z), CLOUD_TOP) + 5.2 * (f.id === GREAT.id ? GREAT_TALL : 1);
      out.push({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, foot: CLOUD_TOP, head: top, kind: lit.some((l) => l.id === `beacon:${f.id}`) ? 'lit' : 'dead', ...(atWork.has(f.id) ? { near: AT_WORK } : {}) });
    }
    // (Home's fire: the rules' own light once it burns, else where it is laid.)
    const home = lit.some((l) => l.id === 'fire') ? [] : [{ id: 'fire', x: plan.landing.fire.x + 0.5, z: plan.landing.fire.z + 0.5 }];
    for (const l of [...lit, ...home]) {
      if (l.id.startsWith('beacon:')) continue;
      const y = Math.max(groundAt(l.x, l.z), CLOUD_TOP);
      out.push({ id: l.id, x: l.x, z: l.z, foot: y, head: y + 1.6, kind: 'glow' });
    }
    return out;
  };
  // Space held: the glass to her eye (far sight doubled, with the glass aboard).
  let glass = false;
  const onKey = (e: KeyboardEvent): void => {
    if (e.code === 'Space') glass = e.type === 'keydown';
    // After a landfall's lifted view, W gives the helm back (as a click on her does).
    const el = e.target as HTMLElement | null;
    if (e.type === 'keydown' && e.code === 'KeyW' && helmBack && host.jobs.frame.active === null && !e.repeat && !(el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) void takeHelm();
  };
  // ── landfall (order 04): the pennant at the landing, the lifted view, "Light it first" ──
  type Landing = NonNullable<SeaShow['landings']>[number];
  const landings: Landing[] = [];
  show.landings = landings;
  // (Kept in the record's state, `seaLandings`: where each relit lighthouse's pennant stands. An older save has none.)
  const keptLandings = (): Record<string, { x: number; z: number }> => {
    const o = host.state.seaLandings;
    return o && typeof o === 'object' ? (o as Record<string, { x: number; z: number }>) : (host.state.seaLandings = {}) as Record<string, { x: number; z: number }>;
  };
  for (const [id, p] of Object.entries(keptLandings())) if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) landings.push({ id, x: p.x, y: groundAt(p.x, p.z), z: p.z, yaw: 0, pennant: 1 });
  // Each lighthouse's landing (its steps and ring bolt), drawn once her sight has taken the cloud off its rock:
  // near enough its lamp that, lying beside the steps, she is in reach of it.
  const stepsOf = beacons.map((f) => ({ f, at: landingFor({ x: f.x + 0.5, z: f.z + 0.5 }, voyage.berth, { size: plan.size, height: host.height }, FIND_REACH, plan.finds.filter((q) => q !== f).map((q) => ({ x: q.x + 0.5, z: q.z + 0.5 }))) }));
  stepsFor = (id) => stepsOf.find((q) => q.f.id === id)?.at ?? null;
  const steps: NonNullable<SeaShow['steps']> = [];
  show.steps = steps;
  let stepsSeen = -1;
  /** The relight under way (where its settler landed), the view still to lift, and whether W gives the helm back. */
  let relightAt: { id: string; shore: { x: number; z: number }; lamp: { x: number; z: number } } | null = null;
  let lifting: { x: number; z: number } | null = null;
  let helmBack = false;
  // A click on ground still under the mist: a small tag in the world, "Light it first".
  const said: { el: HTMLElement; at: { x: number; y: number; z: number }; age: number }[] = [];
  let mistAt: { x: number; z: number; y: number } | null = null;
  const offMistTap = addTapTargets(view.stage, () => mistTap);
  const mistTap = [
    {
      hit: (o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }): number | null => {
        if (host.jobs.frame.active !== null) return null;
        const g = groundUnder(o, d, { size: plan.size, height: host.height });
        if (!g || !underMist(actWorld.mist(g.x, g.z))) return null;
        mistAt = g;
        return g.t;
      },
      act: (): void => {
        if (!mistAt) return;
        for (const q of said.splice(0)) q.el.remove();
        const el = document.createElement('div');
        el.className = 'lc-sea-name lc-sea-said';
        el.dataset.ui = 'sea-light-first';
        el.textContent = landfallLines.line('landfall.light-first');
        layer.appendChild(el);
        said.push({ el, at: { x: mistAt.x + 0.5, y: mistAt.y + 0.3, z: mistAt.z + 0.5 }, age: 0 });
      },
    },
  ];
  const onBlur = (): void => void (glass = false);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('blur', onBlur);
  let sight = empire.farSight() > 90 ? 90 : empire.farSight();
  let heavyShown = 0;
  const offRelit = empire.on('relit', (r) => {
    // The answering light: the beam from the lamp that caught, the next lighthouse pencilled in and marked.
    const f = beacons.find((b) => b.id === r.id);
    if (!f) return;
    const next = empire.nextLighthouse();
    horizon.answer({ x: f.x + 0.5, z: f.z + 0.5, head: Math.max(groundAt(f.x, f.z), CLOUD_TOP) + 4.6 }, next ? { id: next.id, x: next.x + 0.5, z: next.z + 0.5 } : null);
    if (next) empire.found(next.id);
  });
  // At the helm the frame's caption holds up each find's name as it comes out of the mist.
  const offFound = empire.on('found', (f) => {
    if (host.jobs.frame.active !== 'helm') return;
    const q = plan.finds.find((p) => p.id === f.id);
    if (!q || naming.length >= 2) return;
    const el = document.createElement('div');
    el.className = 'lc-sea-name';
    el.dataset.ui = 'sea-name';
    el.textContent = lighthouseName(empire, q.id) ?? findName(q);
    el.hidden = true;
    layer.appendChild(el);
    naming.push({ el, at: { x: q.x + 0.5, y: Math.max(groundAt(q.x, q.z), SEA_Y) + 2.2, z: q.z + 0.5 }, age: 0 });
  });
  const offLit = voyage.on('lit', (e) => {
    // Landfall: the pennant goes in where the settler landed, and the view lifts to the whole shore.
    if (relightAt && relightAt.id === e.id && !landings.some((l) => l.id === e.id)) {
      const p = relightAt.shore;
      landings.push({ id: e.id, x: p.x, y: groundAt(p.x, p.z), z: p.z, yaw: 0, pennant: 0.001 });
      keptLandings()[e.id] = { x: p.x, z: p.z };
      lifting = { x: relightAt.lamp.x, z: relightAt.lamp.z };
    }
    relightAt = null;
    keepNow();
  });
  const offRefused = voyage.on('refused', () => host.tell(takesHere()));

  // ── saving ──
  let savedAt = { x: voyage.boat.x, z: voyage.boat.z, h: voyage.boat.heading };
  const keepNow = (): void => {
    host.state.voyage = voyage.snapshot();
    savedAt = { x: voyage.boat.x, z: voyage.boat.z, h: voyage.boat.heading };
    host.keep();
  };
  let since = 0;
  const offMoored = voyage.on('moored', () => keepNow());
  const offJob = host.jobs.frame.onChange((a) => {
    if (a === null) keepNow();
  });


  return {
    voyage,
    helm,
    takeHelm,
    frame(dt) {
      const w = host.world();
      if (w !== world) {
        world = w;
        voyage.world(atSeaOf(w));
        if (crates.length > 0) layCrates(w);
        layPier(w);
      }
      const b = voyage.boat;
      const steering = host.jobs.frame.active === 'helm' && !voyage.course;
      // (Nothing stands over the sea: the one answer to "at a helm", ../at-helm; the guide and the chapter's card wait.)
      const atHelm = host.jobs.frame.active === 'helm';
      if (atHelm !== helmUp) setAtHelm((helmUp = atHelm));
      // The keys line, once a session (order 10): up at her first helm, gone after her first ten seconds under
      // way (or when that helm is left), and never again till the page is opened anew.
      if (!keysSaid.done) {
        if (atHelm) {
          keysSaid.seen = true;
          if (steering && Math.abs(b.speed) > KEYS.way) keysSaid.under += dt;
          if (keysSaid.under >= KEYS.seconds) keysSaid.done = true;
        } else if (keysSaid.seen) keysSaid.done = true;
      }
      const keys = steering && !keysSaid.done;
      if (keys !== keysUp) {
        if (keys) keysLine.textContent = keysText();
        keysLine.classList.toggle('lc-sea-keys-on', (keysUp = keys));
      }
      // Things met at sea (order 07a, ./met/deck): the deck is told where she is; what the thing dealt does to
      // her is handed to the voyage here and only here: its rough patches, its sideways set, her sight.
      const wind = host.wind(b.x, b.z);
      const met = contentOf(empire, deck);
      if (met) {
        const berth = voyage.berth;
        met.step(dt, { x: b.x, z: b.z, heading: b.heading, kind: voyage.craft.kind, helm: voyage.helm, home: { x: berth.x, z: berth.z }, docked: !voyage.helm && voyage.repaired && !voyage.mooring && Math.hypot(b.x - berth.x, b.z - berth.z) <= 8, wind: { x: wind.dirX, z: wind.dirZ }, dark: (x, z) => voyage.darkAt(x, z) });
        // (In place: the voyage reads its own array.)
        const rp = voyage.roughPatches;
        if (rp.length !== 0 || met.effect.patches.length !== 0) rp.splice(0, rp.length, ...met.effect.patches);
      }
      // A crippled ship limps (order 10): her craft's share of its pace, the duel's, read for the ship at the helm.
      (b as Boat).pace = contentOf(empire, duel)?.craftPace(voyage.craft) ?? 1;
      voyage.step(dt, wind);
      const set = met?.effect.set;
      if (set && (set.x !== 0 || set.z !== 0) && voyage.helm && !voyage.course && !voyage.relighting && !voyage.mooring) {
        const nx = b.x + set.x * dt, nz = b.z + set.z * dt;
        // (Sea 14: the set carries her no deeper into another hull than she lies.)
        const [hl, hb] = craftHull(voyage.craft.kind);
        const at = (x: number, z: number): HullBox => ({ x, z, heading: b.heading, long: hl + 2 * HULL_GAP, beam: hb + 2 * HULL_GAP });
        const others = voyage.hulls();
        if (hullFits(voyage.solid, nx, nz, b.heading) && deepestIn(at(nx, nz), others) <= deepestIn(at(b.x, b.z), others) + 1e-9) Object.assign(voyage.boat as Boat, { x: nx, z: nz });
      }
      // Landfall: the relight's shore is remembered while it plays; once the lamp has caught the pennant rises
      // and the view lifts from the helm to the whole shore, where the build bar is (W or a click on her: the helm).
      const rl = voyage.relighting;
      if (rl) relightAt = { id: rl.id, shore: rl.shore, lamp: rl.lamp };
      if (stepsSeen !== host.field.version) {
        stepsSeen = host.field.version;
        steps.length = 0;
        for (const q of stepsOf) if (q.at && host.field.seen(q.f.x, q.f.z)) steps.push(q.at);
      }
      for (const l of landings) if (l.pennant < 1) l.pennant = Math.min(1, l.pennant + dt / 0.9);
      if (atHelm) helmBack = false;
      if (lifting) {
        if (host.jobs.frame.active === 'helm') host.jobs.frame.leave();
        else if (host.jobs.frame.active === null && !view.getEyeCamera()) {
          easeView(lifting.x, lifting.z, 1.9, 1.4);
          lifting = null;
          helmBack = true;
        }
      }
      for (let i = said.length - 1; i >= 0; i--) {
        const q = said[i]!;
        q.age += dt;
        if (q.age >= 2.4) {
          q.el.remove();
          said.splice(i, 1);
          continue;
        }
        const [sx, sy] = view.worldToScreen([q.at.x, q.at.y, q.at.z]);
        q.el.style.transform = `translate(${Math.round(sx)}px, ${Math.round(Math.max(96, sy))}px)`;
      }
      stepView(dt);
      since += dt;
      if (since > 2 && (Math.hypot(b.x - savedAt.x, b.z - savedAt.z) > 1 || Math.abs(b.heading - savedAt.h) > 10)) {
        since = 0;
        keepNow();
      }
      // The bubbles: none at map zoom, while a job runs (or its glide), while flying or the interface is away.
      const cam = view.getCamera();
      const r = view.canvas.getBoundingClientRect();
      const away = host.jobs.frame.active !== null || view.getEyeCamera() !== null || host.hidden() || cam.zoom < Math.max(MAP_ZOOM, flatStart(r.width / Math.max(1, r.height)));
      pillsAway = away;
      // (Sea 16) One boat step at a time: the pier asked for on the beach; the hammer's tag once she lies at her pier.
      if ((boatIn -= dt) <= 0) {
        boatIn = 0.25;
        boatNow = empire.boatSteps();
      }
      stepTow(dt);
      const asked = boatStep()?.step ?? null;
      setBringingIn(!voyage.repaired && asked === 'mend' && !atPier);
      if (layer.dataset.boat !== (asked ?? '')) layer.dataset.boat = asked ?? '';
      const wrecked = !away && !voyage.repaired && empire.chapter >= 3 && !tow;
      const mend = boatNow.find((q) => q.step === 'mend');
      fill(pierB, firstBoat.line('firstboat.pier-word'));
      // (Sea 16b) Never over a square marked for her pier: while the guide marks them it stands above them, its tail
      // on the squares; else over the wreck.
      const marked = lies && wrecked && asked === 'pier' ? markedBox(r) : null;
      place(pierB, lies ? { x: lies.x, y: lies.y + 1.7, z: lies.z } : null, wrecked && asked === 'pier', 100, 0, marked ? [marked.x, marked.top - 2] : null);
      fill(repairB, mend?.stop === 'gold' ? firstBoat.line('firstboat.mend-short-tag', { gold: mend.gold, short: Math.ceil(mend.short) }) : firstBoat.line('firstboat.mend-tag', { gold: empire.boat.cost }));
      place(repairB, lies ? { x: lies.x, y: lies.y + 1.5, z: lies.z } : null, wrecked && asked !== 'pier' && atPier, 100, 16);
      const top = drawnBoat(view.stage);
      fill(wheelB, null);
      const lying = voyage.repaired && !voyage.helm && !voyage.mooring && !voyage.relighting && !voyage.launching && !rowerOut(view.stage) && repairing(view.stage) === null;
      const relight = voyage.offersRelight();
      place(wheelB, top, !away && lying && !relight && kitAboard.oil);
      // The kit's crates: laid out once she is mended and lies at her berth; a carried one is gone from the pier.
      const fitting = voyage.repaired && !voyage.launching && repairing(view.stage) === null;
      if (fitting && crates.length === 0 && KIT_PIECES.some((p) => !kitAboard[p])) layCrates(world);
      for (let i = crates.length - 1; i >= 0; i--) {
        const c = crates[i]!;
        if (c.hop !== null && (c.hop += dt) >= HOP.seconds) c.hop = null;
        if (c.carried === Infinity) crates.splice(i, 1);
      }
      // (Sea 16i) The pier's tags (the kit's and the load's) each stand just over their own crate on a short stalk,
      // stepped aside along the pier when a ship, another bubble or another tag is there (tag-spots.ts).
      type Stood = { tag: Bubble; at: { x: number; y: number; z: number }; sx: number; sy: number; wide: number; tall: number; above?: number };
      const stood: Stood[] = [];
      for (const piece of KIT_PIECES) {
        const c = crates.find((q) => q.piece === piece);
        const tag = tags[piece];
        if (!c || c.carried !== null || away || !fitting) {
          tag.el.hidden = true;
          continue;
        }
        fill(tag, kitLines.line('kit.tag', { name: tagName(piece), gold: KIT[piece] }));
        // (Sea 16) While the lamp oil is her step its tag is the one marked; every other tag is quieter (sea.css,
        // by the layer's `data-boat`), the gun's too.
        tag.el.classList.toggle('lc-sea-asked', asked === 'oil' && piece === 'oil');
        const at = { x: c.x, y: c.y + 0.5, z: c.z };
        const [sx, sy] = view.worldToScreen([at.x, at.y, at.z]);
        // (The asked one has the guide's arrow over its middle, which no other tag covers.)
        stood.push({ tag, at, sx, sy, wide: tag.el.offsetWidth || 120, tall: tag.el.offsetHeight || 26, above: tag.el.classList.contains('lc-sea-asked') ? 30 : 0 });
      }
      // (Lighthouses 05) The price's tags on the pier's end.
      if ((pierIn -= dt) <= 0) {
        pierIn = 0.25;
        pierHas = pierLoads(empire);
      }
      for (const what of CARRIED) {
        const tag = loadTags[what];
        const l = pierHas.find((q) => q.what === what);
        if (!l || l.n <= 0 || !show.pier || away || !loading()) {
          tag.el.hidden = true;
          continue;
        }
        fill(tag, what === 'oil' ? priceLines.line('price.load-oil', { n: l.n, gold: l.gold }) : priceLines.line('price.load-blocks', { n: l.n }));
        const spot = pierSpot(show.pier, what, pierHas.length > 1);
        const at = { x: spot.x, y: pierY + 0.55, z: spot.z };
        const [sx, sy] = view.worldToScreen([at.x, at.y, at.z]);
        stood.push({ tag, at, sx, sy, wide: tag.el.offsetWidth || 160, tall: tag.el.offsetHeight || 26 });
      }
      // (Sea 16j) The gun's price, when its show asks for it on the pier (acts/gun.show.ts `PriceTag.ask`), stands
      // over its own column past the kit's crates, stepped aside with the others.
      const gunEl = layer.querySelector<HTMLButtonElement>('[data-ui="sea-gun"]');
      if (gunEl && gunEl.dataset.stand === 'pier') {
        if (gunAt && !away) {
          const at = { x: gunAt.x, y: gunAt.y + 0.5, z: gunAt.z };
          const [sx, sy] = view.worldToScreen([at.x, at.y, at.z]);
          stood.push({ tag: { el: gunEl, key: 'gun' }, at, sx, sy, wide: gunEl.offsetWidth || 120, tall: gunEl.offsetHeight || 26 });
        } else gunEl.hidden = true;
      }
      for (const el of pierTags) if (el.hidden) drawnSpot.delete(el);
      if (gunEl && (gunEl.hidden || gunEl.dataset.stand !== 'pier')) drawnSpot.delete(gunEl);
      if (stood.length > 0) {
        // What is in the way: every ship on the water as drawn (hull, and sail up to its masthead), and every other
        // bubble standing on the screen (the towns' "Trade", the gun's tag, her own).
        const hulls: Pt[][] = [];
        const ship = (x: number, z: number, heading: number, long: number, beam: number, mastY: number): void => {
          const pts: Pt[] = [];
          for (const p of cornersOf({ id: '', x, z, heading, long, wide: beam, tall: 1.2 })) pts.push(view.worldToScreen(p));
          const a = (heading * Math.PI) / 180, fx = -Math.sin(a), fz = -Math.cos(a);
          for (const i of [-0.3, 0.3]) for (const j of [-1, 1]) {
            const w = beam / 2 + 0.4;
            pts.push(view.worldToScreen([x + fx * long * i - fz * w * j, mastY, z + fz * long * i + fx * w * j]));
          }
          hulls.push(outline(pts));
        };
        const tops = new Map(fleetOf(view.stage).map((s) => [`ship:${s.id}`, s.top.y]));
        for (const h of hullsAfloat()) ship(h.x, h.z, h.heading, h.long, h.beam, tops.get(h.what) ?? SEA_Y + Math.max(3, h.long * 0.7));
        if (voyage.repaired) {
          const [long, beam] = craftHull(voyage.craft.kind);
          ship(voyage.boat.x, voyage.boat.z, voyage.boat.heading, long, beam, top?.y ?? SEA_Y + Math.max(3, long * 0.7));
        }
        const boxes: Box[] = [];
        for (const el of document.querySelectorAll<HTMLElement>('.lc-sea-bubble')) {
          if (el.hidden || pierTags.has(el) || el.dataset.stand === 'pier') continue;
          const b = el.getBoundingClientRect();
          if (b.width > 0) boxes.push({ x0: b.left - r.left, y0: b.top - r.top, x1: b.right - r.left, y1: b.bottom - r.top });
        }
        // (Sea 16j) And what is built by the pier, as drawn: each column from its foot to its top and a roof's height over it.
        for (const c of builtByPier) {
          let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          for (const y of [c.y0 * CELL_H, (c.y1 + 1) * CELL_H + CELL_H * 0.8])
            for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
              const [px, py] = view.worldToScreen([c.x + dx, y, c.z + dz]);
              [x0, y0, x1, y1] = [Math.min(x0, px), Math.min(y0, py), Math.max(x1, px), Math.max(y1, py)];
            }
          // (A little inside the drawn edge: a tag may stand close by, its stalk at the column's foot.)
          if (x1 > x0) boxes.push({ x0: x0 + 3, y0: y0 + 3, x1: x1 - 3, y1: y1 - 3 });
        }
        // Along the pier, each tag kept off the ones stood before it.
        const spots = standAll(stood.map((q) => ({ sx: q.sx, sy: q.sy, wide: q.wide, tall: q.tall, above: q.above ?? 0, kept: keptSpot.get(q.tag.el) ?? null })), { hulls, boxes });
        const ease = Math.min(1, dt * 12);
        stood.forEach((s, i) => {
          const want = spots[i]!;
          keptSpot.set(s.tag.el, want);
          const was = drawnSpot.get(s.tag.el);
          const now: Spot = was
            ? { fly: was.fly + (want.fly - was.fly) * ease, lift: was.lift + (want.lift - was.lift) * ease, lean: was.lean + (want.lean - was.lean) * ease }
            : { ...want };
          drawnSpot.set(s.tag.el, now);
          const lift = Math.round(now.lift);
          place(s.tag, s.at, true, -40, lift);
          s.tag.el.style.setProperty('--lift', `${lift}px`);
          s.tag.el.style.setProperty('--fly', `${Math.round(now.fly)}px`);
          s.tag.el.style.setProperty('--lean', `${Math.round(now.lean)}px`);
        });
      }
      const carry = lying ? voyage.offersCarry() : null;
      fill(carryB, carry ? carryWord(carry) : null);
      place(carryB, top, !away && !!carry);
      fill(relightB, relightHere());
      // (Sea 16h) Over the light it relights, at its lamp: it stays there as the view moves (as the battle's own).
      // With the light off the screen it stands over her, as before (never lost).
      const lit = relight ? voyage.reached : null;
      const lamp = lit ? { x: lit.x + 0.5, y: groundAt(lit.x, lit.z) + 4.8, z: lit.z + 0.5 } : null;
      const lampOn = lamp ? view.worldToScreen([lamp.x, lamp.y, lamp.z]) : null;
      const cv = view.canvas.getBoundingClientRect();
      const shown = lampOn && lampOn[0] > 0 && lampOn[0] < cv.width && lampOn[1] > 0 && lampOn[1] < cv.height;
      place(relightB, shown ? lamp : top, !away && lying && relight);
      // (Fighting 10b) The cursor leads the view: the helm's own eye (stepped before this) turned round her by the
      // look, which the cursor near the screen's left or right edge swings that way, faster nearer the edge, the
      // turn itself eased so it never jolts. Not while the eye glides down, nor till the cursor has moved at this
      // helm, nor with the cursor on a card or a button or off the window. Each new helm starts behind her.
      let helmEye = view.getEyeCamera();
      if (atHelm && helmEye && voyage.helm) {
        look.at += dt;
        const base = look.shown && look.base && sameEye(helmEye, look.shown) ? look.base : helmEye;
        const want = look.armed && look.at > GLIDE_IN && cursor && !cursor.over ? cursorTurn(cursor.x, W()) : 0;
        look.rate += (want - look.rate) * Math.min(1, dt / CURSOR.ease);
        if (Math.abs(look.rate) < 1e-4 && want === 0) look.rate = 0;
        // (Fighting 10c) The aim holds the view: the circle (as last drawn) on a foe's hull or within a hull's
        // length of it, the turn eases to nothing in 0.3 s; off it, back as smoothly. Only a foe the player sees
        // (its middle on the screen): one just past the edge is still turned to.
        // While it holds, the circle is the one under the cursor through the held eye (not as last drawn, which
        // the easing moves): so the hold lets go only when the cursor or the foe moves off, never by its own ease.
        const stillEye = look.frozen ? heldEye(look.frozen, b) : null;
        const seenBy = stillEye ?? look.shown;
        const seen = (f: { x: number; z: number }): boolean => {
          const p = seenBy ? projectEye(seenBy, [f.x, SEA_Y + 0.5, f.z], W(), H()) : null;
          return !!p && p[0] >= 0 && p[0] <= W() && p[1] >= 0 && p[1] <= H();
        };
        const circle = stillEye ? circleThrough(stillEye) : aimDrawn;
        look.hold = aimHoldStep(look.hold, !!circle && !circle.atReach && aimOnFoe(circle, (contentOf(empire, gun)?.foes() ?? []).filter(seen)), dt);
        look.yaw = ((((look.yaw - look.rate * aimHoldTurn(look.hold) * HELM_VIEW.turn * dt) % 360) + 540) % 360) - 180;
        look.base = base;
        helmEye = look.yaw === 0 ? base : turnEye(base, b.x, b.z, look.yaw);
        view.setEyeCamera(helmEye);
        look.shown = helmEye;
      } else Object.assign(look, { yaw: 0, rate: 0, hold: 0, armed: false, at: 0, base: null, shown: null, frozen: null });
      // At the helm: the one ring and the one word, as the helm's eye sees them. (Fighting 10b: never on a foe for
      // the gun; it is aimed by the cursor's circle and fired by a click, and E fires no gun.)
      const helming = host.jobs.frame.active === 'helm' && !!helmEye && !voyage.relighting;
      const got = helming ? offered(acts, actWorld) : null;
      offers = (got?.offers ?? []).filter((o) => o.act.name !== 'gun');
      if (picked !== null && !offers.some((o) => o.target.id === picked)) picked = null;
      const cur = ringedNow();
      // In a fight the view opens to take in the foe that wears the ring, and her (./fight-view.ts): laid over
      // the helm's eye here, after the job's step and before anything is drawn. Not while the frame glides out.
      let eye = helmEye;
      if (helmEye && atHelm && voyage.helm) {
        fightHer = { id: 'her', x: b.x, z: b.z, heading: b.heading, ...FIGHT.her, tall: top ? Math.max(1, top.y - SEA_Y + 0.25) : FIGHT.her.tall };
        // (Two foes: the ringed one is held, and a second that is firing at her while it is near.)
        const foes = got?.foes ?? [];
        // (Fighting 10b) The foe held: one in the gun's reach that lies within 60° of the look's way from her,
        // kept till it is 90° off it or out of reach; the nearest such.
        const off = (f: ActTarget): number => Math.abs(((((headingOf(f.x - b.x, f.z - b.z) - helmEye.yaw) % 360) + 540) % 360) - 180);
        const inReachOf = (f: ActTarget): boolean => Math.hypot(f.x - b.x, f.z - b.z) <= f.reach;
        // (Fighting 10c) While the cursor's circle rests on the held foe it stays held, in reach or not: the view
        // does not let it go and swing away under her aim.
        const kept = foes.find((f) => f.id === fightOn && ((inReachOf(f) && off(f) < 90) || look.hold > 0));
        const on = kept ?? foes.filter((f) => inReachOf(f) && off(f) < 60).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0] ?? null;
        fightOn = on?.id ?? null;
        fightSecond = on ? secondOf(dt, b, foes, on.id, fightSecond) : { id: null, quiet: 0 };
        const second = fightSecond.id === null ? undefined : foes.find((f) => f.id === fightSecond.id);
        fightHeld = on ? [heldOf(on), ...(second ? [heldOf(second)] : [])] : [];
        eye = fight.step(dt, helmEye, W(), H(), fightHer, fightHeld, helm.debug().look.held > 1);
        // (Fighting 10c) The aim holding: the view as it was when the circle came onto the foe (moved with her),
        // eased in and out with the hold, so the fight view's fit does not slide the water under her aim.
        if (look.hold > 0) {
          eye = blendEye(eye, heldEye((look.frozen ??= { eye, x: b.x, z: b.z }), b), 1 - aimHoldTurn(look.hold));
        } else look.frozen = null;
        if (eye !== helmEye) view.setEyeCamera(eye);
        look.shown = eye;
        // A foe firing at her that the view does not show: a mark at the screen's edge points to the nearest.
        let mark: { id: string; d: number; at: { x: number; y: number; turn: number } } | null = null;
        for (const f of foes) {
          if (!f.firing) continue;
          const d = Math.hypot(f.x - b.x, f.z - b.z);
          if (mark && d >= mark.d) continue;
          const at = edgeOf(eye, [f.x, SEA_Y + 0.6, f.z], W(), H());
          if (at) mark = { id: f.id, d, at };
        }
        fightFiring = foes.filter((f) => f.firing).map((f) => f.id);
        fightMark = mark ? mark.id : null;
        if (mark && fightMark) edgeMark.style.transform = `translate(${Math.round(mark.at.x)}px, ${Math.round(mark.at.y)}px) rotate(${mark.at.turn.toFixed(1)}deg)`;
        edgeMark.hidden = !fightMark;
      } else {
        fight.reset();
        fightOn = null;
        fightHer = null;
        fightHeld = [];
        fightSecond = { id: null, quiet: 0 };
        fightMark = null;
        fightFiring = [];
        edgeMark.hidden = true;
      }
      turnback.step(dt, atHelm && voyage.helm && voyage.craft.kind !== 'dinghy' ? { felt: voyage, x: b.x, z: b.z, darkAt: voyage.darkAt } : null, eye, W(), H());
      const hidden: boolean[] = [];
      const pts = cur && eye ? ringPoints(cur, eye, hidden) : null;
      if (cur && eye && pts) {
        const can = cur.act.can(actWorld, cur.target);
        const d = ringPath(pts, hidden);
        ringUnder.setAttribute('d', d);
        ringLine.setAttribute('d', d);
        ringSvg.classList.toggle('lc-sea-ring-lacking', !can);
        ringSvg.style.display = 'block';
        if (ringWas !== cur.target.id) {
          ringSvg.classList.remove('lc-sea-ring-on');
          void ringSvg.getBoundingClientRect();
          ringSvg.classList.add('lc-sea-ring-on');
        }
        setWord(cur.act.word(actWorld, cur.target), can);
        const top = findTop(view.stage, cur.target.id) ?? { x: cur.target.x, y: Math.max(groundAt(cur.target.x, cur.target.z), SEA_Y) + 1.4, z: cur.target.z };
        const sp = eyeToScreen(top, eye);
        // (Kept on the screen: under the top's bar, inside the sides.)
        if (sp) {
          if (wordB.el.hidden) {
            wordB.el.hidden = false;
            wordB.el.classList.remove('lc-sea-pop');
            void wordB.el.offsetWidth;
            wordB.el.classList.add('lc-sea-pop');
          }
          const half = wordB.el.offsetWidth / 2 + 8;
          wordB.el.style.transform = `translate(${Math.round(Math.max(half, Math.min(W() - half, sp[0])))}px, ${Math.round(Math.max(96, sp[1]))}px)`;
        } else wordB.el.hidden = true;
      } else {
        ringSvg.style.display = 'none';
        wordB.el.hidden = true;
      }
      ringWas = cur && pts ? cur.target.id : null;
      drawAim(eye, helming && !!voyage.helm);
      // The shows' lines: over their places as the view in use sees them, the whole pill on the screen (under
      // the top's bar and "Leave", inside the sides, above the bottom line); not while the interface is away
      // (at the helm it is away by design, and the helm's own pills are the sea's: they show).
      for (let i = spoken.length - 1; i >= 0; i--) {
        const q = spoken[i]!;
        q.age += dt;
        if (q.age >= q.life) {
          q.el.remove();
          spoken.splice(i, 1);
          continue;
        }
        const ship = q.follow && q.off ? q.follow() : null;
        if (ship && q.off) {
          q.at.x = ship.x + q.off.x;
          q.at.y = ship.y + q.off.y;
          q.at.z = ship.z + q.off.z;
        }
        const sp = eye ? projectEye(eye, [q.at.x, q.at.y, q.at.z], W(), H()) : (view.worldToScreen([q.at.x, q.at.y, q.at.z]) as [number, number]);
        if (!sp || (host.hidden() && !atHelm)) {
          q.el.hidden = true;
          continue;
        }
        q.el.hidden = false;
        const half = q.el.offsetWidth / 2 + 8, tall = q.el.offsetHeight + q.lift;
        const x = Math.max(half, Math.min(Math.max(half, W() - half), sp[0]));
        const y = Math.max(SAY.top + tall, Math.min(Math.max(SAY.top + tall, H() - SAY.bottom), sp[1]));
        q.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        if (q.age > q.life - 0.25) q.el.style.opacity = '0';
      }
      for (let i = naming.length - 1; i >= 0; i--) {
        const n = naming[i]!;
        n.age += dt;
        const sp = eye && host.jobs.frame.active === 'helm' ? eyeToScreen(n.at, eye) : null;
        if (n.age >= 4 || (n.age > 0.2 && !sp && n.el.hidden)) {
          n.el.remove();
          naming.splice(i, 1);
          continue;
        }
        // (Its four seconds begin as it is first shown; a name off the screen is not written at all.)
        if (sp && sp[0] > 60 && sp[0] < W() - 60 && sp[1] > 110 && sp[1] < H() - 80) {
          if (n.el.hidden) n.age = 0;
          n.el.hidden = false;
          n.el.style.transform = `translate(${Math.round(sp[0])}px, ${Math.round(sp[1])}px)`;
        } else if (!n.el.hidden) n.el.style.transform = sp ? `translate(${Math.round(sp[0])}px, ${Math.round(sp[1])}px)` : n.el.style.transform;
      }
      const tp = torchAt(view.stage);
      if (tp && host.jobs.frame.active === null && !view.getEyeCamera()) {
        const [x, y] = view.worldToScreen([tp.x, tp.y, tp.z]);
        torch.hidden = false;
        torch.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      } else torch.hidden = true;
      // The boat's lamp where she lies: its pool as wide as her lamp is long.
      setLampReach(voyage.repaired ? voyage.lamp : null);
      host.setBoat(voyage.repaired ? { x: b.x, z: b.z } : null);
      // The sea as the mist is told it: the lit lights nearest her, and how heavy the sea is (eased).
      heavyShown += ((voyage.helm ? voyage.heavy : 0) - heavyShown) * Math.min(1, dt * 0.7);
      const lights = [{ x: voyage.berth.x, z: voyage.berth.z, reach: 30 }, ...empire.litWater().map((l) => ({ x: l.x, z: l.z, reach: l.reach ?? 30 }))];
      lights.sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - p.reach - (Math.hypot(q.x - b.x, q.z - b.z) - q.reach));
      setSeaLook({ lights: lights.slice(0, SEA_LIGHTS), heavy: heavyShown });
      // What stands above the mist: through the helm's eye; out of it, only the answering light.
      const sw = W(), sh = H();
      const far = empire.farSight();
      const closed = met?.effect.sight ?? Infinity;
      sight += (Math.min(closed, glass ? far : Math.min(90, far)) - sight) * Math.min(1, dt * 2.5);
      if (eye && host.jobs.frame.active === 'helm') horizon.draw({ w: sw, h: sh, dt, project: (p) => projectEye(eye, p, sw, sh), from: b, sight, things: standing() });
      else if (horizon.answering() && host.jobs.frame.active === null && !eye) {
        const to = horizon.answering()!.id;
        horizon.draw({ w: sw, h: sh, dt, project: (p) => view.worldToScreen([p[0], p[1], p[2]]) as [number, number], from: b, sight: 0, things: standing().filter((s) => s.id === to) });
      } else horizon.clear();
    },
    boat: () => (voyage.repaired ? { x: voyage.boat.x, z: voyage.boat.z } : null),
    sail(find) {
      if (!voyage.repaired) return false;
      if (host.jobs.frame.active !== 'helm' && !takeHelm()) return false;
      voyage.setCourse({ id: find.id, x: find.x, z: find.z });
      return true;
    },
    rehearse() {
      const fire = host.plan.landing.fire;
      const to = beacons.filter((f) => !voyage.isLit(f.id)).sort((a, c) => Math.hypot(a.x - fire.x, a.z - fire.z) - Math.hypot(c.x - fire.x, c.z - fire.z))[0];
      horizon.answer({ x: fire.x + 0.5, z: fire.z + 0.5, head: Math.max(groundAt(fire.x, fire.z), CLOUD_TOP) + 2.4 }, to ? { id: to.id, x: to.x + 0.5, z: to.z + 0.5 } : null);
    },
    debug: () => {
      const cur = ringedNow();
      return {
        standing: horizon.drawn(),
        sight,
        answering: horizon.answering(),
        marks: seaMarks(view.stage),
        act: cur ? { id: cur.target.id, name: cur.act.name, word: cur.act.word(actWorld, cur.target), can: cur.act.can(actWorld, cur.target) } : null,
        look: { yaw: look.yaw, rate: look.rate, hold: look.hold, cursor: cursor ? { ...cursor } : null },
        aim: aimDrawn ? { ...aimDrawn } : null,
        foes: (contentOf(empire, gun)?.foes() ?? []).map((f) => ({ id: f.id, x: f.x, z: f.z, heading: f.heading })),
        falls: {
          hers: (contentOf(empire, gun)?.falls ?? []).map((f) => ({ at: f.at, hit: f.hit })),
          theirs: (contentOf(empire, duel)?.falls ?? []).map((f) => ({ at: f.at, hit: f.hit })),
          rings: (contentOf(empire, duel)?.rings() ?? []).map((r) => ({ foe: r.foe, x: r.x, z: r.z, r: r.r, in: r.in, closing: r.closing })),
          hull: contentOf(empire, duel)?.hull(voyage.craft as Parameters<Duel['hull']>[0]) ?? null,
        },
        fight: { ...fight.debug(), mark: fightMark, firing: fightFiring, her: fightHer ? screenBox(cornersOf(fightHer)) : null, foes: fightHeld.map((q) => ({ id: q.id, box: screenBox(cornersOf(q)) })) },
        reach: offers.map((o) => o.target.id),
        kit: { ...kitAboard },
        landings: landings.map((l) => ({ ...l })),
        steps: steps.map((p) => ({ ...p })),
        crates: crates.map((c) => ({ piece: c.piece, x: c.x, y: c.y, z: c.z, carried: c.carried })),
        finds: plan.finds.map((f) => ({ id: f.id, kind: f.kind, x: f.x, z: f.z })),
      };
    },
    dispose() {
      offFound();
      offRelit();
      offHerTap();
      offPierTap();
      offMistTap();
      setAtHelm(false);
      setBringingIn(false);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('blur', lostCursor);
      document.removeEventListener('pointermove', onCursor);
      document.removeEventListener('pointerout', offCursor);
      horizon.dispose();
      setSeaLook(null);
      setLampReach(null);
      offLit();
      offRefused();
      offMoored();
      offJob();
      if (host.jobs.frame.active === 'helm') host.jobs.frame.leave();
      useSea(view.stage, null);
      for (const q of spoken.splice(0)) q.el.remove();
      layer.remove();
    },
  };
}
