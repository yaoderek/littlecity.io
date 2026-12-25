// Prepared scenes (dev only): a throwaway empire that opens already set up at a mechanic, so it can be
// tried in ten seconds instead of played to for ten minutes. Owner: whoever adds a mechanic adds a scene.
//
//   ?empire=new&ready=<scene>[&seed=N][&at=day|dusk|night|dawn][&season=…][&weather=…]
//   ?empire=scenes   the list of scenes, each a link
//
// Reached only from bootLights (src/app/lights.ts, one marked call, a dynamic import: Free build never
// loads this file). Every scene is made the honest way, so it is a true game state that plays on from
// there: real block edits on the generated world (the scenario builder's TownBuilder: canApply/applyEdit,
// with the light's own build gate on), the rules' real calls (see, tick with the sky, buySpecial,
// feedFire, gather, jobPaid, found, repairBoat), the rules' snapshot written as the shell writes it, and
// the sky set through `state.sky` (the shell's own start). The few numbers written straight into the
// snapshot are named where they are written (WRITTEN): the gold and blocks in hand, and the save's clock.
//
// Adding a scene: one entry in SCENES (its name, what is seen in its first ten seconds, how it is made),
// and a test in lights-ready.test.ts that builds it headlessly and checks what it promises.
// Or, editing no list: a file `<name>.scene.ts` under src/life/lights/** or src/app/ready/** (./ready/scene.ts
// says how); FOUND below holds them, after SCENES in the list.

import { columnIndex, key, keyX, keyZ } from '@/core/grid';
import type { World } from '@/core/world';
import { shoreRock } from '@/life/lights/shore/rock';
import { lightsOf, maskOf, mayBuild, TETHER, type Light, type LightField } from '@/empire/light';
import { createEmpire, type Empire, type ProducerKind } from '@/empire/lights-api';
import { standingLights } from '@/empire/lights/lighthouses/goals';
import { FIRST_DARK, skyAt } from '@/empire/lights/sky';
import { FIND_REACH } from '@/world/big/finds';
import { contentOf } from '@/empire/lights/shared/content';
import rescueRules from '@/life/lights/sea/rescue/rescue.rules';
import { hullFits } from '@/empire/voyage/sailing';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { partPhases } from '@/life/signals';
import { createDistrictResolver, type DressFocus } from '@/resolve/districts';
import { resolveDressing } from '@/resolve/index';
import type { StagedResolver } from '@/resolve/staged';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { TownBuilder } from '@/scenario/builder';
import { TIME } from '@/style/time';
import { EMPIRE_SIZE, generateEmpireWorld, LANDING, type EmpireWorld } from '@/world/big/empire-world';
import { layRuins } from '@/world/big/ruins';
import { setBuildGate } from '@/world/world';
import { FIRST_EVENING, FIRST_YEAR, relitIn, type LightsBoot } from './lights';
import { worksScene, WORKS_SCENE } from './ready/pieces';
import { chainsScene, CHAINS_SCENE } from './ready/work';
import { SHIP_SCENES, shipScene, type ShipSceneId } from './ready/ships'; // Ships (Stage 4): the shipyard, the launch, a route
import { NATION_SCENES, nationScene, type After, type NationSceneId } from './ready/nations'; // Nations (Stage 5a): their coast, noticed, an assault
import { BRIDGE_SCENE, bridgeScene } from './ready/pieces5'; // Pieces (Stage 5a): a bridge
import { BATTLE_AS, BATTLE_SCENES, battleScene, type BattleSceneId } from './ready/battle'; // Fighting: the fleet at the helm; the old fight's three open as the new fight's scenes
import { collectExports } from '@/core/discover';
import { pastMarks } from '@/life/lights/home/scenes/settlers.scene';
import { PAST_STALL } from '@/life/lights/home/scenes/first-sale.scene';
import { isFoundScene, type FoundScene, type SceneHandle, type SceneKit } from './ready/scene'; // Scenes found by file name (*.scene.ts)
import { bakesAt } from '@/rules/life/L23.jobs.rule'; // (Platform 15b) the shop's roll, so the market keeps a shopkeeper

// ── the list ─────────────────────────────────────────────────────────────────────────────────────────

export type SceneId = 'fresh' | 'night' | 'town' | 'voyage' | 'beacon' | 'away' | 'raid-cannon' | 'trader' | 'chains' | 'works' | 'bridge' | ShipSceneId | NationSceneId | BattleSceneId;

export interface Scene {
  id: SceneId;
  name: string;
  /** What is seen in the first ten seconds (one line, the list's). */
  sees: string;
  /** Not made yet: why, and what fills it in (the list shows it greyed). */
  stub?: string;
}

/**
 * Every scene, in the order the list shows them. A new owner adds a scene here (and its maker below).
 * (Platform 06: and 'fresh', not in the list, is the base a scene file starts from to open on the landing
 * exactly as a new Empire gets it, nothing built: the opening plays as it does for a new player.)
 */
export const SCENES: readonly Scene[] = [
  { id: 'night', name: 'The first night', sees: 'Night falling on the first house by the fire: its roof has ended chapter 1 (Slice 04), so no spars wait on the sand.' },
  { id: 'town', name: 'A chapter 2 town', sees: 'Early morning in a town of two dozen: a market about to open, ripe bubbles, every place at work, a settlers’ sail coming, a tree and a fish from teaching.' },
  { id: 'voyage', name: 'Into the mist', sees: 'Chapter 3: the boat mended at her berth with the wheel bubble, 1,200 gold, a wreck found on the map to salvage.' },
  { id: 'beacon', name: 'The dead beacon', sees: 'The boat lying off the dead beacon with Relight offered, and the gold to pay for it.' },
  CHAINS_SCENE,
  WORKS_SCENE,
  { id: 'away', name: 'Back after two hours', sees: 'The town as you left it two hours ago: the return plays, the roofs give up their coins.' },
  { id: 'trader', name: 'A trader at the shore', sees: 'Chapter 4: the survivor town met, her trader’s cog coming in to your pier within ten seconds; 600 gold and a producer at work, so both her deals can be done.' },
  { id: 'raid-cannon', name: 'A raid, the Cannon by the shore', sees: 'Chapter 4, the town friendly: its warning and sails out of the mist within ten seconds; a Cannon by the shore, one Lightning held, 300 gold.' },
  ...SHIP_SCENES, // Ships (Stage 4): ./ready/ships.ts
  ...NATION_SCENES, // Nations (Stage 5a): ./ready/nations.ts
  BRIDGE_SCENE, // Pieces (Stage 5a): ./ready/pieces5.ts
  ...BATTLE_SCENES, // Battle (Stage 5a): ./ready/battle.ts
];

/** The scenes found by file name (`*.scene.ts`, ./ready/scene.ts), sorted by file. Nobody edits a list. */
export const FOUND: readonly FoundScene[] = collectFound(
  import.meta.glob(['/src/life/lights/**/*.scene.ts', '/src/app/ready/**/*.scene.ts'], { eager: true }),
);

export function collectFound(modules: Record<string, unknown>): FoundScene[] {
  const found = collectExports(modules, isFoundScene).map((f) => f.item);
  const ids = new Set<string>(SCENES.map((s) => s.id));
  for (const f of found) {
    if (ids.has(f.id)) throw new Error(`two prepared scenes are called '${f.id}'`);
    ids.add(f.id);
  }
  return found;
}

// ── the town (drawn on seed 7's landing, the fire at 72,93; turned to fit other seeds) ────────────────

export type PieceKind = 'house' | 'plaza' | 'garden' | 'path' | 'stall' | 'fountain' | 'windmill' | 'tree' | 'dock';
export interface Piece {
  id: string;
  kind: PieceKind;
  /** Columns (seed 7's, absolute). */
  cols: readonly (readonly [number, number])[];
  floors?: number;
  color?: number;
  /** When it is built: the first house (chapter 1), the town (chapter 2's dawn), the last house (at the open). */
  phase: 'first' | 'town' | 'last';
  /** A piece the scene cannot do without (the fit weighs it). */
  key?: boolean;
  /** (Platform 15b) A shop that keeps a shopkeeper, not a baker (see Stage.put). */
  keeper?: boolean;
}

const FIRE7 = { x: 72, z: 93 };
const rect = (x0: number, z0: number, x1: number, z1: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) out.push([x, z]);
  return out;
};

/**
 * The town, as a player would lay it on the terrace round the fire and the flat land east of it: a street
 * south of the fire, a market plaza with two stalls and a fountain, two shops opening onto it, cottages in two
 * rows, a windmill with its wheat field and an orchard on the low ground, a pier off the west beach, trees.
 * Houses keep a column apart so each stays its own house.
 */
export const TOWN: readonly Piece[] = [
  // Chapter 1: the first roof, by the fire. (Platform 06: it stood across the street at 68,96, where landing 3's strand
  // lies; it stands on the fire's far side, clear of a scene's own second house.)
  { id: 'h1', kind: 'house', cols: rect(78, 91, 79, 92), floors: 1, color: 2, phase: 'first', key: true },
  // Streets and the lane.
  { id: 'street', kind: 'path', cols: rect(65, 95, 88, 95), phase: 'town' },
  { id: 'street-b', kind: 'path', cols: rect(73, 96, 73, 102), phase: 'town' },
  { id: 'lane', kind: 'path', cols: rect(66, 99, 72, 99), phase: 'town' },
  { id: 'to-pier', kind: 'path', cols: rect(60, 95, 64, 95), phase: 'town' },
  // The market.
  { id: 'plaza', kind: 'plaza', cols: rect(74, 96, 77, 99), phase: 'town', key: true },
  { id: 'stall-1', kind: 'stall', cols: [[74, 96]], phase: 'town', key: true },
  { id: 'stall-2', kind: 'stall', cols: [[77, 96]], phase: 'town', key: true },
  { id: 'fountain', kind: 'fountain', cols: [[76, 99]], phase: 'town' },
  { id: 'shop-1', kind: 'house', cols: rect(74, 100, 75, 100), floors: 2, color: 5, phase: 'town', key: true },
  { id: 'shop-2', kind: 'house', cols: rect(78, 97, 78, 98), floors: 2, color: 1, phase: 'town', key: true, keeper: true },
  // Cottages.
  { id: 'h2', kind: 'house', cols: rect(65, 96, 66, 97), floors: 2, color: 6, phase: 'town', key: true },
  // (Platform 06: by the fire's other side, as near it as it was, so the town goes up in the same order.)
  { id: 'h3', kind: 'house', cols: [[75, 92], [76, 92], [75, 91], [76, 91]], floors: 1, color: 4, phase: 'town', key: true },
  { id: 'h4', kind: 'house', cols: rect(68, 100, 69, 101), floors: 2, color: 0, phase: 'town', key: true },
  { id: 'h5', kind: 'house', cols: rect(71, 100, 72, 101), floors: 1, color: 3, phase: 'town', key: true },
  { id: 'h6', kind: 'house', cols: rect(82, 91, 83, 92), floors: 1, color: 7, phase: 'town', key: true },
  { id: 'h7', kind: 'house', cols: rect(85, 91, 86, 92), floors: 1, color: 2, phase: 'town', key: true },
  // The mill and its wheat, the orchard.
  { id: 'mill', kind: 'windmill', cols: [[84, 97]], floors: 2, phase: 'town', key: true },
  { id: 'field', kind: 'garden', cols: rect(80, 96, 83, 98), phase: 'town', key: true },
  ...[79, 81, 83].flatMap((x) => [101, 103].map((z): Piece => ({ id: `orchard-${x}-${z}`, kind: 'tree', cols: [[x, z]], phase: 'town', key: true }))),
  // The pier off the west beach, and its fisher's cottage.
  ...[57, 58, 59].map((x): Piece => ({ id: `pier-${x}`, kind: 'dock', cols: [[x, 96]], phase: 'town' })),
  { id: 'cottage', kind: 'house', cols: rect(62, 96, 63, 97), floors: 1, color: 6, phase: 'town' },
  // Trees in the yards and along the street (two of them felled by hand before the scene opens).
  { id: 'tree-a', kind: 'tree', cols: [[67, 98]], phase: 'town' },
  { id: 'tree-b', kind: 'tree', cols: [[70, 98]], phase: 'town' },
  { id: 'tree-c', kind: 'tree', cols: [[79, 94]], phase: 'town' },
  { id: 'tree-d', kind: 'tree', cols: [[87, 94]], phase: 'town' },
  { id: 'tree-e', kind: 'tree', cols: [[76, 102]], phase: 'town' },
  { id: 'tree-f', kind: 'tree', cols: [[66, 101]], phase: 'town' },
  // The last house: built as the scene opens and left empty, for the next boat's settlers. Only the first is
  // built; the other two lots still count when the scene's site is chosen (`score` below), so they stay.
  { id: 'last-orchard', kind: 'house', cols: rect(84, 100, 85, 101), floors: 2, color: 4, phase: 'last' },
  { id: 'last-south', kind: 'house', cols: rect(74, 102, 75, 103), floors: 2, color: 0, phase: 'last' },
  { id: 'last-east', kind: 'house', cols: rect(86, 96, 87, 97), floors: 2, color: 3, phase: 'last' },
];

/** The trees felled by hand before the scene opens (one more of each job teaches its trade). */
const FELLED = ['tree-e', 'tree-f'];

/** A turn of the plan: rotation (quarter turns), mirror, offset, applied to fire-relative columns. */
interface Turn {
  r: number;
  m: boolean;
  ox: number;
  oz: number;
}
const place = (t: Turn, fire: { x: number; z: number }, [x, z]: readonly [number, number]): [number, number] => {
  let dx = x - FIRE7.x;
  let dz = z - FIRE7.z;
  if (t.m) dx = -dx;
  for (let i = 0; i < t.r; i++) [dx, dz] = [-dz, dx];
  return [fire.x + dx + t.ox, fire.z + dz + t.oz];
};

interface Ground {
  height: Uint8Array;
  blocked: (x: number, z: number) => boolean;
  size: number;
}
const heightOf = (g: Ground, x: number, z: number): number => (x < 0 || z < 0 || x >= g.size || z >= g.size ? 0 : g.height[x + z * g.size]!);

/** Does a piece fit at these columns? Buildings and floors on one level of land, docks on open water off it. */
function fits(g: Ground, p: Piece, cols: readonly (readonly [number, number])[]): boolean {
  // A path goes where it can (round a tree, short of the fire).
  if (p.kind === 'path') return pathCols(g, [...cols] as [number, number][]).length * 2 >= cols.length && cols.length > 0;
  // (World 12) A dock within three columns of land (a pier off a beach), never adrift out in a bay.
  if (p.kind === 'dock') return cols.every(([x, z]) => heightOf(g, x, z) === 0 && !g.blocked(x, z) && landNear(g, x, z, 3));
  const h = heightOf(g, cols[0]![0], cols[0]![1]);
  if (h === 0) return false;
  for (const [x, z] of cols) {
    if (g.blocked(x, z)) return false;
    const hz = heightOf(g, x, z);
    if (hz === 0) return false;
    if (p.kind !== 'tree' && hz !== h) return false;
  }
  return true;
}

const landNear = (g: Ground, x: number, z: number, r: number): boolean => {
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (heightOf(g, x + dx, z + dz) > 0) return true;
  return false;
};

const pathCols = (g: Ground, cols: [number, number][]): [number, number][] => cols.filter(([x, z]) => heightOf(g, x, z) > 0 && !g.blocked(x, z));

/** The turn of the plan that fits the landing best (seed 7: as drawn). */
function bestTurn(g: Ground, fire: { x: number; z: number }): Turn {
  let best: Turn = { r: 0, m: false, ox: 0, oz: 0 };
  let bestScore = -Infinity;
  for (let r = 0; r < 4; r++)
    for (const m of [false, true])
      for (const oz of [0, -1, 1, -2, 2])
        for (const ox of [0, -1, 1, -2, 2]) {
          const t = { r, m, ox, oz };
          let score = -(Math.abs(ox) + Math.abs(oz)) * 0.01;
          for (const p of TOWN) if (fits(g, p, p.cols.map((c) => place(t, fire, c)))) score += p.key ? 10 : 1;
          if (score > bestScore + 1e-9) {
            bestScore = score;
            best = t;
          }
        }
  return best;
}

// ── the stage: a world being built and an empire playing it, headless ─────────────────────────────────

/** The sky's phase `played` seconds into a game that began as a new empire does (FIRST_EVENING before dusk). */
export function phaseAt(played: number): number {
  const loop = TIME.day + TIME.dusk + TIME.night + TIME.dawn;
  const p = partPhases();
  return (((p.dusk.start - FIRST_EVENING / loop + played / loop) % 1) + 1) % 1;
}

/** Where `&at=` puts the sky: a good moment of each part. */
export function phaseOfPart(part: string): number | null {
  const p = partPhases();
  const at: Record<string, [keyof typeof p, number]> = { day: ['day', 0.3], dusk: ['dusk', 0.5], night: ['night', 0.4], dawn: ['dawn', 0.6] };
  const a = at[part];
  if (!a) return null;
  const r = p[a[0]];
  return r.start + (r.end - r.start) * a[1];
}

interface Plans {
  world: World;
  shape: ShapePlan;
  dressing: DressingPlan;
}

/** (Exported for the scenes of ./ready/.) */
export class Stage {
  readonly g: EmpireWorld;
  readonly seed: number;
  readonly fire: { x: number; z: number };
  readonly b: TownBuilder;
  readonly seen: Uint8Array;
  readonly field: LightField;
  readonly great: Light[];
  e: Empire;
  play = 0;
  clock = 0;
  readonly jobs: Record<string, unknown> = {};
  /** Where each piece of the plan was put (columns), for the scenes. */
  readonly at = new Map<string, [number, number][]>();
  /** What the empire last saw. */
  plans: Plans | null = null;
  private readonly turn: Turn;
  private readonly ground: Ground;
  /**
   * (Home 06a2.) The town is worked out as the page works it out (src/app/game.ts): district by district, so a
   * town-wide rule (the Lookout cottage: a house on its district's highest ground) answers here as it will in
   * the page. Worked out over the whole world it answered otherwise, and the page then made at its first look a
   * Discovery the scene never had (`ready=first-sale` opened with its prize in gold already on the bar).
   */
  private readonly resolver: StagedResolver;
  /** (Platform 14e) The dressing worked out for each shape the Stage looked at (a look again at one is not dressed again). */
  private readonly dressings = new WeakMap<ShapePlan, DressingPlan>();

  constructor(seed: number) {
    this.seed = seed;
    // (Platform 06: on the landing a new Empire gets, so a scene is what a player has.)
    const g = generateEmpireWorld(seed, { landing: LANDING });
    // (Home 35) Its ruins as the page lays them when it opens.
    this.g = { ...g, ...layRuins({ ...g, state: {} }) };
    this.fire = this.g.plan.landing.fire;
    // (Platform 14c) The game the scene is handed to takes its districts as worked out here, not again.
    // (Platform 14e) Only those round the fire and those the scene holds are worked out and dressed here (`stageFocus`);
    // the far ones are lent waiting, and the game works them out after its first frame.
    this.resolver = createDistrictResolver(this.g.terrain, {}, true, stageFocus(this));
    this.b = new TownBuilder(this.g.world, this.g.terrain, 'lights-ready');
    this.seen = new Uint8Array(EMPIRE_SIZE * EMPIRE_SIZE);
    this.great = [{ id: 'fire', x: this.fire.x, z: this.fire.z, great: true, reach: 10 }];
    this.field = maskOf(EMPIRE_SIZE, this.great, this.seen);
    // What the town must leave alone: the fire's ring, the beach the wreck and its cargo lie on.
    const beach = layBeach(this.g.terrain, this.g.plan.landing, seed);
    // (Platform 06: a thing on the strand keeps only its own level clear; the town's ground above it stays the town's.)
    const level = (x: number, z: number): number => this.g.terrain.height[Math.floor(x) + Math.floor(z) * EMPIRE_SIZE] ?? 0;
    const keepOff: { x: number; z: number; r: number; h?: number }[] = [
      { x: this.fire.x + 0.5, z: this.fire.z + 0.5, r: 2 },
      { x: beach.wreck.x, z: beach.wreck.z, r: 3 },
      ...[...beach.pile.map((p) => p.at), ...beach.strewn.map((p) => p.at), ...beach.stand].map((p) => ({ x: p.x, z: p.z, r: 1.2, h: level(p.x, p.z) })),
    ];
    const world = this.g.world;
    const taken = new Set<number>();
    for (const c of world.blocks.keys()) taken.add(keyX(c) + keyZ(c) * EMPIRE_SIZE);
    this.ground = {
      height: this.g.terrain.height,
      size: EMPIRE_SIZE,
      blocked: (x, z) => taken.has(x + z * EMPIRE_SIZE) || keepOff.some((k) => Math.hypot(x + 0.5 - k.x, z + 0.5 - k.z) < k.r && (k.h === undefined || k.h === level(x, z))),
    };
    this.turn = bestTurn(this.ground, this.fire);
    this.e = this.fresh(null);
    this.look();
  }

  fresh(snapshot: unknown): Empire {
    const e = createEmpire(this.seed, snapshot, this.clock);
    e.setFire(this.fire.x, this.fire.z);
    // (Lighthouses 10) The lights that stand: src/app/lights.ts takes the others out as it boots.
    const plan = standingLights(this.g.plan, relitIn(snapshot));
    e.setFinds(plan.finds);
    e.setLighthouses(plan.lighthouses ?? []);
    // (Stage 3: the world's survivor towns, as the shell gives them at boot.)
    e.setTowns(this.g.plan.towns ?? []);
    // (Nations, Stage 5a: the forts, as the shell gives them at boot.)
    e.setNations((this.g.plan.nations ?? []).map((n) => ({ id: n.id, x: n.x, z: n.z })));
    return e;
  }

  /** The world as it stands now, worked out (the same resolve the game runs), and shown to the empire with the light. */
  look(): Plans {
    const world = this.b.world;
    // (Platform 14e) Again while the light takes in districts the Stage had left waiting (their buildings light too).
    for (let i = 0; i < 4; i++) {
      const shape = this.resolver.update(world);
      if (this.plans && this.plans.world === world && this.plans.shape === shape) break;
      let dressing = this.dressings.get(shape);
      if (!dressing) {
        const got = this.resolver.poll();
        dressing = got && got.shape === shape ? got.dressing : resolveDressing(shape);
        this.dressings.set(shape, dressing);
      }
      this.plans = { world, shape, dressing };
      this.field.setLights(lightsOf(world, shape, this.great, this.g.plan.towns ?? []));
    }
    const { shape, dressing } = this.plans!;
    this.field.setLights(lightsOf(world, shape, this.great, this.g.plan.towns ?? []));
    this.e.see(world, shape, dressing, this.field);
    return this.plans!;
  }

  /** Plays `seconds`, a quarter second at a time, the sky reported as the shell reports it. */
  tick(seconds: number, each?: () => void): void {
    const end = this.play + seconds;
    while (this.play < end - 1e-9) {
      this.play += 0.25;
      this.clock += 250;
      const k = skyAt(this.play);
      this.e.sky(k.part, k.progress);
      this.e.tick(this.clock, this.play);
      each?.();
    }
  }
  tickTo(played: number, each?: () => void): void {
    if (played > this.play) this.tick(played - this.play, each);
  }

  /**
   * WRITTEN: gold and blocks put straight into the rules' snapshot (what a player would have earned and bought
   * between the pieces; buying 80 blocks one at a time at the rules' rising price is not a thing a player does).
   */
  grant(o: { gold?: number; blocks?: number; setGold?: number; setBlocks?: number }): void {
    const s = this.e.snapshot() as { gold: number; blocksIn: number };
    if (o.gold) s.gold += o.gold;
    if (o.blocks) s.blocksIn += o.blocks;
    if (o.setGold !== undefined) s.gold = o.setGold;
    if (o.setBlocks !== undefined) s.blocksIn += o.setBlocks - this.e.blocks;
    this.e = this.fresh(s);
    this.look();
  }

  /** Builds the fire up a level (the rules' price), its new light in the fire's place. */
  feedFire(): boolean {
    const l = this.e.feedFire();
    if (!l) return false;
    this.great[0] = { ...l, id: 'fire', x: this.fire.x, z: this.fire.z, great: true };
    this.look();
    return true;
  }

  /** The columns of a piece on this landing. */
  colsOf(p: Piece): [number, number][] {
    const cols = p.cols.map((c) => place(this.turn, this.fire, c));
    return p.kind === 'path' ? pathCols(this.ground, cols) : cols;
  }

  /** Would every one of these pieces fit where it is asked for, all on one level of land? */
  fitsAll(pieces: readonly Piece[]): boolean {
    const levels = new Set(pieces.flatMap((p) => this.colsOf(p).map(([x, z]) => heightOf(this.ground, x, z))));
    return levels.size === 1 && pieces.every((p) => fits(this.ground, p, this.colsOf(p)));
  }

  /** Builds pieces by real edits, the light's gate on: nearest the fire first, again until nothing more goes up. */
  build(pieces: readonly Piece[], b: TownBuilder = this.b): string[] {
    const left = pieces.filter((p) => fits(this.ground, p, this.colsOf(p)));
    left.sort((a, c) => this.far(a) - this.far(c));
    const built: string[] = [];
    setBuildGate((edit) => mayBuild(this.field, edit));
    try {
      for (let more = true; more && left.length; ) {
        more = false;
        for (let i = 0; i < left.length; i++) {
          const p = left[i]!;
          const was = b.world;
          try {
            this.put(b, p);
          } catch {
            b.world = was;
            continue;
          }
          built.push(p.id);
          this.at.set(p.id, this.colsOf(p));
          left.splice(i--, 1);
          more = true;
          // A building's own light opens the land beside it for the next.
          if (b === this.b && p.kind === 'house') this.relight();
        }
      }
    } finally {
      setBuildGate(null);
    }
    return built;
  }
  private far(p: Piece): number {
    const [x, z] = this.colsOf(p)[0]!;
    return Math.hypot(x - this.fire.x, z - this.fire.z);
  }
  private relight(): void {
    const world = this.b.world;
    // (Platform 14e) Again while the light takes in districts left waiting (see look).
    for (let i = 0, v = -1; i < 4 && v !== this.field.version; i++) {
      v = this.field.version;
      const shape = this.resolver.update(world);
      this.field.setLights(lightsOf(world, shape, this.great, this.g.plan.towns ?? []));
    }
  }
  private put(b: TownBuilder, p: Piece): void {
    const cols = this.colsOf(p);
    // (Platform 15b) A shop's baker or shopkeeper is rolled on its id, the number of its first block (L23), and a shop
    // with a baker is a bakery. The world's own pieces come first, so the roll moves whenever the world gains some:
    // after World 07's places both plaza shops rolled a baker, and the market showed two bakeries and no shop. A
    // keeper's first block takes the next number that rolls a shopkeeper (numbers skipped, as when a player takes a
    // piece back up), so the market always has its shop beside its bakery.
    if (p.keeper) while (bakesAt(b.world.seed, b.world.nextSeq)) b.world = { ...b.world, nextSeq: b.world.nextSeq + 1 };
    for (const [x, z] of cols) {
      switch (p.kind) {
        case 'house':
          for (let f = 0, y = b.onTerrain(x, z); f < (p.floors ?? 1); f++) b.block('house', x, y + f, z, { color: p.color ?? 'auto' });
          break;
        case 'plaza':
        case 'garden':
        case 'path':
          b.floor(p.kind, x, z);
          break;
        case 'dock':
          b.block('dock', x, 0, z);
          break;
        case 'windmill':
          for (let f = 0; f < (p.floors ?? 1); f++) b.put('windmill', x, z);
          break;
        default:
          b.put(p.kind, x, z);
      }
    }
  }

  /** A producer of a kind, and whether its bubble is ripe. */
  ripeOf(kind: ProducerKind): string | null {
    return this.e.ripe().find((r) => r.kind === kind)?.key ?? null;
  }
}

/**
 * (Platform 14e) The Stage's own focus (src/resolve/districts.ts). Only the districts the scene's rules read are worked
 * out and dressed: the player's pieces (numbered from the generated world's count), land clear in the Stage's light,
 * and land within TETHER of a great light (a building there is a light of the player's: `lightsOf`, and the field's
 * tether). The rest is lent waiting, and the game works out what is round her at its start, the far rest after.
 */
function stageFocus(st: Stage): DressFocus {
  const from = st.g.world.nextSeq;
  const mine = new WeakMap<World, boolean>();
  const near = (b: readonly [number, number, number, number], x: number, z: number, r: number): boolean => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3])) <= r;
  return {
    lazyShapes: true,
    shapeNear: 0,
    dressNear: 0,
    at: () => ({ x: st.fire.x, z: st.fire.z }),
    keepVersion: () => st.field.version,
    keep: (w, box) => {
      let got = mine.get(w);
      if (got === undefined) {
        got = false;
        for (const b of w.blocks.values()) if (b.seq >= from) got = true;
        mine.set(w, got);
      }
      if (got) return true;
      if (st.great.some((g) => !g.asleep && near(box, g.x, g.z, TETHER + 1))) return true;
      const [x0, z0, x1, z1] = box;
      for (let z = Math.max(0, z0); z < z1; z += 2) for (let x = Math.max(0, x0); x < x1; x += 2) if (st.field.clear(x, z)) return true;
      return false;
    },
  };
}

// ── the scenes ───────────────────────────────────────────────────────────────────────────────────────

/** What a scene hands the shell: the boot, and where the camera looks once the page is up. */
export interface Ready {
  boot: LightsBoot;
  /** The camera, once the page is up (grid units); `on: 'shell'`: left where the shell puts it (the opening's). */
  look: { x: number; z: number; zoom: number; on?: 'boat' | 'shell' };
  /** (Nations, Stage 5a) Done so many seconds after the page is up: the camera moved. */
  after?: readonly After[];
  /** The town's pieces by id (columns), for the tests. */
  at: ReadonlyMap<string, [number, number][]>;
  /** (A scene found by file name) Done once in the page, once the camera is on the thing. */
  up?: (lc: SceneHandle) => void;
}

/** Seconds of play when the chapter 2 town opens: the third town day's late dawn, the market 8 s off. */
export const TOWN_OPENS = 3 * 480 + 232;

/** The first night: one house, played to the moment the night falls. */
export function night(st: Stage): void {
  st.build(TOWN.filter((p) => p.phase === 'first'));
  st.look();
  st.tickTo(FIRST_DARK + 1);
}

/** Chapter 2's town, up to the moment it opens. */
export function town(st: Stage): { last: string | null } {
  night(st);
  // The first night passes; dawn, chapter 2.
  st.tickTo(200);
  // What the player earned and bought meanwhile (WRITTEN, see grant), then the specials bought and the fire built up.
  st.grant({ gold: 1200, blocks: 120 });
  for (const p of ['stall', 'stall', 'windmill', 'fountain'] as const) st.e.buySpecial(p);
  st.feedFire();
  st.feedFire();
  // (Home 06b4) The wheat field with its mill, and the orchard's six trees, each go up as one group, a few columns
  // off where seed 7's stand when the landing has no room there (seed 12), as a player would place them, so the
  // town makes its three goods.
  const groups = [TOWN.filter((p) => p.id === 'field' || p.id === 'mill'), TOWN.filter((p) => p.id.startsWith('orchard-'))];
  const grouped = new Set(groups.flat().map((p) => p.id));
  st.build(TOWN.filter((p) => p.phase === 'town' && !grouped.has(p.id)));
  for (const g of groups) nudge(st, g);
  st.look();
  // Play on to the third town day, a bubble tapped now and then so they hang at different sizes.
  st.tickTo(TOWN_OPENS - 420);
  const orchard = st.ripeOf('orchard');
  if (orchard) st.e.gather(orchard, 'tap');
  st.tickTo(TOWN_OPENS - 140);
  const wheat = st.ripeOf('wheat-field');
  if (wheat) st.e.gather(wheat, 'tap');
  // Two fish from the rock and two trees felled.
  st.tickTo(TOWN_OPENS - 50);
  const g = st.g;
  const rock = shoreRock(g.terrain, g.plan.size, g.plan.landing.fire, g.plan.landing.cove);
  if (rock) {
    const at = key(rock.x, g.terrain.height[columnIndex(rock.x, rock.z)]!, rock.z);
    st.e.jobPaid('fishing', 0.8, at);
    st.tick(12);
    st.e.jobPaid('fishing', 0.7, at);
  }
  st.tickTo(TOWN_OPENS - 20);
  for (const id of FELLED) {
    const c = st.at.get(id)?.[0];
    if (!c) continue;
    const cell = key(c[0], st.b.onTerrain(c[0], c[1]) - 1, c[1]);
    if (st.b.world.blocks.get(cell)?.kind !== 'tree') continue;
    // The rules keep the stump (drawn by src/life/lights/work/fell.system.ts, with its sapling).
    st.e.jobPaid('felling', 0.8, cell);
    st.tick(6);
  }
  st.tickTo(TOWN_OPENS);
  // The last house, empty: the next boat's settlers move in.
  const last = TOWN.find((p) => p.phase === 'last')?.id ?? null;
  if (last) st.build(TOWN.filter((p) => p.id === last));
  st.look();
  return { last };
}

/**
 * Builds a group of key pieces together, one shift for all, nearest seed 7's columns first (no shift if they fit).
 * (Every home is lived in however it lies since Home 12c, so a place is no longer given back for walling one off.)
 */
function nudge(st: Stage, group: readonly Piece[]): void {
  st.look();
  for (let r = 0; r <= 8; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const moved = group.map((p): Piece => ({ ...p, cols: p.cols.map(([x, z]): [number, number] => [x + dx, z + dz]) }));
        if (!st.fitsAll(moved)) continue;
        const was = st.b.world;
        const built = st.build(moved);
        if (built.length === group.length) {
          st.look();
          return;
        }
        st.b.world = was;
        for (const id of built) st.at.delete(id);
        st.look();
      }
    }
  }
}

/** Chapter 3 from the town (its people and its Stall end chapter 2): the boat repaired, a wreck found. */
function chapter3(st: Stage): void {
  town(st);
  st.look();
  // Gold for the boat's mend and 60 more (WRITTEN: what the player earned), then the rules' own mend.
  st.grant({ gold: st.e.boat.cost + 60 });
  st.e.repairBoat();
  st.tickTo(TOWN_OPENS + 80);
  const wreck = nearestFind(st, 'wreck');
  if (wreck) {
    st.field.look(wreck.x, wreck.z);
    st.e.found(wreck.id);
  }
  st.look();
}

function nearestFind(st: Stage, kind: string) {
  const f = st.fire;
  // (The beacon: chapter 3's, number 1 of the chain; the chain's others are beacons too, some nearer the fire.)
  return [...st.g.plan.finds].filter((x) => x.kind === kind && (kind !== 'beacon' || x.id === 'beacon')).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0] ?? null;
}

/** Where the boat lies off the beacon: still water within reach of it where her hull fits, nearest the land. */
function offBeacon(st: Stage): { x: number; z: number; heading: number } | null {
  const beacon = nearestFind(st, 'beacon');
  if (!beacon) return null;
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  let best: { x: number; z: number; heading: number; d: number } | null = null;
  for (let r = 2; r <= FIND_REACH - 0.5; r += 0.5)
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      const x = beacon.x + 0.5 + Math.cos(a) * r;
      const z = beacon.z + 0.5 + Math.sin(a) * r;
      for (let h = 0; h < 360; h += 30) {
        if (!hullFits(solid, x, z, h)) continue;
        if (!best || r < best.d) best = { x, z, heading: h, d: r };
      }
    }
  return best && { x: best.x, z: best.z, heading: best.heading };
}

/**
 * Chapter 4 from chapter 3 (Stage 3): the dead beacon seen and relit (the rules' own relight, its light in
 * the field), so chapter 3's goal is met; the first survivor town seen and met; played on until her trader is
 * due within `due` seconds.
 */
function chapter4(st: Stage, due = 9): void {
  chapter3(st);
  const beacon = nearestFind(st, 'beacon');
  if (beacon) {
    st.field.look(beacon.x, beacon.z);
    st.e.found(beacon.id);
    const light = st.e.relight(beacon.id);
    if (light) st.great.push(light);
  }
  // (Slice 04) Chapter 3 ends with a ship launched from her shipyard, not the beacon: WRITTEN, a ship launched once
  // (the yard and its ship are the ships' scenes' own, ./ready/ships.ts).
  const launched = st.e.snapshot() as { launchedEver?: boolean };
  launched.launchedEver = true;
  st.e = st.fresh(launched);
  st.look();
  st.tick(1);
  const first = st.g.plan.towns?.[0];
  if (first) {
    st.field.look(Math.round(first.x), Math.round(first.z));
    st.e.meet(first.id);
  }
  for (let i = 0; i < 4 * 120 && (st.e.towns()[0]?.visitDue ?? 0) > due; i++) st.tick(0.25);
  st.look();
}

/** Where the player's pier stands (her mooring), else the fire. */
export function pierOf(st: Stage): { x: number; z: number } {
  const pier = st.e.producers().find((p) => p.kind === 'pier');
  return pier ? { x: keyX(pier.at) + 0.5, z: keyZ(pier.at) + 0.5 } : { x: st.fire.x + 0.5, z: st.fire.z + 0.5 };
}

/**
 * The raid scene from the trader's: her two deals done when she lands (the load carried aboard), her town's
 * standing written friendly, so she warns; a Cannon bought and set by the shore; one Lightning bought; played on,
 * touched as a player touches, until the raid sets out within `due` seconds.
 */
/** The raid scene's town's standing, written (`raidFrom`): friendly (50) and 12 over. */
const RAID_FRIENDLY = 62;

export function raidFrom(st: Stage, due = 8): { x: number; z: number } | null {
  chapter4(st, 3);
  // WRITTEN: the gold for her blocks and the Cannon (what the town earns over these minutes, given before she
  // lands: the rules' snapshot is made again by a grant).
  st.grant({ gold: 600 + 400 });
  for (let i = 0; i < 4 * 30 && !st.e.traderHere(); i++) st.tick(0.25);
  const here = st.e.traderHere();
  if (here) {
    here.deals.forEach((_d, i) => {
      const r = st.e.deal(here.town, i);
      if (r.ok && r.gathering) r.gathering.stops.forEach((_c, k) => st.e.carried(r.gathering!.id, k));
    });
    // WRITTEN: her town's standing, RAID_FRIENDLY (12 over friendly, kept through the play-on's quiet days and her
    // trader's calls): what the deeds of the days the scene skips give her (her hail +5, her want carried +8, the
    // deals of her trader's other calls +4 each; Neighbours 02). The rules' snapshot is made again with it.
    const snap = st.e.snapshot() as { towns: Record<string, { standing: number }> };
    const t = snap.towns[here.town];
    if (t && t.standing < RAID_FRIENDLY) {
      t.standing = RAID_FRIENDLY;
      st.e = st.fresh(snap);
    }
  }
  // The Cannon (chapter 4's special piece): bought, then set on the shore nearest the fire, by a real edit.
  const gun = st.e.buySpecial('cannon') ? cannonSpot(st) : null;
  st.look();
  for (let i = 0; i < 4 * 900; i++) {
    const d = st.e.raidDue;
    if (d !== null && d <= due) break;
    if (i % 40 === 0) st.e.touched(st.play);
    st.tick(0.25);
  }
  st.e.touched(st.play);
  st.look();
  return gun;
}

/** Puts the bought Cannon on land beside the water nearest the fire, inside the light (a real edit, the gate on). */
function cannonSpot(st: Stage): { x: number; z: number } | null {
  const h = (x: number, z: number): number => st.g.terrain.height[columnIndex(x, z)] ?? 0;
  const cands: [number, number, number][] = [];
  for (let dz = -12; dz <= 12; dz++)
    for (let dx = -12; dx <= 12; dx++) {
      const x = st.fire.x + dx, z = st.fire.z + dz;
      if (h(x, z) === 0 || !st.field.clear(x, z) || st.b.world.blocks.has(key(x, st.b.onTerrain(x, z), z))) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => h(x + a!, z + b!) === 0)) continue;
      if (Math.hypot(dx, dz) < 3) continue;
      cands.push([Math.hypot(dx, dz), x, z]);
    }
  cands.sort((a, b) => a[0] - b[0]);
  setBuildGate((edit) => mayBuild(st.field, edit));
  try {
    for (const [, x, z] of cands) {
      const was = st.b.world;
      try {
        st.b.put('cannon', x, z);
        return { x, z };
      } catch {
        st.b.world = was;
      }
    }
  } finally {
    setBuildGate(null);
  }
  return null;
}

/** Builds a scene's boot. `now` is the page's clock (ms). */
export function readyScene(id: SceneId, seed: number, now: number, say: string[] = [], found?: FoundScene): Ready {
  // (Fighting 06d) The old fight's sea fight, landing and relight open as the new fight's scene files do.
  const as = BATTLE_AS[id as BattleSceneId];
  if (!found && as) found = FOUND.find((f) => f.id === as);
  const st = new Stage(seed);
  const state: Record<string, unknown> = {};
  const centre = (ids: string[]): { x: number; z: number } => {
    const cols = ids.flatMap((i) => st.at.get(i) ?? []);
    if (!cols.length) return { x: st.fire.x + 0.5, z: st.fire.z + 0.5 };
    return { x: cols.reduce((a, c) => a + c[0], 0) / cols.length + 0.5, z: cols.reduce((a, c) => a + c[1], 0) / cols.length + 0.5 };
  };
  let look: Ready['look'];
  let shipClock: ((snapshot: Record<string, unknown>, now: number, clock: number) => void) | undefined;
  let after: readonly After[] | undefined;
  let up = found?.up;
  switch (id) {
    case 'fresh': {
      // (Platform 06.) Nothing done: the camera is the shell's, as for a new Empire.
      look = { x: st.fire.x + 0.5, z: st.fire.z + 0.5, zoom: 2.4, on: 'shell' };
      break;
    }
    case 'night': {
      night(st);
      const beach = layBeach(st.g.terrain, st.g.plan.landing, seed);
      look = { x: (beach.fire.x + beach.wreck.x) / 2, z: (beach.fire.z + beach.wreck.z) / 2 + 1, zoom: 2.7 };
      break;
    }
    case 'town':
    case 'away': {
      town(st);
      const c = centre(['plaza', 'h1', 'mill', 'shop-2']);
      look = { ...c, zoom: 2 };
      if (id === 'town') {
        // (Home 06b4) The town has its past behind it: its first Block bought through the rules, and the guide
        // past the first sale, so no chapter 2 note is said again.
        st.e.buyBlocks(1);
        pastMarks(state, [...PAST_STALL, 'stall-earns', 'buy-block']);
      }
      st.grant({ setGold: 400, setBlocks: 12 });
      break;
    }
    case 'voyage':
    case 'beacon': {
      chapter3(st);
      st.grant({ setGold: 1200, setBlocks: 12 });
      look = { x: st.fire.x, z: st.fire.z, zoom: 2.4, on: 'boat' };
      if (id === 'beacon') {
        const at = offBeacon(st);
        if (at) {
          state.voyage = at;
          // What she saw on her way there (the land's light and her own look), and the finds the rules were told.
          for (const p of st.g.plan.seaway) st.field.look(p.x, p.z);
          st.field.look(at.x, at.z);
          for (const f of st.g.plan.finds) if (st.field.seen(f.x, f.z)) st.e.found(f.id);
          look = { x: at.x, z: at.z, zoom: 2.6, on: 'boat' };
        }
      } else {
        const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
        const berth = berthOf(st.g.plan, solid, layBeach(st.g.terrain, st.g.plan.landing, seed).wreck);
        look = { x: berth.x, z: berth.z, zoom: 2.4, on: 'boat' };
      }
      break;
    }
    case 'works': {
      look = worksScene(st, town).look;
      break;
    }
    case 'bridge':
      look = bridgeScene(st, town).look; // Pieces (Stage 5a): ./ready/pieces5.ts
      break;
    case 'chains':
      look = chainsScene(st, night).look;
      break;
    case 'trader': {
      chapter4(st);
      st.grant({ setGold: 600, setBlocks: 12 });
      look = { ...pierOf(st), zoom: 2.2 };
      break;
    }
    case 'raid-cannon': {
      const gun = raidFrom(st);
      st.grant({ setGold: 300 + st.e.powers().find((p) => p.power === 'lightning')!.price, setBlocks: 12 });
      st.e.buyPower('lightning');
      st.e.touched(st.play);
      look = { ...(gun ? { x: gun.x + 0.5, z: gun.z + 0.5 } : pierOf(st)), zoom: 2 };
      break;
    }
    // Nations (Stage 5a, marked): their coast, noticed, an assault (./ready/nations.ts).
    case 'redsails':
    case 'noticed':
    case 'assault': {
      const made = nationScene(id, st, state);
      look = made.look;
      after = made.after;
      break;
    }
    // Ships (Stage 4, marked): the shipyard, the launch, a route (./ready/ships.ts).
    case 'shipyard-town':
    case 'launch':
    case 'route': {
      const made = shipScene(id, st, state);
      look = made.look;
      shipClock = made.clock;
      break;
    }
    // Fighting (order 06d): the fleet at the helm; the base of every scene file `from: 'fleet'` (./ready/battle.ts).
    case 'fleet':
    case 'seafight':
    case 'relight': {
      const made = battleScene(id, st, state, seed, !found);
      look = made.look;
      shipClock = made.clock;
      up ??= made.up;
      break;
    }
    default:
      throw new Error(`no scene '${id}'`);
  }
  // A scene found by file name: its own thing, set up on top of the scene it starts from.
  if (found) look = found.make({ st, state, seed, look } satisfies SceneKit);
  // (Sea 46) A scene with her boat mended is past the shipwrecked off the harbour, its cannon aboard; but theirs.
  if (st.e.boat.repaired && !found?.id.startsWith('rescue')) contentOf(st.e, rescueRules)?.none();
  if (id === 'fresh') {
    // (Platform 06.) The landing as a new Empire has it (src/app/lights.ts, bootLights' `fresh`): its number,
    // nothing built, no rules' record, and `fresh`, so the opening plays.
    const boot: LightsBoot = { world: st.g.world, terrain: st.g.terrain, plan: st.g.plan, seen: st.seen, state: { ...state, landing: LANDING }, say, keeps: false, fresh: true, shelf: null };
    return { boot, look, at: st.at, ...(up ? { up } : {}) };
  }
  // The save's clock (WRITTEN): the moment the page opens; two hours earlier for the return.
  const snapshot = st.e.snapshot() as Record<string, unknown>;
  snapshot.now = id === 'away' ? now - 2 * 3600 * 1000 : now;
  shipClock?.(snapshot, now, st.clock);
  state.empire = snapshot;
  state.play = st.play;
  state.jobs = st.jobs;
  state.sky = { phase: phaseAt(st.play), year: FIRST_YEAR };
  state.landing = LANDING;
  const boot: LightsBoot = { world: st.b.world, terrain: st.g.terrain, plan: st.g.plan, seen: st.seen, state, say, keeps: false, fresh: false, shelf: null };
  return { boot, look, ...(after ? { after } : {}), at: st.at, ...(up ? { up } : {}) };
}

// ── the shell's door: bootLights calls this for ?empire=new&ready=… and ?empire=scenes ───────────────

/**
 * (Slice 03.) Scenes that only showed a thing since cut from the game: each old link opens the nearest kept
 * scene instead of the list.
 */
export const CUT_SCENES: Readonly<Record<string, string>> = {
  // (Platform 20) The lamp oil bought on its own (Slice 04: it comes aboard with the mend).
  fitout: 'voyage',
  'boat-oil': 'voyage',
  // Take-on, give and the alongside-pier rules.
  'take-on': 'trader',
  'take-on-berth': 'trader',
  'take-on-creek': 'trader',
  // The tide's keepsakes, the storyteller, the lamplighter and the fire circle.
  tide: 'town',
  keepsakes: 'town',
  'keepsakes-night': 'night',
  storyteller: 'town',
  lamplighter: 'town',
  'fire-circle': 'night',
  'fire-circle-town': 'town',
  // Squads, the barracks' drill, landing with E and the fort's garrison (Slice 03 item 3).
  barracks: 'town',
  'squads-barracks': 'town',
  'squads-bridge': 'bridge',
  'squads-fort': 'red-fort',
  'red-fort-landing': 'red-fort',
  landing: 'red-fort',
  // (Fighting 25) The Colossus's gun towers are quiet: it has a fight of its own.
  'colossus-guns': 'colossus-fight',
  'colossus-last-gun': 'colossus-fight',
  'floating-isles-guns': 'floating-isles-fight',
  // (Lighthouses 10) The chain of ten and its prices.
  firstlight: 'light-first',
  chain: 'light-map',
  'chain-off': 'light-map',
  'chain-great': 'great-wakes',
  'dry-lamp': 'light-first',
  'light-it': 'light-first',
  price: 'light-first',
  'price-blocks': 'light-first',
  'next-light-mission': 'light-first',
  mole: 'light-map',
  'sealed-light': 'light-map',
  'sealed-light-won': 'light-map',
  'sealed-light-broken': 'light-map',
  'fallen-tower': 'light-tower',
  'wreckers-rock': 'light-duel',
  'wreckers-rock-won': 'light-duel-won',
  'tree-light': 'light-wonder',
  // The wishes, Home's first chain, the Flag and the almanac (Slice 03b).
  flag: 'town',
  wish: 'town',
  wishes: 'town',
  'first-mill': 'first-block',
  almanac: 'second-block',
};

/** A scene's boot for the address (and, in a page, the camera once it is up); the list for `scenes`. */
export function readyBoot(params: URLSearchParams, now: number, say: string[]): LightsBoot {
  const asked = params.get('empire');
  const ready = params.get('ready');
  const name = (ready !== null && Object.hasOwn(CUT_SCENES, ready) ? CUT_SCENES[ready]! : ready) as SceneId | null;
  const scene = SCENES.find((s) => s.id === name && !s.stub) ?? (name === 'fresh' ? { id: 'fresh' as const } : undefined);
  const found = scene ? undefined : FOUND.find((s) => s.id === name);
  const seed = params.has('seed') ? Number(params.get('seed')) | 0 : 7;
  if (asked === 'scenes' || (!scene && !found)) {
    if (asked !== 'scenes') say.push(`No prepared scene '${name}': see ?empire=scenes`);
    const g = generateEmpireWorld(seed, { landing: LANDING });
    if (typeof document !== 'undefined') showList();
    return { ...g, seen: new Uint8Array(EMPIRE_SIZE * EMPIRE_SIZE), state: {}, say, keeps: false, fresh: false, shelf: null };
  }
  const r = scene ? readyScene(scene.id, seed, now, say) : readyScene(found!.from, seed, now, say, found);
  const at = params.get('at');
  const phase = at ? phaseOfPart(at) : null;
  if (phase !== null) (r.boot.state.sky as { phase: number }).phase = phase;
  if (typeof window !== 'undefined') whenUp(r);
  return r.boot;
}

/** The debug handle main.ts sets once the page is up (only what is used here). */
interface Handle {
  lights: unknown;
  ui: unknown;
  sea: SceneHandle['sea'];
  view: {
    setCamera(p: { zoom?: number; target?: readonly [number, number, number] }): void;
    stage: unknown;
    getCamera(): { yaw: number; pitch: number; zoom: number; target: readonly [number, number, number] };
    nav?: { aim(p: { yaw: number; pitch: number; zoom: number; target: readonly [number, number, number] }): void };
  };
}

/** Once the page is up: the camera on the thing to look at. */
function whenUp(r: Ready): void {
  const started = performance.now();
  let looked = false;
  const step = (): void => {
    const lc = (window as { __lc?: Handle }).__lc;
    if (performance.now() - started > 60_000) return;
    if (!lc || !lc.lights || !lc.ui || (r.look.on === 'boat' && !lc.sea?.boat())) return void requestAnimationFrame(step);
    if (!looked) {
      looked = true;
      const b = r.look.on === 'boat' ? lc.sea?.boat() : null;
      const at = b ?? r.look;
      if (r.look.on !== 'shell') lc.view.setCamera({ zoom: r.look.zoom, target: [at.x, 1, at.z] });
      // (Nations, Stage 5a: what the scene does a few seconds in.)
      for (const a of r.after ?? []) {
        setTimeout(() => {
          // Eased there (the map's change runs its course), never a cut.
          if (lc.view.nav) lc.view.nav.aim({ ...lc.view.getCamera(), zoom: a.camera.zoom, target: [a.camera.x, 1, a.camera.z] });
          else lc.view.setCamera({ zoom: a.camera.zoom, target: [a.camera.x, 1, a.camera.z] });
        }, a.at * 1000);
      }
      r.up?.(lc as unknown as SceneHandle);
      return;
    }
  };
  requestAnimationFrame(step);
}

// ── ?empire=scenes: one plain paper card, the welcome card's sizes ───────────────────────────────────

function showList(): void {
  const style = document.createElement('style');
  style.textContent = `
.lc-ready-list { position: fixed; top: 10px; left: 50%; transform: translateX(-50%); z-index: 50; box-sizing: border-box;
  width: 264px; max-height: calc(100dvh - 20px); overflow-y: auto; padding: 10px 13px 11px; pointer-events: auto;
  font: 600 12px/1.2 var(--lc-font, system-ui); color: var(--lc-ink, #3a2f2a);
  background: var(--lc-card, #fdfaf3); border: 1.6px solid var(--lc-ink, #3a2f2a);
  border-radius: 15px 13px 16px 12px / 13px 16px 12px 15px; box-shadow: 1.5px 2.5px 0 var(--lc-shadow, rgba(58,47,42,.17)); }
.lc-ready-list strong { display: block; font-size: 14.5px; font-weight: 700; margin-bottom: 3px; }
.lc-ready-list p { margin: 0 0 9px; font-size: 13px; line-height: 1.35; }
.lc-ready-list a { color: inherit; font-size: 13.5px; font-weight: 700; }
.lc-ready-list .lc-ready-stub { opacity: 0.55; }
.lc-ready-list .lc-ready-stub a { pointer-events: none; text-decoration: none; }`;
  document.head.append(style);
  const card = document.createElement('div');
  card.className = 'lc-ready-list';
  card.setAttribute('data-ui', 'ready-list');
  const title = document.createElement('strong');
  title.textContent = 'Prepared scenes';
  card.append(title);
  for (const s of [...SCENES, ...FOUND]) {
    const p = document.createElement('p');
    const stub = 'stub' in s ? s.stub : undefined;
    if (stub) p.className = 'lc-ready-stub';
    const a = document.createElement('a');
    a.href = `?empire=new&ready=${s.id}`;
    a.textContent = s.name;
    p.append(a, document.createElement('br'), document.createTextNode(stub ?? s.sees));
    card.append(p);
  }
  document.body.append(card);
}
