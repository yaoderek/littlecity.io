// The view (Look, Stage 1): `createTownView` puts a town on a canvas as an
// ink-and-pencil drawing. The contract is ./api.ts; this file wires the
// pieces together:
//
//   pool.ts / poolmesh.ts   geometry: each 16 × 16 chunk of structures and
//                           layers is ONE vertex pool and one draw call;
//                           props, actors, spawned things and the ghost
//                           share one more.
//   slots.ts                movement: anything that moves has a slot (a
//                           matrix and four params in a float texture).
//                           Lifting a structure for its landing bounce only
//                           re-points its vertices at a slot.
//   shaders/surface.ts      the one material: stepped shading, pencil
//                           patterns, hatching; writes colour + glow and
//                           normal + ink id in a single pass (two render
//                           targets).
//   shaders/composite.ts    ink lines, dusk grade, halo, stars, paper grain.
//   camera.ts, grade.ts     pure maths, unit-tested.
//
// A frame is three or four draw passes and about a dozen draw calls,
// whatever the town holds: paper + chunks + the dynamic pool into the
// two-target buffer; (optionally) a half-resolution ink mask; the composite
// to the canvas; and, only when there is something to show, the overlay
// (light beams, the ghost preview).

import * as THREE from 'three';
import { damagedCells } from '@/resolve/ruins';
import { ruinStage } from '@/world/damage';
import { allChunks, CELL_H, CHUNK, CHUNKS_X, CHUNKS_Z, chunkOf, columnIndex, keyX, keyY, keyZ, MAP_DEFAULT, SEA_Y, SIZE_X, SIZE_Z, type CellKey, type Chunk, type EdgeKey } from '@/core/grid';
import { identity, type Mat4Like, type Vec3 } from '@/core/mat4';
import { allStyles, styleVersion } from '@/core/style';
import { hashCombine } from '@/core/rand';
import { doneWith } from '@/core/rest';
import type { Terrain } from '@/core/world';
import type { GenOutput, PartOutput } from '@/gen/api';
import { createLayout, type Layout } from '@/gen/layout';
import { MeshBuilder, parseColor, transformMesh, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage, Signals, SpawnSpec } from '@/life/api';
import type { Actor, Anchor, DressingPlan, Prop, ShapePlan, Socket, Structure, StructureId } from '@/resolve/plan';
import { dressingChange, dressingParts, keptBy, shapeParts, type DressedPart, type DressingChange } from '@/resolve/parts';
import { seasonOf, weatherOf } from '@/life/season';
import { GRADE, LOOK } from '@/style/look';
import { WINDMILL } from '@/style/houses';
import { PALETTE } from '@/style/palette';
import { TERRAIN } from '@/style/terrain';
import { SEASON_LOOK } from '@/style/season';
import type { CameraPose, Ghost, Ray, TownView, ViewOptions, ViewStats, EyePose, MistMask } from './api';
import {
  CAMERA_DISTANCE,
  CAMERA_FAR,
  CAMERA_NEAR,
  clampPose,
  easePose,
  frameOf,
  groundAt,
  panPose,
  pixelsPerUnit,
  project,
  rayAt,
  samePose,
  seaClipReach,
  slidePose,
  zoomPose,
  type CameraFrame,
  type SeaBounds,
} from './camera';
import { gradeAt } from './grade';
import { eveningOf } from './evening';
import { lightRing } from './light-ring';
import { gloom, gloomGrade, SLATE_CLOUD, SLATE_SEA, slateIn, stormCloud } from './gloom';
import { WARM_LIGHTS, warmLights } from './warmlight';
import { createCardClock } from './card-clock';
import { qualityLevels, type Quality } from './quality';
import { buildWithin, oldestFirst, REBUILD_BUDGET_MS, sameAnchors, sameKeys, stepWithin } from './rebuild-budget';
import { paperOf, seasonFrame, seasonGrade } from './season';
import { slice } from '@/core/slices';
import { FrameShare, workTill } from './frame-work';
import { PACK_PART, packSteps, VERTEX_BYTES, type Packed } from './pool';
import { forgetBroken } from '@/gen/damage/damage';
import { ballAt, sidesOf } from './cull';
import { firstCorner } from './first-corner';
import { GroundPatch, texelsOf } from './ground-patch';
import { CardPool } from './card-pool';
import { PoolMesh, type SendRoom } from './poolmesh';
import { createPrecip } from './precip';
import { createSheetRain } from './sheet-rain';
import { rainSheets } from './rain-sheets';
import { createFirstDraws, type FirstDraw, type FirstDraws } from './first-draws';
import { stillScene } from './still-scene';
import { frontAt, SEEN_EASE, type MistRect } from './mist';
import { stepClaim } from './claim';
import { isHazy } from './card-pool';
import { Parked } from './parked';
import { Ease, MistFields } from './mist-fields';
import type { PieceMaker } from './pieces';
import { registriesFor, type Registries } from './registries';
import { compositeFragment, farVertex, paperFragment, screenVertex, skyFragment } from './shaders/composite';
import { packOutputs, unpackFragment, wholeInputs, usesDirect3D, type Compiled, type Properties } from './packed';
import { groundMap, heightFragment, heightVertex, shadeFragment } from './shaders/ground';
import { canBlockMist, createMistBlocks, type MistBlocks } from './mist-blocks';
import { mottleFragment } from './shaders/mist-page';
import { withBakedNoise } from './shaders/baked-noise';
import { detail as given } from './levels';
import { PAGE_GROUND_UNIFORMS, withPageGround } from './shaders/page-ground';
import { createLattice } from './lattice';
import { surfaceFragment, surfaceVertex } from './shaders/surface';
import { atEye, ghostPage, INK_PASS, OVER_PASSES, pageDefines, TOWN_PASSES, withStorm, type Defines } from './shaders/variants';
import { SLOT_AIR, SLOT_LIFTED, SLOT_WIDTH, SlotTable } from './slots';
import { ledgeFor, rockLevel, standsOn, taken } from '@/gen/terrain/crag';
import { cragMap } from '@/terrain/steep';
import { buildTerrainColumns, forgetTerrainChunk, terrainLayer, terrainRows, terrainRowsHash, warmTerrainChunk, type FlatLand } from '@/gen/terrain/terrain.gen';
import { coarseTile, type Whole } from './tiles/coarse';
import { vectorTile } from './tiles/vector';
import { seaUnder } from './tiles/gaps';
import { Quadtree, tileKey, tileLevel, tileX, tileY, type TileSource, type TileView } from './tiles/quadtree';
import { TILE, TileCache } from './tiles/tile-cache';
import { movedColumns } from '@/terrain/moved';
import { builtAt, packStructures, partViews, type PackedPart, type PackedStructures, stripRows } from './tiles/tile-build';
import { poolSize, TileWorkers, type Arrived } from './tiles/workers';
import { planDelta, refreshChunks, structureChunk, structuresByChunk } from './plan-delta';
import { drawsFromTiles, chunkDistance, chunkKey, eyeFocus, farHash, farRoofsOf, farLandHash, farTerrain, HEAVY_MS, JUMP, LAND_HOLD_K, LAND_HOLD_S, LAND_MS, ROW_STRIPS, silhouetteOf, SNAP, STREAM_MS, streamPlan, BIG, BIG_FAR, BIG_NEAR, type StreamPlan } from './stream';
import { createGroundMotion } from './ground-motion';
import { itemKind, meshInAir } from './item-kind';
import { eyeFrame, eyeProject, SEA_EYE_FAR, type EyeFrame } from './eyecam';
import { flatFade, flatPose, flatStart, flatTurn, MAP_OFF, mapMoving, snapMap, stepMap, type MapSwitch } from './sea/plan';
import { createWorldMapPass, type WorldMapPass } from './worldmap-pass';
import { createChartWindow, type ChartWindow } from './chart-window';
import { createMapCover, type Cover, type MapCover } from './map-cover';
import { CHART_WATERS, waterWarmth } from './worldmap';
import { cloudPlain, SEA_LIGHTS, seaLook, skyAt } from './cloud';
import { createSkyClouds, SUN, type SkyClouds } from './sky-clouds';
import { airNow } from './air';
import { createAirClouds, type AirClouds } from './air-clouds';
import { blastNow, smallBlastsNow } from './blasts';
import { blastAhead, createBlastPass, type BlastPass } from './blast-pass';
import { isFilming, seaStorm, stormRows } from './sea-storm';

/** (Platform 33) The sea stays cut in quarters in the chunks whose middle is this near the landing's fire, while the opening's storm may lift it: 46 columns round the water's edge she comes in at, and a chunk's reach. */
const STORM_CUT = 80;
/** (Home 14) The sea's own ink id (src/gen/terrain: the 'terrain' builder's 'sea'), for the storm's sea in the composite. */
const SEA_INK = new MeshBuilder({ ink: 'terrain' }).inkOf('sea');
import { SEA_ROUGHS, seaWild } from './sea-wild';
import { createMapMarks, marksOfMask, ownMarks, type Lamp, type MapMark, type MapMarksDraw } from './mapmarks';
import { LAMP_REACH, MAX_LAMPS, MAX_TOWERS, NEAR_CLEAR, TOWER_BOXES, treeBone, WONDER_BOXES, wondersNear } from './mist';

/**
 * (Tiles 1) The far world's quadtree (./tiles/quadtree.ts, docs/performance/05-quadtree-tiles.md): the levels with
 * content. 0: a chunk (full 3D, or its silhouette); PAGE: 4 × 4 chunks, a coarse mesh on a 2-column grid (and the pool
 * its chunks' silhouettes share, as World 06's far pools did). (Tiles 3) VEC: 8 × 8 chunks, and BLOCK: 16 × 16 chunks,
 * vector tiles (./tiles/vector.ts: the land's contours simplified with RDP, the pieces on a grid); the blocks always
 * built (the root: something is always there to draw).
 */
const PAGE = 2, VEC = 3, BLOCK = 4;
/** Each level's grid (columns a cell): the page's land and pieces, the vector tiles' pieces. */
const PAGE_STEP = 2, VEC_STEP = 2, BLOCK_STEP = 4;
/** (Tiles 3) The vector tiles' outlines' tolerance (columns): half the level's error (§4.1: about 4 and 8). */
const VEC_TOL = 2, BLOCK_TOL = 4;
/** The least error a coarse tile counts (columns): the silhouettes' own, so a tile is never coarser where they would show more. */
const TILE_ERROR_FLOOR = 0.5;
/** (Tiles 1) Bytes of far geometry kept (silhouettes and coarse tiles) before the least recently drawn go. */
const TILE_BUDGET = 48 * 1024 * 1024;
/** (Platform 36) As the level has it (./levels.ts). */
/** (Platform 38) What the wonders' own shapes add to the blocks, which are always kept: over the budget, or they push the nearer land's tiles out. */
const WHOLE_BYTES = 5.5 * 1024 * 1024;
const tileBudget = (): number => (given() ? given()!.keep * 1024 * 1024 : TILE_BUDGET) + (SIZE_X > MAP_DEFAULT ? WHOLE_BYTES : 0);
/** (Platform 31) On the big world no ink line is drawn thinner than this (CSS pixels): it fades instead. */
const INK_MIN_PX = 0.8;
/** (Tiles 2) A frame's uploads of tiles built by the workers: at most this many milliseconds and bytes (at least one tile). */
const UPLOAD_MS = 1.5, UPLOAD_BYTES = 512 * 1024;
/** (Platform 35) A phone's map is painted once the view is zoomed out to this many times the zoom it comes in at. */
const MAP_NEAR = 1.7;
/** (Platform 33) How long after it was last said the view counts as about to be set down somewhere (`aheadAt`, ms). */
const AHEAD_MS = 1000;
/** (Lighthouses 10) Silhouettes built ahead of the eye (`expectAt`) are kept this long (ms). */
const EXPECT_MS = 12_000;
/** (Tiles 2) Silhouettes built ahead for chunks about to go back, kept at most this many. */
const PARKED_MAX = 64;
/** (Tiles 2) The page pools are packed tight this long after the last result came in. */
const FIT_AFTER_MS = 500;
/** (Tiles 2) Milliseconds a frame spent packing page pools tight (at least one). */
const FIT_MS = 1;
/** While only props and actors move, the grounding picture is redrawn every this many frames. */
const GROUND_ITEMS = 4;
/** (Platform 33) Columns round a changed height that its shade is looked for in (shaders/ground.ts: 2.45 toward the light). */
const SHADE_REACH = 2.75;
/** (Platform 33) Columns the opening's storm lifts the sea and what floats on it, at the most (./shaders/storm.ts). */
const STORM_REACH = 8;
/** Milliseconds a call that a big map's first dressing builds its items in view (firstBuild). (Platform 36: 8, of which most frames behind the loader were spent waiting for the next.) */
const FIRST_BUILD_MS = 28;
/** (Platform 44) An opening's storm that has not begun by then (ms since the page was asked for) is not coming. */
const STORM_BY = 90_000;
/**
 * (Platform 14b) Milliseconds a frame that a big map builds the items come into view after that (a district dressed
 * as she came near: its houses' and trees' meshes): the rest the frames after, not all in one long frame.
 */
const SEEN_MS = 4;
/** (Platform 17) Milliseconds a frame for painting the world map's chart (about; a row at a time). */
const MAP_PAINT_MS = 2;
/** (Platform 22) A full chunk whose pool has not changed for this long (ms) is packed tight (fitStill). */
const FIT_STILL_MS = 3000;
/** (Platform 22) ... when more than this share of its room is spare. */
const FIT_SHARE = 0.03;
/** Longest the loader waits for a big map's first dressing to come (ms). */
const FIRST_WAIT_MS = 2000;
/** (Platform 33) The loader waits no longer than this for what is drawn once ahead of its time (./first-draws.ts): the rest follows, a frame each. */
const FIRST_DRAWS_MS = 5000;
/** (Platform 38) The longest anything waits for the card to have done with what it was given (ms), and what a call of `drawRest` may take. */
const CARD_MS = 1500, REST_MS = 6;

export type { CameraPose, Ghost, Ray, TownView, ViewOptions, ViewStats, EyePose, MistMask } from './api';
export { overrideRegistries, registriesFor } from './registries';

export const LIGHT: Vec3 = (() => {
  const v = [0.35, 1, 0.6] as const;
  const len = Math.hypot(...v);
  return [v[0] / len, v[1] / len, v[2] / len] as const;
})();

/**
 * Style modules that only the page reads, every frame (ink, grade, wind, the clock). A change to one
 * of these needs no geometry; a change to any other style value (a palette colour, a proportion a
 * generator reads) makes every cached mesh stale.
 */
const PAGE_STYLES = new Set(['look', 'grade', 'wind', 'time', 'season', 'weather', 'season-look']);
function geometryStyleKey(): string {
  return JSON.stringify(allStyles().filter((m) => !PAGE_STYLES.has(m.name)).map((m) => [m.name, m.values]));
}

/**
 * The coplanar tie-break (shaders/surface.ts): each ink id is drawn 0 to 23 of these nearer the eye,
 * in clip-space depth. One and a half steps of the 24-bit depth buffer (2.3e-5 units over the
 * camera's range): more than the rounding that makes two surfaces in one plane fight, so of two such
 * surfaces the same one wins every frame, unless their ids land on the same level (1 in 24). The
 * largest nudge, 5.3e-4 units, is less than the depth between a detail and the face it sits on for
 * every gap parts leave on purpose (0.004 and up at any pitch; 0.002 from 16 degrees up; the odd
 * 0.001, from 32 degrees up or when the two levels are close).
 */
const Z_STEP = 1.5 * (2 / 2 ** 24);
/** The wind texture covers the map plus this margin, at this many texels a side. */
const WIND_MARGIN = 8;
// Two columns a texel: a gust front's leading edge is about two columns, and coarser texels blurred it away.
const WIND_TEXELS = 32;
/** How far under the sea the sheet of paper lies (where the slab's shadow falls). */
const PAPER_Y = -3.2;

const srgbToLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function setSrgb(v: THREE.Vector3, hex: string): void {
  const [r, g, b] = parseColor(hex);
  v.set(r / 255, g / 255, b / 255);
}
function setLinear(v: THREE.Vector3, hex: string): void {
  const [r, g, b] = parseColor(hex);
  v.set(srgbToLinear(r / 255), srgbToLinear(g / 255), srgbToLinear(b / 255));
}

/**
 * (World 10) The 3D sea's bands (shaders/surface.ts SEA_DEPTH): the chart's waters (./worldmap.ts), lifted a step toward
 * the game's own pale sea so the water at the helm keeps its watercolour, in linear light. Six cold, six mild, six warm.
 */
const SEA_LIFT = 0.3;
function seaRamp(): THREE.Vector3[] {
  const [sr, sg, sb] = parseColor(PALETTE.sea);
  return CHART_WATERS.ramps.flatMap((ramp) =>
    ramp.map(([r, g, b]) => new THREE.Vector3(srgbToLinear((r + (sr - r) * SEA_LIFT) / 255), srgbToLinear((g + (sg - g) * SEA_LIFT) / 255), srgbToLinear((b + (sb - b) * SEA_LIFT) / 255))),
  );
}

interface DrawnStructure {
  hash: number;
  chunk: string;
  anchors: Record<string, Mat4Like>;
  /** The cells and edges it was drawn with: only a structure that kept them may wait for its rebuild. */
  cells: readonly CellKey[];
  edges: readonly EdgeKey[];
  /** 0 while baked; a slot while lifted. */
  slot: number;
  lifts: number;
  /** False once the structure has left the town (stale handles then do nothing). */
  alive: boolean;
}
interface DrawnLayer {
  hash: number;
  anchors: Record<string, Mat4Like>;
}
interface DrawnItem {
  hash: number;
  /** Its mesh is in a pool. */
  drawn: boolean;
  /** True for actors: drawn from the movers pool. */
  mover: boolean;
  slot: number;
  base: Mat4Like;
  handle: InstanceHandle;
  /** Its part output's key (partOutputs), let go with it; and the length it was drawn at. */
  out: string;
  span: number;
}

/** In place of a drawing that has been let go. */
const SPENT = {} as MeshData;

/** True on phones: small screen and a coarse pointer. They bake the soft grounding shade smaller and get fewer raindrops. */
function looksLikePhone(): boolean {
  const g = globalThis as { matchMedia?: (q: string) => { matches: boolean }; screen?: { width: number; height: number } };
  const coarse = g.matchMedia?.('(pointer: coarse)').matches ?? false;
  const small = Math.min(g.screen?.width ?? 4000, g.screen?.height ?? 4000) < 700;
  return coarse && small;
}

export function createTownView(canvas: HTMLCanvasElement, opts: ViewOptions = {}): TownView {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    depth: true,
    stencil: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: opts.preserveDrawingBuffer ?? false,
  });
  // How sharp the page is drawn (./quality.ts). Given a pixel ratio or an ink, the view keeps to it;
  // otherwise it has levels from its sharpest down, and the app's governor picks among them by how fast
  // frames really come (phones used to be held at a pixel ratio of 2 with half-resolution ink, a guess
  // that looked pixelated on a 3x screen).
  const phone = looksLikePhone();
  /** (Platform 36) Sparing with memory: the graphics level's word in the Empire (./levels.ts), a phone's in the Free game. */
  const sparing = (): boolean => given()?.spare ?? phone;
  const sparingNow = sparing();
  const fixedQuality = opts.pixelRatio !== undefined || opts.ink === 'full' || opts.ink === 'half';
  const levels: Quality[] = fixedQuality
    ? (() => {
        const pr = opts.pixelRatio ?? Math.min(globalThis.devicePixelRatio ?? 1, 2);
        const half = opts.ink === 'half';
        // The drawing is made at 2 device pixels per CSS pixel at least (as the spike did) and averaged
        // down: that is what makes the colour edges under the ink smooth. Half-resolution ink skips it.
        return [{ pixelRatio: pr, superSample: half || pr >= 1.5 ? 1 : 2, halfInk: half } as Quality];
      })()
    : qualityLevels(globalThis.devicePixelRatio ?? 1, opts.fineLevels);
  let level = 0;
  let pixelRatio = levels[0]!.pixelRatio;
  /** (Slice 11) The pixel ratio it is drawn at while the opening film is over it (null: its level's own). */
  let filmed: number | null = null;
  let superSample = levels[0]!.superSample;
  let halfInk = levels[0]!.halfInk;
  renderer.setPixelRatio(pixelRatio);
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);
  renderer.info.autoReset = false;
  // (Platform 14b) Asked once now, while nothing is drawn: three asks it the first time a texture with
  // anisotropy is uploaded (the world map, as she sails), and the query waits for the graphics card (119 ms).
  renderer.capabilities.getMaxAnisotropy();
  // A debug handle for measuring what the renderer holds (tools, browser tests): geometries, textures, programs.
  (globalThis as { __lcRenderer?: THREE.WebGLRenderer }).__lcRenderer = renderer;

  let width = Math.max(1, canvas.clientWidth || canvas.width || 1);
  let height = Math.max(1, canvas.clientHeight || canvas.height || 1);

  // ── render targets ───────────────────────────────────────────────────────
  // Where the browser draws through Direct3D the town goes into one packed target, split afterwards into
  // the two below (./packed.ts says why). `opts.packed` is for the tests.
  const packed = opts.packed ?? usesDirect3D(renderer.getContext());
  // (Platform 44) An Empire's there: its shaders take seconds, and what is asked of the card meanwhile waits for all of them. So the extensions
  // first wanted later (./poolmesh.ts) are asked for now, and a program is asked one thing as it is first met (`met`), not four.
  if (packed && Math.max(SIZE_X, SIZE_Z) > MAP_DEFAULT) {
    for (const name of ['KHR_parallel_shader_compile', 'WEBGL_multi_draw']) renderer.getContext().getExtension(name);
    renderer.debug.checkShaderErrors = false;
  }
  // Asked once, now: a question to the graphics card waits for whatever shaders are being built.
  const gpuName = ((): string => {
    const gl = renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return String((info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) ?? '');
  })();
  /** The two pictures the page is made from, the target the town is drawn into (the same one, unless packed), and its depth. */
  interface TownTarget {
    out: THREE.WebGLRenderTarget;
    draw: THREE.WebGLRenderTarget;
    depth: THREE.DepthTexture;
  }
  const townTarget = (w: number, h: number, depthType: THREE.TextureDataType): TownTarget => {
    const out = new THREE.WebGLRenderTarget(w, h, {
      count: 2,
      type: THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: !packed,
      stencilBuffer: false,
      colorSpace: THREE.NoColorSpace,
    });
    const depth = new THREE.DepthTexture(w, h, depthType);
    out.textures[0]!.minFilter = out.textures[0]!.magFilter = THREE.LinearFilter; // averages the super-sampled colour down
    if (!packed) {
      out.depthTexture = depth;
      return { out, draw: out, depth };
    }
    const draw = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.UnsignedShortType,
      format: THREE.RGBAIntegerFormat,
      internalFormat: 'RGBA16UI',
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: true,
      stencilBuffer: false,
      colorSpace: THREE.NoColorSpace,
    });
    draw.depthTexture = depth;
    return { out, draw, depth };
  };
  const disposeTarget = (t: TownTarget): void => {
    t.depth.dispose();
    t.out.dispose();
    if (t.draw !== t.out) t.draw.dispose();
  };
  // Fly mode draws into a target of its own (on a big world the town's: `oneTarget`) with a floating-point depth buffer, reversed (1 at the
  // near plane, 0 at the far one) through EXT_clip_control: depth is then as fine, relatively, at arm's
  // length as across the island, and the early depth test still works (writing depth from the fragment
  // shader, the fallback where the extension is missing, made a flying frame cost twice a builder's).
  const revz = renderer.extensions.has('EXT_clip_control');
  /**
   * (2026-12-30) The depth's range put back to the builder's own, before anything of a frame is drawn. Left at the eye's, the
   * nearer half of the world was cut away on the map (Derek's picture, zooming out of fly mode), and three, which sends the
   * range only when it changes it itself, never put it right. Told twice, so the driver takes it anew each time.
   */
  const straightDepth = (): void => {
    if (!revz || SIZE_X <= MAP_DEFAULT || renderer.state.buffers.depth.getReversed()) return;
    const clip = renderer.extensions.get('EXT_clip_control') as { LOWER_LEFT_EXT: number; ZERO_TO_ONE_EXT: number; NEGATIVE_ONE_TO_ONE_EXT: number; clipControlEXT(origin: number, depth: number): void } | null;
    clip?.clipControlEXT(clip.LOWER_LEFT_EXT, clip.ZERO_TO_ONE_EXT);
    clip?.clipControlEXT(clip.LOWER_LEFT_EXT, clip.NEGATIVE_ONE_TO_ONE_EXT);
  };
  /**
   * (Platform 33) On a big world the helm's view draws into the town's own target: never both in a frame. Two whole sets of
   * pictures lay on the card, 177 MB each at the sharpest level, and when the sharpness had changed at sea the town's was
   * made again the moment she came home: 50 to 70 ms with nothing on the screen. (Its depth is then the kind the helm's
   * needs, as fine as the town's own everywhere.)
   */
  const oneTarget = Math.max(SIZE_X, SIZE_Z) > MAP_DEFAULT;
  const eyeDepth = revz ? THREE.FloatType : THREE.UnsignedIntType, townDepth = oneTarget ? eyeDepth : THREE.UnsignedIntType;
  const town = townTarget(4, 4, townDepth);
  const sceneRT = town.out;
  const colorTex = sceneRT.textures[0]!;
  const idTex = sceneRT.textures[1]!;
  /** The town's shaders, writing whichever the town's target takes. */
  const townPass = (fragment: string): string => (packed ? packOutputs(fragment) : fragment);
  /** (Platform 33) The Empire's shaders read their noise from pictures worked out once (./lattice.ts). */
  const bakedNoise = Math.max(SIZE_X, SIZE_Z) > MAP_DEFAULT;
  const noisy = (fragment: string): string => (bakedNoise ? withBakedNoise(fragment) : fragment);
  const overlayFragment = noisy(surfaceFragment);
  /** (Platform 33) … and leave open grass and water to the page, which shades them once a pixel (shaders/page-ground.ts). */
  const pageGround = bakedNoise;
  if (bakedNoise) firstCorner(renderer.getContext() as WebGL2RenderingContext);
  const grounded = (fragment: string): string => (pageGround ? withPageGround(fragment) : fragment);
  const pageFragment = grounded(noisy(compositeFragment));
  const townFragment = townPass(grounded(overlayFragment));
  // (Platform 44) An Empire's pools are read as whole numbers there (./packed.ts says why).
  const wholes = packed && Math.max(SIZE_X, SIZE_Z) > MAP_DEFAULT && typeof (renderer.getContext() as WebGL2RenderingContext).copyBufferSubData === 'function';
  const townVertex = (vertex: string): string => (wholes ? wholeInputs(vertex) : vertex);
  /** The half-resolution ink mask: made the first time a level uses it. */
  let inkRT: THREE.WebGLRenderTarget | null = null;
  /** The Empire's clouds by day (./sky-clouds.ts), made when an eye first sees the sky. */
  let skyClouds: SkyClouds | null = null;
  /** (Look 07) The missile's blast (./blast-pass.ts), made when one is first told. */
  let blastPass: BlastPass | null = null;
  /** (Fighting 41) The small blasts', beside it, and the views (the town's, an eye's) its shaders are built for. */
  let smallPass: BlastPass | null = null;
  const smallFor = new Set<boolean>();
  /** (Look 07) The clouds in the world (./air-clouds.ts), made when they are first told: an Empire's. */
  let airClouds: AirClouds | null = null;
  const halfPage = (): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, colorSpace: THREE.NoColorSpace });
  const inkTarget = (): THREE.WebGLRenderTarget => {
    if (inkRT) return inkRT;
    inkRT = halfPage();
    compositeUniforms.tInk.value = inkRT.texture;
    return inkRT;
  };

  // Grounding: the town's heights from straight above, and the shade baked from them (shaders/ground.ts).
  // A soft shade: phones bake it smaller whatever their level.
  // As many texels a column on any map as the 48 island has, up to a 4096 picture (2048 on a phone).
  const groundSize = Math.min(sparingNow || halfInk ? 2048 : 4096, Math.ceil(((sparingNow || halfInk ? 512 : 1024) * groundMap().size) / 52 / 64) * 64);
  // (Platform 22) The heights are its depth (tHeight); its colour is written as nothing and read by nobody, so it is one
  // byte a texel, not four: 48 MB less on the card on the big chart (the 4096 picture), 3 MB on the Free island.
  const heightRT = new THREE.WebGLRenderTarget(groundSize, groundSize, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false, generateMipmaps: false });
  // (Platform 22) On a map wider than the island, its heights at 16 bits: a step of uMapRange / 65535 (under a thousandth
  // of a level; every reading of it allows a few hundredths), 32 MB less on the card for the 4096 picture. The island's
  // stays as it was.
  heightRT.depthTexture = new THREE.DepthTexture(groundSize, groundSize, Math.max(SIZE_X, SIZE_Z) > MAP_DEFAULT ? THREE.UnsignedShortType : THREE.UnsignedIntType);
  // The shade is soft, so it is baked at half the size: a quarter of the work each time it is redrawn.
  // (Platform 33) Two channels are written and read (contact, horizon): on the big chart it keeps no more, 8 MB of 16.
  const wideMap = Math.max(SIZE_X, SIZE_Z) > MAP_DEFAULT;
  const shadeRT = new THREE.WebGLRenderTarget(groundSize / 2, groundSize / 2, { type: THREE.UnsignedByteType, format: wideMap ? THREE.RGFormat : THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, colorSpace: THREE.NoColorSpace });

  // ── data textures ────────────────────────────────────────────────────────
  const slots = new SlotTable();
  let slotGeneration = -1;
  let slotTex = new THREE.DataTexture(slots.data, SLOT_WIDTH, slots.rows, THREE.RGBAFormat, THREE.FloatType);
  /** (Platform 31) The slot texture must go whole at its next upload (new, or most of it changed). */
  let slotWhole = true;
  /** three calls this once the slot texture went up (its spans are cleared by three itself). */
  const slotSent = (): void => {
    slotWhole = false;
  };
  slotTex.onUpdate = slotSent;
  const windData = new Uint8Array(WIND_TEXELS * WIND_TEXELS * 4), windAt = new Float64Array(WIND_TEXELS * WIND_TEXELS);
  const windTex = new THREE.DataTexture(windData, WIND_TEXELS, WIND_TEXELS, THREE.RGBAFormat, THREE.UnsignedByteType);
  windTex.minFilter = windTex.magFilter = THREE.LinearFilter;
  windTex.wrapS = windTex.wrapT = THREE.ClampToEdgeWrapping;
  // The pen's noise (shaders/composite.ts): a tiling cube of fixed random values, filtered.
  const noiseData = new Uint8Array(32 * 32 * 32 * 4);
  for (let i = 0, h = 0x2545f491; i < noiseData.length; i++) {
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    noiseData[i] = (h ^ (h >>> 15)) & 255;
  }
  const noiseTex = new THREE.Data3DTexture(noiseData, 32, 32, 32);
  noiseTex.format = THREE.RGBAFormat;
  noiseTex.minFilter = noiseTex.magFilter = THREE.LinearFilter;
  noiseTex.wrapS = noiseTex.wrapT = noiseTex.wrapR = THREE.RepeatWrapping;
  noiseTex.unpackAlignment = 1;
  noiseTex.needsUpdate = true;

  // ── materials ────────────────────────────────────────────────────────────
  const v3 = (): { value: THREE.Vector3 } => ({ value: new THREE.Vector3() });
  /** The Lights: the mist's field, shared by the composite and the over-the-page pass (setMist). */
  const latticeUniforms = { tHash: { value: null as THREE.Texture | null }, tMistHash: { value: null as THREE.Texture | null } };
  const mistUniforms = {
    ...latticeUniforms,
    tMist: { value: null as THREE.Texture | null },
    tMistOld: { value: null as THREE.Texture | null },
    uMistSize: { value: new THREE.Vector2(1, 1) },
    uMistReveal: { value: new THREE.Vector4() },
    uMistTime: { value: 0 },
    // (Home 36) The lit land's edge while she builds (./claim.ts).
    uClaimAt: { value: new THREE.Vector4() },
    uClaimEdge: { value: 0 },
    uMistLamps: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4()) },
    // (Slice 01c) The wonders' boxes: their pieces stand over the mist (mist.ts WONDER_SIGHT).
    uMistWonders: { value: Array.from({ length: WONDER_BOXES.length + MAX_TOWERS }, () => new THREE.Vector4()) },
    uMistWonderN: { value: 0 },
    // The weather on the cloud: how far the wind has carried its banks (x, z), the fog, the rain.
    uMistSky: { value: new THREE.Vector4() },
    // The cloud's colours through the day (render/cloud.ts), set each frame while a mist is drawn.
    uCloudLit: { value: new THREE.Vector3(0.98, 0.95, 0.89) },
    uCloudShade: { value: new THREE.Vector3(0.85, 0.84, 0.92) },
    uCloudRim: { value: new THREE.Vector4(1, 0.96, 0.88, 0.55) },
    // The sea, while an Empire's is up (render/cloud.ts seaLook): each lit light's x, z and how far its light lies
    // on the water (columns), w 1 for a light told; x how heavy the sea is where she is (0 to 1), y 1 while a sea
    // is told at all; her lamp's reach in columns, 0 with no lamp out. All zero: no sea, the picture as it was.
    uSeaLights: { value: Array.from({ length: SEA_LIGHTS }, () => new THREE.Vector4()) },
    uSeaHeavy: { value: new THREE.Vector2() },
    uSeaLamp: { value: 0 },
    uMistStorm: { value: new THREE.Vector4() },
    uSkyOn: { value: 0 },
    uSkyWarm: { value: 0 },
    uSkyDim: { value: 0 },
    uSunAz: { value: SUN.az as number },
  };
  const surfaceUniforms = {
    ...mistUniforms,
    uSlots: { value: slotTex as THREE.Texture },
    uWind: { value: windTex as THREE.Texture },
    uTime: { value: 0 },
    uSway: { value: 0 },
    uZStep: { value: Z_STEP },
    uZOrigin: v3(),
    uZAxis: v3(),
    uLight: { value: new THREE.Vector3(...LIGHT) },
    uPx: { value: 1 },
    uCss: { value: 1 },
    uCamRight: v3(),
    uCamUp: v3(),
    uPencil: { value: 1 },
    uHatch: { value: 0 },
    uHatchSpacing: { value: 5 },
    uGlow: { value: 0 },
    uInk: v3(),
    uSand: v3(),
    uDirt: v3(),
    uSea: v3(),
    uSeaDeep: v3(),
    uShallow: v3(),
    uFoam: v3(),
    uSeaKeep: { value: new THREE.Vector3(1, 1, 1) },
    uSeaY: { value: SEA_Y },
    // (World 10) Empire's sea by depth (SEA_DEPTH only; seaDepthOf below)
    tSeaDepth: { value: null as THREE.Texture | null },
    uSeaDepth: { value: new THREE.Vector2(0, 0) },
    uSeaRamp: { value: seaRamp() },
    uSeaBands: { value: new THREE.Vector4(...CHART_WATERS.bands.slice(1, 5)) },
    uSeaBand6: { value: CHART_WATERS.bands[5]! },
    // (Sea 30) A hostile sea: whirlpools and rough water (SEA_DEPTH only; ./sea-wild.ts)
    uWhirl: { value: new THREE.Vector4() },
    uSeaRough: { value: Array.from({ length: SEA_ROUGHS }, () => new THREE.Vector4()) },
    // (Sea 41) The storm's rain in sheets, as the water is told of it (./rain-sheets.ts)
    uSheet: { value: new THREE.Vector4() },
    uSheetWay: { value: new THREE.Vector4(1, 0, 0, 0) },
    // (Fighting 25) Seeing into a walled water from the helm (SEA_DEPTH's and SEA_FLOAT's PERSP only)
    uInto: { value: new THREE.Vector4() },
    uIntoBy: { value: new THREE.Vector4() },
    uIntoRing: { value: new THREE.Vector4() },
    uIntoHer: { value: new THREE.Vector4() },
    // (Home 14) The opening's storm sea (SEA_DEPTH only; ./sea-storm.ts, shaders/storm.ts)
    uStorm: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },
    uSlab: { value: TERRAIN.slabRadius },
    uWhite: v3(),
    uTimber: v3(),
    uLamp: v3(),
    uFlowerA: v3(),
    uFlowerB: v3(),
    uFlowerC: v3(),
    tHeight: { value: heightRT.depthTexture as THREE.Texture },
    tShade: { value: shadeRT.texture as THREE.Texture },
    uMap: { value: new THREE.Vector4(groundMap().x0, groundMap().z0, 1 / groundMap().size, groundMap().top) },
    uMapRange: { value: groundMap().range },
    uMapHalf: { value: SIZE_X / 2 },
    uGround: { value: 0 },
    uSlope: { value: 1.25 },
    uCast: { value: 0.5 },
    uFine: { value: 1 },
    uSeaLook: { value: new THREE.Vector2(1, 0) },
    // Seasons and weather (shaders/season.ts, ./season.ts)
    uSeasonOn: { value: 0 },
    uBulbCss: { value: 1 },
    uSeason: { value: new THREE.Vector4(0, 1, 0, 0) },
    uTrees: { value: new THREE.Vector4() },
    uSnow: { value: new THREE.Vector4() },
    uWet: { value: new THREE.Vector4() },
    uLeafRef: v3(),
    uGrassRef: v3(),
    uSpringGreen: v3(),
    uSpringMix: { value: 0 },
    uAutumnGrass: v3(),
    uAutumnGrassMix: { value: 0 },
    uLeafA: v3(),
    uLeafB: v3(),
    uLeafC: v3(),
    uLeafD: v3(),
    uFrost: v3(),
    uSnowCol: v3(),
    uSnowShade: v3(),
    uSnowEdge: { value: 0 },
    uWetTint: v3(),
    uIce: v3(),
    uTwig: v3(),
    uBlossomA: v3(),
    uBlossomB: v3(),
    // fly mode only (the PERSP variants)
    uFocal: { value: 1 },
    uClip: { value: new THREE.Vector2(0.01, 100) },
    // overlay only
    tDepth: { value: town.depth as THREE.Texture },
    uCanvas: { value: new THREE.Vector2(1, 1) },
    uTint: v3(),
    uLift: v3(),
    uStar: v3(),
    uMagic: v3(),
    uRed: v3(),
  };
  // (World 10) The Empire's chart (a map wider than the Free build's island) draws its sea by depth: its surface
  // shaders are made with SEA_DEPTH from the start (one program, never a second), the Free build's are as ever.
  const seaDepthOn = Math.max(SIZE_X, SIZE_Z) > MAP_DEFAULT;
  // (Platform 28) …and with the opening's storm compiled in (SEA_STORM, shaders/storm.ts) as they are made: the very
  // programs of before at the start. Once the storm is not told they wear their twins without it (`stormCode`).
  const surfaceMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    defines: TOWN_PASSES.surface(seaDepthOn),
    vertexShader: townVertex(surfaceVertex),
    fragmentShader: townFragment,
    uniforms: surfaceUniforms,
  });
  // Seasons: while broadleaves are losing or have lost their leaves, the page is drawn with this one
  // instead, whose crowns dissolve (shaders/season.ts). The only variant of the shader with a discard,
  // so the rest of the year pays nothing for it.
  const bareMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    defines: TOWN_PASSES.bare(seaDepthOn),
    vertexShader: townVertex(surfaceVertex),
    fragmentShader: townFragment,
    uniforms: surfaceUniforms,
  });
  // The movers (actors and spawned things) are drawn the same way, except that the edge of the map is a
  // wall they are cut off at (a ship sailing in or out); a ship crossing it also has its cut face filled
  // (CAP: its back faces, flat and dark). Nothing inside the map is touched by either.
  // (Home 14: the Empire's also lift what floats on the sea with the opening's storm, SEA_FLOAT: shaders/storm.ts.)
  const moverMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    defines: TOWN_PASSES.movers(seaDepthOn),
    vertexShader: townVertex(surfaceVertex),
    fragmentShader: townFragment,
    uniforms: surfaceUniforms,
  });
  const capMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    defines: TOWN_PASSES.cap(seaDepthOn),
    vertexShader: townVertex(surfaceVertex),
    fragmentShader: townFragment,
    uniforms: surfaceUniforms,
    side: THREE.BackSide,
  });
  // (Platform 33) ... and without it from the start where the shell knows no opening will be told.
  if (seaDepthOn && opts.storm === false) for (const m of [surfaceMaterial, bareMaterial, moverMaterial]) m.defines = withStorm(m.defines as Defines, false);
  let bareOn = false;
  let groundBare = 0;
  const overlayMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    defines: { ...OVER_PASSES.overlay },
    vertexShader: townVertex(surfaceVertex),
    fragmentShader: overlayFragment,
    uniforms: surfaceUniforms,
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    depthTest: true,
    depthWrite: true,
  });
  const heightMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: townVertex(heightVertex),
    fragmentShader: heightFragment,
    uniforms: { uSlots: surfaceUniforms.uSlots, uMap: surfaceUniforms.uMap, uMapRange: surfaceUniforms.uMapRange, uBare: { value: 0 } },
    side: THREE.DoubleSide,
    colorWrite: false,
  });
  const toLight = Math.hypot(LIGHT[0], LIGHT[2]);
  const shadeMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: screenVertex,
    fragmentShader: shadeFragment,
    uniforms: {
      tHeight: surfaceUniforms.tHeight,
      uMap: surfaceUniforms.uMap,
      uMapRange: surfaceUniforms.uMapRange,
      uToLight: { value: new THREE.Vector2(LIGHT[0] / toLight, LIGHT[2] / toLight) },
    },
    depthTest: false,
    depthWrite: false,
  });
  // The ghost preview is drawn into a buffer of its own, then outlined in pencil over the page.
  const ghostMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    defines: { ...OVER_PASSES.ghost },
    vertexShader: townVertex(surfaceVertex),
    fragmentShader: overlayFragment,
    uniforms: surfaceUniforms,
    blending: THREE.NoBlending,
  });
  const paperUniforms = {
    uPaper: v3(),
    uInk: v3(),
    uEye: v3(),
    uRight: v3(),
    uUp: v3(),
    uForward: v3(),
    uSlab: { value: new THREE.Vector4(SIZE_X / 2, SIZE_Z / 2, SIZE_X / 2, SIZE_Z / 2) },
    uShadowY: { value: PAPER_Y },
    uShadow: { value: 0 },
  };
  const paperMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: screenVertex,
    fragmentShader: townPass(paperFragment),
    uniforms: paperUniforms,
    depthTest: false,
    depthWrite: false,
  });
  const compositeUniforms = {
    tColor: { value: colorTex as THREE.Texture },
    tId: { value: idTex as THREE.Texture },
    tDepth: { value: town.depth as THREE.Texture },
    tNoise: { value: noiseTex as THREE.Texture },
    tInk: { value: null as THREE.Texture | null },
    uFineInk: { value: superSample > 1 ? 1 : 0 },
    tClouds: { value: null as THREE.Texture | null },
    uOut: { value: new THREE.Vector2(1, 1) },
    uPR: { value: 1 },
    uOrigin: { value: new THREE.Vector2() },
    uTime: { value: 0 },
    uEye: v3(),
    uRight: v3(),
    uUp: v3(),
    uForward: v3(),
    uNear: { value: CAMERA_NEAR },
    uCss: { value: 1 },
    uThick: { value: 1.5 },
    uInner: { value: 1 },
    uDepthRange: { value: CAMERA_FAR - CAMERA_NEAR },
    uDepthT: { value: 0.07 },
    uWeights: v3(),
    uWobble: { value: 1 },
    uBoil: { value: 0 },
    uPaperAmt: { value: 1 },
    uInk: v3(),
    uTint: v3(),
    uLift: v3(),
    uSat: { value: 1 },
    uShadeTint: v3(),
    uLightView: v3(),
    uChroma: { value: 1 },
    uContrast: { value: 1 },
    uLampWarm: v3(),
    uStar: v3(),
    uGlow: { value: 0 },
    uStars: { value: 0 },
    uHalo: { value: 0 },
    uFestive: { value: 0 },
    uFog: { value: 0 },
    uFogCol: v3(),
    uFogY: { value: SEA_Y },
    // The Lights: the mist (LIGHT_MIST only, while setMist has a mask)
    ...mistUniforms,
    uMistCol: { value: ((v) => (setSrgb(v, PALETTE.paper), v.multiply(new THREE.Vector3(0.88, 0.895, 0.915))))(v3().value) },
    uLampCol: { value: new THREE.Vector3(1.0, 0.86, 0.6) },
    uMistSnow: { value: 0 },
    // (Look 12) the ending's ring of light (./light-ring.ts)
    uRing: { value: new THREE.Vector4() },
    uRingHeld: { value: 0 },
    // (Home 14) The opening's storm: the sea's ink id (as the id buffer holds it), and 1 while the storm is told
    uStormSea: { value: new THREE.Vector3(Math.floor(SEA_INK / 256) / 255, (SEA_INK % 256) / 255, 0) },
    // Home 05b: a flame's light (LIGHT_MIST only; warmlight.ts)
    uWarmAt: { value: Array.from({ length: WARM_LIGHTS }, () => new THREE.Vector4()) },
    uWarmCol: { value: Array.from({ length: WARM_LIGHTS }, () => new THREE.Vector4()) },
    uLeaf: { value: new THREE.Vector3(1, 1, 1) },
    // fly mode only (the PERSP variants)
    uFocal: { value: 1 },
    uInkW: { value: new THREE.Vector4() },
    uInkPx: { value: new THREE.Vector2() },
    uMoon: { value: new THREE.Vector3(0.45, 0.42, -0.79).normalize() },
    uFlat: { value: 0 },
    // Empire's open sea, from an eye: the haze at the horizon (composite.ts)
    uHaze: { value: new THREE.Vector4() },
    uHazeAt: { value: new THREE.Vector2(500, 1500) },
    // (Platform 33) the mist worked out once a block (./mist-blocks.ts), and how many pixels one is
    tMistTone: { value: null as THREE.Texture | null },
    tMistField: { value: null as THREE.Texture | null },
    tMottle: { value: null as THREE.Texture | null },
    uBlockPx: { value: 1 },
  };
  if (pageGround) {
    const page = compositeUniforms as Record<string, THREE.IUniform>, town = surfaceUniforms as Record<string, THREE.IUniform>;
    for (const name of PAGE_GROUND_UNIFORMS) page[name] = town[name]!;
    page.uInkFlat = town.uInk!;   // (The page's own uInk is the graded one.)
  }
  const post = (defines: Record<string, number>): THREE.RawShaderMaterial =>
    new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      defines,
      vertexShader: screenVertex,
      fragmentShader: pageFragment,
      uniforms: compositeUniforms,
      depthTest: false,
      depthWrite: false,
    });
  /** The Lights: a mist is drawn (setMist has a mask). Free build never has one: its composite is as ever. */
  let mistTex: THREE.DataTexture | null = null;
  /** The field as it was before the light last changed, and the change spreading over it (art-0 fix 2). */
  let mistOldTex: THREE.DataTexture | null = null;
  /** (Platform 33) What both are drawn from, kept and brought on in place (./mist-fields.ts). */
  let mist: MistFields | null = null;
  /** Where the picture's explored channel is still easing to the field's. */
  let mistEase: Ease | null = null;
  /** (Platform 33) The mist's textures that must go whole at their next upload: new, or the card lost them; else the columns to be sent. */
  const mistDue = new Map<THREE.DataTexture, MistRect | 'whole'>();
  const mistSheet = (data: Uint8Array, size: number): THREE.DataTexture => {
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    sendMist(tex);
    return tex;
  };
  /** A mist's texture to go up with the next frame: the columns of `rect`, or whole. */
  const sendMist = (tex: THREE.DataTexture, rect?: MistRect): void => {
    const due = mistDue.get(tex);
    if (!rect) {
      mistDue.set(tex, 'whole');
      tex.needsUpdate = true;
    } else if (due !== 'whole') mistDue.set(tex, due ? [Math.min(due[0], rect[0]), Math.min(due[1], rect[1]), Math.max(due[2], rect[2]), Math.max(due[3], rect[3])] : rect);
  };
  /**
   * (Platform 35) Both textures are the one field, and where the picture is not at it yet, or was another before the
   * light changed, those columns are laid over it on the card (./mist-fields.ts).
   */
  const layMist = (): void => {
    if (!mist || mistDue.size === 0) return;
    const gl = renderer.getContext() as WebGL2RenderingContext, s = renderer.state;
    for (const [tex, due] of mistDue) {
      const whole = due === 'whole', isOld = tex === mistOldTex;
      if (whole) renderer.initTexture(tex);
      const rect = whole ? (isOld ? mist.differs : (mistEase?.rect ?? null)) : due;
      if (!rect) continue;
      const on = (renderer.properties.get(tex) as { __webglTexture?: WebGLTexture }).__webglTexture;
      if (!on) continue;
      s.bindTexture(gl.TEXTURE_2D, on);
      s.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      s.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      s.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      s.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      s.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
      s.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      const texels = isOld ? mist.oldOf(rect) : (mistEase?.shownOf(rect) ?? mist.nowOf(rect));
      gl.texSubImage2D(gl.TEXTURE_2D, 0, rect[0], rect[1], rect[2] - rect[0], rect[3] - rect[1], gl.RGBA, gl.UNSIGNED_BYTE, texels);
      // (Made for this alone, and the card has it.)
      doneWith(texels.buffer);
    }
    mistDue.clear();
  };
  /** One frame of newly explored ground coming out of the mist: the shown g steps toward the field's. */
  const stepMistEase = (dt: number): void => {
    if (!mistEase || !mistTex) return;
    const moved = mistEase.step(Math.max(1, Math.round((255 * Math.min(0.1, dt)) / SEEN_EASE)));
    if (moved) sendMist(mistTex, moved);
  };
  let mistVersion = -1;
  let mistMask: MistMask | null = null;
  /**
   * (Platform 25) The map held still, drawn again only when what it shows would change. Over the whole chart its pass
   * (the land, the mist, the paper, a dozen noises a pixel) was drawn every frame though nothing moved: 5 ms of the
   * card at ×1 and 13 at ×2 for the same picture, the map's lag. What it reads (every uniform, the marks as laid, the
   * screen) is kept as it was last drawn; while all of it is the same, and the cloud's slow drift (the wind's carry,
   * the edge's, the swell's) has moved it less than MAP_STILL_PX of a pixel since, the frame draws nothing and the page
   * keeps the picture it has.
   */
  const mapLast = { key: [] as number[], now: [] as number[], drift: [0, 0] as [number, number], seconds: 0, quiet: 0, drawn: false };
  const MAP_STILL_PX = 0.25;
  /** Columns a second the cloud's edge drifts (mist.ts mistBillow), and the swell moves (seaSwell), at most. */
  const EDGE_DRIFT = 0.03, SWELL_DRIFT = 1.2;
  let worldMap: { pass: WorldMapPass; painted: number; shape: ShapePlan | null; compiled?: boolean; marked?: MistMask | null; due?: ShapePlan | null; dueAt?: number; cover?: MapCover; covering?: { shape: ShapePlan; steps: Generator<void, Cover> } | null } | null = null;
  /** The map's marks (mapmarks.ts): drawn over it, what the mask asks for and the boat. */
  let mapMarks: MapMarksDraw | null = null;
  let markList: MapMark[] = [];
  /** (Sea 26) The helm's small chart (chart-window.ts): made when first asked for. */
  let chartWin: ChartWindow | null = null;
  /** Columns the wind has carried the cloud's banks (uMistSky). */
  const mistDrift: [number, number] = [0, 0];
  /** Other ships parting the cloud (setLamps): where they are and how far they part it. */
  let others: { x: number; z: number; reach: number }[] = [];
  const putLamps = (): void => {
    const u = mistUniforms.uMistLamps.value;
    const all = [...(lamp ? [{ x: lamp.x, z: lamp.z, reach: Math.max(LAMP_REACH, NEAR_CLEAR) }] : []), ...others];
    u.forEach((v, i) => {
      const s = all[i];
      if (s) v.set(s.x, s.z, s.reach, 1);
      else v.set(0, 0, 0, 0);
    });
  };
  /** The boat's lamp (setLamp): where she is now. */
  let lamp: Lamp | null = null;
  /** (2026-12-15) An Empire-sized world: far ink fades by distance at an eye even with no mist over it (the survey). */
  const bigWorld = Math.max(SIZE_X, SIZE_Z) > MAP_DEFAULT;
  /** (Platform 33) The mist worked out once a block of the page, made with the first mist; null where the card cannot, or there is none. */
  let mistBlocks: MistBlocks | null = null;
  const blocksMist = bigWorld && pageGround && canBlockMist(renderer);
  /** (Platform 44) Packed: the page is told whether the town is finer than it, not built anew for it (shaders/composite.ts FINE_ASK). */
  const fineAsked = packed && bigWorld;
  const pageDress = (q: { halfInk: boolean; superSample: number }, mist = mistTex !== null): Defines => pageDefines({ halfInk: q.halfInk, fine: fineAsked ? 'asked' : q.superSample > 1, mist, big: bigWorld, blocks: blocksMist });
  const compositeDefines = (): Defines => pageDress({ halfInk, superSample });
  const compositeMaterial = post(compositeDefines());
  // The half-resolution ink mask shares the uniforms but has its own target size.
  const inkUniforms = { ...compositeUniforms, uOut: { value: new THREE.Vector2(1, 1) }, uPR: { value: 1 } };
  const inkMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    defines: { ...INK_PASS },
    vertexShader: screenVertex,
    fragmentShader: pageFragment,
    uniforms: inkUniforms,
    depthTest: false,
    depthWrite: false,
  });

  // Seasons: falling rain and snow, drawn over the finished page (./precip.ts).
  const falling = { tHeight: surfaceUniforms.tHeight, tDepth: surfaceUniforms.tDepth, uMap: surfaceUniforms.uMap, uMapRange: surfaceUniforms.uMapRange, uZOrigin: surfaceUniforms.uZOrigin, uZAxis: surfaceUniforms.uZAxis, uCanvas: surfaceUniforms.uCanvas, uFocal: surfaceUniforms.uFocal, uClip: surfaceUniforms.uClip };
  const precip = createPrecip(falling, sparingNow, pixelRatio);
  // (Sea 41) A storm's rain in sheets (./sheet-rain.ts): the Empire's chart only.
  const sheetRain = seaDepthOn ? createSheetRain(falling, sparingNow, pixelRatio) : null;

  let ghostRT: THREE.WebGLRenderTarget | null = null;
  const ghostUniforms = { ...compositeUniforms, tColor: { value: null as THREE.Texture | null }, tId: { value: null as THREE.Texture | null }, tDepth: { value: null as THREE.Texture | null } };
  const ghostComposite = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    defines: ghostPage(false),
    vertexShader: screenVertex,
    fragmentShader: pageFragment,
    uniforms: ghostUniforms,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  /** Made the first time a ghost is shown (hover is a desktop thing; phones never pay for it). */
  const ghostTarget = (): THREE.WebGLRenderTarget => {
    const w = Math.max(1, Math.round(width * pixelRatio)), h = Math.max(1, Math.round(height * pixelRatio));
    if (!ghostRT) {
      ghostRT = new THREE.WebGLRenderTarget(w, h, { count: 2, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true, stencilBuffer: false, colorSpace: THREE.NoColorSpace });
      ghostRT.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
      ghostRT.textures[0]!.minFilter = ghostRT.textures[0]!.magFilter = THREE.LinearFilter;
      ghostUniforms.tColor.value = ghostRT.textures[0]!;
      ghostUniforms.tId.value = ghostRT.textures[1]!;
      ghostUniforms.tDepth.value = ghostRT.depthTexture;
    } else if (ghostRT.width !== w || ghostRT.height !== h) ghostRT.setSize(w, h);
    return ghostRT;
  };

  // ── fly mode (design section 7): the same materials, drawn for a perspective eye ──
  // Made the first time someone flies; the builder never compiles them. Each is its builder twin with
  // PERSP defined, so the builder's own shaders are not changed by a single token.
  const skyUniforms = {
    ...latticeUniforms,
    uPaper: paperUniforms.uPaper,
    uInk: paperUniforms.uInk,
    uSeaWash: v3(),
    uEye: v3(),
    uRight: v3(),
    uUp: v3(),
    uForward: v3(),
    uSlab: paperUniforms.uSlab,
    uSeaY: { value: SEA_Y },
    uPxAngle: { value: 0.001 },
    uFlat: { value: 0 },
    uShadowY: paperUniforms.uShadowY,
    uShadow: paperUniforms.uShadow,
  };
  type Persp = {
    surface: THREE.RawShaderMaterial;
    bare: THREE.RawShaderMaterial;
    movers: THREE.RawShaderMaterial;
    cap: THREE.RawShaderMaterial;
    overlay: THREE.RawShaderMaterial;
    sky: THREE.RawShaderMaterial;
    composite: THREE.RawShaderMaterial;
    ink: THREE.RawShaderMaterial | null;
  };
  let persp: Persp | null = null;
  /** The fly mode's coplanar tie-break: float steps nearer per level of the ink id, relative. */
  const EYE_Z_STEP = revz ? 3 * 2 ** -23 : Z_STEP;
  let eye: TownTarget | null = null;
  const eyeTarget = (): TownTarget => (oneTarget ? town : (eye ??= townTarget(sceneRT.width, sceneRT.height, eyeDepth)));
  const perspMaterials = (): Persp => {
    if (persp) return persp;
    const twin = (m: THREE.RawShaderMaterial, uniforms?: Record<string, THREE.IUniform>, near = false): THREE.RawShaderMaterial => {
      const c = m.clone();
      c.uniforms = uniforms ?? m.uniforms;
      c.defines = atEye(m.defines as Defines, revz, near);
      return c;
    };
    // Every material that draws into the scene's depth buffer has a twin here (the movers' and the
    // ship caps' keep their EDGECUT; people and birds also dissolve at arm's length, NEAR_FADE), and
    // the rain and snow have theirs in precip.ts.
    persp = {
      surface: twin(surfaceMaterial),
      bare: twin(bareMaterial),
      movers: twin(moverMaterial, undefined, true),
      cap: twin(capMaterial, undefined, true),
      overlay: twin(overlayMaterial),
      // (Platform 33) On a big world the sky comes last, only where nothing stands before it. It was painted first, under
      // the whole sea, four samples a pixel: 1.5 ms of the card's in every frame at the helm. (dress: its turn.)
      sky: new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: oneTarget ? farVertex(revz ? 0 : 1) : screenVertex, fragmentShader: townPass(noisy(skyFragment)), uniforms: skyUniforms, depthTest: oneTarget, depthWrite: false }),
      composite: twin(compositeMaterial),
      ink: twin(inkMaterial, inkUniforms),
    };
    return persp;
  };
  let eyePose: EyePose | null = null;
  let eyeReady: Promise<void> | null = null, eyeMet = false, drew = false;
  let ghostPrepared = false;
  let lens: EyeFrame | null = null;
  /** Which set of materials the meshes wear now. */
  let wearing: 'orbit' | 'fly' = 'orbit';
  const perspCamera = new THREE.PerspectiveCamera(60, 1, 0.01, 100);
  perspCamera.matrixAutoUpdate = false;

  // ── scenes ───────────────────────────────────────────────────────────────
  const screenGeometry = new THREE.BufferGeometry();
  screenGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const lattice = bakedNoise ? createLattice(renderer, screenVertex, screenGeometry) : null;
  if (lattice) {
    latticeUniforms.tHash.value = lattice.hash;
    latticeUniforms.tMistHash.value = lattice.mist;
  }
  const screenMesh = (material: THREE.Material): THREE.Mesh => {
    const m = new THREE.Mesh(screenGeometry, material);
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    return m;
  };
  const scene = stillScene();
  const overlayScene = stillScene();
  const paperMesh = screenMesh(paperMaterial);
  paperMesh.renderOrder = -1;
  scene.add(paperMesh);
  const postScene = stillScene();
  const postMesh = screenMesh(compositeMaterial);
  postScene.add(postMesh);
  const inkMesh = screenMesh(inkMaterial);
  const inkScene = stillScene().add(inkMesh);
  const shadeScene = stillScene().add(screenMesh(shadeMaterial));
  // Packed only: the pass that splits the town's one target into the colour and the ink ids.
  const unpackUniforms = { tPacked: { value: town.draw.texture as THREE.Texture } };
  const unpackMaterial = packed ? new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: screenVertex, fragmentShader: unpackFragment, uniforms: unpackUniforms, depthTest: false, depthWrite: false }) : null;
  const unpackScene = unpackMaterial ? stillScene().add(screenMesh(unpackMaterial)) : null;
  // The height pass ignores this camera's matrices (its shader maps the map square itself), but
  // Three.js still culls against it, so it looks straight down at the whole map from above.
  const mapReach = Math.max(40, Math.max(SIZE_X, SIZE_Z) / 2 + 16);
  const mapCamera = new THREE.OrthographicCamera(-mapReach, mapReach, mapReach, -mapReach, 1, 120);
  mapCamera.position.set(SIZE_X / 2, 80, SIZE_Z / 2);
  mapCamera.up.set(0, 0, -1);
  mapCamera.lookAt(SIZE_X / 2, 0, SIZE_Z / 2);
  mapCamera.updateMatrixWorld(true);
  let groundStale = true;
  /** (Platform 33) Where the grounding picture is out of date (./ground-patch.ts); null on the Free island: always drawn whole. */
  const patch = Math.max(SIZE_X, SIZE_Z) > MAP_DEFAULT ? new GroundPatch(groundMap().x0, groundMap().z0, groundMap().size) : null;
  /** The boxes (x0, z0, x1, z1) each grounded slot's things filled in the picture last. */
  const slotGrounds = new Map<number, [number, number, number, number]>();
  if (patch) slots.touched = new Set();
  /** (Platform 31) Geometry changed since the grounding picture was last drawn (drawn at once, or soon at an eye). */
  let groundDue = false;
  let groundAge = 0;
  /** (Platform 33) A big world's pools draw only what the eye sees of them (./cull.ts). The Free island is drawn whole, as ever. */
  const culling = Math.max(SIZE_X, SIZE_Z) > MAP_DEFAULT;
  const viewProjection = new THREE.Matrix4(), sides = new Float64Array(16);
  /** (Platform 33) Points the camera the height pass is culled by at a rectangle of the world (null: all of it). */
  const aimMap = (r: readonly [number, number, number, number] | null): void => {
    mapCamera.left = r ? r[0] - SIZE_X / 2 : -mapReach;
    mapCamera.right = r ? r[2] - SIZE_X / 2 : mapReach;
    mapCamera.top = r ? SIZE_Z / 2 - r[1] : mapReach;
    mapCamera.bottom = r ? SIZE_Z / 2 - r[3] : -mapReach;
    mapCamera.updateProjectionMatrix();
  };
  /**
   * (Platform 33) Marks where the grounding picture is out of date: the pools shown or hidden since it was drawn, what came
   * and went in the others, and what a grounded slot moved, where it stood and where it stands.
   */
  const findGrounds = (patch: GroundPatch): void => {
    const touched = slots.touched!;
    for (const p of inUse) {
      const pool = p.pool, changes = pool.changes;
      if (!changes) continue;
      const now = p.mesh.visible, was = p.grounds;
      if (!now && !was) {
        if (changes.length > 0) pool.changes = [];
        continue;
      }
      if (was && !now) patch.mark(...was);
      if (now && !was) patch.mark(pool.min[0], pool.min[2], pool.max[0], pool.max[2]);
      if (changes.length > 0) {
        for (const c of changes) {
          if (c.slot > 0) touched.add(c.slot);
          else patch.markBall(c.x, c.z, c.r);
        }
        pool.changes = [];
      }
      if (!now) p.grounds = null;
      else if (!was) p.grounds = [pool.min[0], pool.min[2], pool.max[0], pool.max[2]];
      else {
        was[0] = Math.min(was[0], pool.min[0]);
        was[1] = Math.min(was[1], pool.min[2]);
        was[2] = Math.max(was[2], pool.max[0]);
        was[3] = Math.max(was[3], pool.max[2]);
      }
    }
    if (touched.size === 0) return;
    for (const s of touched) {
      const b = slotGrounds.get(s);
      if (!b) continue;
      patch.mark(...b);
      slotGrounds.delete(s);
    }
    for (const p of inUse) {
      if (!p.pool.changes || p.pool.slotted === 0 || !p.mesh.visible) continue;
      for (const e of p.pool.inOrder()) {
        if (e.slot === 0 || !touched.has(e.slot) || !ballAt(e, slots.data, ball)) continue;
        const b = slotGrounds.get(e.slot), x0 = ball[0]! - ball[3]!, z0 = ball[2]! - ball[3]!, x1 = ball[0]! + ball[3]!, z1 = ball[2]! + ball[3]!;
        patch.mark(x0, z0, x1, z1);
        slotGrounds.set(e.slot, b ? [Math.min(b[0], x0), Math.min(b[1], z0), Math.max(b[2], x1), Math.max(b[3], z1)] : [x0, z0, x1, z1]);
      }
    }
    touched.clear();
  };
  const ball = new Float64Array(4);
  /**
   * (Platform 33) The heights' target without its colour, on the big chart: it was written as nothing and read by nobody,
   * and took 16 MB of the card. Its framebuffer keeps the depth alone (three always makes a colour). Once made, and
   * again when the page's context comes back.
   */
  let heightsBare = false;
  const toHeights = (): void => {
    renderer.setRenderTarget(heightRT);
    // (Platform 36: not in the first pictures. Asking the card whether it will do waits for all it was given before: every shader.
    // Platform 38: nor while any is still to be drawn once: that wait was 270 ms of the first picture's frame.)
    // (Platform 44: nor, on Direct3D, while the eye's are still being built.)
    if (heightsBare || !wideMap || !shownYet || (firsts && !firsts.done()) || (packed && buildsAhead && !eyeMet)) return;
    heightsBare = true;
    const gl = renderer.getContext();
    const colour = (renderer.properties.get(heightRT.texture) as { __webglTexture?: WebGLTexture }).__webglTexture;
    if (!colour) return;
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) gl.deleteTexture(colour);
    else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0);
  };
  /** Draws the grounding pictures (the heights, then the shade baked from them): whole, or (Platform 33) only where they are out of date. */
  const drawGround = (): void => {
    const shown = moverPools.map((p) => p.mesh.visible);
    paperMesh.visible = false;
    if (blastPass) blastPass.solid.visible = false;
    if (smallPass) smallPass.solid.visible = false;
    for (const p of moverPools) p.mesh.visible = false;
    for (const c of moverCaps) c.visible = false;
    if (patch) findGrounds(patch);
    const parts = patch ? patch.take() : null;
    scene.overrideMaterial = heightMaterial;
    if (parts) {
      // (Platform 33) Only where something changed: those texels of the heights cleared and drawn again with the pools
      // that reach them, and the shade again there and as far round as a height is looked for (shaders/ground.ts).
      const { x0, z0, size } = groundMap();
      heightRT.scissorTest = shadeRT.scissorTest = true;
      for (const r of parts) {
        heightRT.scissor.set(...texelsOf(r, x0, z0, size, groundSize, 0));
        aimMap(r);
        sidesOf(viewProjection.multiplyMatrices(mapCamera.projectionMatrix, mapCamera.matrixWorldInverse).elements, sides);
        for (const p of inUse) p.see(sides, slots.data, 0, slots.moves);
        toHeights();
        renderer.clear(true, true, false);
        renderer.render(scene, mapCamera);
        for (const p of inUse) p.whole();
      }
      scene.overrideMaterial = null;
      for (const r of parts) {
        shadeRT.scissor.set(...texelsOf(r, x0, z0, size, groundSize / 2, SHADE_REACH));
        renderer.setRenderTarget(shadeRT);
        renderer.render(shadeScene, postCamera);
      }
      heightRT.scissorTest = shadeRT.scissorTest = false;
    } else {
      if (patch) aimMap(null);
      toHeights();
      renderer.clear(true, true, false);
      renderer.render(scene, mapCamera);
      scene.overrideMaterial = null;
      renderer.setRenderTarget(shadeRT);
      renderer.render(shadeScene, postCamera);
    }
    paperMesh.visible = true;
    if (blastPass) blastPass.solid.visible = true;
    if (smallPass) smallPass.solid.visible = true;
    moverPools.forEach((p, i) => (p.mesh.visible = shown[i]!));
  };
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, CAMERA_NEAR, CAMERA_FAR);
  camera.matrixAutoUpdate = false;

  // ── pools ────────────────────────────────────────────────────────────────
  const chunkPools = new Map<string, PoolMesh>();
  // (Platform 33) The pools that hold something (or did until this frame's sync): what every frame looks at. The big chart
  // has 4,400 chunks and tiles, and all but a few hundred of them are empty.
  const inUse: PoolMesh[] = [];
  // (Platform 25) The pools keep their own buffers on the card (./poolmesh.ts): a pool grown is copied there on the card,
  // not sent whole again. Given back if the context is lost and restored: each pool sends what it holds once more.
  const poolGl = renderer.getContext() as WebGL2RenderingContext;
  // (Platform 33) A big world's chunks and tiles are kept on the card alone (./card-pool.ts), and made again from the town
  // if the context is lost (`fillAgain`). What moves (life's own meshes) and what stands about cannot be: those pools
  // keep what they are made of, packed, once for all that are made from the same mesh.
  const alone = SIZE_X > MAP_DEFAULT || SIZE_Z > MAP_DEFAULT;
  const addPool = (cull: boolean, material: THREE.Material = surfaceMaterial, keeps: boolean | ((key: string) => boolean) = !cull): PoolMesh => {
    const p = new PoolMesh(material, overlayMaterial, cull, typeof poolGl.copyBufferSubData === 'function' ? poolGl : null, alone, keeps, wholes);
    if (patch && material !== moverMaterial) p.pool.changes = [];
    let drawn = false;
    p.pool.woke = (): void => {
      if (p.inUse) return;
      p.inUse = true;
      inUse.push(p);
      // (In the scenes from the first thing put there: three walks all of a scene's meshes in every pass.)
      if (drawn) return;
      drawn = true;
      scene.add(p.mesh);
      overlayScene.add(p.overlay);
    };
    if (!cull) p.pool.woke();
    return p;
  };
  for (const c of allChunks()) chunkPools.set(`${c.cx}:${c.cz}`, addPool(true));
  // (Platform 42: a town's things are made again from it, `fillAgain`: 145 MB of the page in the walled city, for a card that is hardly ever lost.)
  const dynamic = addPool(false, surfaceMaterial, (key) => !key.startsWith('i:'));
  // (Platform 33: a district let go left holes for a squeeze of all that stands about, 12 ms: the next one's things go there.)
  dynamic.pool.reuse = alone;
  // Actors and spawned things (people, birds, boats, smoke) move every frame. They live in a pool of
  // their own that is left out of the grounding picture, so their moving never makes it redraw.
  const movers = addPool(false, moverMaterial);
  movers.pool.reuse = SIZE_X > MAP_DEFAULT;
  // Of those, whatever holds smoke or a beam of light lives apart: the overlay pass, which draws only
  // smoke and beams, then runs over it and not over every person and boat in town as well.
  const haze = addPool(false, moverMaterial);
  const moverPools = [movers, haze];
  const moverCaps = moverPools.map((p) => {
    const caps = p.addView(capMaterial, 'cut');
    caps.renderOrder = 1;
    scene.add(caps);
    return caps;
  });
  /** (Platform 35) A phone's movers that nobody sees are off the card (./parked.ts). */
  const offCard = phone && alone && movers.pool instanceof CardPool ? new Parked(movers.pool) : null;
  const putMover = (key: string, hash: number, mesh: MeshData, slot: number): void => {
    const [to, other] = isHazy(mesh) ? [haze, movers] : [movers, haze];
    other.pool.remove(key);
    if (offCard && to === haze) offCard.remove(key);
    if (offCard && to === movers) offCard.put(key, hash, (movers.pool as CardPool).pack(mesh), slot);
    else to.pool.put(key, hash, mesh, slot);
  };
  const removeMover = (key: string): void => {
    offCard?.remove(key);
    for (const p of moverPools) p.pool.remove(key);
  };
  const removeItem = (id: string, it: DrawnItem): void => {
    if (it.mover) removeMover(`i:${id}`);
    else dynamic.pool.remove(`i:${id}`);
  };
  const ghostScene = stillScene().add(dynamic.addView(ghostMaterial));
  const ghostPostScene = stillScene().add(screenMesh(ghostComposite));
  const allPools = [...chunkPools.values(), dynamic, ...moverPools];
  canvas.addEventListener('webglcontextrestored', () => {
    // (Platform 37) three.js forgets it: a picture cleared to nothing (the near clouds') was solid black, and laid over the page.
    if (SIZE_X > MAP_DEFAULT) renderer.setClearColor(0x000000, 0);
    if (bakedNoise) firstCorner(renderer.getContext() as WebGL2RenderingContext);
    for (const p of allPools) p.restored();
    if (patch) patch.all = true;
    heightsBare = false;
    lattice?.bake();
    // (Platform 33) What goes up in parts goes whole once more: the slots, the mist, the chart's tiles.
    slotWhole = slots.dirty = true;
    if (mistTex) sendMist(mistTex);
    if (mistOldTex) sendMist(mistOldTex);
    worldMap?.pass.restored();
    airClouds?.restored();
    if (alone) fillAgain();
  });
  // A big world (World 02, ./stream.ts): only the chunks near her are built in full blocks; the others are
  // drawn as a silhouette in pools of their own, made when first needed. The Free island is never streamed.
  // (The bench, render/testing/stream.mjs, turns it off to measure the world drawn whole.)
  const streaming = Math.max(SIZE_X, SIZE_Z) > MAP_DEFAULT && (globalThis as { __lcWhole?: boolean }).__lcWhole !== true;
  /** Structures kept built when their chunk goes back to its silhouette: the big ones, and any that took long to build. */
  const kept = new Set<StructureId>();
  /**
   * (Platform 33) The big structures of each chunk that has any, and the chunks whose pieces may stay built while the
   * chunk itself is a silhouette: those with a big one within BIG_NEAR, and those gone back with something kept, until
   * she is BIG_FAR from them.
   */
  const bigIn = new Map<string, Structure[]>();
  const holding = new Set<string>();
  const chunkList = allChunks();
  /** (Platform 24) The chunks by key (a chunk sent back was found by making all 4096 keys). */
  const chunkByKey = new Map(chunkList.map((c) => [chunkKey(c), c] as const));
  /** Chunks built in full, or coming in (that one held out of sight until it is whole). */
  const full = new Set<string>();
  /** (Platform 21) `terrain`: the terrain layer's hash its strips are built at (null when not built in strips). */
  // (Platform 33) `built`: all of it is in its `pool`, which is on its way to the card.
  let arriving: { chunk: Chunk; tasks: (() => void)[]; queue: StructureId[]; terrain: number | null; rows: readonly number[]; pool: PoolMesh; built: boolean } | null = null;
  /**
   * (Platform 33) Vertices a frame may send for what is out of sight (4.8 MB): a chunk with a wonder in it is a million and
   * more, and sent in the frame it was whole they held that one up for 30 to 60 ms. It is shown once what is left of it fits.
   */
  const HELD_A_FRAME = 200_000;
  const heldRoom: SendRoom = { left: 0 };
  /** Workers' results whose arrays wait in a pool out of sight, to go back to them after that. */
  const inHeld: [Arrived, PoolMesh][] = [];
  /**
   * (Platform 21) Each chunk's land hash, kept while the island is the same object (one walk over the chart a land
   * edit, not one every time the town is set).
   */
  const landHashOf = { terrain: null as Terrain | null, by: new Map<string, number>() };
  /** The plan's structures by chunk, as of the last syncShape (streaming only). */
  let byChunk = new Map<string, readonly Structure[]>();
  /** (Platform 33) The plan last synced to, while what is drawn is as that left it: null, everything is looked at again. */
  let synced: ShapePlan | null = null;
  let focusAt: [number, number] | null = null;
  /** (Platform 24) Chunks brought in, sent back, and built at once after a jump (the view's stats: `stream:*`). */
  const streamCount = { in: 0, back: 0, snap: 0, jumps: 0 };
  if (streaming) for (const p of chunkPools.values()) p.held = true;

  // ── (Tiles 1) the far world as a quadtree of tiles (./tiles, docs/performance/05-quadtree-tiles.md) ──────────
  // Level 0 is a chunk: full 3D when the stream has it (streamPlan, unchanged), else its silhouette (silhouetteOf +
  // farTerrain) in its page's pool. A page (4 × 4 chunks, World 06's far pool) is one draw call either way: its
  // chunks' silhouettes, or its own coarse mesh. A block (16 × 16 chunks) is a coarser mesh, always built. Each frame
  // `selectTiles` picks a cut by screen-space error: a page stays drawn until all of its visible chunks can show, and
  // its chunks until it is built. What the cut is missing is built a few a frame (`stepTiles`), nearest and coarsest
  // first; a tile built from an old picture keeps drawing until its rebuild is in.
  const tree = new Quadtree([BLOCK, VEC, PAGE, 0], CHUNKS_X, CHUNKS_Z, SEA_Y - 1, SEA_Y + 24);
  const tiles = new TileCache(tree.total, (k) => tree.index(k), tree.keys);
  const pagesX = tree.countX(2), pagesZ = tree.countZ(2), blocksX = tree.countX(0), blocksZ = tree.countZ(0);
  const vecsX = tree.countX(1), vecsZ = tree.countZ(1);
  const pageOf = (cx: number, cz: number): number => (cz >> PAGE) * pagesX + (cx >> PAGE);
  /** Per page: its chunks' silhouettes (as World 06's far pools), and its coarse mesh. Per block: its mesh. Made when first needed. */
  const finePools: (PoolMesh | null)[] = new Array(pagesX * pagesZ).fill(null);
  const coarsePools: (PoolMesh | null)[] = new Array(pagesX * pagesZ).fill(null);
  const blockPools: (PoolMesh | null)[] = new Array(blocksX * blocksZ).fill(null);
  /** (Tiles 3) Per vector tile of level VEC: its mesh. */
  const vecPools: (PoolMesh | null)[] = new Array(vecsX * vecsZ).fill(null);
  /** A level ≥ 1 tile's pool list and its place in it. */
  const poolsOf = (L: number): (PoolMesh | null)[] => (L === BLOCK ? blockPools : L === VEC ? vecPools : coarsePools);
  const placeOf = (L: number, x: number, y: number): number => y * (L === BLOCK ? blocksX : L === VEC ? vecsX : pagesX) + x;
  const tilePool = (list: (PoolMesh | null)[], i: number): PoolMesh => {
    let p = list[i];
    if (!p) {
      p = list[i] = addPool(true);
      p.off = true;
      allPools.push(p);
      // (Platform 31) One made while at an eye wears the eye's materials, as the others were dressed (it drew nothing).
      dressPool(p);
    }
    return p;
  };
  /** (Platform 39) Plain sea under what the cut draws though it is not built yet (./tiles/gaps.ts): made when there is first any, and what it lies under now. */
  let gaps: PoolMesh | null = null;
  const gapsAt: number[] = [];
  const layGaps = (missing: readonly number[]): void => {
    if (missing.length === gapsAt.length && missing.every((k, i) => k === gapsAt[i])) return;
    gapsAt.splice(0, gapsAt.length, ...missing);
    if (!gaps) {
      gaps = addPool(true);
      allPools.push(gaps);
      dressPool(gaps);
    }
    if (missing.length === 0) gaps.pool.remove('sea');
    else gaps.pool.put('sea', 0, seaUnder(missing), 0);
    tilesSwapped = true;
  };
  /** Chunks full (or coming in) under each page and block: such a tile is never drawn itself. */
  const fullInPage = new Int32Array(pagesX * pagesZ), fullInBlock = new Int32Array(blocksX * blocksZ), fullInVec = new Int32Array(vecsX * vecsZ);
  const countFull = (k: string, d: number): void => {
    const c = chunkByKey.get(k);
    if (!c) return;
    fullInPage[pageOf(c.cx, c.cz)]! += d;
    fullInBlock[(c.cz >> BLOCK) * blocksX + (c.cx >> BLOCK)]! += d;
    fullInVec[(c.cz >> VEC) * vecsX + (c.cx >> VEC)]! += d;
    tileStates++;
  };
  /** (Tiles 1) Goes up when a chunk goes full or whole, or back (with the cache's version: what the cut reads). */
  let tileStates = 0;
  /** Each chunk's silhouette hash and land hash as drawn (NaN: not drawn), and as the town is now. */
  const silDrawn = new Float64Array(CHUNKS_X * CHUNKS_Z).fill(NaN), landDrawn = new Float64Array(CHUNKS_X * CHUNKS_Z).fill(NaN);
  const silNow = new Float64Array(CHUNKS_X * CHUNKS_Z).fill(NaN), landNow = new Float64Array(CHUNKS_X * CHUNKS_Z).fill(NaN);
  /** A chunk drawn whole in full 3D (no silhouette needed). */
  const wholeAt = new Uint8Array(CHUNKS_X * CHUNKS_Z);
  /** What the cut draws this frame (by page and block), and last frame's (a change redraws the grounding picture). */
  const pageFine = new Uint8Array(pagesX * pagesZ), pageCoarse = new Uint8Array(pagesX * pagesZ), blockOn = new Uint8Array(blocksX * blocksZ), vecOn = new Uint8Array(vecsX * vecsZ);
  let tileFrame = 0, tilesSwapped = false;
  /** (Tiles 1) Counters for the view's stats (`tiles:*`). */
  const tileCount = { built: 0, coarse: 0, blocks: 0, vector: 0, traced: 0, retried: 0, drawn0: 0, drawn2: 0, drawn3: 0, drawn4: 0, swaps: 0, holes: 0, cuts: 0, selectMs: 0, selectMax: 0, buildMax: 0, syncBuilt: 0, uploadMax: 0, uploadKBMax: 0, fitMax: 0, postMax: 0, syncMax: 0, dropped: 0 };
  // ── (Tiles 2) meshing in a pool of workers (./tiles/workers.ts, docs/performance/05-quadtree-tiles.md §4.8) ──────
  // Where there is a Worker, every tile is built off the page's thread once the loader has gone: the view posts what
  // the cut asks for, and uploads what comes back a few a frame (UPLOAD_MS, UPLOAD_BYTES). Until then (the start), and
  // for what must be there at once (an edit's chunks, a page about to show a full chunk), the same functions run here.
  const canWork = typeof Worker !== 'undefined';
  let builders: TileWorkers | null = null;
  let buildersTried = false;
  /** Per tile (flat index): the job in flight for it (0: none). A result whose job is no longer this is dropped. */
  const jobAt = new Int32Array(tree.total);
  /** Per chunk: the silhouette being built ahead for it to go back to (sendBack), and those that came. */
  const parkAt = new Int32Array(CHUNKS_X * CHUNKS_Z);
  const parked = new Map<number, { r: Arrived; sil: number; land: number }>();
  /** The jobs out: the tile, and what it was built from (a chunk's silhouette and land hashes, or a tile's hash). */
  const jobs = new Map<number, { key: number; idx: number; sil: number; land: number; hash: number; park: boolean }>();
  /** (Tiles 3) Per vector tile: the worker that built it last, and the land hash it traced (that worker keeps the tracing). */
  const vecFrom = new Int8Array(tree.total).fill(-1);
  const vecLand = new Float64Array(tree.total).fill(NaN);
  let nextJob = 1;
  const uploadShare = new FrameShare(UPLOAD_MS);
  /** When a result was last put in place (the page pools are packed tight FIT_AFTER_MS after). */
  let lastUpload = 0;
  /** Some block is not built, or stale (looked at when the workers have nothing else to do). */
  let blocksMissing = true;
  const NO_STRUCTURES: PackedStructures = packStructures([]);
  const ci = (c: Chunk): number => c.cz * CHUNKS_X + c.cx;
  /** (Tiles 5) Each chunk's key by its index (ci), written once. */
  const chunkKeyAt: string[] = new Array<string>(CHUNKS_X * CHUNKS_Z).fill('');
  for (const c of chunkList) chunkKeyAt[ci(c)] = chunkKey(c);
  /** A chunk's silhouette taken down (it is whole in full 3D now, or the cache let it go). */
  const dropFar = (k: string): void => {
    const c = chunkByKey.get(k);
    if (!c) return;
    const p = finePools[pageOf(c.cx, c.cz)];
    if (p) {
      p.pool.remove(`f:s:${k}`);
      p.pool.remove(`f:t:${k}`);
      if (p.pool.entries.size === 0) p.pool.release();
    }
    silDrawn[ci(c)] = NaN;
    landDrawn[ci(c)] = NaN;
    tiles.drop(tileKey(0, c.cx, c.cz));
    jobAt[tree.index(tileKey(0, c.cx, c.cz))] = 0;
  };
  // The debug handle on the moving things' pool (tools): vertices drawn, and how many of them are retired.
  (globalThis as { __lcMovers?: { count: number; garbage: number } }).__lcMovers = movers.pool;
  const chunkKeyOf = (x: number, z: number): string => `${Math.floor(x / CHUNK)}:${Math.floor(z / CHUNK)}`;
  // Shaping the land: raised and dug columns bounce and sink for a moment (ground-motion.ts).
  const groundMotion = createGroundMotion(dynamic.pool, slots, (cols, plan) => buildTerrainColumns(cols, plan).build());

  // ── town state ───────────────────────────────────────────────────────────
  const structures = new Map<StructureId, DrawnStructure>();
  const layers = new Map<string, DrawnLayer>();
  const items = new Map<string, DrawnItem>();
  const partOutputs = new Map<string, PartOutput>();
  const spawnOutputs = new Map<string, PartOutput>();
  let shape: ShapePlan | null = null;
  // (World 10) The Empire's sea by depth: the chart's shelf (0 the deep, 255 the surface) a texel every SEA_CELL
  // columns, and each region's water warmth (worldmap.ts), made once a chart (its shelf never changes in a play).
  const SEA_CELL = 2;
  let seaDepthFrom: ArrayLike<number> | null = null;
  let seaDepthTex: THREE.DataTexture | null = null;
  const seaDepthOf = (shelf: ArrayLike<number> | undefined): void => {
    if (!shelf || shelf === seaDepthFrom) return;
    const n = Math.round(Math.sqrt(shelf.length));
    if (n * n !== shelf.length || n % SEA_CELL) return;
    seaDepthFrom = shelf;
    const m = n / SEA_CELL, data = new Uint8Array(m * m * 2);
    for (let j = 0; j < m; j++) {
      for (let i = 0; i < m; i++) {
        let sum = 0;
        for (let dz = 0; dz < SEA_CELL; dz++) for (let dx = 0; dx < SEA_CELL; dx++) sum += shelf[i * SEA_CELL + dx + (j * SEA_CELL + dz) * n]!;
        const o = (i + j * m) * 2;
        data[o] = Math.round(sum / (SEA_CELL * SEA_CELL));
        data[o + 1] = Math.round((waterWarmth((i + 0.5) * SEA_CELL, (j + 0.5) * SEA_CELL) * 0.5 + 0.5) * 255);
      }
    }
    seaDepthTex?.dispose();
    seaDepthTex = new THREE.DataTexture(data, m, m, THREE.RGFormat, THREE.UnsignedByteType);
    seaDepthTex.magFilter = seaDepthTex.minFilter = THREE.LinearFilter;
    seaDepthTex.wrapS = seaDepthTex.wrapT = THREE.ClampToEdgeWrapping;
    seaDepthTex.needsUpdate = true;
    surfaceUniforms.tSeaDepth.value = seaDepthTex;
    surfaceUniforms.uSeaDepth.value.set(1 / n, 1);
  };
  let dressing: DressingPlan | null = null;
  let layout: Layout | null = null;
  /** (Platform 33) The layout before this town's, taken up again for it: only the districts that changed are read. */
  let lastLayout: Layout | null = null;
  const anchorFrames = new Map<string, Mat4Like>();
  let registries: Registries | null = null;
  let seenStyle = styleVersion();
  let seenStyleKey = geometryStyleKey();
  let rebuildMs = 0;
  /** Where the current rebuild's time goes (ViewStats.rebuild). */
  const spent = { generators: 0, layers: 0, parts: 0, view: 0, structures: 0, vertices: 0 };
  let lastSpent = { ...spent };
  const beginRebuild = (): number => {
    spent.generators = spent.layers = spent.parts = spent.structures = spent.vertices = 0;
    return performance.now();
  };
  const endRebuild = (t0: number): void => {
    rebuildMs = performance.now() - t0;
    spent.view = Math.max(0, rebuildMs - spent.generators - spent.layers - spent.parts);
    lastSpent = { ...spent };
  };
  /** Structures drawn at an old hash, oldest first, rebuilt a few a frame by render() (setTown's `spread`). */
  let pending = new Set<StructureId>();
  /** (Platform 16) Big pieces part drawn: their generators' steps, kept between frames (stepStructure). */
  /** (Platform 23) The big world's shares of each frame's spare time (./frame-work.ts). */
  // (Platform 25) Coming down from the map onto a place not built: the stream's share while the map gives way.
  const landShare = new FrameShare(LAND_MS), seenShare = new FrameShare(SEEN_MS);
  const streamShare = new FrameShare(STREAM_MS), rebuildShare = new FrameShare(REBUILD_BUDGET_MS), fitShare = new FrameShare(1), farShare = new FrameShare(3);
  const drawing = new Map<StructureId, { hash: number; it: Iterator<unknown, GenOutput>; ms: number; out?: GenOutput; packing?: Generator<void, Packed, void> }>();
  /** Milliseconds the last frame spent building what waited (ViewApi.spreadMs). */
  let spreadMs = 0;
  /** A setTown or setDressing ran since the last frame: that frame does no deferred rebuilding. */
  let busy = false;
  /**
   * Items not drawn yet: an item's mesh is made when it is first seen, not when it is planned. The
   * festival's lights wait a year for the festival and the plan's own people are never seen (life draws
   * its own): together a fifth of a town's vertices, in every pass of every frame.
   */
  const unseen = new Map<string, { item: Prop | Actor; span: number }>();
  /**
   * (Platform 43) Those of them on a big map that life or the plan hides, by slot: every frame went through all of them, thousands
   * (the festival's lights, the plan's people), to pass them by. They are looked at again when shown.
   */
  const hiddenYet = new Map<number, { item: Prop | Actor; span: number }>();
  const show = (slot: number, visible: boolean): void => {
    slots.setVisible(slot, visible);
    const what = visible && hiddenYet.size > 0 ? hiddenYet.get(slot) : undefined;
    if (!what) return;
    hiddenYet.delete(slot);
    const it = items.get(what.item.id);
    if (it?.slot === slot && !it.drawn && !unseen.has(what.item.id)) unseen.set(what.item.id, what);
  };
  /**
   * (Platform 09b) A big map's first dressing: its items in view are built a few milliseconds a call, behind
   * the loader (`started` is false until the first dressing has come and they are all built), not all in the
   * first frame (on seed 7's scenes 150 ms of a 270 ms first frame). 'waiting' until a dressing comes, 'building' while its items in
   * view are made, 'done' after (and at once on a town's map, or when the loader went before the dressing
   * came: Free build's islands build as before).
   */
  let firstBuild: 'waiting' | 'building' | 'done' = 'waiting';
  /** `started` has said yes: the loader is gone. When it was first asked (ms; −1 not yet). */
  let shownYet = false;
  /** (Platform 44) A sharpness asked for whose shader is still being built (applyQuality). */
  let sharpNext: Quality | null = null;
  let firstAsked = -1;
  let spawnCounter = 0;
  let ghostKeys: string[] = [];
  let ghostSlots: number[] = [];

  // ── camera ───────────────────────────────────────────────────────────────
  const aspect = (): number => width / height;
  /** Where the camera may go beyond the map (null: the map, as ever). The retired lattice's sea had its own. */
  const seaBox = (): SeaBounds | null => null;
  let goal: CameraPose = clampPose({ yaw: 45, pitch: 35, zoom: 1.6, target: [SIZE_X / 2, 1, SIZE_Z / 2] }, aspect());
  let shown: CameraPose = goal;
  let frame: CameraFrame = frameOf(shown, width, height);
  let lastSeconds: number | null = null;

  /** Empire: half the clip planes' span round the target while the sea is open (camera.ts seaClipReach); 0 while it is not. */
  let seaReach = 0;
  /** The pose drawn: the player's own, or (Empire, drawn far back) risen overhead and turned north for the flat map. */
  /** The Lights: the one world under a mist has a flat map at far zoom (worldmap.ts), as the sea had. */
  const worldMapOn = (): boolean => mistTex !== null && SIZE_X > MAP_DEFAULT;
  /** The change between the 3D view and the map: timed, not tied to the zoom (sea/plan.ts stepMap). */
  let mapSw: MapSwitch = MAP_OFF;
  /** The ground point kept under the pointer through a change the wheel started (nav.hold). */
  let mapHold: { x: number; y: number; p: Vec3; at: number; live: boolean } | null = null;
  /** A zoom this many seconds before the change starts counts as having started it. */
  const HOLD_SECONDS = 0.4;
  const drawn = (p: CameraPose): CameraPose => (worldMapOn() && mapSw.k > 0 ? flatPose(p, flatTurn(mapSw.k)) : p);
  const applyCamera = (): void => {
    frame = frameOf(drawn(shown), width, height);
    camera.left = -frame.halfW;
    camera.right = frame.halfW;
    camera.top = frame.halfH;
    camera.bottom = -frame.halfH;
    // One world: on a map wider than the island the clip planes follow the view, as over Empire's sea.
    if (SIZE_X > MAP_DEFAULT) {
      seaReach = seaClipReach(drawn(shown), width, height);
      camera.near = CAMERA_DISTANCE - seaReach;
      camera.far = CAMERA_DISTANCE + seaReach;
    } else if (seaReach !== 0) {
      seaReach = 0;
      camera.near = CAMERA_NEAR;
      camera.far = CAMERA_FAR;
    }
    camera.updateProjectionMatrix();
    const { right: r, up: u, forward: f, eye: e } = frame;
    // Camera looks down its own −Z: the columns are right, up, back.
    camera.matrix.set(r[0], u[0], -f[0], e[0], r[1], u[1], -f[1], e[1], r[2], u[2], -f[2], e[2], 0, 0, 0, 1);
    camera.matrixWorldNeedsUpdate = true;
    camera.updateMatrixWorld(true);
  };

  const applyEyeCamera = (): void => {
    if (!eyePose) {
      lens = null;
      return;
    }
    // (The one big world has no map's centre to keep to: an eye far from its middle drew nothing nearer than
    // its distance from there less EYE_REACH, about 65 columns off home, so her own boat and the lighthouse
    // beside her were never drawn at the helm. The Free island keeps its own.)
    const f = (lens = eyeFrame(eyePose, width, height, Math.max(SIZE_X, SIZE_Z) > MAP_DEFAULT));
    perspCamera.fov = (Math.atan(f.tanY) * 2 * 180) / Math.PI;
    perspCamera.aspect = width / height;
    perspCamera.near = f.near;
    perspCamera.far = f.far;
    perspCamera.updateProjectionMatrix();
    const { right: r, up: u, forward: fw, eye: e } = f;
    perspCamera.matrix.set(r[0], u[0], -fw[0], e[0], r[1], u[1], -fw[1], e[1], r[2], u[2], -fw[2], e[2], 0, 0, 0, 1);
    perspCamera.matrixWorldNeedsUpdate = true;
    perspCamera.updateMatrixWorld(true);
  };
  /**
   * Dresses every mesh in the orbit camera's materials or in their fly-mode twins, and the town's
   * own pools in the bare-tree variant while broadleaves are losing their leaves (Seasons).
   */
  /** A pool in the materials worn now (the fly-mode twins at an eye). */
  const dressPool = (p: PoolMesh, m: ReturnType<typeof perspMaterials> | null = wearing === 'fly' ? perspMaterials() : null): void => {
    p.mesh.material = p === movers || p === haze ? (m?.movers ?? moverMaterial) : bareOn ? (m?.bare ?? bareMaterial) : (m?.surface ?? surfaceMaterial);
    p.overlay.material = m?.overlay ?? overlayMaterial;
  };
  const dress = (): void => {
    const m = wearing === 'fly' ? perspMaterials() : null;
    for (const p of allPools) dressPool(p, m);
    for (const c of moverCaps) c.material = m?.cap ?? capMaterial;
    paperMesh.material = m?.sky ?? paperMaterial;
    paperMesh.renderOrder = m && oneTarget ? 1e6 : -1;
    postMesh.material = m?.composite ?? compositeMaterial;
    inkMesh.material = m?.ink ?? inkMaterial;
    precip.perspective(m ? { PERSP: 1, ...(revz ? { REVZ: 1 } : {}) } : null);
    sheetRain?.perspective(m ? atEye({}, revz) : null);
  };
  const wear = (mode: 'orbit' | 'fly'): void => {
    if (wearing === mode) return;
    wearing = mode;
    dress();
    const rt = mode === 'fly' ? eyeTarget() : town;
    compositeUniforms.tColor.value = rt.out.textures[0]!;
    compositeUniforms.tId.value = rt.out.textures[1]!;
    compositeUniforms.tDepth.value = rt.depth;
    surfaceUniforms.tDepth.value = rt.depth;
  };

  const resizeTargets = (): void => {
    const w = Math.max(1, Math.round(width * pixelRatio));
    const h = Math.max(1, Math.round(height * pixelRatio));
    // (1.5 times is not a whole number of pixels on every size.)
    const sw = Math.max(1, Math.round(w * superSample)), sh = Math.max(1, Math.round(h * superSample));
    for (const t of eye ? [town, eye] : [town]) {
      t.out.setSize(sw, sh);
      if (t.draw !== t.out) t.draw.setSize(sw, sh);
    }
    if (halfInk) inkTarget().setSize(Math.max(1, w >> 1), Math.max(1, h >> 1));
    mistBlocks?.resize(w, h, pixelRatio);
  };
  /** Changes how sharp the page is drawn: the targets are resized, the composite recompiled if it must be. */
  const applyQuality = (q: Quality): void => {
    const shader = q.halfInk !== halfInk || (!fineAsked && q.superSample > 1 !== superSample > 1);
    // (Platform 44) Packed: a sharpness with another shader is taken once that is built, seconds later; the picture is as it was till then.
    sharpNext = null;
    if (packed && shader && shownYet && !pageBuilt(q)) {
      sharpNext = q;
      return;
    }
    pixelRatio = q.pixelRatio;
    superSample = q.superSample;
    halfInk = q.halfInk;
    compositeUniforms.uFineInk.value = superSample > 1 ? 1 : 0;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    resizeTargets();
    if (shader) {
      compositeMaterial.defines = compositeDefines();
      compositeMaterial.needsUpdate = true;
      if (persp) {
        persp.composite.defines = atEye(compositeMaterial.defines as Defines, revz);
        persp.composite.needsUpdate = true;
      }
    }
  };

  // ── building geometry ────────────────────────────────────────────────────
  const dropAll = (): void => {
    synced = null;
    landLate.clear();
    groundMotion.clear();
    for (const p of chunkPools.values()) {
      p.pool.clear();
      p.held = streaming;
    }
    for (const list of [finePools, coarsePools, vecPools, blockPools]) for (const p of list) p?.pool.release();
    for (const k of tree.keys) tiles.drop(k);
    full.clear();
    fullInPage.fill(0);
    fullInBlock.fill(0);
    fullInVec.fill(0);
    wholeAt.fill(0);
    silDrawn.fill(NaN);
    landDrawn.fill(NaN);
    arriving = null;
    focusAt = null;
    holding.clear();
    for (const d of structures.values()) {
      d.alive = false;
      slots.release(d.slot);
    }
    structures.clear();
    drawing.clear();
    layers.clear();
    partOutputs.clear();
    spawnOutputs.clear();
    for (const [id, it] of items) {
      removeItem(id, it);
      slots.release(it.slot);
      it.slot = 0;
    }
    items.clear();
    unseen.clear();
    hiddenYet.clear();
    farThings?.clear();
    anchorFrames.clear();
    layout = lastLayout = null;
  };

  /**
   * Marks every cached mesh stale without forgetting what is drawn: structures keep their lifts and
   * props keep their slots and handles, so life carries on across a style change.
   */
  const invalidate = (): void => {
    synced = null;
    for (const d of structures.values()) d.hash = NaN;
    for (const d of layers.values()) d.hash = NaN;
    for (const it of items.values()) it.hash = NaN;
    drawing.clear();
    partOutputs.clear();
    spawnOutputs.clear();
  };
  /**
   * (Platform 33) The card lost the chunks' and tiles' vertices, which only it held (./card-pool.ts): all of them made
   * again from the town as it is. Structures keep their lifts, as in a style change.
   */
  const fillAgain = (): void => {
    for (const list of [finePools, coarsePools, vecPools, blockPools]) for (const p of list) p?.pool.release();
    for (const k of tree.keys) tiles.drop(k);
    jobAt.fill(0);
    silDrawn.fill(NaN);
    landDrawn.fill(NaN);
    if (arriving) {
      const k = chunkKey(arriving.chunk);
      arriving = null;
      if (full.delete(k)) countFull(k, -1);
    }
    for (const l of layers.values()) setAnchors(l.anchors, {});
    layers.clear();
    for (const d of structures.values()) d.hash = NaN;
    drawing.clear();
    tileStates++;
    synced = null;
    if (!shape) return;
    syncShape(shape);
    rebuildLayout();
    // (The things that stand about: each drawn again as one never seen, some a frame, those near first.)
    if (!(dynamic.pool instanceof CardPool) || !dressing) return;
    const [x, z] = streamCentre(), lost: [number, Prop, DrawnItem][] = [];
    for (const item of dressing.props) {
      const it = items.get(item.id);
      if (it?.drawn && !it.mover) lost.push([Math.hypot(it.base[12]! - x, it.base[14]! - z), item, it]);
    }
    for (const [, item, it] of lost.sort((a, b) => a[0] - b[0])) {
      it.drawn = false;
      unseen.set(item.id, { item, span: it.span });
    }
  };
  /** True if a style value that geometry depends on changed since the meshes were built. */
  const styleChanged = (): boolean => {
    if (styleVersion() === seenStyle) return false;
    seenStyle = styleVersion();
    const key = geometryStyleKey();
    if (key === seenStyleKey) return false;
    seenStyleKey = key;
    return true;
  };

  /** Draws a structure; true if any of its anchor frames moved (or it is new). */
  const buildStructure = (s: Structure, next: ShapePlan): boolean => {
    const { generators, parts } = registries!;
    drawing.delete(s.id);
    const t = performance.now();
    const out = generators.build(s, next, parts);
    spent.generators += performance.now() - t;
    return putStructure(s, out);
  };
  /**
   * (Platform 16) A big world's piece drawn within `until` (a `performance.now()` deadline): its generator's steps
   * (an arch a cell a step) go on from where the last frame left them, and the drawing goes in only once whole.
   * Null while it is unfinished; then as buildStructure. A piece whose hash moved starts again. Elsewhere (the
   * Free build) it is buildStructure.
   */
  const stepStructure = (s: Structure, next: ShapePlan, until: number): boolean | null => {
    if (!streaming) return buildStructure(s, next);
    // (Platform 33) Drawn off this thread already: only put in place.
    const got = pieces?.take(s);
    if (got) {
      drawing.delete(s.id);
      if (got.ms > HEAVY_MS) kept.add(s.id);
      return putStructure(s, got, got.packed);
    }
    const { generators, parts } = registries!;
    let job = drawing.get(s.id);
    if (!job || job.hash !== s.hash) drawing.set(s.id, (job = { hash: s.hash, it: generators.steps(s, next, parts), ms: 0 }));
    const t = performance.now();
    if (!job.out) {
      let r = job.it.next();
      while (!r.done && performance.now() < until) r = job.it.next();
      const ms = performance.now() - t;
      spent.generators += ms;
      job.ms += ms;
      if (!r.done) return null;
      // (Platform 23) A big drawing is packed for its pool a part a step (up to 40 ms in one frame for a wonder),
      // and goes in whole once packed: the same bytes, the old drawing shown until then.
      if (r.value.mesh.position.length / 3 <= PACK_PART) {
        drawing.delete(s.id);
        if (job.ms > HEAVY_MS) kept.add(s.id);
        return putStructure(s, r.value);
      }
      job.out = r.value;
      job.packing = packSteps(r.value.mesh);
      if (performance.now() >= until) return null;
    }
    let p = job.packing!.next();
    while (!p.done && performance.now() < until) p = job.packing!.next();
    job.ms += performance.now() - t;
    if (!p.done) return null;
    drawing.delete(s.id);
    // One that took a frame's worth in all is not built again on the next visit.
    if (job.ms > HEAVY_MS) kept.add(s.id);
    return putStructure(s, job.out, p.value);
  };
  /** (Platform 33) Who draws pieces off this thread, if anybody. */
  let pieces: PieceMaker | null = null;
  /** Whether a piece is to be waited for: somebody else is at it (one begun here is finished here). */
  const waitsFor = (s: Structure): boolean => pieces !== null && !(drawing.get(s.id)?.hash === s.hash) && pieces.ask(s) === 'waits';
  /**
   * stepWithin over structures (`of`: the one an id stands for now, or undefined: nothing to draw), those being drawn off
   * this thread left for a later frame while the rest go on.
   */
  const stepPieces = (ids: readonly StructureId[], of: (id: StructureId) => Structure | undefined, step: (id: StructureId, until: number) => boolean, ms: number): StructureId[] => {
    if (!pieces || ms === Infinity) return stepWithin(ids, step, ms);
    const now: StructureId[] = [], later: StructureId[] = [];
    for (const id of ids) {
      const s = of(id);
      (s && waitsFor(s) ? later : now).push(id);
    }
    return now.length > 0 ? [...stepWithin(now, step, ms), ...later] : later;
  };
  /** Puts a structure's new drawing in its chunk's pool; true if any of its anchor frames moved (or it is new). */
  const putStructure = (s: Structure, out: Pick<GenOutput, 'anchors'> & Partial<GenOutput>, packed?: Packed): boolean => {
    const old = structures.get(s.id);
    spent.structures++;
    spent.vertices += packed ? packed.count : out.mesh!.position.length / 3;
    const chunk = structureChunk(s);
    if (old && old.chunk !== chunk) chunkPools.get(old.chunk)!.pool.remove(`s:${s.id}`);
    const pool = chunkPools.get(chunk)!.pool;
    if (packed) pool.putPacked(`s:${s.id}`, s.hash, packed, old?.slot ?? 0);
    else pool.put(`s:${s.id}`, s.hash, out.mesh!, old?.slot ?? 0);
    const moved = !old || !sameAnchors(old.anchors, out.anchors);
    setAnchors(old?.anchors, out.anchors);
    if (old) {
      old.hash = s.hash;
      old.chunk = chunk;
      old.anchors = out.anchors;
      old.cells = s.cells;
      old.edges = s.edges;
    } else {
      structures.set(s.id, { hash: s.hash, chunk, anchors: out.anchors, cells: s.cells, edges: s.edges, slot: 0, lifts: 0, alive: true });
    }
    // A big world: a structure in a chunk that is not shown whole stands on nothing's map yet.
    if (streaming && !whole(chunk)) hideAnchors(out);
    return moved;
  };

  /** `budget`: a spread sync may build some of its queue now (false once this frame has rebuilt). */
  const syncShape = (next: ShapePlan, spread: boolean | 'waiting' = false, budget = true): void => {
    const reg = registriesFor(next);
    if (!registries || reg.generators !== registries.generators || reg.parts !== registries.parts) {
      // Other generators draw this town: nothing cached applies.
      dropAll();
      registries = reg;
    }
    // styleVersion() is part of every cache key (CONTRACTS section 14): a changed style value redraws,
    // all of it at once.
    if (styleChanged()) {
      invalidate();
      spread = false;
    }
    // (Platform 33) A big world: only the districts gone and come since the last sync are looked at (./plan-delta.ts).
    const was = synced, few = streaming && was ? planDelta(was, next) : null;
    synced = next;
    if (few) {
      for (const home of few.gone)
        home.forEach((_, id) => {
          const d = structures.get(id);
          if (d && !next.structures.has(id)) dropStructure(id, d);
        });
    } else for (const [id, d] of structures) if (!next.structures.has(id)) dropStructure(id, d);
    if (streaming) {
      farRoofsOf(next.world);
      if (few) refreshChunks(byChunk, next, few.chunks);
      else {
        byChunk = structuresByChunk(next);
        bigIn.clear();
      }
      const [x, z] = streamCentre(), lift = focusLift();
      for (const k of few ? few.chunks : byChunk.keys()) {
        const big = (byChunk.get(k) ?? []).filter((s) => s.cells.length >= BIG);
        if (big.length === 0) {
          bigIn.delete(k);
          continue;
        }
        bigIn.set(k, big);
        if (chunkDistance(chunkByKey.get(k)!, x, z, lift) <= BIG_NEAR) holding.add(k);
      }
    }
    const changed = new Map<StructureId, Structure>();
    const look = (s: Structure): void => {
      const old = structures.get(s.id);
      if (old && old.hash === s.hash) return;
      if (streaming) {
        // Far: its chunk's silhouette draws it (and one that moved out to there is taken down). Coming in: the
        // stream builds it a little a frame.
        const k = structureChunk(s);
        const big = s.cells.length >= BIG && holding.has(k);
        if (!full.has(k) && !big) {
          if (old) dropStructure(s.id, old);
          return;
        }
        if (!old && !big && arriving && chunkKey(arriving.chunk) === k) return;
      }
      // Only what stayed put may wait: a building the land carried down must not float over the crater.
      // The player's own edit ('waiting') leaves waiting only what was already.
      const may = spread === true || (spread === 'waiting' && pending.has(s.id));
      if (may && old && sameKeys(old.cells, s.cells) && sameKeys(old.edges, s.edges)) changed.set(s.id, s);
      // (Platform 14d) A big world's far district worked out after the start: its big pieces (a wonder) are built
      // a few a frame, as mischief's rebuilds are, not all in the frame it came in.
      // (Platform 14e) So is a whole near district that came in after the start (the ready scenes work out only
      // what they read): its pieces come up a few a frame, not a few hundred milliseconds of them in one.
      // (Platform 33) And one still waiting so when the player builds elsewhere goes on waiting: the click does not pay for it.
      else if (streaming && !old && (spread === true || (may && was?.structures.get(s.id)?.hash === s.hash))) changed.set(s.id, s);
      else buildStructure(s, next);
    };
    if (few) {
      for (const home of few.come) home.forEach(look);
      for (const id of [...pending]) {
        const s = next.structures.get(id);
        if (s) look(s);
      }
    } else next.structures.forEach(look);
    // Spread (mischief): oldest first, and what does not fit in the budget keeps its old drawing;
    // render() gets to it.
    const queue = oldestFirst(pending, [...changed.keys()]);
    // (Platform 23) On a big world, in what is left of the frame (./frame-work.ts): none, render() gets to it.
    const spreadMs = spread === true && budget ? (streaming ? rebuildShare.budget() : REBUILD_BUDGET_MS) : 0;
    pending = new Set(spreadMs > 0 ? stepPieces(queue, (id) => changed.get(id), (id, until) => stepStructure(changed.get(id)!, next, until) !== null, spreadMs) : queue);
    if (few?.layers) {
      dugNow = was && spread !== true ? movedColumns(was.terrain, next.terrain) : null;
      for (const i of few.layers) if (full.has(chunkKeyAt[i]!)) syncLayers(chunkList[i]!, next);
      dugNow = null;
    } else for (const chunk of chunkList) if (!streaming || full.has(chunkKey(chunk))) syncLayers(chunk, next);
    // (Tiles 1) The start and an edit draw the chunks' silhouettes now, as before; a spread sync (a far district worked
    // out while she sails, Platform 23) and the coarse tiles mark what changed stale: each keeps drawing until its
    // rebuild is in, a few a frame (stepTiles). The blocks, the root, are built now if they are not.
    if (streaming) staleTiles(next, spread !== true, few?.chunks ?? null);
  };
  /** Takes a structure's drawing down (gone from the plan, or its chunk gone back to the silhouette). */
  const dropStructure = (id: StructureId, d: DrawnStructure): void => {
    kept.delete(id);
    chunkPools.get(d.chunk)!.pool.remove(`s:${id}`);
    d.alive = false;
    slots.release(d.slot);
    setAnchors(d.anchors, {});
    structures.delete(id);
    drawing.delete(id);
    pending.delete(id);
  };

  /**
   * (Platform 33) What of a chunk's land is laid in large pieces (src/gen/terrain/sheets.ts): its level sea and lawn. Where
   * the opening's storm may lift the sea (46 columns round the landing: shaders/storm.ts) the sea stays cut in quarters.
   */
  const flatOf = (c: Chunk): FlatLand => {
    if (opts.storm === false) return 'all';
    const at = opts.stormAt;
    return at && Math.hypot((c.x0 + c.x1 + 1) / 2 - at.x, (c.z0 + c.z1 + 1) / 2 - at.z) > STORM_CUT ? 'all' : 'lawn';
  };
  /**
   * After a dab of the land tools only the strips the columns moved lie in or beside are drawn with the edit. The others
   * differ by the sea's distance to the shore alone (and the rounding of a corner two columns off): they come in the frames after.
   */
  let dugNow: readonly number[] | null = null;
  const landLate = new Set<string>();
  let landLateAt = 0;
  const LAND_LATE_MS = 250;
  const besideStrip = (c: Chunk, z0: number, z1: number, i: number): boolean => {
    const x = i % SIZE_X, z = (i / SIZE_X) | 0;
    return x >= c.x0 - 1 && x <= c.x1 + 1 && z >= z0 - 1 && z <= z1 + 1;
  };
  /** (Platform 33) A big world's chunk has its land in strips: those whose ground, or what stands on its steps, changed are drawn again. */
  const syncLand = (chunk: Chunk, next: ShapePlan, until = Infinity): void => {
    const k = chunkKey(chunk), wholeId = `l:terrain:${k}`, hash = terrainLayer.hash(chunk, next);
    if (layers.get(wholeId)?.hash === hash) return;
    const t = performance.now(), pool = chunkPools.get(k)!.pool, dug = layers.has(wholeId) ? dugNow : null;
    let waits = false;
    for (let n = 0; n < ROW_STRIPS; n++) {
      const [z0, z1] = stripRows(chunk, n), id = `l:terrain#${n}:${k}`;
      if (z0 > z1) continue;
      const now = terrainRowsHash(chunk, next, z0, z1);
      if (layers.get(id)?.hash === now) continue;
      if (performance.now() > until || (dug && dug.length > 0 && layers.has(id) && !dug.some((i) => besideStrip(chunk, z0, z1, i)))) {
        waits = true;
        continue;
      }
      const mesh = terrainRows(chunk, next, z0, z1, flatOf(chunk));
      spent.vertices += mesh.position.length / 3;
      pool.put(id, now, mesh, 0);
      layers.set(id, { hash: now, anchors: {} });
    }
    if (waits) {
      if (landLate.size === 0) landLateAt = t;
      landLate.add(k);
      // (Of no town whole: an undo before the rest is drawn finds the strips that were.)
      layers.set(wholeId, { hash: NaN, anchors: {} });
    } else {
      layers.set(wholeId, { hash, anchors: {} });
      landLate.delete(k);
    }
    spent.layers += performance.now() - t;
  };
  /** A strip a frame (or as many as `slice(3)` ms hold) of those that wait, in a frame that set no town; a long stroke holds them so long and no longer. */
  const stepLandLate = (next: ShapePlan, rebuilt: boolean): void => {
    if (landLate.size === 0 || (rebuilt && performance.now() - landLateAt < LAND_LATE_MS)) return;
    const until = performance.now() + slice(3);
    for (const k of landLate) {
      // (Gone back to its silhouette, or coming in anew: its land is drawn whole as it does.)
      if (!full.has(k) || !layers.has(`l:terrain:${k}`)) landLate.delete(k);
      else syncLand(chunkByKey.get(k)!, next, until);
      if (performance.now() > until) break;
    }
    landLateAt = performance.now();
  };

  /** Draws whatever changed of one chunk's layers (the land and the sea, the supports). */
  const syncLayers = (chunk: Chunk, next: ShapePlan): void => {
    const { generators, parts } = registries!;
    const k = chunkKey(chunk);
    // (Platform 21) A chunk coming in builds its land in strips, a few a frame: a new town set meanwhile (a far
    // district worked out after the start) left it to them while its land is the same, instead of building the
    // whole chunk's land in that one frame (on a mountain, 20 to 40 ms).
    const strips = arriving && arriving.chunk === chunk && arriving.terrain !== null && !layers.has(`l:terrain:${k}`) ? arriving.terrain : null;
    for (const layer of generators.layers()) {
      if (strips !== null && layer === terrainLayer && layer.hash(chunk, next) === strips) continue;
      if (streaming && layer === terrainLayer) {
        syncLand(chunk, next);
        continue;
      }
      const id = `l:${layer.layer}:${k}`;
      const t = performance.now();
      const hash = layer.hash(chunk, next);
      const old = layers.get(id);
      const out = old && old.hash === hash ? null : layer.build(chunk, next, parts);
      spent.layers += performance.now() - t;
      if (!out) continue;
      spent.vertices += out.mesh.position.length / 3;
      const pool = chunkPools.get(k)!.pool;
      pool.put(id, hash, out.mesh, 0);
      setAnchors(old?.anchors, out.anchors);
      layers.set(id, { hash, anchors: out.anchors });
    }
  };

  // ── a big world, streamed (./stream.ts) ──────────────────────────────────
  // A chunk's pool is held out of sight unless the chunk is full and whole; what is out of sight has no
  // anchors in the standing map, so nothing stands on it. A big structure (BIG cells or more: one generator
  // call can take a tenth of a second) is built when the town is set and kept, so no chunk coming in waits
  // on it.
  const whole = (k: string): boolean => full.has(k) && (!arriving || chunkKey(arriving.chunk) !== k);
  const hideAnchors = (d: { anchors: Record<string, Mat4Like> }): void => {
    for (const id in d.anchors) anchorFrames.delete(id);
  };
  /** (Platform 21) Far pools drawn into since they were last packed (VertexPool.fit). */
  const farFilled = new Set<PoolMesh>();
  /** (Platform 21) The silhouettes drawn again are packed tight: a far pool is filled once and kept. */
  const fitFar = (): void => {
    for (const p of farFilled) p.pool.fit();
    farFilled.clear();
  };
  /** (Platform 21) A chunk's silhouette and land hashes as the town is now (silNow, landNow). */
  const hashChunk = (chunk: Chunk, next: ShapePlan): void => {
    const k = chunkKey(chunk);
    if (landHashOf.terrain !== next.terrain) {
      landHashOf.terrain = next.terrain;
      landHashOf.by.clear();
    }
    let land = landHashOf.by.get(k);
    if (land === undefined) landHashOf.by.set(k, (land = farLandHash(chunk, next.terrain)));
    // (World 17b) Where she built on the rock or dug it, its block takes that column's level: the land is drawn from that too.
    for (const col of taken(next.terrain, next.world, chunk)) land = hashCombine(land, col);
    const style = styleVersion();
    silNow[ci(chunk)] = farHash(chunk, byChunk.get(k) ?? [], next.terrain, style, land);
    landNow[ci(chunk)] = hashCombine(style, land);
  };
  /** A page's or block's content hash: its chunks' (NaN until they are hashed). */
  const tileHash = (key: number): number => {
    const L = tileLevel(key), s = 1 << L;
    let h = hashCombine(0x7173, L, tileX(key), tileY(key));
    for (let cz = tileY(key) * s; cz < Math.min(CHUNKS_Z, tileY(key) * s + s); cz++)
      for (let cx = tileX(key) * s; cx < Math.min(CHUNKS_X, tileX(key) * s + s); cx++) h = hashCombine(h, silNow[cz * CHUNKS_X + cx]!);
    return h;
  };
  /** (Tiles 3) A tile's land hash: its chunks' (what a worker's kept tracing of it is checked against; NaN until hashed). */
  const tileLandHash = (key: number): number => {
    const L = tileLevel(key), s = 1 << L;
    let h = hashCombine(0x1a4d, L, tileX(key), tileY(key));
    for (let cz = tileY(key) * s; cz < Math.min(CHUNKS_Z, tileY(key) * s + s); cz++)
      for (let cx = tileX(key) * s; cx < Math.min(CHUNKS_X, tileX(key) * s + s); cx++) {
        const l = landNow[cz * CHUNKS_X + cx]!;
        // (A chunk not hashed yet: no kept tracing is trusted.)
        if (Number.isNaN(l)) return NaN;
        h = hashCombine(h, l);
      }
    return h;
  };
  /**
   * (Tiles 1) Every chunk hashed as the town is now. `now`: the silhouettes drawn again at once (as syncFar always did
   * at the start and after an edit); else those drawn from an old picture are marked stale. The coarse tiles from an
   * old picture are marked stale; the blocks are built if they are not. (Platform 33) `at`: the only chunks that may have
   * changed since they were hashed last; those, and the tiles over them, are looked at alone.
   */
  /** (Platform 36) Chunks whose silhouette the start left to the workers; where there are none after all, a few milliseconds a frame here. */
  let farLater: number[] = [];
  /** (Platform 39) When the opening's film was last seen playing, and a silhouette last asked for after it; how long, and how far apart (ms). */
  let filmAt = -Infinity, fineAt = -Infinity;
  const AFTER_FILM_MS = 15_000, FINE_APART_MS = 40;
  /** Columns round the view whose silhouettes the start makes at once: past the edge of the widest view a game opens on. */
  const START_FAR = 200;
  const stepFarLater = (next: ShapePlan): void => {
    if (farLater.length === 0 || !buildersTried || builders) return;
    const until = performance.now() + 3;
    while (farLater.length > 0 && performance.now() < until) {
      const i = farLater.pop()!;
      if (!wholeAt[i] && Number.isNaN(silDrawn[i]!)) syncFar(chunkList[i]!, next);
    }
    fitFar();
  };
  const staleTiles = (next: ShapePlan, now: boolean, at: ReadonlySet<string> | null): void => {
    const over = new Set<number>(), [sx, sz] = streamCentre();
    if (!at) farLater = [];
    for (const chunk of at ? [...at].map((k) => chunkByKey.get(k)!) : chunkList) {
      const i = ci(chunk), before = silNow[i];
      // (Platform 36) At the start of a big world only what lies round the view: the workers make the rest as the cut asks for them.
      if (now && canWork && !at && !shownYet && chunkDistance(chunk, sx, sz, 0) > START_FAR) {
        hashChunk(chunk, next);
        farLater.push(i);
      } else if (now && (!wholeAt[i] || arriving?.chunk === chunk)) syncFar(chunk, next);
      else {
        hashChunk(chunk, next);
        if (!Number.isNaN(silDrawn[i]!) && (silDrawn[i] !== silNow[i] || landDrawn[i] !== landNow[i])) tiles.stale(tileKey(0, chunk.cx, chunk.cz));
      }
      if (at && silNow[i] !== before) for (const L of [PAGE, VEC, BLOCK]) over.add(tileKey(L, chunk.cx >> L, chunk.cz >> L));
    }
    for (const k of at ? over : tree.keys) if (tileLevel(k) !== 0 && tiles.ready(k) && tiles.hash[tree.index(k)] !== tileHash(k)) tiles.stale(k);
    blocksMissing = true;
    // (Tiles 2) With workers, the blocks come from them like any tile (the chunks' silhouettes cover the chart meanwhile).
    if (!canWork) for (let by = 0; by < blocksZ; by++) for (let bx = 0; bx < blocksX; bx++) if (!tiles.ready(tileKey(BLOCK, bx, by))) buildTile(tileKey(BLOCK, bx, by), next);
    fitFar();
  };
  /**
   * The structures standing in a tile's chunks, into `out` (emptied first). (Tiles 5) The chunks' keys written once
   * (chunkKeyAt), not a string a chunk a call; a post packs them at once from one scratch list.
   */
  const structuresIn = (key: number, out: Structure[] = []): Structure[] => {
    out.length = 0;
    const s = 1 << tileLevel(key);
    for (let cz = tileY(key) * s; cz < Math.min(CHUNKS_Z, tileY(key) * s + s); cz++)
      for (let cx = tileX(key) * s; cx < Math.min(CHUNKS_X, tileX(key) * s + s); cx++) {
        const list = byChunk.get(chunkKeyAt[cz * CHUNKS_X + cx]!);
        if (list) for (const q of stillUp(list)) out.push(q);
      }
    return out;
  };
  /** (Platform 38) The wonders in a coarse tile, which keep their own shape in it (tiles/coarse.ts `Whole`): the Empire's chart only. */
  const wholeIn = (key: number): Whole => {
    if (SIZE_X <= MAP_DEFAULT) return [];
    const side = CHUNK << tileLevel(key), x0 = tileX(key) * side, z0 = tileY(key) * side;
    return WONDER_BOXES.filter((b) => b[0] < x0 + side && b[2] > x0 && b[1] < z0 + side && b[3] > z0);
  };
  /** (Fighting 38) What of these stands: from far off a block in rubble is not there (it stood whole again as soon as she was away from it). */
  const stillUp = (list: readonly Structure[]): readonly Structure[] => {
    const w = shape?.world;
    if (!w || damagedCells(w).length === 0) return list;
    const down = (c: CellKey): boolean => ruinStage(w.blocks.get(c)?.ruin) === 3;
    if (!list.some((s) => s.cells.some(down))) return list;
    return list.flatMap((s) => {
      const cells = s.cells.filter((c) => !down(c));
      return cells.length === s.cells.length ? [s] : cells.length ? [{ ...s, cells }] : [];
    });
  };
  /** (Tiles 5) The scratch list a post packs from (packStructures copies it at once). */
  const postScratch: Structure[] = [];
  /** (Tiles 1) Builds (or builds again) one tile from the town as it is now. */
  const buildTile = (key: number, next: ShapePlan): void => {
    const L = tileLevel(key), x = tileX(key), y = tileY(key);
    if (L === 0) {
      const chunk = chunkByKey.get(`${x}:${y}`);
      // Whole in full 3D: nothing to build (and nothing kept).
      if (chunk && !wholeAt[ci(chunk)]) syncFar(chunk, next);
      return;
    }
    const side = CHUNK << L;
    const p = tilePool(poolsOf(L), placeOf(L, x, y));
    const hash = tileHash(key);
    let error: number;
    if (L === PAGE) {
      const t = coarseTile(x * side, y * side, side, PAGE_STEP, next.terrain, structuresIn(key), wholeIn(key));
      p.pool.put('t', hash, t.mesh, 0);
      error = t.error;
    } else {
      // (Tiles 3) A vector tile: its land and its pieces, two entries of the tile's one pool (one draw).
      const t = vectorTile(x * side, y * side, side, L === BLOCK ? BLOCK_TOL : VEC_TOL, L === BLOCK ? BLOCK_STEP : VEC_STEP, next.terrain, structuresIn(key), wholeIn(key));
      p.pool.put('t', hash, t.land.mesh, 0);
      if (t.pieces) p.pool.put('p', hash, t.pieces, 0);
      else p.pool.remove('p');
      error = t.error;
      tileCount.vector++;
      tileCount.traced++;
    }
    p.pool.fit();
    tiles.set(key, p.pool.count * VERTEX_BYTES, hash, error);
    tileCount.built++;
    if (L === BLOCK) tileCount.blocks++;
    else if (L === PAGE) tileCount.coarse++;
  };
  /** Draws a chunk's silhouette (and its land) again if what it is drawn from changed, into its page's pool. */
  const syncFar = (chunk: Chunk, next: ShapePlan): void => {
    const k = chunkKey(chunk), i = ci(chunk);
    hashChunk(chunk, next);
    const p = tilePool(finePools, pageOf(chunk.cx, chunk.cz));
    let filled = false;
    if (silDrawn[i] !== silNow[i]) {
      silDrawn[i] = silNow[i]!;
      p.pool.put(`f:s:${k}`, silNow[i]!, silhouetteOf(stillUp(byChunk.get(k) ?? []), next.terrain), 0);
      filled = true;
    }
    if (landDrawn[i] !== landNow[i]) {
      landDrawn[i] = landNow[i]!;
      p.pool.put(`f:t:${k}`, landNow[i]!, farTerrain(chunk, next.terrain, standsOn(taken(next.terrain, next.world, chunk))), 0);
      filled = true;
    }
    if (filled) {
      farFilled.add(p);
      // (Tiles 2) Built here: a worker's older build of it, still out, is dropped when it comes.
      jobAt[tree.index(tileKey(0, chunk.cx, chunk.cz))] = 0;
      if (shownYet) tileCount.syncBuilt++;
    }
    const s = p.pool.entries.get(`f:s:${k}`), l = p.pool.entries.get(`f:t:${k}`);
    tiles.set(tileKey(0, chunk.cx, chunk.cz), ((s?.count ?? 0) + (l?.count ?? 0)) * VERTEX_BYTES, hashCombine(silNow[i]!, landNow[i]!), 0);
    if (filled) tileCount.built++;
  };
  /** (Tiles 1) A page about to show full chunks has every chunk's silhouette at once (what the old far pools always had). */
  const ensureFine = (chunk: Chunk, next: ShapePlan): void => {
    const px = chunk.cx >> PAGE, pz = chunk.cz >> PAGE;
    for (let cz = pz << PAGE; cz < Math.min(CHUNKS_Z, (pz + 1) << PAGE); cz++)
      for (let cx = px << PAGE; cx < Math.min(CHUNKS_X, (px + 1) << PAGE); cx++) {
        const i = cz * CHUNKS_X + cx;
        if (!wholeAt[i] && (Number.isNaN(silDrawn[i]!) || !tiles.ready(tileKey(0, cx, cz)))) syncFar(chunkList[i]!, next);
      }
    fitFar();
  };
  /** (Tiles 1) Builds what the last cut asked for, most wanted first, within the frame's share. */
  const stepTiles = (): void => {
    if (!shape) return;
    stepFarLater(shape);
    if (canWork) {
      stepBuilders(shape);
      return;
    }
    if (tree.wantedCount === 0) return;
    const ms = farShare.budget();
    if (ms <= 0) return;
    const t0 = performance.now();
    for (let k = tree.takeBest(); k >= 0; k = tree.takeBest()) {
      if (!tiles.ready(k) || tiles.isStale(k)) buildTile(k, shape);
      if (performance.now() - t0 >= ms) break;
    }
    fitFar();
    tileCount.buildMax = Math.max(tileCount.buildMax, performance.now() - t0);
    // (The rest wait for a later frame: the cut asks again whenever what it reads changed, a build included.)
    if (expected) {
      for (const k of expected.keys) tiles.touch(k, tileFrame);
      if (t0 > expected.till) expected = null;
    }
    tiles.evict(tileBudget(), tileFrame, evictTile, keepBlock);
  };
  /** (Tiles 5) The blocks, the root, are never let go (one function, not one made a frame). */
  const keepBlock = (k: number): boolean => tileLevel(k) === BLOCK;
  /** The cache let a tile go: its geometry freed. */
  const evictTile = (key: number): void => {
    const L = tileLevel(key), x = tileX(key), y = tileY(key);
    jobAt[tree.index(key)] = 0;
    if (L === 0) dropFar(`${x}:${y}`);
    else if (L === PAGE || L === VEC) poolsOf(L)[placeOf(L, x, y)]?.pool.release();
  };
  /** (Tiles 2) The workers started once the loader has gone (null where there is no Worker, or not yet). */
  const startBuilders = (): TileWorkers | null => {
    if (!builders && !buildersTried && canWork && shownYet) {
      buildersTried = true;
      // (Platform 41) A phone has two at most: an Android's four held and left behind 50 to 100 MB each. (With one, home was 0.3 s longer in coming.)
      builders = phone && alone ? TileWorkers.create(Math.min(2, poolSize(navigator.hardwareConcurrency))) : TileWorkers.create();
    }
    return builders;
  };
  /** (Tiles 2) The workers' copy of the chart and of the style values made the same as the town's now. */
  const syncBuilders = (b: TileWorkers, next: ShapePlan): void => {
    b.syncStyle();
    const t = next.terrain;
    if (b.has(t)) return;
    const s0 = performance.now();
    b.syncTerrain(t);
    tileCount.syncMax = Math.max(tileCount.syncMax, performance.now() - s0);
  };
  /** A packed part of a result, as the pool copies it. */
  const packedOf = (buffer: ArrayBuffer, part: PackedPart): Packed => ({ count: part.count, ...partViews(buffer, part.at, part.count), mist: part.mist, min: part.min, max: part.max });
  /** (Tiles 2) Posts a tile's build to the workers. False when they are full. */
  const postTile = (b: TileWorkers, key: number, next: ShapePlan): boolean => {
    const idx = tree.index(key);
    if (idx < 0 || jobAt[idx] !== 0) return true;
    if (tiles.ready(key) && !tiles.isStale(key)) return true;
    const L = tileLevel(key), x = tileX(key), y = tileY(key), id = nextJob++;
    if (L === 0) {
      const chunk = chunkByKey.get(`${x}:${y}`);
      if (!chunk || wholeAt[ci(chunk)]) return true;
      const i = ci(chunk);
      hashChunk(chunk, next);
      const sil = silDrawn[i] !== silNow[i], land = landDrawn[i] !== landNow[i];
      if (!sil && !land) {
        tiles.set(key, tiles.bytes[idx]!, hashCombine(silNow[i]!, landNow[i]!), 0);
        return true;
      }
      if (!b.post({ kind: 'chunk', id, cx: x, cz: y, sil, land, taken: taken(next.terrain, next.world, chunk), structures: sil ? packStructures(stillUp(byChunk.get(`${x}:${y}`) ?? [])) : NO_STRUCTURES })) return false;
      jobs.set(id, { key, idx, sil: sil ? silNow[i]! : NaN, land: land ? landNow[i]! : NaN, hash: 0, park: false });
    } else if (L === PAGE) {
      const side = CHUNK << L;
      if (!b.post({ kind: 'coarse', id, x0: x * side, z0: y * side, side, step: PAGE_STEP, structures: packStructures(structuresIn(key, postScratch)), whole: wholeIn(key) })) return false;
      jobs.set(id, { key, idx, sil: NaN, land: NaN, hash: tileHash(key), park: false });
    } else {
      // (Tiles 3) A vector tile, to the worker that traced it last (it keeps the tracing while the land is the same).
      const side = CHUNK << L, block = L === BLOCK, land = tileLandHash(key);
      const job = { kind: 'vector', id, key, land, x0: x * side, z0: y * side, side, tol: block ? BLOCK_TOL : VEC_TOL, step: block ? BLOCK_STEP : VEC_STEP, structures: packStructures(structuresIn(key, postScratch)), whole: wholeIn(key) } as const;
      // (Its land the same as it traced last: only that worker, which keeps the tracing; it waits a frame if that one is full.)
      if (!b.post(job, vecLand[idx] === land ? vecFrom[idx]! : -1)) return false;
      jobs.set(id, { key, idx, sil: NaN, land, hash: tileHash(key), park: false });
    }
    jobAt[idx] = id;
    return true;
  };
  /** (Lighthouses 10) A far place the eye is about to be shown (`expectAt`): its tiles, the first wanted first, kept from the budget's evictions until `till` (ms). */
  let expected: { x: number; z: number; keys: readonly number[]; till: number } | null = null;
  /** (Tiles 2) A chunk's silhouette put into its page's pool from a worker's result (the parts it has). */
  const putFine = (chunk: Chunk, r: Arrived, sil: number, land: number): void => {
    const k = chunkKey(chunk), i = ci(chunk);
    const p = tilePool(finePools, pageOf(chunk.cx, chunk.cz));
    const s = r.parts[0], l = r.parts[1];
    if (s) {
      p.pool.putPacked(`f:s:${k}`, sil, packedOf(r.buffer, s), 0);
      silDrawn[i] = sil;
    }
    if (l) {
      p.pool.putPacked(`f:t:${k}`, land, packedOf(r.buffer, l), 0);
      landDrawn[i] = land;
    }
    farFilled.add(p);
    tileCount.built++;
    const key = tileKey(0, chunk.cx, chunk.cz);
    // Ready once both its parts are in; stale while either is from an older picture than the town's now.
    if (Number.isNaN(silDrawn[i]!) || Number.isNaN(landDrawn[i]!)) return;
    const se = p.pool.entries.get(`f:s:${k}`), le = p.pool.entries.get(`f:t:${k}`);
    tiles.set(key, ((se?.count ?? 0) + (le?.count ?? 0)) * VERTEX_BYTES, hashCombine(silDrawn[i]!, landDrawn[i]!), 0);
    if (silDrawn[i] !== silNow[i] || landDrawn[i] !== landNow[i]) tiles.stale(key);
  };
  /** (Tiles 2) One result put in place. Returns the bytes it sent toward the card. */
  const applyResult = (job: { key: number; idx: number; sil: number; land: number; hash: number }, r: Arrived): number => {
    const key = job.key, L = tileLevel(key), x = tileX(key), y = tileY(key);
    let n = 0;
    for (const part of r.parts) if (part) n += part.count;
    if (L === 0) {
      const chunk = chunkByKey.get(`${x}:${y}`);
      if (!chunk || wholeAt[ci(chunk)]) return 0;
      putFine(chunk, r, job.sil, job.land);
      return n * VERTEX_BYTES;
    }
    const part = r.parts[0];
    if (!part) return 0;
    const p = tilePool(poolsOf(L), placeOf(L, x, y));
    p.pool.putPacked('t', job.hash, packedOf(r.buffer, part), 0);
    // (Tiles 3) A vector tile's pieces, the second part: in the same pool (one draw).
    if (L !== PAGE) {
      const pieces = r.parts[1];
      if (pieces) p.pool.putPacked('p', job.hash, packedOf(r.buffer, pieces), 0);
      else p.pool.remove('p');
      tileCount.vector++;
      vecFrom[job.idx] = r.from;
      vecLand[job.idx] = job.land;
      if (r.traced) tileCount.traced++;
      tileCount.retried += r.retried ?? 0;
    }
    // (Packed tight with the page pools, once the results stop coming: each fit makes the arrays again.)
    farFilled.add(p);
    tiles.set(key, n * VERTEX_BYTES, job.hash, r.error);
    if (job.hash !== tileHash(key)) tiles.stale(key);
    tileCount.built++;
    if (L === BLOCK) tileCount.blocks++;
    else if (L === PAGE) tileCount.coarse++;
    return n * VERTEX_BYTES;
  };
  /** (Tiles 2) Whether putting a result in place would make a new pool. */
  const needsPool = (r: Arrived): boolean => {
    const job = jobs.get(r.id);
    if (!job || job.park) return false;
    const L = tileLevel(job.key), x = tileX(job.key), y = tileY(job.key);
    if (L === 0) return finePools[pageOf(x, y)] === null;
    return poolsOf(L)[placeOf(L, x, y)] === null;
  };
  /** (Platform 33) Results whose buffers go back to their workers once the pools that took from them have synced (./card-pool.ts). */
  const spentResults: Arrived[] = [];
  const giveBack = (r: Arrived): void => {
    if (alone) spentResults.push(r);
    else builders?.recycle(r);
  };
  /** (Tiles 2) Lets a parked silhouette go (its buffer back to its worker). */
  const unpark = (i: number): void => {
    const pk = parked.get(i);
    if (!pk) return;
    parked.delete(i);
    giveBack(pk.r);
  };
  /**
   * (Tiles 2) A frame of the workers' side: what came back put in place within the frame's upload share (UPLOAD_MS,
   * UPLOAD_BYTES; the first always), then what the cut asks for posted, most wanted first, while a worker has room.
   */
  const stepBuilders = (next: ShapePlan): void => {
    const b = startBuilders();
    if (!b) return;
    const t0 = performance.now();
    // At least one result a frame, more within the frame's upload share.
    const ms = b.done.length > 0 ? uploadShare.budget(t0) : 0;
    let bytes = 0, any = false, made = 0;
    while (b.done.length > 0) {
      if (any && (bytes >= UPLOAD_BYTES || performance.now() - t0 >= ms)) break;
      // A tile whose pool is not made yet makes it (a mesh and its views: about 1.5 ms here): one a frame.
      if (needsPool(b.done[0]!) && made++ > 0) break;
      const r = b.done.shift()!;
      const job = jobs.get(r.id);
      jobs.delete(r.id);
      // (Platform 33) A coming chunk's land: kept until the chunk is put in place (stepArrival).
      if (!job) {
        const l = [...lands.values()].find((x) => x.id === r.id);
        if (l) {
          l.r = r;
          continue;
        }
      }
      if (job?.park) {
        const i = job.idx;
        if (parkAt[i] === r.id && !r.failed) {
          parkAt[i] = 0;
          unpark(i);
          parked.set(i, { r, sil: job.sil, land: job.land });
          if (parked.size > PARKED_MAX) unpark(parked.keys().next().value!);
          continue;
        }
        if (parkAt[i] === r.id) parkAt[i] = 0;
        giveBack(r);
        continue;
      }
      if (!job || jobAt[job.idx] !== r.id) {
        // Cancelled (built here meanwhile, taken down, let go): the cut asks again if it still wants it.
        tileCount.dropped++;
        giveBack(r);
        continue;
      }
      jobAt[job.idx] = 0;
      if (r.failed) {
        // A worker could not build it: built here, as without workers.
        console.warn('tile build failed in a worker; built on the main thread', r.failed);
        buildTile(job.key, next);
        any = true;
        continue;
      }
      bytes += applyResult(job, r);
      any = true;
      giveBack(r);
    }
    // The page pools a result went into are packed tight only once the results have stopped coming for a while (each
    // fit makes the pool's arrays again: done after every result, a page's pool was made again twice an upload).
    if (any) lastUpload = t0;
    const up = performance.now() - t0;
    tileCount.uploadMax = Math.max(tileCount.uploadMax, up);
    tileCount.uploadKBMax = Math.max(tileCount.uploadKBMax, bytes / 1024);
    if (farFilled.size > 0 && b.done.length === 0 && t0 - lastUpload > FIT_AFTER_MS) {
      // A few a frame (a hundred page pools packed in one frame were 17 ms here).
      const f0 = performance.now();
      for (const p of farFilled) {
        p.pool.fit();
        farFilled.delete(p);
        if (performance.now() - f0 >= FIT_MS) break;
      }
      tileCount.fitMax = Math.max(tileCount.fitMax, performance.now() - f0);
    }
    // Results not yet put in place hold the workers back (a few frames' worth): the cut's newest wishes go first then.
    if (b.done.length >= 2 * b.count) {
      tileCount.buildMax = Math.max(tileCount.buildMax, performance.now() - t0);
      return;
    }
    const p0 = performance.now();
    // The blocks, the root, first: sixteen jobs, once (and again when stale), so a far region always has its coarsest
    // tile to show and the cut can draw it (one draw for 16 × 16 chunks). Then what the cut asks for.
    if (blocksMissing && b.free() > 0) {
      syncBuilders(b, next);
      blocksMissing = false;
      for (let by = 0; by < blocksZ; by++)
        for (let bx = 0; bx < blocksX; bx++) {
          const k = tileKey(BLOCK, bx, by);
          if (tiles.ready(k) && !tiles.isStale(k)) continue;
          if (jobAt[tree.index(k)] !== 0) continue;
          if (b.free() === 0 || !postTile(b, k, next)) blocksMissing = true;
        }
    }
    // (Lighthouses 10) What the eye is about to be shown, before the cut's own wishes (a few dozen, once).
    // (One ready is passed over; one gone stale, its place's shapes come in since, is built again.)
    if (expected && b.free() > 0) {
      syncBuilders(b, next);
      for (const k of expected.keys) if (b.free() === 0 || (!postTile(b, k, next) && tileLevel(k) < VEC)) break;
    }
    if (isFilming()) filmAt = t0;
    if (tree.wantedCount > 0 && b.free() > 0) {
      syncBuilders(b, next);
      for (let k = tree.takeBest(); k >= 0; k = b.free() > 0 ? tree.takeBest() : -1) {
        // (Platform 39) After the opening's film a phone's hundreds of silhouettes one after another, not all in the seconds its town comes
        // in too: that was the page's highest, 80 MB over what it is so. (One with nothing in its place waits for nothing.)
        if (phone && alone && tileLevel(k) === 0 && t0 - filmAt < AFTER_FILM_MS && !tree.missing.includes(k)) {
          if (t0 - fineAt < FINE_APART_MS) break;
          fineAt = t0;
        }
        // (A vector tile waiting for the worker that keeps its tracing does not hold the others back: the cut asks again.)
        if (!postTile(b, k, next) && tileLevel(k) < VEC) break;
      }
    }
    tileCount.postMax = Math.max(tileCount.postMax, performance.now() - p0);
    tileCount.buildMax = Math.max(tileCount.buildMax, performance.now() - t0);
    if (expected) {
      for (const k of expected.keys) tiles.touch(k, tileFrame);
      if (t0 > expected.till) expected = null;
    }
    tiles.evict(tileBudget(), tileFrame, evictTile, keepBlock);
  };
  /**
   * (Tiles 2) Whether a full chunk may go back now: its silhouette is built (by a worker, ahead), or there are no
   * workers (built here, at once, as before). Else its build is asked for, and it stays full a frame or two longer.
   */
  const mayLeave = (chunk: Chunk, next: ShapePlan): boolean => {
    const b = builders;
    if (!b || arriving?.chunk === chunk) return true;
    const i = ci(chunk);
    if (parked.has(i)) return true;
    if (parkAt[i] !== 0 || b.free() === 0) return false;
    syncBuilders(b, next);
    hashChunk(chunk, next);
    const id = nextJob++;
    if (!b.post({ kind: 'chunk', id, cx: chunk.cx, cz: chunk.cz, sil: true, land: true, taken: taken(next.terrain, next.world, chunk), structures: packStructures(stillUp(byChunk.get(chunkKey(chunk)) ?? [])) })) return false;
    jobs.set(id, { key: tileKey(0, chunk.cx, chunk.cz), idx: i, sil: silNow[i]!, land: landNow[i]!, hash: 0, park: true });
    parkAt[i] = id;
    return false;
  };
  /** A full chunk goes back to its silhouette: its structures (but the big ones) and layers are taken down, its memory freed. */
  const sendBack = (chunk: Chunk, next: ShapePlan): void => {
    const k = chunkKey(chunk);
    const p = chunkPools.get(k)!;
    streamCount.back++;
    for (const [id, d] of structures) {
      if (d.chunk !== k) continue;
      if (kept.has(id) || d.cells.length >= BIG) {
        hideAnchors(d);
        holding.add(k);
      } else dropStructure(id, d);
    }
    const tail = `:${k}`;
    for (const [id, l] of layers) {
      if (!id.endsWith(tail)) continue;
      setAnchors(l.anchors, {});
      layers.delete(id);
      p.pool.remove(id);
    }
    if (p.pool.entries.size === 0) p.pool.release();
    p.held = true;
    forgetTerrainChunk(chunk);
    if (full.delete(k)) countFull(k, -1);
    wholeAt[ci(chunk)] = 0;
    tileStates++;
    if (arriving?.chunk === chunk) arriving = null;
    // Its silhouette at once: the full chunk's geometry is gone this frame. (Tiles 2) Built ahead by a worker when there
    // are workers (mayLeave); only what changed since is built here.
    const pk = parked.get(ci(chunk));
    if (pk) {
      putFine(chunk, pk.r, pk.sil, pk.land);
      unpark(ci(chunk));
    }
    syncFar(chunk, next);
    fitFar();
  };
  /** (Platform 33) Big pieces coming near are asked for ahead of their chunks; those far from her again are let go. */
  const stepBig = (x: number, z: number, lift: number): void => {
    // (From where she is, or from a far place the eye is about to be shown.)
    const off = (k: string): number => {
      const c = chunkByKey.get(k)!, d = chunkDistance(c, x, z, lift);
      const e = expected ? Math.min(d, chunkDistance(c, expected.x, expected.z)) : d;
      // (Slice 06: or from where it is about to be set down, all of what is built there.)
      return ahead && chunkDistance(c, ahead.x, ahead.z) <= ahead.reach ? 0 : e;
    };
    for (const [k, list] of bigIn) {
      if (holding.has(k) || off(k) > BIG_NEAR) continue;
      holding.add(k);
      for (const s of list) if (structures.get(s.id)?.hash !== s.hash) pending.add(s.id);
    }
    for (const k of holding) {
      if (full.has(k) || off(k) <= BIG_FAR) continue;
      holding.delete(k);
      for (const [id, d] of structures) if (d.chunk === k) dropStructure(id, d);
      const p = chunkPools.get(k)!;
      if (p.pool.entries.size === 0) p.pool.release();
    }
  };
  /** What of an arriving chunk is still to build. */
  const toBuild = (k: string): StructureId[] =>
    (byChunk.get(k) ?? []).filter((s) => structures.get(s.id)?.hash !== s.hash).map((s) => s.id);
  /**
   * Starts bringing a chunk in: its land first (the island's terrain a few rows at a time: a whole chunk of
   * coast can take 40 ms), then its structures a few a frame, all of it hidden until whole.
   */
  const bringIn = (chunk: Chunk, next: ShapePlan): void => {
    const k = chunkKey(chunk);
    // (Tiles 1) Its page shows its chunks from now on (a page with a full chunk under it is never drawn coarse): every
    // silhouette of it is there before it does.
    ensureFine(chunk, next);
    if (!full.has(k)) countFull(k, 1);
    full.add(k);
    streamCount.in++;
    chunkPools.get(k)!.held = true;
    const tasks: (() => void)[] = [];
    const terrain = registries!.generators.layers().find((l) => l === terrainLayer);
    const wholeId = `l:terrain:${k}`;
    let strips: number | null = null;
    const rows: number[] = [];
    if (terrain && !layers.has(wholeId)) {
      strips = terrain.hash(chunk, next);
      for (let n = 0; n < ROW_STRIPS; n++) {
        const [z0, z1] = stripRows(chunk, n);
        rows.push(z0 > z1 ? 0 : terrainRowsHash(chunk, next, z0, z1));
        tasks.push(() => {
          if (layers.has(wholeId) || z0 > z1) return;
          const id = `l:terrain#${n}:${k}`;
          chunkPools.get(k)!.pool.put(id, 0, terrainRows(chunk, next, z0, z1, flatOf(chunk)), 0);
          layers.set(id, { hash: rows[n]!, anchors: {} });
        });
      }
      const hash = strips;
      tasks.push(() => {
        if (!layers.has(wholeId)) layers.set(wholeId, { hash, anchors: {} });
      });
    }
    // (Platform 21) The rest of its layers as the town is now (one set since it began coming in included).
    tasks.push(() => syncLayers(chunk, shape ?? next));
    arriving = { chunk, tasks, queue: toBuild(k), terrain: strips, rows, pool: chunkPools.get(k)!, built: false };
  };
  /**
   * (Platform 33) The land of chunks about to come in, built ahead by the tile workers (tiles/tile-build.ts 'ground'), by
   * chunk index: the job out for it or its result, and the terrain layer's hash it is of.
   */
  const lands = new Map<number, { id: number; hash: number; r: Arrived | null }>();
  /** Asked for ahead of the chunk being brought in: as many as the workers build while one is put in place. */
  const LANDS_AHEAD = 4;
  /** (Slice 06) Pieces of theirs drawn ahead at most, well under what the town worker keeps (384). */
  const PIECES_AHEAD = 160;
  const dropLand = (i: number): void => {
    const l = lands.get(i);
    if (l?.r) giveBack(l.r);
    lands.delete(i);
  };
  /** Asks for a chunk's land (`hash`: the terrain layer's, now). False if no worker takes it. */
  const askLand = (chunk: Chunk, hash: number, next: ShapePlan): boolean => {
    const i = ci(chunk), l = lands.get(i), b = builders;
    if (l && l.hash === hash) return true;
    if (!b || b.free() === 0) return false;
    dropLand(i);
    syncBuilders(b, next);
    const id = nextJob++;
    if (!b.post({ kind: 'ground', id, cx: chunk.cx, cz: chunk.cz, flat: flatOf(chunk), ...builtAt(chunk, next.terrain, next.world), structures: NO_STRUCTURES })) return false;
    lands.set(i, { id, hash, r: null });
    return true;
  };
  /** A chunk's land as `hash` has it: its result, 'waits' while a worker is at it (or none is free yet), or null: build it here. */
  const landFor = (chunk: Chunk, hash: number): Arrived | 'waits' | null => {
    if (!builders || !shape) return null;
    const l = lands.get(ci(chunk));
    if (l?.r && l.hash === hash) return l.r.failed ? null : l.r;
    if (!l || l.hash !== hash) askLand(chunk, hash, shape);
    return 'waits';
  };
  /** Asks for the land of the chunks next to come in, nearest first, and lets go what is no longer coming. */
  const askLands = (enter: readonly Chunk[], next: ShapePlan): void => {
    if (!builders || !registries!.generators.layers().includes(terrainLayer)) return;
    for (const i of lands.keys()) {
      if ((arriving && ci(arriving.chunk) === i) || enter.some((c, n) => n < LANDS_AHEAD * 2 && ci(c) === i)) continue;
      dropLand(i);
    }
    for (let n = 0, asked = 0, drawn = 0; n < enter.length && asked < LANDS_AHEAD; n++) {
      const c = enter[n]!, k = chunkKey(c);
      if (full.has(k) || layers.has(`l:terrain:${k}`)) continue;
      asked++;
      // (Its pieces too: they are drawn a district at a time. Slice 06: PIECES_AHEAD of them at most. Four chunks of a wood
      // or a wonder are over a thousand, more than are kept waiting to be taken (src/app/town-worker.ts HERE_MOST): they
      // pushed out those of the chunk coming in, for ever, and nothing more came in.)
      if (pieces) for (const s of byChunk.get(k) ?? []) if (drawn < PIECES_AHEAD && structures.get(s.id)?.hash !== s.hash) {
        drawn++;
        waitsFor(s);
      }
      if (!askLand(c, terrainLayer.hash(c, next), next)) return;
    }
  };
  /** Builds the arriving chunk within the budget; true when it is whole (shown, its anchors in, its silhouette freed). */
  const stepArrival = (next: ShapePlan, budgetMs: number): boolean => {
    const a = arriving!;
    const k = chunkKey(a.chunk);
    const t0 = performance.now();
    // (Platform 33) Its land from a worker, all its strips at once; waited for unless the chunk must be there now.
    if (a.terrain !== null && a.tasks.length > ROW_STRIPS) {
      const land = landFor(a.chunk, a.terrain);
      if (land === 'waits' && budgetMs !== Infinity) return false;
      if (land !== 'waits' && land !== null) {
        const pool = a.pool.pool;
        land.parts.forEach((part, n) => {
          if (!part || layers.has(`l:terrain:${k}`)) return;
          const id = `l:terrain#${n}:${k}`;
          pool.putPacked(id, 0, packedOf(land.buffer, part), 0);
          layers.set(id, { hash: a.rows[n]!, anchors: {} });
        });
        lands.delete(ci(a.chunk));
        if (alone) inHeld.push([land, a.pool]);
        else giveBack(land);
        a.tasks = a.tasks.slice(ROW_STRIPS);
      }
    }
    if (a.tasks.length > 0) {
      a.tasks = buildWithin(a.tasks, (task) => task(), budgetMs);
      if (a.tasks.length > 0 || performance.now() - t0 >= budgetMs) return false;
    }
    const build = (id: StructureId, until: number): boolean => {
      const s = next.structures.get(id);
      if (!s || structureChunk(s) !== k || structures.get(id)?.hash === s.hash) return true;
      // (Platform 16) A big one may take a few frames (stepStructure keeps a heavy one built, as this did).
      return stepStructure(s, next, until) !== null;
    };
    const toDraw = (id: StructureId): Structure | undefined => {
      const s = next.structures.get(id);
      return s && structureChunk(s) === k && structures.get(id)?.hash !== s.hash ? s : undefined;
    };
    a.queue = stepPieces(a.queue, toDraw, build, budgetMs - (performance.now() - t0));
    if (a.queue.length > 0) return false;
    a.queue = toBuild(k);
    if (a.queue.length > 0) return false;
    // (Platform 21) Built in strips and pieces, its pool grew a half at a time: packed tight once whole.
    const pool = a.pool.pool;
    pool.fit();
    if (pool instanceof CardPool && budgetMs !== Infinity) {
      const n = pool.toSend;
      a.built = true;
      if (n > heldRoom.left) return false;
      heldRoom.left -= n;
    }
    arriving = null;
    for (const d of structures.values()) if (d.chunk === k) for (const id in d.anchors) anchorFrames.set(id, d.anchors[id]!);
    a.pool.held = false;
    wholeAt[ci(a.chunk)] = 1;
    tileStates++;
    dropFar(k);
    return true;
  };
  /** Where the stream centres: a little ahead of an eye, or the middle of the builder's view. */
  const focusPoint = (): [number, number] => {
    if (eyePose) {
      // (Platform 24) A glide's eye says where the stream centres (EyePose.stream).
      const f = eyePose.stream ?? eyeFocus(eyePose.eye, eyePose.yaw);
      return [f[0], f[1]];
    }
    return [shown.target[0], shown.target[2]];
  };
  /**
   * (Platform 31) The builder's view zoomed out past TILE_ZOOM (and not at an eye): the world drawn from its tiles, the
   * pooled silhouettes, as the map's painting is drawn further out; nothing is built in full or dressed for the view.
   */
  const tiledNow = (): boolean => drawsFromTiles({ eye: eyePose !== null, streaming, zoom: shown.zoom, sinceMoved: performance.now() - movedAt });
  /** (Platform 31) When the builder's view centre last moved, and where it was. */
  let movedAt = -Infinity;
  let movedFrom: [number, number] | null = null;
  /** Notes the view's centre each frame (streamStep): a move of a column or more is panning. */
  const noteMove = (x: number, z: number): void => {
    if (!movedFrom || Math.hypot(x - movedFrom[0], z - movedFrom[1]) >= 1) {
      if (movedFrom) movedAt = performance.now();
      movedFrom = [x, z];
    }
  };
  /** How far the eye's height lifts it from every chunk (0 for the builder's view). */
  const focusLift = (): number => (eyePose ? (eyePose.stream ?? eyeFocus(eyePose.eye, eyePose.yaw))[2] : 0);
  /** The props and actors standing in each chunk (on a structure: the structure's chunk), for the dressing to follow a chunk. */
  type InChunk = { props: Prop[]; actors: Actor[]; sockets: string[] };
  /** The chunk an item stands in (on a structure: the structure's chunk), or a socket. */
  const chunkOfSocket = (sh: ShapePlan, so: Socket | undefined): string | null => {
    if (!so) return null;
    const st = so.structure !== undefined ? sh.structures.get(so.structure) : undefined;
    return st ? structureChunk(st) : chunkKeyOf(keyX(so.cell), keyZ(so.cell));
  };
  const chunkOfAnchor = (sh: ShapePlan, sockets: ReadonlyMap<string, Socket>, at: Anchor | null): string | null =>
    !at ? null : 'cell' in at ? chunkKeyOf(keyX(at.cell), keyZ(at.cell)) : chunkOfSocket(sh, sockets.get('socket' in at ? at.socket : at.from));
  /** (Platform 33) The chunk a line's other end stands in, if another: a line follows whichever of its ends moved. */
  const otherChunk = (sh: ShapePlan, sockets: ReadonlyMap<string, Socket>, at: Anchor | null): string | null => {
    if (!at || !('to' in at)) return null;
    const c = chunkOfSocket(sh, sockets.get(at.to));
    return c === chunkOfSocket(sh, sockets.get(at.from)) ? null : c;
  };
  const inChunk = (by: Map<string, InChunk>, c: string): InChunk => {
    let e = by.get(c);
    if (!e) by.set(c, (e = { props: [], actors: [], sockets: [] }));
    return e;
  };
  /**
   * (Platform 33) What stands in each chunk, a district at a time and kept with it: every socket, prop and actor of the
   * world was gone through again after every edit, for the one or two chunks it drew.
   */
  const socketChunks = keptBy((part: ShapePlan): ReadonlyMap<string, InChunk> => {
    const by = new Map<string, InChunk>();
    for (const so of part.sockets) {
      const c = chunkOfSocket(part, so);
      if (c) inChunk(by, c).sockets.push(so.id);
    }
    return by;
  });
  const itemChunks = keptBy(({ dressing: d, shape: sh }: DressedPart): ReadonlyMap<string, InChunk> => {
    const by = new Map<string, InChunk>();
    // (The dressing's own before the shape's, should both name one.)
    const all = new Map([...sh.sockets, ...d.sockets].map((so) => [so.id, so] as const));
    for (const so of d.sockets) {
      const c = chunkOfSocket(sh, so);
      if (c) inChunk(by, c).sockets.push(so.id);
    }
    const put = <T extends Prop | Actor>(it: T, list: (e: InChunk) => T[]): void => {
      const c = chunkOfAnchor(sh, all, it.at), o = otherChunk(sh, all, it.at);
      if (c) list(inChunk(by, c)).push(it);
      if (o) list(inChunk(by, o)).push(it);
    };
    for (const it of d.props) put(it, (e) => e.props);
    for (const it of d.actors) put(it, (e) => e.actors);
    return by;
  });
  const itemsIn = (k: string): InChunk | undefined => {
    if (!shape || !dressing) return undefined;
    const out: InChunk = { props: [], actors: [], sockets: [] };
    const add = (e: InChunk | undefined): void => {
      if (!e) return;
      out.props.push(...e.props);
      out.actors.push(...e.actors);
      out.sockets.push(...e.sockets);
    };
    for (const p of shapeParts(shape)) add(socketChunks(p).get(k));
    for (const p of dressingParts(dressing, shape)) add(itemChunks(p).get(k));
    return out;
  };
  /** A frame's streaming: far chunks sent back, near ones brought in (at once within SNAP after a jump). */
  /**
   * (Platform 22) A chunk pool's edits when last looked at, and since when it has had that many. Built in pieces and
   * strips and then dressed, set and edited, a chunk's pool grows by halves and keeps the room: in the highlands the
   * full chunks held 13.1 M vertices of room for 10.8 M (61 MB on the card, as much again in the page).
   */
  const stillSince = new Map<PoolMesh, { edits: number; at: number }>();
  /** Chunk pools packed by fitStill, and the times it ran (the view's stats). */
  let stillFits = 0, stillRuns = 0, stillAt = 0;
  /** Packs tight one chunk pool that has stood still for FIT_STILL_MS (a whole upload of it if shown, so one a frame at most). */
  /** (Platform 23) The pool being packed tight, a part a frame (`VertexPool.fitSteps`). */
  let fitting: Generator<void, boolean, void> | null = null;
  const fitStill = (now: number): void => {
    if (fitting) {
      const r = fitting.next();
      if (r.done) {
        if (r.value) stillFits++;
        fitting = null;
      }
      return;
    }
    // (A look at every chunk's pool, 4096 on the 1024 chart: four times a second is plenty.)
    if (now - stillAt < 250) return;
    stillAt = now;
    stillRuns++;
    // Every chunk's pool: a full one's, and one held out of sight that keeps big pieces built (`holding`: a wonder coming near).
    for (const p of chunkPools.values()) {
      const pool = p.pool;
      if (pool.capacity === 0) continue;
      const seen = stillSince.get(p);
      if (!seen || seen.edits !== pool.edits) {
        stillSince.set(p, { edits: pool.edits, at: now });
        continue;
      }
      const live = pool.count - pool.garbage;
      if (now - seen.at < FIT_STILL_MS || pool.capacity - live <= live * FIT_SHARE) continue;
      seen.at = now;
      fitting = pool.fitSteps(FIT_SHARE);
      return;
    }
  };
  /** (Platform 24) Milliseconds a frame may spend sending far chunks back to their silhouettes. */
  const LEAVE_MS = 3;
  /**
   * (Platform 25) The map giving way to the 3D view over a place not built yet (the wheel in from the whole chart onto
   * another part of it): the change waits at LAND_HOLD_K (still straight overhead, the map mostly over the world) while
   * a chunk within SNAP of where it comes down is missing, at most LAND_HOLD_S seconds, and the stream builds them
   * LAND_MS a frame meanwhile. What was missing when the 3D view came whole was built in one frame (20 chunks, 220 ms).
   */
  let nearMissing = false;
  let landHeld = 0;
  /** (Slice 08) CSS pixels a column of the map as an eye sees it (EyePose.map). */
  let mapCss = 1;
  /** A mark of the map's under an eye (behind it: off the page). */
  const markAt = (f: EyeFrame, x: number, z: number): [number, number] => {
    const p = eyeProject(f, [x, SEA_Y, z], width, height);
    return p[2] > 0 ? [p[0], p[1]] : [-1e4, -1e4];
  };
  /** (Platform 24) The flat map shows, is coming or is going (the 3D world is not what is looked at). */
  const chartingNow = (): boolean => worldMapOn() && !eyePose && (mapSw.on || mapSw.k > 0);
  /** Where the stream and the dressing centre: held while the map shows, the ground it comes down to as it goes. */
  // (Platform 33) And where the builder's view goes when it eases a long way (home from the helm): nothing is built along the way.
  const streamCentre = (): [number, number] => {
    if (chartingNow()) return mapSw.on ? (focusAt ?? focusPoint()) : [goal.target[0], goal.target[2]];
    if (!eyePose && shownYet && Math.hypot(goal.target[0] - shown.target[0], goal.target[2] - shown.target[2]) > JUMP) return [goal.target[0], goal.target[2]];
    return focusPoint();
  };
  /** (Platform 33) Where the view is about to be set down (`aheadAt`), and until when that is so (ms). */
  let ahead: { x: number; z: number; till: number; reach: number } | null = null;
  /** (Slice 06) Whether every chunk within `reach` of (x, z) is in full, and all that stands in it built as it is now. */
  const wholeRound = (x: number, z: number, reach: number): boolean => {
    for (const c of chunkList) {
      if (chunkDistance(c, x, z) > reach) continue;
      const k = chunkKey(c);
      if (!full.has(k) || (arriving && chunkKey(arriving.chunk) === k)) return false;
      for (const s of byChunk.get(k) ?? []) if (structures.get(s.id)?.hash !== s.hash) return false;
    }
    return true;
  };
  /** (Slice 06) All that is near it is built (`aheadWhole`). */
  let aheadBuilt = false;
  /** (Tiles 5) The stream's plan, its arrays reused every frame (streamPlan's `out`). */
  const framePlan: StreamPlan = { enter: [], leave: [] };
  const streamStep = (next: ShapePlan): void => {
    // (Platform 24) The flat map. While it shows, or is on its way in, the 3D world is not looked at and nothing is
    // streamed: the chunks round where the view was stay as they are. (Zooming the map out to the whole chart sent
    // every one of them back, and the way down built them all again, most in one frame.) A chunk already coming in
    // goes on coming in. On the way back down the stream follows the ground it comes down to, a share of each frame,
    // and what is still missing within SNAP of a new place comes in as after any jump.
    // (Platform 33) A jump (home from the helm, H, a mission's place) built all of it within SNAP in that one frame, a
    // third of a second, and on the way there again wherever that long frame had let the view get to. Only behind the
    // loader now: in play the silhouettes stand in while the stream brings the near chunks in, LAND_MS a frame, their land
    // and pieces from the workers.
    const charting = chartingNow();
    // (Slice 08: but what is built ahead of a view about to be set down, `aheadAt`, is built under the map too.)
    if (charting && mapSw.on && !(ahead && performance.now() <= ahead.till)) {
      if (arriving) {
        const k = chunkKey(arriving.chunk);
        if (stepArrival(next, streamShare.budget(performance.now()))) toFollow.add(k);
      }
      stepTiles();
      followNext();
      return;
    }
    // (Coming down from the map the view eases back to the ground it left: the stream goes there, not along the way.)
    const [x, z] = streamCentre();
    const jumped = !charting && (!focusAt || Math.hypot(x - focusAt[0], z - focusAt[1]) > JUMP);
    if (!charting) focusAt = [x, z];
    const lift = focusLift();
    if (!eyePose) noteMove(x, z);
    stepBig(x, z, lift);
    const focalPixels = eyePose && !eyePose.stream ? height / (2 * Math.tan(eyePose.fov * Math.PI / 360)) : opts.near && !given() ? opts.near * 6 : Infinity;
    // (Tiles 5) Filled again in place: nothing made a frame.
    if (ahead && performance.now() > ahead.till) ahead = null;
    const plan = streamPlan(chunkList, full, x, z, lift, focalPixels, framePlan, ahead, given()?.near);
    aheadBuilt = ahead !== null && wholeRound(ahead.x, ahead.z, ahead.reach);
    // (Platform 31) Zoomed out in the builder's view the world is drawn from its tiles (the silhouettes): no chunk is
    // brought in in full for it, those full already stay until they are far; zooming back in brings them in.
    if (tiledNow()) plan.enter.length = 0;
    const changed: string[] = [];
    // (Platform 24) A few milliseconds of sending back a frame (at least one): after a long move the far chunks went
    // back all in one frame. The rest stay full a frame or two longer.
    const backFrom = performance.now();
    for (const k of plan.leave) {
      if (changed.length > 0 && performance.now() - backFrom > slice(LEAVE_MS)) break;
      if (!mayLeave(chunkByKey.get(k)!, next)) continue;
      sendBack(chunkByKey.get(k)!, next);
      changed.push(k);
    }
    if (jumped) streamCount.jumps++;
    if (jumped && !shownYet) {
      if (arriving) {
        const k = chunkKey(arriving.chunk);
        if (stepArrival(next, Infinity)) changed.push(k);
      }
      for (const c of plan.enter) {
        if (Math.hypot(chunkDistance(c, x, z), lift) > SNAP) break;
        bringIn(c, next);
        streamCount.snap++;
        stepArrival(next, Infinity);
        changed.push(chunkKey(c));
      }
    }
    const t0 = performance.now();
    // (Platform 25) Whether a chunk near where the map comes down (Platform 33: near the view, wherever it went) is still
    // to be built (or coming in).
    const near = (c: Chunk): boolean => Math.hypot(chunkDistance(c, x, z), lift) <= SNAP;
    nearMissing = !tiledNow() && ((plan.enter[0] !== undefined && near(plan.enter[0])) || (arriving !== null && near(arriving.chunk)));
    // (Platform 23) What is left of the frame (./frame-work.ts), at most STREAM_MS; none: the next frame. (Platform 25)
    // Over a place not built, LAND_MS.
    const landing = nearMissing;
    askLands(plan.enter, next);
    const streamMs = landing ? landShare.budget(t0) : streamShare.budget(t0);
    let i = 0;
    while (performance.now() - t0 < streamMs) {
      if (!arriving) {
        while (i < plan.enter.length && full.has(chunkKey(plan.enter[i]!))) i++;
        if (i >= plan.enter.length) break;
        bringIn(plan.enter[i]!, next);
      }
      const k = chunkKey(arriving!.chunk);
      if (!stepArrival(next, streamMs - (performance.now() - t0))) break;
      changed.push(k);
    }
    stepTiles();
    if (!arriving && fitShare.budget() > 0) fitStill(performance.now());
    for (const k of changed) toFollow.add(k);
    followNext();
  };
  /** What stands in the chunks that changed follows them. */
  const followChunks = (changed: Iterable<string>): void => {
    if (!dressing) return;
    // Only what stands in the chunks that changed follows them: the layout forgets just their sockets and
    // items (worked out again from scratch, every socket life asks for costs a long frame).
    for (const k of changed) {
      toFollow.delete(k);
      const only = itemsIn(k);
      if (!only) continue;
      getLayout()?.forget(only.sockets, [...only.props, ...only.actors].map((it) => it.id));
      syncDressing(dressing, true, only);
    }
  };
  /**
   * (Platform 33) Chunks that came in or went back whose things have yet to follow them. After a jump more than eight
   * change in a frame, and then every thing in the world was looked at again (20 ms); now a few chunks a frame, those
   * come in before those gone back (far off, a silhouette in their place).
   */
  const toFollow = new Set<string>();
  const followShare = new FrameShare(3);
  const followNext = (): void => {
    if (!dressing) toFollow.clear();
    if (toFollow.size === 0) return;
    const from = performance.now(), ms = shownYet ? followShare.budget(from) : Infinity;
    if (ms === 0) return;
    for (const here of [true, false]) {
      for (const k of toFollow) {
        if (full.has(k) !== here) continue;
        followChunks([k]);
        if (performance.now() - from > ms) return;
      }
    }
  };

  const outputKey = (item: Prop | Actor, category: 'prop' | 'actor', span: number): string => `${category}:${item.id}:${item.hash}:${span.toFixed(3)}`;
  const propOutput = (item: Prop | Actor, category: 'prop' | 'actor', span: number): PartOutput => {
    const k = outputKey(item, category, span);
    let out = partOutputs.get(k);
    if (!out) {
      const env = { plan: shape!, span };
      const t = performance.now();
      out = category === 'prop' ? registries!.parts.prop(item as Prop, env) : registries!.parts.actor(item as Actor, env);
      spent.parts += performance.now() - t;
      partOutputs.set(k, out);
    }
    return out;
  };

  /** (Platform 35) An item's drawing, made again if it was let go. */
  const itemMesh = (item: Prop | Actor, category: 'prop' | 'actor', span: number): MeshData => {
    const out = propOutput(item, category, span);
    if (out.mesh !== SPENT) return out.mesh;
    partOutputs.delete(outputKey(item, category, span));
    return propOutput(item, category, span).mesh;
  };

  /**
   * Where every socket, prop and actor is. Built only when someone asks (life looking up a socket,
   * or dressing arriving): an edit by itself does not pay for it. The socket frames the generators
   * returned are kept in one standing map (`anchorFrames`) that changes only with what was rebuilt.
   */
  const rebuildLayout = (): void => {
    lastLayout = layout ?? lastLayout;
    layout = null;
  };
  const getLayout = (): Layout | null => {
    if (!layout && shape && lastLayout) {
      layout = lastLayout;
      layout.again(shape, dressing);
    }
    if (!layout && shape) layout = createLayout({ shape, dressing, anchors: anchorFrames, propOutput: (p, span) => propOutput(p, 'prop', span) });
    return layout;
  };
  const setAnchors = (old: Record<string, Mat4Like> | undefined, next: Record<string, Mat4Like>): void => {
    if (old) for (const id in old) anchorFrames.delete(id);
    for (const id in next) anchorFrames.set(id, next[id]!);
  };

  /** Slots crossing the edge of the map with a cut face to fill (params.d < −1.5): the cap pass runs only while there are any. */
  const capSlots = new Set<number>();
  const makeHandle = (slot: () => number, base: () => Mat4Like, release: () => void): InstanceHandle => ({
    get base() {
      return base();
    },
    setMatrix(m) {
      const s = slot();
      if (s > 0) slots.setMatrix(s, m);
    },
    setVisible(v) {
      const s = slot();
      if (s > 0) show(s, v);
    },
    setParams(a, b, c, d) {
      const s = slot();
      if (s > 0) slots.setParams(s, a, b, c, d);
      if (s > 0 && d !== undefined && d < -1.5) capSlots.add(s);
      else capSlots.delete(s);
    },
    release() {
      capSlots.delete(slot());
      release();
    },
  });

  // An item's handle. Made out here and not inside syncDressing: a function made in there keeps what
  // syncDressing could see alive for as long as the item lives, which is that edit's dressing and its
  // layout (and through the layout the whole plan): about a megabyte a block placed, never given back.
  // (Fighting 57: an item let go has slot 0. Each call looked its item up by name, and a thousand hidden things are hidden anew at every frame.)
  const noRelease = (): void => {};
  const itemHandle = (entry: DrawnItem): InstanceHandle => makeHandle(() => entry.slot, () => entry.base, noRelease);

  const drawItem = (it: DrawnItem, item: Prop | Actor, span: number): void => {
    const category = it.mover ? 'actor' : 'prop', mesh = itemMesh(item, category, span);
    // (Before it is packed: it reads the mesh, whose loose arrays go then.)
    slots.setKind(it.slot, itemKind(item.type, mesh));
    if (it.mover) putMover(`i:${item.id}`, it.hash, mesh, it.slot);
    else dynamic.pool.put(`i:${item.id}`, it.hash, mesh, it.slot);
    it.drawn = true;
    it.span = span;
    // (Platform 35) On a big world the pools have it packed, for a lost context too: of its drawing only the frames it
    // gave are asked for again (40 MB in a grown Empire). What falls off a wall has its own made once more (`detach`).
    const k = outputKey(item, category, span), out = alone ? partOutputs.get(k) : undefined;
    if (out) partOutputs.set(k, { ...out, mesh: SPENT });
  };
  /**
   * (Platform 41) On a phone the things of a town far off are not drawn at all, nor held: her own land stays dressed wherever she is (the rules
   * read it), and in a grown Empire that was twelve thousand tufts, flower boxes and doorsteps, 120 MB, most of them on the other side of the world.
   * Past FAR_OFF columns from where she looks a thing is put away, to be drawn again (as one never seen) from FAR_BACK on.
   */
  const FAR_OFF = 128, FAR_BACK = 104, FAR_LOOK = 500;
  const farThings = phone && alone && streaming ? new Map<string, { item: Prop | Actor; span: number }>() : null;
  const farBall = { x: 0, y: 0, z: 0, r: 0, slot: 0 }, farAt = new Float64Array(4);
  /** How much further, as the eye stands higher or the view shows more. */
  const farMore = (): number => (eyePose ? 2 * Math.max(0, focusLift()) : Math.hypot(width, height) / pixelsPerUnit(shown, height));
  /** How far a thing is from where she looks (or is about to). */
  const farFrom = (it: DrawnItem, x: number, z: number): number => {
    farBall.slot = it.slot;
    if (!ballAt(farBall, slots.data, farAt)) {
      farAt[0] = it.base[12]!;
      farAt[2] = it.base[14]!;
    }
    const d = Math.hypot(farAt[0]! - x, farAt[2]! - z);
    return ahead ? Math.min(d, Math.hypot(farAt[0]! - ahead.x, farAt[2]! - ahead.z) - ahead.reach) : d;
  };
  let brokenIn = 0;
  let farWalk: Iterator<[string, { item: Prop | Actor; span: number }]> | null = null, farIn = 0, farX = 0, farZ = 0;
  const stepFar = (): void => {
    // (On the map nothing of it is seen; on the way down from it, what lies where she will land is drawn already.)
    const charting = chartingNow();
    if (!farThings || (charting && mapSw.on)) return;
    const [x, z] = streamCentre(), more = charting ? 0 : farMore();
    // (Set down somewhere else: all of them are looked at now.)
    const jumped = Math.hypot(x - farX, z - farZ) > JUMP;
    farX = x;
    farZ = z;
    if (jumped) farWalk = null;
    farWalk ??= farThings.entries();
    for (let n = jumped ? farThings.size : FAR_LOOK; n > 0; n--) {
      const next = farWalk.next();
      if (next.done) {
        farWalk = null;
        break;
      }
      const [id, what] = next.value, it = items.get(id);
      if (it && farFrom(it, x, z) > FAR_BACK + more) continue;
      farThings.delete(id);
      if (it) unseen.set(id, what);
    }
    // (And of what is drawn, a few at a time: who may go.)
    if (!dressing || charting) return;
    const props = dressing.props, actors = dressing.actors, all = props.length + actors.length;
    for (let n = Math.min(FAR_LOOK, all); n > 0; n--) {
      if (farIn >= all) farIn = 0;
      const item = farIn < props.length ? props[farIn]! : actors[farIn - props.length]!, it = items.get(item.id);
      farIn++;
      if (!it?.drawn || farFrom(it, x, z) <= FAR_OFF + more) continue;
      removeItem(item.id, it);
      it.drawn = false;
      farThings.set(item.id, { item, span: it.span });
    }
  };
  /** Draws what has come to be seen since it was planned (a big map's first dressing: some of it, see firstBuild). */
  const drawSeen = (): void => {
    if (unseen.size === 0 && firstBuild !== 'building') return;
    const until = firstBuild === 'building' ? performance.now() + FIRST_BUILD_MS : SIZE_X > MAP_DEFAULT ? performance.now() + seenShare.budget() : Infinity;
    const [x, z] = farThings ? streamCentre() : [0, 0], far = farThings && !chartingNow() ? FAR_OFF + farMore() : Infinity;
    for (const [id, what] of unseen) {
      const { item, span } = what, it = items.get(id);
      if (it && !slots.isVisible(it.slot)) {
        if (SIZE_X > MAP_DEFAULT) {
          unseen.delete(id);
          hiddenYet.set(it.slot, what);
        }
        continue;
      }
      if (it && farThings && farFrom(it, x, z) > far) {
        unseen.delete(id);
        farThings.set(id, what);
        continue;
      }
      if (performance.now() > until) return;
      unseen.delete(id);
      if (it) drawItem(it, item, span);
    }
    if (firstBuild === 'building') firstBuild = 'done';
  };

  /**
   * `onlyMoved` (a drain's sync, with no life.sync after it): an item whose mesh and place are as they
   * were keeps whatever pose and visibility life gave it.
   */
  const detached = new WeakSet<Prop | Actor>();
  const syncDressing = (next: DressingPlan, onlyMoved = false, only?: { props: readonly Prop[]; actors: readonly Actor[] }): void => {
    // (Fighting 39: what fell with the wall it hung on stays out until its district is dressed anew.)
    if (!onlyMoved) for (const l of only ? [only.props, only.actors] : [next.props, next.actors]) for (const i of l) detached.delete(i);
    // (What is here, and what of the parts is still in use: only a sync of everything asks.)
    const seen = only ? null : new Set<string>(), live = only ? null : new Set<string>();
    const where = getLayout()!;
    const visit = (item: Prop | Actor, category: 'prop' | 'actor'): void => {
      if (onlyMoved && detached.has(item)) return;
      seen?.add(item.id);
      const placed = where.item(item.id);
      const span = placed?.span ?? 0;
      const base = placed?.frame ?? identity();
      const hash = item.hash * 31 + Math.round(span * 1000);
      let it = items.get(item.id);
      if (!it) {
        const mover = category === 'actor';
        const slot = slots.alloc(mover);
        const entry: DrawnItem = { hash: NaN, drawn: false, mover, slot, base, handle: null as unknown as InstanceHandle, out: '', span };
        entry.handle = itemHandle(entry);
        items.set(item.id, (it = entry));
      }
      // (Platform 33: a district dressed anew has a thousand things that are as they were: their keys are not written out again.)
      if (!only || it.hash !== hash) {
        const out = outputKey(item, category, span);
        live?.add(out);
        if (only && it.out !== out) partOutputs.delete(it.out);
        it.out = out;
      }
      const same = it.hash === hash && sameKeys(it.base, base);
      if (it.hash !== hash) {
        it.hash = hash;
        if (it.drawn) drawItem(it, item, span);
        else {
          farThings?.delete(item.id);
          unseen.set(item.id, { item, span });
        }
      }
      it.base = base;
      if (onlyMoved && same) return;
      slots.setMatrix(it.slot, base);
      // An anchored item whose anchor is gone has nowhere to be; free-roaming actors start at the origin
      // and are shown: their behaviour places them.
      show(it.slot, placed !== null || item.at === null);
    };
    for (const p of only?.props ?? next.props) visit(p, 'prop');
    for (const a of only?.actors ?? next.actors) visit(a, 'actor');
    // (Only some of them: the rest stand as they were.)
    if (!seen || !live) return;
    for (const [id, it] of items) {
      if (seen.has(id)) continue;
      removeItem(id, it);
      slots.release(it.slot);
      it.slot = 0;
      items.delete(id);
      unseen.delete(id);
      farThings?.delete(id);
    }
    for (const k of partOutputs.keys()) if (!live.has(k)) partOutputs.delete(k);
  };
  /**
   * (Platform 14c) A dressing that only adds districts' dressings to the one shown and lets others go (a big map
   * dressed as she sails): the items of those come and go, the rest stand as they were, where life put them.
   */
  const changeDressing = (next: DressingPlan, delta: DressingChange, spread = false): void => {
    const added = new Set<string>();
    const props: Prop[] = [], actors: Actor[] = [];
    for (const d of delta.added) {
      for (const p of d.props) {
        added.add(p.id);
        props.push(p);
      }
      for (const a of d.actors) {
        added.add(a.id);
        actors.push(a);
      }
    }
    dressing = next;
    layout?.change(delta.added, delta.dropped);
    for (const d of delta.dropped) {
      for (const item of [...d.props, ...d.actors]) {
        const it = items.get(item.id);
        if (!it || added.has(item.id)) continue;
        removeItem(item.id, it);
        slots.release(it.slot);
        it.slot = 0;
        items.delete(item.id);
        unseen.delete(item.id);
        farThings?.delete(item.id);
        partOutputs.delete(it.out);
      }
    }
    if (!spread) return syncDressing(next, false, { props, actors });
    // (Platform 41) What is there already now, what is new a few at a time (dressMore): a town's district was 45 ms of it in one frame.
    const here = <T extends Prop | Actor>(list: T[]): T[] => list.filter((i) => items.has(i.id)), isNew = (i: Prop | Actor): boolean => !items.has(i.id);
    toDress = { props: props.filter(isNew), actors: actors.filter(isNew) };
    syncDressing(next, false, { props: here(props), actors: here(actors) });
  };
  /** (Platform 41) New things of the dressing shown that have no place in the view yet. */
  let toDress: { props: Prop[]; actors: Actor[] } | null = null;
  const DRESSED_AT_ONCE = 32;
  /** Some of them (or all, `whole`); false: none is left. */
  const dressMore = (whole = false): boolean => {
    if (!toDress || !dressing) return false;
    const of = toDress, props = of.props.splice(0, whole ? Infinity : DRESSED_AT_ONCE), actors = of.actors.splice(0, whole ? Infinity : DRESSED_AT_ONCE - props.length);
    if (of.props.length + of.actors.length === 0) toDress = null;
    syncDressing(dressing, false, { props, actors });
    return toDress !== null;
  };

  // ── the stage: how life moves things ─────────────────────────────────────
  const spawnMesh = (data: MeshData, at: Mat4Like): InstanceHandle => {
    const key = `x:${spawnCounter++}`;
    let slot = slots.alloc(true);
    if (meshInAir(data)) slots.setKind(slot, SLOT_AIR);
    slots.setMatrix(slot, at);
    putMover(key, 0, data, slot);
    return makeHandle(
      () => slot,
      () => at,
      () => {
        if (slot === 0) return;
        removeMover(key);
        slots.release(slot);
        slot = 0;
      },
    );
  };

  const stage: LifeStage = {
    instance(itemId) {
      return items.get(itemId)?.handle ?? null;
    },
    // (Platform 31) What a world unit covers on screen (CSS pixels): src/life/tiny.ts sleeps what is too small to see.
    pixelScale() {
      return lens || eyePose ? null : pixelsPerUnit(shown, height);
    },
    pixelsAt(x, y, z) {
      if (!lens) return pixelsPerUnit(shown, height);
      // (Platform 33: asked for a hundred things a frame. Math.hypot of three makes a list each time.)
      const dx = x - lens.eye[0], dy = y - lens.eye[1], dz = z - lens.eye[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      return lens.focal / Math.max(0.5, d);
    },
    spawn(part: SpawnSpec, at) {
      if (!shape || !registries) throw new Error('stage.spawn: no town yet');
      const k = JSON.stringify(part);
      let out = spawnOutputs.get(k);
      if (!out) {
        const fake = { id: `spawn:${k}`, at: null, rule: 'spawn', hash: 0, variant: part.variant, params: part.params };
        out =
          'prop' in part
            ? registries.parts.prop({ ...fake, type: part.prop, at: { cell: 0, pos: 'c' } } as Prop, { plan: shape })
            : registries.parts.actor({ ...fake, type: part.actor } as Actor, { plan: shape });
        spawnOutputs.set(k, out);
      }
      return spawnMesh(out.mesh, at);
    },
    spawnMesh,
    liftStructure(id) {
      const d = structures.get(id);
      if (!d) return null;
      const entryOf = () => chunkPools.get(d.chunk)!.pool.entries.get(`s:${id}`);
      if (d.slot === 0) {
        d.slot = slots.alloc();
        slots.setKind(d.slot, SLOT_LIFTED);
        const e = entryOf();
        if (e) chunkPools.get(d.chunk)!.pool.setSlot(e, d.slot);
      }
      d.lifts++;
      let held = true;
      const base = identity();
      return makeHandle(
        () => (held && d.alive ? d.slot : 0),
        () => base,
        () => {
          if (!held) return;
          held = false;
          if (!d.alive || --d.lifts > 0) return;
          // Bake it back: its vertices point at the fixed slot again.
          const e = entryOf();
          if (e) chunkPools.get(d.chunk)!.pool.setSlot(e, 0);
          slots.release(d.slot);
          d.slot = 0;
        },
      );
    },
    // (Fighting 25) Seeing into a walled water from the helm.
    seeInto(v) {
      if (!v) return void surfaceUniforms.uIntoBy.value.setZ(0);
      if (v.ring) surfaceUniforms.uIntoRing.value.set(v.ring.x, v.ring.z, v.ring.in, v.ring.out);
      else surfaceUniforms.uIntoRing.value.setW(0);
      if (v.ring) surfaceUniforms.uIntoHer.value.set(v.ring.herX, v.ring.herZ, v.ring.ahead, 0);
      surfaceUniforms.uInto.value.set(v.x0, v.z0, v.x1, v.z1);
      surfaceUniforms.uIntoBy.value.set(v.around, v.stub, v.much, v.moving);
    },
    // (Fighting 25) A chunk's layer lifted as a structure is: one holder at a time.
    liftLayer(layer, cx, cz) {
      const k = chunkKey({ cx, cz }), id = `l:${layer}:${k}`;
      const pool = chunkPools.get(k)?.pool, e = pool?.entries.get(id);
      if (!pool || !e || e.slot !== 0) return null;
      let slot = slots.alloc();
      slots.setKind(slot, SLOT_LIFTED);
      pool.setSlot(e, slot);
      const base = identity();
      return makeHandle(
        () => slot,
        () => base,
        () => {
          if (slot === 0) return;
          const now = pool.entries.get(id);
          if (now && now.slot === slot) pool.setSlot(now, 0);
          slots.release(slot);
          slot = 0;
        },
      );
    },
    // (Fighting 39) What hung on a wall that has gone, handed over to fall.
    detach(item) {
      detached.add(item);
      const it = items.get(item.id);
      if (!it) return null;
      const mesh = it.drawn && slots.isVisible(it.slot) ? itemMesh(item, it.mover ? 'actor' : 'prop', it.span) : undefined;
      const at = slots.matrixOf(it.slot);
      removeItem(item.id, it);
      slots.release(it.slot);
      it.slot = 0;
      items.delete(item.id);
      unseen.delete(item.id);
      farThings?.delete(item.id);
      return mesh ? { mesh, at } : null;
    },
    detached: (item) => detached.has(item),
    socket(id) {
      return getLayout()?.socket(id) ?? null;
    },
  };

  // ── the ghost preview ────────────────────────────────────────────────────
  /**
   * (Sea 31) What life hangs at a ghost piece's sockets, built as the dressing would (src/rules/life/L03.*): a
   * Windmill's cap and its sails at its 'mill-hub', the sails sized by its storeys. Only what a part is registered for.
   */
  const ghostDress = (s: Structure, plan: ShapePlan, anchors: Record<string, Mat4Like>, reg: Registries): [MeshData, Mat4Like][] => {
    const out: [MeshData, Mat4Like][] = [];
    for (const so of plan.sockets) {
      if (so.structure !== s.id || so.type !== 'mill-hub') continue;
      const at = anchors[so.id];
      if (!at) continue;
      const size = Math.min(WINDMILL.sailMax, WINDMILL.sail + (s.cells.length - 1) * WINDMILL.sailPerCell);
      for (const [type, params] of [['mill-cap', undefined], ['windmill-sails', { size: Math.round(size * 100) / 100 }]] as const) {
        if (!reg.parts.has('actor', type)) continue;
        const actor = { id: `ghost:${so.id}:${type}`, type, at: { socket: so.id }, home: s.id, rule: 'ghost', hash: 0, ...(params ? { params } : {}) } as unknown as Actor;
        out.push([reg.parts.actor(actor, { plan }).mesh, at]);
      }
    }
    return out;
  };
  const clearGhost = (): void => {
    for (const k of ghostKeys) dynamic.pool.remove(k);
    for (const s of ghostSlots) slots.release(s);
    ghostKeys = [];
    ghostSlots = [];
  };
  const ghostSlot = (kind: number, over = false): number => {
    const s = slots.alloc(true);
    slots.setParams(s, -1, 0, kind, over ? 1 : 0); // a negative glow sends it to the overlay pass; c says how to draw it, d that nothing hides it
    ghostSlots.push(s);
    return s;
  };
  const cellBox = (b: MeshBuilder, c: number, grow: number): void => {
    const x = keyX(c), y = keyY(c) * CELL_H, z = keyZ(c);
    b.box([x - grow, y - grow, z - grow], [x + 1 + grow, y + CELL_H + grow, z + 1 + grow]);
  };

  // ── per-frame uniforms ───────────────────────────────────────────────────
  const refreshColors = (): void => {
    const u = surfaceUniforms;
    setLinear(u.uInk.value, PALETTE.ink);
    setLinear(u.uSand.value, PALETTE.sand);
    setLinear(u.uDirt.value, PALETTE.dirt);
    setLinear(u.uSea.value, PALETTE.sea);
    setLinear(u.uSeaDeep.value, PALETTE.seaDeep);
    setLinear(u.uShallow.value, PALETTE.shallow);
    setLinear(u.uFoam.value, PALETTE.foam);
    setLinear(u.uWhite.value, PALETTE.white);
    setLinear(u.uTimber.value, PALETTE.trunk);
    setLinear(u.uLamp.value, GRADE.lamp);
    setLinear(u.uFlowerA.value, PALETTE.white);
    setLinear(u.uFlowerB.value, PALETTE.yellow);
    setLinear(u.uFlowerC.value, PALETTE.pink);
    setSrgb(u.uStar.value, GRADE.star);
    setSrgb(u.uMagic.value, PALETTE.magic);
    setSrgb(u.uRed.value, PALETTE.red);
    setSrgb(paperUniforms.uPaper.value, PALETTE.paper);
    setLinear(u.uLeafRef.value, PALETTE.leaf);
    setLinear(u.uGrassRef.value, PALETTE.grass);
    setLinear(u.uSpringGreen.value, SEASON_LOOK.springGreen);
    setLinear(u.uAutumnGrass.value, SEASON_LOOK.autumnGrass);
    setLinear(u.uLeafA.value, SEASON_LOOK.leafYellow);
    setLinear(u.uLeafB.value, SEASON_LOOK.leafOrange);
    setLinear(u.uLeafC.value, SEASON_LOOK.leafRusset);
    setLinear(u.uLeafD.value, SEASON_LOOK.leafBrown);
    setLinear(u.uFrost.value, SEASON_LOOK.frost);
    setLinear(u.uSnowCol.value, SEASON_LOOK.snow);
    setLinear(u.uSnowShade.value, SEASON_LOOK.snowShade);
    setLinear(u.uWetTint.value, SEASON_LOOK.wet);
    setLinear(u.uIce.value, SEASON_LOOK.ice);
    setLinear(u.uTwig.value, SEASON_LOOK.twig);
    setLinear(u.uBlossomA.value, PALETTE.white);
    setLinear(u.uBlossomB.value, PALETTE.pink);
    u.uSpringMix.value = SEASON_LOOK.springMix;
    u.uAutumnGrassMix.value = SEASON_LOOK.autumnGrassMix;
    u.uSnowEdge.value = SEASON_LOOK.snowEdge;
    setSrgb(compositeUniforms.uLampWarm.value, GRADE.lampWarm);
    setSrgb(compositeUniforms.uStar.value, GRADE.star);
  };
  let colorsAt = -1;

  const updateWind = (signals: Signals): void => {
    const size = SIZE_X + WIND_MARGIN * 2, step = size / WIND_TEXELS;
    // (Platform 33) A thousand places a frame: their strengths as numbers, not a wind made for each.
    const put = (k: number, dirX: number, dirZ: number, strength: number): void => {
      windData[k] = Math.round(Math.min(1, Math.max(0, (dirX * strength) / 2.5 + 0.5)) * 255);
      windData[k + 1] = Math.round(Math.min(1, Math.max(0, (dirZ * strength) / 2.5 + 0.5)) * 255);
      windData[k + 3] = 255;
    };
    const way = signals.winds?.(WIND_TEXELS, step / 2 - WIND_MARGIN, step, windAt);
    if (way) for (let i = 0; i < windAt.length; i++) put(i * 4, way.dirX, way.dirZ, windAt[i]!);
    else
      for (let j = 0; j < WIND_TEXELS; j++)
        for (let i = 0; i < WIND_TEXELS; i++) {
          const w = signals.wind((i + 0.5) * step - WIND_MARGIN, (j + 0.5) * step - WIND_MARGIN);
          put((j * WIND_TEXELS + i) * 4, w.dirX, w.dirZ, w.strength);
        }
    windTex.needsUpdate = true;
  };

  applyCamera();
  resizeTargets();
  renderer.setSize(width, height, false);

  // The first frame's shaders are handed to the driver now, and linked by it while the town is worked out;
  // each used to be asked for in the first frame, one after the other, and waited for there. (A program is
  // keyed by its shader and defines alone, so any mesh and any target will do. The page's own waits for the
  // script that made the view to say how sharp to draw: that is in its defines.)
  //
  // Packed (Direct3D): the driver takes seconds over them, in the background, and nothing is drawn until
  // they are done, so the page stays alive meanwhile instead of freezing in its first frame (`starting`).
  let starting: Set<THREE.Material> | null = packed ? new Set() : null;
  /** Whether shaders are worth building before they are needed: not where each one stops the page (api.ts). */
  const buildsAhead = !packed || renderer.extensions.has('KHR_parallel_shader_compile');
  let startFence: WebGLSync | null = null;
  const compile = (...materials: THREE.Material[]): void => {
    const all = stillScene();
    for (const m of materials) all.add(screenMesh(m));
    renderer.compile(all, camera);
    if (starting) for (const m of materials) starting.add(m);
  };
  // (Platform 44) An Empire's page and overlay have the mist in them from its first frame: asked for with it in. (Without it each was
  // built for nothing, and again as the mist was laid, which the first frame then stood waiting for.)
  const misted = (m: THREE.RawShaderMaterial, defines: Defines): THREE.RawShaderMaterial => {
    const c = m.clone();
    c.uniforms = m.uniforms;
    c.defines = defines;
    return c;
  };
  compile(surfaceMaterial, moverMaterial, blocksMist ? misted(overlayMaterial, { ...overlayMaterial.defines, LIGHT_MIST: 1 } as Defines) : overlayMaterial, shadeMaterial, heightMaterial, paperMaterial, ...(unpackMaterial ? [unpackMaterial] : []));
  queueMicrotask(() => compile(blocksMist && !mistTex ? misted(compositeMaterial, pageDress({ halfInk, superSample }, true)) : compositeMaterial, ...(halfInk ? [inkMaterial] : [])));
  /**
   * (Platform 44) Whether a program is built, asked without waiting for it, and three has asked it what it asks of one it is to draw
   * with for the first time (its log, its uniforms). Each of those waits for all the card was given before: one program a frame, as soon
   * as it is built, and not all of them in the first frame that draws with them.
   */
  const metPrograms = new WeakSet<object>();
  let metOne = false;
  const met = (program: NonNullable<Compiled['currentProgram']>): boolean => {
    if (!program.isReady()) return false;
    if (!packed || !buildsAhead || metPrograms.has(program)) return true;
    if (metOne) return false;
    metOne = true;
    program.getUniforms();
    const gl = renderer.getContext(), p = program.program;
    if (p && !renderer.debug.checkShaderErrors && !gl.getProgramParameter(p, gl.LINK_STATUS)) console.error('a shader program was not built:', gl.getProgramInfoLog(p));
    metPrograms.add(program);
    return true;
  };
  const metIn = (drawn: THREE.Object3D): boolean => {
    const all: THREE.Material[] = [];
    drawn.traverse((o) => void all.push(...[(o as THREE.Mesh).material ?? []].flat()));
    return all.every((m) => {
      const program = (renderer as unknown as { properties: Properties }).properties.get(m).currentProgram;
      return !program || met(program);
    });
  };
  /** The same for these, one after another, while no frame of the town's is drawn (its opening film is over it). */
  const meet = async (materials: readonly THREE.Material[]): Promise<void> => {
    for (const m of materials)
      for (let late = packed && buildsAhead; late; ) {
        const program = (renderer as unknown as { properties: Properties }).properties.get(m).currentProgram;
        metOne = false;
        late = !!program && !met(program);
        await new Promise((next) => setTimeout(next, late ? 50 : 16));
      }
  };
  /** Packed only: whether the first frame's shaders are built, asked without waiting for them. */
  const shadersReady = (): boolean => {
    if (!starting) return true;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const known = (renderer as unknown as { properties: Properties }).properties;
    for (const m of starting) {
      const program = known.get(m).currentProgram;
      if (program && !met(program)) return false;
    }
    if (!renderer.extensions.has('KHR_parallel_shader_compile')) {
      // Firefox cannot say whether a program is built. A fence after the last of them is passed when they are.
      if (!startFence) {
        startFence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
      }
      if (startFence && gl.clientWaitSync(startFence, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
      if (startFence) gl.deleteSync(startFence);
      startFence = null;
    }
    starting = null;
    // The fly mode's are as slow: built now, in the background, not at the first tap. (Only where they can
    // be built in the background: in Firefox the town would wait behind them.)
    if (buildsAhead) queueMicrotask(() => void view.prepareEye?.());
    return true;
  };

  /**
   * (Platform 28) The opening's storm in the sea's materials (shaders/storm.ts): compiled in while it is told, out
   * while it is not. Always in, it cost the card about half as much again for the sea's shading every frame of play
   * (sailing at 1440 × 900: 12 ms a frame became 18), though nothing was drawn by it. The materials are made with it
   * (the programs of before, compiled at the start); with no storm told, each one's twin without it is built in the
   * background (`calm`), and only once all are built do the materials change to them, so no frame waits on a compile
   * and none looks different (nothing told, nothing drawn). Both twins are kept (`keep`), so a change either way later
   * finds its program built. Where programs cannot be built in the background the storm's code stays in, as before.
   */
  let stormCode = seaDepthOn && opts.storm !== false, stormTold = false;
  const stormKept = new Map<THREE.RawShaderMaterial, { calm: THREE.RawShaderMaterial; stormy: THREE.RawShaderMaterial }>();
  const stormMaterials = (): THREE.RawShaderMaterial[] => [surfaceMaterial, bareMaterial, moverMaterial, ...(persp ? [persp.surface, persp.bare, persp.movers] : [])];
  const keepStorm = (m: THREE.RawShaderMaterial): { calm: THREE.RawShaderMaterial; stormy: THREE.RawShaderMaterial } => {
    let k = stormKept.get(m);
    if (!k) {
      const twin = (on: boolean): THREE.RawShaderMaterial => {
        const c = m.clone();
        c.uniforms = m.uniforms;
        c.defines = withStorm(m.defines as Defines, on);
        return c;
      };
      k = { calm: twin(false), stormy: twin(true) };
      stormKept.set(m, k);
      // Built where they wait for nothing (a program is keyed by its shaders and defines alone: the very ones the
      // materials will find); kept from then on, never drawn.
      // (Platform 44) Not the bare trees' with the storm on Direct3D: seconds of its compiler, for what no storm so far is told over.
      const idle = packed && (m === bareMaterial || m === persp?.bare);
      void renderer.compileAsync(stillScene().add(screenMesh(k.calm), ...(idle ? [] : [screenMesh(k.stormy)])), camera).catch(() => undefined);
    }
    return k;
  };
  const built = (m: THREE.Material): boolean => {
    const program = (renderer as unknown as { properties: Properties }).properties.get(m).currentProgram;
    return !!program && met(program);
  };
  /** (Platform 44) Whether each is built as it is now (its defines may have changed since it was last asked for); those not asked for are, and nothing waits. */
  const askedAs = new WeakMap<THREE.Material, number>();
  const inHand = (materials: readonly THREE.RawShaderMaterial[]): boolean => {
    const late = materials.filter((m) => askedAs.get(m) !== m.version);
    if (late.length > 0) {
      renderer.compile(stillScene().add(...late.map(screenMesh)), camera);
      for (const m of late) askedAs.set(m, m.version);
    }
    return materials.every(built);
  };
  /** The page's shader for another sharpness, from above and at an eye: kept, so the page finds it when it changes to it. */
  const pageTwins = new Map<string, THREE.RawShaderMaterial[]>();
  const pageBuilt = (q: Quality): boolean => {
    const d = pageDress(q), k = JSON.stringify(d);
    if (!pageTwins.has(k)) pageTwins.set(k, [misted(compositeMaterial, d), ...(persp ? [misted(persp.composite, atEye(d, revz))] : []), ...(q.halfInk ? [inkMaterial, ...(persp?.ink ? [persp.ink] : [])] : [])]);
    return inHand(pageTwins.get(k)!);
  };
  /** What a frame draws the town and its page with, from above or at an eye. */
  const frameNeeds = (): THREE.RawShaderMaterial[] => {
    const mist = mistTex && mistBlocks;
    if (!lens) return [surfaceMaterial, ...(bareOn ? [bareMaterial] : []), moverMaterial, overlayMaterial, paperMaterial, compositeMaterial, ...(halfInk ? [inkMaterial] : []), ...(mist ? mistBlocks!.above : [])];
    const e = perspMaterials();
    return [e.surface, ...(bareOn ? [e.bare] : []), e.movers, e.overlay, e.sky, e.composite, ...(halfInk && e.ink ? [e.ink] : []), ...(mist ? mistBlocks!.eyed : [])];
  };
  function stormCodeStep(told: boolean): void {
    stormTold ||= told;
    if (!seaDepthOn || told === stormCode || starting) return;
    // (Platform 44) Packed: an opening's storm is still to be told, and its programs come first. (None after all: a minute and a half on.)
    if (packed && opts.stormAt && !stormTold && performance.now() < STORM_BY) return;
    if (!told && !buildsAhead) return;
    const mats = stormMaterials();
    const twins = mats.map(keepStorm);
    if (!told && !twins.every((k) => built(k.calm))) return;
    stormCode = told;
    for (const m of mats) {
      m.defines = withStorm(m.defines as Defines, told);
      m.needsUpdate = true;
    }
  }

  /** (Platform 33) What is drawn once behind the loader (./first-draws.ts), and until when the loader waits for it. */
  let firsts: FirstDraws | null = null;
  let firstsTill = 0, firstsAt = 0, restDone = false;
  const blastShare = new FrameShare(2, 1.5);
  let blastReady = false;
  /** Asked for, and not begun: the page's shaders are not what they will be until the mist is laid. */
  let firstsAsked: { hover: boolean } | null = null;
  /**
   * (Platform 38) The card has done all it was given up to the first time this was asked. A shader it has never seen holds up every picture
   * after it (100 to 400 ms on a first visit), so what waits for the first pictures waits for that too. (Asked without waiting: the
   * answer is the browser's own, some frames old at worst.)
   */
  const cardDone = (() => {
    let fence: WebGLSync | null = null, at = 0;
    return (): boolean => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!fence) {
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        at = performance.now();
        return !fence;
      }
      if (performance.now() - at < CARD_MS && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) return false;
      gl.deleteSync(fence);
      fence = null;
      return true;
    };
  })();
  /** A triangle of nothing laid out as the pools' geometry is, to be drawn with any of the town's materials. */
  let speck: PoolMesh | null = null;
  const firstList = (hover: boolean): FirstDraw[] => {
    if (!speck) {
      speck = new PoolMesh(surfaceMaterial, overlayMaterial, false, typeof poolGl.copyBufferSubData === 'function' ? poolGl : null, false, false, wholes);
      speck.pool.put('speck', 0, new MeshBuilder({ ink: 'ghost' }).box([0, 0, 0], [0.01, 0.01, 0.01]).build(), 0);
      speck.sync();
    }
    const small = townTarget(4, 4, townDepth).draw, eyed = townTarget(4, 4, eyeDepth).draw;
    const town = (m: THREE.Material): THREE.Scene => stillScene().add(speck!.addView(m));
    const out: FirstDraw[] = [];
    const add = (name: string, drawn: THREE.Scene, target: THREE.WebGLRenderTarget | null, atEyeToo = false): void => void out.push({ name, scene: drawn, camera: atEyeToo ? perspCamera : camera, target, ...(atEyeToo && revz ? { reversed: true } : {}) });
    const page = (name: string, m: THREE.Material): void => add(name, stillScene().add(screenMesh(m)), null);
    const eyes = perspMaterials();
    // The builder's own that a first frame may not hold (nothing of the kind in sight), and its twins without the storm.
    if (stormCode) for (const m of stormMaterials()) if (m !== bareMaterial && m !== eyes.bare) add('calm', town(keepStorm(m).calm), m === eyes.surface || m === eyes.movers ? eyed : small, m === eyes.surface || m === eyes.movers);
    add('caps', town(capMaterial), small);
    add('beams', town(overlayMaterial), null);
    // The eye's: the helm and the survey.
    add('eye sky', stillScene().add(screenMesh(eyes.sky)), eyed, true);
    add('eye town', town(eyes.surface), eyed, true);
    add('eye movers', town(eyes.movers), eyed, true);
    add('eye caps', town(eyes.cap), eyed, true);
    if (mistTex && mistBlocks) for (const d of mistBlocks.passes(true)) out.push({ name: 'eye mist', camera: postCamera, ...d });
    page('eye page', eyes.composite);
    add('eye beams', town(eyes.overlay), null, true);
    if (bareOn) add('eye bare', town(eyes.bare), eyed, true);
    // The page as every other sharpness has it that is another shader, with its half-size ink where it has that (three
    // keeps a material's programs by its defines, so these are the very ones a step finds): a big screen starts two steps
    // from the next one, and stood still for a third of a second there. A phone has those a step up and down.
    const pages = new Set([`${halfInk}:${superSample > 1}`]);
    for (const q of sparing() ? [levels[level - 1], levels[level + 1]] : levels) {
      if (!q || q.rough || pages.has(`${q.halfInk}:${q.superSample > 1}`)) continue;
      pages.add(`${q.halfInk}:${q.superSample > 1}`);
      const d = pageDress(q);
      page('next page', post(d));
      page('next eye page', post(atEye(d, revz)));
      if (!q.halfInk) continue;
      const half = halfPage();
      add('next ink', stillScene().add(screenMesh(inkMaterial)), half);
      if (eyes.ink) add('next eye ink', stillScene().add(screenMesh(eyes.ink)), half);
    }
    // Rain and snow, from above and at the eye (one shader for both).
    for (const m of precip.materials(atEye({}, revz))) add('rain', stillScene().add(new THREE.Mesh(precip.few, m)), null, m !== precip.materials()[0]);
    if (sheetRain) for (const [i, m] of sheetRain.materials(atEye({}, revz)).entries()) add('sheets', stillScene().add(new THREE.Mesh(precip.few, m)), null, i === 1);
    // The piece in hand, for a pointer that hovers.
    if (hover) {
      const g = new THREE.WebGLRenderTarget(4, 4, { count: 2, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: false, depthBuffer: true, stencilBuffer: false, colorSpace: THREE.NoColorSpace });
      g.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
      add('piece', town(ghostMaterial), g);
      page('piece page', ghostComposite);
    }
    // (Platform 36) The loader waits for what the first moments may show and no more: the town's own, and the eye's where the
    // opening's film is to come. It waited for all twenty, one to three seconds of a town that was there to be played.
    // (Platform 38: and the two largest of the eye's in any case. Known to the driver they are two frames of the loader; new to it they held
    // up the pictures of the town's first second and a half for 250 and 180 ms.)
    const now = new Set(['caps', 'beams', 'piece', 'piece page', 'eye town', 'eye movers', ...(stormCode ? ['eye sky', 'eye caps', 'eye mist', 'eye page', 'eye beams'] : [])]);
    for (const d of out) if (!now.has(d.name)) d.later = true;
    return out.sort((a, b) => Number(a.later ?? false) - Number(b.later ?? false));
  };

  let drawCalls = 0;
  let triangles = 0;

  const view: TownView = {
    canvas,
    stage,

    setTown(nextShape, nextDressing, opts) {
      // A frame that already rebuilt (mending in life.update, then the flush) spends no second budget.
      const first = !busy;
      busy = true;
      dressMore(true);
      const t0 = beginRebuild();
      groundMotion.changed(shape, nextShape, lastSeconds ?? 0);
      shape = nextShape;
      if (seaDepthOn) seaDepthOf(nextShape.terrain.shelf);
      syncShape(nextShape, opts?.spread, first);
      if (nextDressing) dressing = nextDressing;
      rebuildLayout();
      if (nextDressing) syncDressing(nextDressing);
      endRebuild(t0);
    },
    dressMore,
    setDressing(nextDressing, spread) {
      if (!shape) throw new Error('setDressing before setTown');
      busy = true;
      dressMore(true);
      if (firstBuild === 'waiting') firstBuild = SIZE_X > MAP_DEFAULT && !shownYet ? 'building' : 'done';
      const t0 = beginRebuild();
      const change = SIZE_X > MAP_DEFAULT && dressing ? dressingChange(dressing, nextDressing) : null;
      if (change) changeDressing(nextDressing, change, spread);
      else {
        dressing = nextDressing;
        rebuildLayout();
        syncDressing(nextDressing);
      }
      endRebuild(t0);
    },
    drawSeen() {
      if (unseen.size === 0) return;
      const t0 = performance.now();
      drawSeen();
      rebuildMs += performance.now() - t0;
      lastSpent = { ...spent };
    },
    setPieces(maker) {
      pieces = maker;
    },
    rockAt: (x, z) => (shape ? rockLevel(shape.terrain, shape.world, x, z) : 0),
    setGhost(ghost: Ghost | null) {
      clearGhost();
      if (!ghost) return;
      const reg = registriesFor(ghost.plan);
      let n = 0;
      const add = (mesh: MeshData, slot: number): void => {
        if (mesh.position.length === 0) return;
        const k = `g:${n++}`;
        dynamic.pool.put(k, 0, mesh, slot);
        ghostKeys.push(k);
      };
      if (ghost.show.length > 0) {
        // (World 19) On steep rock, the ledge it would stand on.
        const ledge = new MeshBuilder({ ink: 'ghost' });
        if (shape && cragMap()) {
          const { terrain: t, world } = shape;
          for (const id of ghost.show) for (const c of ghost.plan.structures.get(id)?.cells ?? []) if (t.height[columnIndex(keyX(c), keyZ(c))] === keyY(c)) ledgeFor(ledge, t, world, keyX(c), keyZ(c));
        }
        const slot = ghostSlot(0, ledge.vertexCount > 0);
        add(ledge.build(), slot);
        for (const id of ghost.show) {
          const s = ghost.plan.structures.get(id);
          if (!s) continue;
          const built = reg.generators.build(s, ghost.plan, reg.parts);
          add(built.mesh, slot);
          // (Sea 31) Empire: the moving parts at its sockets (a Windmill's cap and sails), as life would hang them.
          if (ghost.dress) for (const [mesh, at] of ghostDress(s, ghost.plan, built.anchors ?? {}, reg)) add(transformMesh(mesh, at), slot);
        }
      }
      if (shape && ghost.plan.terrain !== shape.terrain) {
        // Shaping the land: the ground as it would be. Reshaped columns are drawn from the ghost's island;
        // a column dug down to the water shows the water that would fill it.
        const a = shape.terrain.height, h = ghost.plan.terrain.height;
        const cols: number[] = [];
        const wet = new MeshBuilder({ ink: 'ghost' }).setColor(PALETTE.sea);
        for (let i = 0; i < a.length; i++) {
          if (a[i] === h[i]) continue;
          cols.push(i);
          if (h[i] === 0) {
            const x = i % SIZE_X, z = (i / SIZE_X) | 0;
            wet.box([x + 0.04, SEA_Y - 0.06, z + 0.04], [x + 0.96, SEA_Y, z + 0.96]);
          }
        }
        if (cols.length > 0 && cols.length <= 64) {
          const slot = ghostSlot(0);
          add(buildTerrainColumns(cols, ghost.plan, 'ghost').build(), slot);
          add(wet.build(), slot);
        }
      }
      if (ghost.shimmer && ghost.shimmer.length > 0) {
        const b = new MeshBuilder({ ink: 'ghost' });
        for (const c of ghost.shimmer) cellBox(b, c, 0.03);
        add(b.build(), ghostSlot(1));
      }
      if (ghost.refuse !== undefined) {
        // A red frame: twelve bars along the cell's edges.
        const b = new MeshBuilder({ ink: 'ghost' });
        const c = ghost.refuse;
        const x = keyX(c), y = keyY(c) * CELL_H, z = keyZ(c), t = 0.035;
        if (ghost.refuseSoft) b.box([x + 0.04, y, z + 0.04], [x + 0.96, y + 0.03, z + 0.96]);
        else {
          for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) b.box([x + dx - t, y, z + dz - t], [x + dx + t, y + CELL_H, z + dz + t]);
          for (const dy of [0, CELL_H]) {
            for (const d of [0, 1]) {
              b.box([x, y + dy - t, z + d - t], [x + 1, y + dy + t, z + d + t]);
              b.box([x + d - t, y + dy - t, z], [x + d + t, y + dy + t, z + 1]);
            }
          }
        }
        add(b.build(), ghostSlot(ghost.refuseSoft ? 3 : 2));
      }
    },

    getCamera: () => ({ ...goal, target: [...goal.target] as [number, number, number] }),
    setCamera(p) {
      goal = clampPose(
        {
          yaw: p.yaw ?? goal.yaw,
          pitch: p.pitch ?? goal.pitch,
          zoom: p.zoom ?? goal.zoom,
          target: p.target ? [p.target[0], p.target[1], p.target[2]] : goal.target,
        },
        aspect(),
        seaBox(),
      );
      // Setting a pose is a cut, not a glide: screenshots and "reset view" land at once (the map with them).
      shown = goal;
      if (worldMapOn()) mapSw = snapMap(mapSw, goal.zoom, aspect());
      applyCamera();
    },
    orbit(dYaw, dPitch) {
      // (On the flat map turning and tilting do nothing.)
      if (worldMapOn() && (mapSw.on || mapSw.k > 0)) return;
      goal = clampPose({ ...goal, yaw: goal.yaw + dYaw, pitch: goal.pitch + dPitch }, aspect(), seaBox());
    },
    pan(dx, dy) {
      goal = panPose(goal, dx, dy, width, height, seaBox());
    },
    zoomBy(factor, x, y) {
      goal = zoomPose(goal, factor, width, height, x, y, seaBox());
    },
    nav: {
      shown: () => ({ ...shown, target: [...shown.target] as [number, number, number] }),
      drawn: (p) => drawn(p),
      aim(p) {
        goal = clampPose({ ...p, target: [p.target[0], p.target[1], p.target[2]] }, aspect(), seaBox());
      },
      put(p) {
        goal = shown = clampPose({ ...p, target: [p.target[0], p.target[1], p.target[2]] }, aspect(), seaBox());
        applyCamera();
      },
      map: () => ({ on: mapSw.on, k: mapSw.k, moving: mapMoving(mapSw) }),
      hold(x: number | null, y?: number) {
        if (x === null || y === undefined) {
          mapHold = null;
          return;
        }
        const f = frameOf(drawn(goal), width, height);
        const p = groundAt(f, x, y, width, height, f.target[1]);
        mapHold = p ? { x, y, p, at: lastSeconds ?? 0, live: mapHold?.live === true && mapMoving(mapSw) } : null;
      },
      move(dx, dy, dz) {
        const by = (p: CameraPose): CameraPose => clampPose({ ...p, target: [p.target[0] + dx, p.target[1] + dy, p.target[2] + dz] }, aspect(), seaBox());
        goal = by(goal);
        shown = by(shown);
        applyCamera();
      },
      size: () => ({ width, height }),
    },
    screenToRay(x, y): Ray {
      return rayAt(frame, x, y, width, height);
    },
    worldToScreen(p: Vec3) {
      return project(frame, p, width, height);
    },

    resize(w, h) {
      width = Math.max(1, w);
      height = Math.max(1, h);
      renderer.setSize(width, height, false);
      resizeTargets();
      goal = clampPose(goal, aspect(), seaBox());
      shown = clampPose(shown, aspect(), seaBox());
      applyCamera();
      applyEyeCamera();
    },
    setEyeCamera(pose) {
      eyePose = pose ? { eye: [pose.eye[0], pose.eye[1], pose.eye[2]], yaw: pose.yaw, pitch: pose.pitch, fov: pose.fov, ...(pose.roll ? { roll: pose.roll } : {}), ...(pose.stream ? { stream: [pose.stream[0], pose.stream[1], pose.stream[2]] as const } : {}), ...(pose.map ? { map: pose.map } : {}) } : null;
      applyEyeCamera();
    },
    prepareEye() {
      if (eyeReady || lens) return eyeReady ?? Promise.resolve();
      // Dressed for a moment in the fly-mode twins, every scene is compiled as it will be drawn (the
      // town into a two-target buffer like the eye's own; the rest to the screen), then dressed back.
      eyeTarget();
      wearing = 'fly';
      dress();
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(eyeTarget().draw);
      const compiling = [renderer.compileAsync(scene, perspCamera)];
      // (Platform 24) And the twins no mesh wears until something shows them (three compiles what is shown): the
      // ships' caps (first drawn as she lands from fly mode, 58 ms cold) and the bare trees.
      const twins = perspMaterials();
      compiling.push(renderer.compileAsync(stillScene().add(screenMesh(twins.cap), ...(buildsAhead && !packed ? [screenMesh(twins.bare)] : [])), perspCamera));
      renderer.setRenderTarget(null);
      compiling.push(renderer.compileAsync(postScene, postCamera), renderer.compileAsync(overlayScene, perspCamera));
      if (halfInk) {
        renderer.setRenderTarget(inkTarget());
        compiling.push(renderer.compileAsync(inkScene, postCamera));
      }
      if (mistBlocks) compiling.push(mistBlocks.compile(true).then(() => scene));
      const eyes = [twins.surface, twins.movers, twins.cap, twins.overlay, twins.sky, twins.composite, ...(halfInk && twins.ink ? [twins.ink] : []), ...(mistBlocks?.eyed ?? [])];
      eyeReady = Promise.allSettled(compiling).then(() => meet(eyes)).then(() => void (eyeMet = true));
      renderer.setRenderTarget(was);
      wearing = 'orbit';
      dress();
      if (oneTarget) return eyeReady;
      // The target's storage is made by drawing into it once (a clear).
      renderer.setRenderTarget(eyeTarget().draw);
      renderer.clear(true, true, false);
      if (packed) {
        renderer.setRenderTarget(eyeTarget().out);
        renderer.clear(true, false, false);
      }
      renderer.setRenderTarget(was);
      return eyeReady;
    },
    drawAhead(o) {
      // (Where a shader cannot be linked in the background, and where the packed target has its own order of things
      // (Windows: `starting`), as before.)
      if (!firsts && !packed && buildsAhead) firstsAsked = o;
    },
    prepareGhost() {
      if (ghostPrepared) return;
      ghostPrepared = true;
      // The ghost's view holds nothing until a piece is held, and three skips an empty one, so the
      // surface material is compiled through a mesh of its own. No target is needed: the program is
      // keyed by its shader and defines alone, so the ghost's buffer stays unmade until first used.
      const probe = new THREE.Mesh(new THREE.BufferGeometry(), ghostMaterial);
      probe.frustumCulled = false;
      void renderer.compileAsync(stillScene().add(probe), camera).then(() => probe.geometry.dispose(), () => probe.geometry.dispose());
      void renderer.compileAsync(ghostPostScene, postCamera).catch(() => undefined);
      // And what is first drawn in the middle of play, in one frame: rain and snow, a ship at the edge of the
      // map, the leaves coming down.
      void renderer.compileAsync(precip.scene, camera).catch(() => undefined);
      void renderer.compileAsync(stillScene().add(screenMesh(capMaterial), ...(buildsAhead ? [screenMesh(bareMaterial)] : []), ...(buildsAhead && packed && persp ? [screenMesh(persp.bare)] : [])), camera).catch(() => undefined);
      // (Platform 24) And the map's marks (made now, not at the first M), compiled as they are drawn, to the screen.
      if (worldMapOn()) {
        const marks = (mapMarks ??= createMapMarks());
        const was = renderer.getRenderTarget();
        renderer.setRenderTarget(null);
        void renderer.compileAsync(marks.scene, marks.camera).catch(() => undefined);
        renderer.setRenderTarget(was);
      }
      // (Platform 19b) And the land tools' first dab on a big world: the chunk under the view drawn whole once, let go.
      if (streaming && shape) {
        const [fx, fz] = focusPoint();
        warmTerrainChunk(chunkOf(Math.max(0, Math.min(SIZE_X - 1, Math.floor(fx))), Math.max(0, Math.min(SIZE_Z - 1, Math.floor(fz)))), shape);
      }
    },
    gpu() {
      return gpuName;
    },
    tiled() {
      return tiledNow();
    },
    streamFocus() {
      // (Platform 24) The dressing follows the stream: zooming the map out took every district near the view out
      // of its reach and dressed the chart's middle, and the way down dressed them all again.
      return streamCentre();
    },
    covers(x, z) {
      const named: [string, PoolMesh | null][] = [...[...chunkPools].map(([k, p]): [string, PoolMesh] => [`chunk ${k}`, p]), ['still', dynamic], ['movers', movers], ['haze', haze]];
      for (const [name, list] of [['fine', finePools], ['page', coarsePools], ['vec', vecPools], ['block', blockPools]] as const) list.forEach((p, i) => named.push([`${name} ${i}`, p]));
      return named.flatMap(([pool, p]) => (p?.mesh.visible ? p.covers(x, z, SEA_Y + 0.3, SEA_Y + 9, slots.data).map((c) => ({ pool, ...c })) : []));
    },
    quality() {
      return { level, levels: levels.map((q) => ({ ...q })) };
    },
    setLamp(at) {
      // The player's boat: her clearing and her mark; the other ships keep theirs (setLamps).
      lamp = at ? { x: at.x, z: at.z, heading: at.heading ?? 0 } : null;
      putLamps();
    },
    setLamps(list) {
      others = list.slice(0, MAX_LAMPS - 1).map((s) => ({ x: s.x, z: s.z, reach: s.reach ?? 8 }));
      putLamps();
    },
    chart(ask, done) {
      if (!worldMapOn()) return false;
      (chartWin ??= createChartWindow()).ask(ask, done);
      return true;
    },
    chartMarks() {
      return [...markList, ...ownMarks()];
    },
    markAt(x, y) {
      if (!mapMarks || !worldMapOn() || flatFade(mapSw.k) < 0.5) return null;
      return mapMarks.at(x, y);
    },
    setMist(mask) {
      const was = mistTex !== null;
      mistMask = mask;
      if (!mask) {
        mistTex?.dispose();
        mistOldTex?.dispose();
        mistTex = mistOldTex = mist = mistEase = null;
        mistDue.clear();
        mistVersion = -1;
        mistUniforms.tMist.value = mistUniforms.tMistOld.value = null;
        mistUniforms.uMistReveal.value.set(0, 0, 0, 0);
      } else if (!mist || !mistTex || !mistOldTex || mist.size !== mask.size) {
        mistTex?.dispose();
        mistOldTex?.dispose();
        mistDue.clear();
        mist = new MistFields(mask.size, mask.bytes, mask.lights);
        mistEase = new Ease(mist);
        mistTex = mistSheet(mist.field, mask.size);
        mistOldTex = mistSheet(mist.field, mask.size);
        mistVersion = mask.version;
        mistUniforms.tMist.value = mistTex;
        mistUniforms.tMistOld.value = mistOldTex;
        mistUniforms.uMistSize.value.set(mask.size, 1 / mask.size);
      } else if (mask.version !== mistVersion) {
        // (Platform 33) Worked out, and sent to the card, only where it changed.
        const ch = mist.change(mask.bytes, mask.lights ?? [], lastSeconds ?? 0);
        mistVersion = mask.version;
        if (ch) {
          sendMist(mistOldTex, ch.old);
          if (ch.light) {
            // The light spreads behind its front, which the shaders blend the two fields at: the new one shows as it is.
            const easing = mistEase?.end();
            if (easing) sendMist(mistTex, easing);
            sendMist(mistTex, ch.field);
          } else mistEase?.from(ch); // Only what is explored (the boat sailing on): the picture eases to it over SEEN_EASE.
        }
      }
      if (mistTex && blocksMist && !mistBlocks) {
        mistBlocks = createMistBlocks(renderer, { vertex: screenVertex, fragment: pageFragment, mottle: noisy(mottleFragment), geometry: screenGeometry, uniforms: compositeUniforms, reversed: revz });
        mistBlocks.resize(Math.max(1, Math.round(width * pixelRatio)), Math.max(1, Math.round(height * pixelRatio)), pixelRatio);
        void mistBlocks.compile(false).catch(() => undefined);
      }
      if (was !== (mistTex !== null)) {
        compositeMaterial.defines = compositeDefines();
        compositeMaterial.needsUpdate = true;
        const od = { ...overlayMaterial.defines };
        if (mistTex) od.LIGHT_MIST = 1;
        else delete od.LIGHT_MIST;
        overlayMaterial.defines = od;
        overlayMaterial.needsUpdate = true;
        ghostComposite.defines = ghostPage(mistTex !== null);
        ghostComposite.needsUpdate = true;
        if (persp) {
          persp.overlay.defines = atEye(od as Defines, revz);
          persp.overlay.needsUpdate = true;
        }
        if (persp) {
          persp.composite.defines = atEye(compositeMaterial.defines as Defines, revz);
          persp.composite.needsUpdate = true;
        }
        // (Platform 44) Packed: the first frame waits for these too, without stopping the page (`starting`).
        if (packed && mistTex && !shownYet) {
          starting ??= new Set();
          compile(compositeMaterial, overlayMaterial);
          for (const m of mistBlocks?.above ?? []) starting.add(m);
        }
      }
    },
    setQuality(next) {
      const to = Math.max(0, Math.min(levels.length - 1, Math.round(next)));
      if (to === level) return;
      level = to;
      if (filmed === null) applyQuality(levels[to]!);
    },
    setFilmPixels(most) {
      const q = levels[level]!, ratio = most === null ? null : Math.min(q.pixelRatio, Math.max(0.25, Math.round(Math.sqrt(most / Math.max(1, width * height)) * 20) / 20));
      if (ratio === filmed) return;
      filmed = ratio;
      applyQuality(ratio === null ? q : { pixelRatio: ratio, superSample: 1, halfInk: q.halfInk });
    },
    makeAhead() {
      if (worldMap?.compiled) worldMap.pass.makeAhead();
    },
    onCardTime(told) {
      const clock = createCardClock(renderer.getContext() as WebGL2RenderingContext);
      if (!clock) return false;
      const draw = view.render;
      view.render = (signals) => {
        clock.take(told);
        // (Not beside the tools' own times: one timer runs at a time.)
        const timed = !gpuTimes && clock.begin();
        draw(signals);
        if (timed) clock.end();
      };
      return true;
    },
    getEyeCamera() {
      return eyePose ? { ...eyePose, eye: [eyePose.eye[0], eyePose.eye[1], eyePose.eye[2]] } : null;
    },

    expectAt(x, z, reach) {
      if (!streaming) return;
      // Its chunks that show, and every coarser tile the cut must have to come down to them (a tile gives way only when
      // all its children can show: ./tiles/quadtree.ts): the coarse ones first.
      const near = chunkList.map((c) => ({ c, d: chunkDistance(c, x, z) })).filter((q) => q.d <= reach).sort((p, q) => p.d - q.d);
      const pages = new Set<number>(), vecs = new Set<number>(), chunks = new Set<number>();
      const up = BLOCK - VEC, down = VEC - PAGE;
      for (const { c } of near) {
        const bx = (c.cx >> BLOCK) << up, bz = (c.cz >> BLOCK) << up, vx = (c.cx >> VEC) << down, vz = (c.cz >> VEC) << down, px = (c.cx >> PAGE) << PAGE, pz = (c.cz >> PAGE) << PAGE;
        for (let j = 0; j < 1 << up; j++) for (let i = 0; i < 1 << up; i++) if (bx + i < vecsX && bz + j < vecsZ) vecs.add(tileKey(VEC, bx + i, bz + j));
        for (let j = 0; j < 1 << down; j++) for (let i = 0; i < 1 << down; i++) if (vx + i < pagesX && vz + j < pagesZ) pages.add(tileKey(PAGE, vx + i, vz + j));
        for (let j = 0; j < 1 << PAGE; j++)
          for (let i = 0; i < 1 << PAGE; i++) {
            const cx = px + i, cz = pz + j;
            if (cx < CHUNKS_X && cz < CHUNKS_Z && (!veilOn || veilShown[cz * CHUNKS_X + cx])) chunks.add(tileKey(0, cx, cz));
          }
      }
      expected = { x, z, keys: [...vecs, ...pages, ...chunks], till: performance.now() + EXPECT_MS };
    },
    aheadAt(x, z, reach = SNAP) {
      if (!ahead || ahead.x !== x || ahead.z !== z) aheadBuilt = false;
      ahead = { x, z, till: performance.now() + AHEAD_MS, reach };
    },
    aheadWhole: () => aheadBuilt,
    expecting: () => (expected ? { x: expected.x, z: expected.z } : null),
    // (A chunk drawn in full has no far tile; a coarser tile only has to be there for the cut to come down through it.)
    expectWhole: () => !expected || expected.keys.every((k) => (tileLevel(k) === 0 ? wholeAt[tileY(k) * CHUNKS_X + tileX(k)] === 1 || (tiles.ready(k) && !tiles.isStale(k)) : tiles.ready(k))),

    drew: () => drew,
    drawRest() {
      if (firstsAsked || !shownYet) return !firstsAsked && !firsts;
      if (!firsts || restDone) return true;
      for (const till = performance.now() + REST_MS; !firsts.done() && performance.now() < till; ) {
        const left = firsts.left;
        firsts.step();
        // (The next is not linked yet.)
        if (firsts.left === left) return false;
      }
      return (restDone = firsts.done() && cardDone());
    },
    buildsAhead() {
      return buildsAhead;
    },
    started() {
      // A big map: the loader waits for the first dressing (a frame or two; never more than FIRST_WAIT_MS).
      const now = performance.now();
      if (firstAsked < 0) firstAsked = now;
      if (firstBuild === 'waiting' && SIZE_X > MAP_DEFAULT && !shownYet && now - firstAsked < FIRST_WAIT_MS) return false;
      // (Platform 14b) ... and the first build no longer than that again: in a busy scene (the guns scenes) what
      // comes into view kept it going, and the loader stood over her play. The rest is drawn a few ms a frame.
      if (firstBuild === 'building' && now - firstAsked >= 2 * FIRST_WAIT_MS) firstBuild = 'done';
      // (Platform 33) ... and for what is drawn once before it is needed: each of these stood the game still later on.
      if ((firsts || firstsAsked) && !firstsTill) firstsTill = now + FIRST_DRAWS_MS;
      const drawn = starting === null && firstBuild !== 'building' && ((!firstsAsked && (!firsts || firsts.done(true))) || now > firstsTill);
      const yes = drawn && (shownYet || !firsts || cardDone());
      // (Once the shell has been told so, the loader is gone: a first dressing after that builds whole, as it is seen.)
      if (yes) shownYet = true;
      return yes;
    },
    render(signals: Signals) {
      if (firstsAsked && mistTex) {
        firsts = createFirstDraws(renderer, metIn);
        firsts.add(firstList(firstsAsked.hover));
        firstsAsked = null;
      }
      // Packed: nothing is drawn, and nothing waited for, until the first frame's shaders are built.
      metOne = drew = false;
      if (!shadersReady()) return;
      // (Platform 44) Nor later, when it is drawn another way: the picture there was stays till this one's shaders are built, and the page goes on.
      if (packed && bigWorld) {
        if (!inHand(frameNeeds())) return;
        if (sharpNext) applyQuality(sharpNext);
      }
      drew = true;
      // (Sea 26, Platform 28) The helm chart's picture read back, if the card is done with it: first, before this frame draws.
      chartWin?.begin(renderer);
      // A style value changed (the tuning panel, the gallery's sliders): redraw the town with it,
      // whether or not anyone calls setTown again.
      if (shape && styleVersion() !== seenStyle) {
        const t0 = beginRebuild();
        syncShape(shape);
        rebuildLayout();
        if (dressing) syncDressing(dressing);
        endRebuild(t0);
      }
      // Mischief's waiting rebuilds, a few a frame, and never in a frame that already rebuilt. A ruin
      // change keeps the generator's anchors, so the dressing is left as it is unless one moved.
      spreadMs = 0;
      // (Platform 23) On a big world, in what is left of the frame (./frame-work.ts).
      const rebuildMs = !busy && pending.size > 0 && shape ? (streaming ? rebuildShare.budget() : REBUILD_BUDGET_MS) : 0;
      if (rebuildMs > 0 && shape) {
        const spreadFrom = performance.now();
        const plan = shape;
        let moved = false;
        const movedIn = new Set<string>();
        const toDraw = (id: StructureId): Structure | undefined => {
          const s = plan.structures.get(id), d = structures.get(id);
          const k = s && !d && streaming ? structureChunk(s) : '';
          return s && (d ? d.hash !== s.hash : streaming && (full.has(k) || (s.cells.length >= BIG && holding.has(k)))) ? s : undefined;
        };
        pending = new Set(
          stepPieces(
            [...pending],
            toDraw,
            (id, until) => {
              const s = toDraw(id);
              // Gone, or already drawn as it is now: dropped. (Platform 14d: a big world's new big piece is built.)
              // (14e: a near district's new piece is built while its chunk is shown whole.)
              // (Platform 16: a big one over a few frames, kept first in the queue until whole.)
              if (!s) return true;
              const m = stepStructure(s, plan, until);
              if (m === null) return false;
              moved = m || moved;
              if (m) movedIn.add(structureChunk(s));
              return true;
            },
            rebuildMs,
          ),
        );
        // Output that leans on its neighbours can move an anchor with the cells unchanged: the props follow.
        // (Platform 33) On a big world, those in the pieces' own chunks: every socket and prop of the world was gone
        // through again each frame a piece came up (10 to 40 ms, most frames of sailing).
        if (streaming) followChunks(movedIn);
        else {
          rebuildLayout();
          if (moved && dressing) syncDressing(dressing, true);
        }
        spreadMs = performance.now() - spreadFrom;
      }
      if (streaming && shape) {
        const t = performance.now();
        heldRoom.left = slice(HELD_A_FRAME);
        stepLandLate(shape, busy);
        streamStep(shape);
        pieces?.step();
        spreadMs += performance.now() - t;
      }
      busy = false;
      // Camera damping runs on life time, which is already clamped to 100 ms a step.
      const seconds = signals.time.seconds;
      // (Another town starts its clock again: no step backwards.)
      const dt = lastSeconds === null ? 0 : Math.max(0, seconds - lastSeconds);
      lastSeconds = seconds;
      groundMotion.tick(seconds);
      mistUniforms.uMistTime.value = seconds;
      stepMistEase(dt);
      layMist();
      if (mist) {
        const c = stepClaim(dt);
        mistUniforms.uClaimAt.value.set(c.x, c.z, c.r, c.share);
        mistUniforms.uClaimEdge.value = c.edge;
      }
      // The Lights: the light's front, spreading from its lamp (or the mist closing in), until it is done.
      const spread = mist?.spread;
      if (mist && spread) {
        const f = frontAt(spread.r, seconds - spread.from);
        mistUniforms.uMistReveal.value.set(spread.r.x, spread.r.z, f.radius, spread.r.grow ? 1 : -1);
        if (f.done) {
          mist.settled();
          mistUniforms.uMistReveal.value.set(0, 0, 0, 0);
        }
      }
      // The change between the 3D view and the map runs on its own clock once started (sea/plan.ts).
      let sw = worldMapOn() ? stepMap(mapSw, goal.zoom, aspect(), dt) : MAP_OFF;
      // (Platform 25) Coming down over a place not built: the change waits overhead while the near chunks come in.
      if (streaming && !sw.on && mapSw.k >= LAND_HOLD_K && sw.k < LAND_HOLD_K && nearMissing && landHeld < LAND_HOLD_S) {
        sw = mapSw.k === LAND_HOLD_K && !mapSw.on ? mapSw : { on: false, k: LAND_HOLD_K };
        landHeld += dt;
      } else if (sw.on || sw.k === 0) landHeld = 0;
      const swChanged = sw !== mapSw;
      const swStarted = mapMoving(sw) && (!mapMoving(mapSw) || sw.on !== mapSw.on);
      mapSw = sw;
      if (!samePose(shown, goal)) {
        shown = easePose(shown, goal, dt);
        applyCamera();
      } else if (swChanged) applyCamera();
      // Started by a zoom about the pointer: the ground under it stays under it as the view turns over.
      if (mapHold) {
        if (swStarted && seconds - mapHold.at <= HOLD_SECONDS) mapHold.live = true;
        if (mapHold.live) {
          const [px, py] = project(frameOf(drawn(shown), width, height), mapHold.p, width, height);
          const to = slidePose(shown, mapHold.x - px, mapHold.y - py, width, height, drawn);
          const dx = to.target[0] - shown.target[0], dz = to.target[2] - shown.target[2];
          if (Math.abs(dx) + Math.abs(dz) > 1e-6) {
            const by = (p: CameraPose): CameraPose => clampPose({ ...p, target: [p.target[0] + dx, p.target[1], p.target[2] + dz] }, aspect(), seaBox());
            goal = by(goal);
            shown = by(shown);
            applyCamera();
          }
          if (!mapMoving(mapSw)) mapHold = null;
        } else if (seconds - mapHold.at > HOLD_SECONDS) mapHold = null;
      }

      if (colorsAt !== styleVersion()) {
        colorsAt = styleVersion();
        refreshColors();
      }
      // Seasons and weather: a few numbers for the shaders, and the grade and paper they shift.
      const sf = seasonFrame(seasonOf(signals), weatherOf(signals));
      // (Fighting 27b: and the light gone down round something dreadful, ./gloom.ts; never in Free build.)
      // (Slice 06: and the evening a film plays in, ./evening.ts; never in Free build either.)
      const hour = eveningOf(signals.time);
      const grade = gloomGrade(seasonGrade(gradeAt(hour), sf), gloom());
      wear(lens ? 'fly' : 'orbit');
      const css = pixelsPerUnit(shown, height);
      const targetPR = pixelRatio * superSample;
      const su = surfaceUniforms;
      su.uTime.value = seconds;
      su.uSway.value = LOOK.sway;
      su.uPx.value = css * targetPR;
      su.uCss.value = css;
      su.uCamRight.value.set(...frame.right);
      su.uCamUp.value.set(...frame.up);
      su.uZOrigin.value.set(...frame.target);
      if (seaReach > 0) su.uZAxis.value.set(...frame.forward).multiplyScalar(1 / seaReach);
      else su.uZAxis.value.set(...frame.forward).multiplyScalar(2 / (CAMERA_FAR - CAMERA_NEAR));
      su.uPencil.value = LOOK.pencil;
      su.uHatch.value = LOOK.hatch;
      su.uHatchSpacing.value = LOOK.hatchSpacing;
      su.uGlow.value = grade.glow;
      su.uCanvas.value.set(Math.round(width * pixelRatio), Math.round(height * pixelRatio));
      su.uTint.value.set(...grade.tint);
      su.uLift.value.set(...grade.lift);

      su.uSeasonOn.value = sf.on ? 1 : 0;
      su.uBulbCss.value = css;
      su.uSeason.value.set(...sf.season);
      su.uTrees.value.set(...sf.trees);
      su.uSnow.value.set(...sf.snow);
      su.uWet.value.set(...sf.wet);
      // (Look 12) And with a whirlpool near, from above: the sea is open over it, and only this dress leaves points out there.
      const leafless = sf.on && sf.trees[1] > 0, bareAsked = leafless || (!lens && seaDepthOn && !!seaWild()?.whirl);
      // (Platform 44) Packed: once its shader is built; the town is dressed as it was till then.
      const wantBare = bareAsked && (bareOn || !packed || !bigWorld || inHand([lens ? perspMaterials().bare : bareMaterial]));
      if (wantBare !== bareOn) {
        bareOn = wantBare;
        // The movers keep their own material (it cuts ships off at the map's edge); no tree is a mover.
        dress();
      }
      // A tree that has dropped its leaves stops sheltering the ground: redraw the grounding picture
      // as the leaves fall (a step at a time: it is the costliest pass).
      const bare = leafless ? sf.trees[1] : 0;
      if (Math.abs(bare - groundBare) > 0.02 || (bare === 0) !== (groundBare === 0)) {
        groundBare = bare;
        heightMaterial.uniforms.uBare!.value = bare;
        groundStale = true;
        if (patch) patch.all = true;
      }

      const pu = paperUniforms;
      pu.uPaper.value.set(...paperOf(sf));
      pu.uInk.value.set(...grade.ink);
      pu.uEye.value.set(...frame.eye);
      pu.uRight.value.set(frame.right[0] * frame.halfW, frame.right[1] * frame.halfW, frame.right[2] * frame.halfW);
      pu.uUp.value.set(frame.up[0] * frame.halfH, frame.up[1] * frame.halfH, frame.up[2] * frame.halfH);
      pu.uForward.value.set(...frame.forward);
      pu.uShadow.value = LOOK.slabShadow;
      skyUniforms.uSlab = paperUniforms.uSlab;

      const near = Math.max(LOOK.inkFarPx + 1, LOOK.inkNearPx);
      const closeness = Math.min(1, Math.max(0, (css - LOOK.inkFarPx) / (near - LOOK.inkFarPx)));
      // Farther out than the "far" zoom (a phone showing the whole island), lines keep thinning and
      // interior detail keeps fading, so a house six pixels wide is a shape, not a blot.
      const beyond = Math.min(1, Math.max(0.3, css / Math.max(1, LOOK.inkFarPx)));
      const detail = (LOOK.inkDetailFar + (1 - LOOK.inkDetailFar) * closeness) * beyond;
      const cu = compositeUniforms;
      cu.uOut.value.set(Math.round(width * pixelRatio), Math.round(height * pixelRatio));
      cu.uPR.value = pixelRatio;
      const origin = project(frame, [0, 0, 0], width, height);
      cu.uOrigin.value.set(origin[0], height - origin[1]);
      cu.uTime.value = seconds;
      cu.uEye.value.copy(pu.uEye.value);
      cu.uRight.value.copy(pu.uRight.value);
      cu.uUp.value.copy(pu.uUp.value);
      cu.uForward.value.copy(pu.uForward.value);
      cu.uCss.value = css;
      // Line weight by zoom. Out at the overview every line is the thin far width. Coming in, the
      // outline grows toward inkWidth; the lines inside a shape follow it to playing zoom and then
      // ease back to inkWidthInner, so a close-up is a pen drawing and not a sticker.
      let outline = (LOOK.inkWidthFar + (LOOK.inkWidth - LOOK.inkWidthFar) * closeness) * Math.max(0.7, beyond);
      const ease = Math.min(1, Math.max(0, (closeness - 0.25) / 0.6));
      let inner = outline + (Math.min(outline, LOOK.inkWidthInner) - outline) * ease * ease * (3 - 2 * ease);
      // (Platform 31, Derek: "lines get fuzzed up and blurry when they could be a smoother line or hidden") On the big
      // world a line is never drawn thinner than INK_MIN_PX (a thinner one is a grey smear): narrower than that it keeps
      // that width and fades instead, the inner lines first.
      let lineFade = 1, innerFade = 1;
      if (streaming && outline < INK_MIN_PX) {
        lineFade = outline / INK_MIN_PX;
        outline = INK_MIN_PX;
      }
      if (streaming && inner < INK_MIN_PX) {
        innerFade = Math.max(0, inner / INK_MIN_PX) ** 2;
        inner = INK_MIN_PX;
      }
      cu.uThick.value = outline;
      cu.uInner.value = inner / Math.max(1e-3, outline);
      cu.uDepthT.value = LOOK.inkDepth;
      cu.uWeights.value.set(LOOK.inkSilhouette * lineFade, LOOK.inkSeam * detail * innerFade, LOOK.inkCrease * detail * innerFade);
      cu.uWobble.value = LOOK.wobble;
      cu.uBoil.value = LOOK.boil;
      cu.uPaperAmt.value = LOOK.paper;
      cu.uInk.value.set(...grade.ink);
      cu.uTint.value.set(...grade.tint);
      cu.uLift.value.set(...grade.lift);
      cu.uSat.value = grade.sat;
      cu.uShadeTint.value.set(...grade.shade);
      cu.uChroma.value = grade.chroma;
      cu.uContrast.value = grade.contrast;
      const dotL = (a: Vec3): number => a[0] * LIGHT[0] + a[1] * LIGHT[1] + a[2] * LIGHT[2];
      cu.uLightView.value.set(dotL(frame.right), dotL(frame.up), -dotL(frame.forward));
      cu.uGlow.value = grade.glow;
      // (Home 15) No stars through the opening's storm: its sky is cloud (the storm's sea is told only by the opening, ./sea-storm.ts).
      // (Look 09: nor through a storm's or the black fog's: they shone through the cloud and the rain.)
      cu.uStars.value = grade.stars * (1 - Math.min(1, 2 * Math.max(seaStorm()?.swell ?? 0, gloom(), stormCloud())));
      // Snow on the ground catches the windows' and lamps' light: warmer, wider pools.
      const festive = seasonOf(signals).festival;
      // Far out, a string of bulbs is a few pixels: its glow carries it (the halo grows as the view pulls back).
      cu.uHalo.value = LOOK.halo * (1 + 0.7 * sf.snow[0] + festive * (0.6 + 1.6 * (1 - closeness)));
      cu.uFestive.value = festive;
      // (A storm's wind leaves no mist lying on the water.)
      cu.uFog.value = sf.fog * (1 - stormCloud());
      cu.uMistSnow.value = mistTex ? Math.min(1, Math.max(0, sf.snow[0] ?? 0)) : 0;
      if (mistTex) {
        // Home 05b: the flames' lights, in an Empire only (the fire amber, the boat's lantern a paler gold).
        const warm = warmLights();
        for (let i = 0; i < WARM_LIGHTS; i++) {
          const w = warm[i];
          cu.uWarmAt.value[i]!.set(w?.x ?? 0, w?.y ?? 0, w?.z ?? 0, w?.reach ?? 0);
          if (i === 0) cu.uWarmCol.value[i]!.set(1.3, 0.74, 0.36, w?.strength ?? 0);
          else cu.uWarmCol.value[i]!.set(1.3, 0.86, 0.46, w?.strength ?? 0);
        }
        const ring = lightRing();
        cu.uRing.value.set(ring?.x ?? 0, ring?.z ?? 0, ring?.radius ?? 0, ring?.glow ?? 0);
        cu.uRingHeld.value = ring?.held ?? 0;
        // Home 05d: green things' own share of the light at the half of the Empire's dusk and dawn.
        cu.uLeaf.value.set(...(grade.leaf ?? ([1, 1, 1] as const)));
      }
      if (mistTex) {
        // The cloud answers the weather and the year (render/cloud.ts): its colours, its banks carried faster
        // by the wind (and faster still in rain), the fog thickening its veil and softening its border.
        const w = weatherOf(signals);
        const [spring, , autumn, winter] = sf.season;
        const c = cloudPlain(hour, {
          snow: sf.snow[0] ?? 0,
          // (A storm is a downpour under a full sky; plain rain is not one: it keeps the cloud warm, art-3 fix 7.)
          storm: Math.max(gloom(), Math.min(1, Math.max(0, (w.rain * w.cloud - 0.72) / 0.25))),
          rain: w.rain,
          flash: sf.flash,
          spring,
          autumn,
          winter,
          festival: seasonOf(signals).festival,
        });
        // (Fighting 27b: the sky shuts over with the light.)
        // (Slice 08: a storm's goes to slate, no lighter than the hour's own.)
        const blue = stormCloud(), shut = 1 - 0.68 * gloom() * (1 - 0.35 * blue);
        const cloudTo = (v: readonly number[], to: readonly number[]): [number, number, number] => [v[0]! + (to[0]! - v[0]!) * blue, v[1]! + (to[1]! - v[1]!) * blue, v[2]! + (to[2]! - v[2]!) * blue];
        mistUniforms.uSkyOn.value = 1;
        const at = skyAt(hour);
        mistUniforms.uSkyWarm.value = at.warm;
        mistUniforms.uSkyDim.value = at.dim;
        mistUniforms.uCloudLit.value.set(...cloudTo(c.lit, slateIn(c.lit, SLATE_CLOUD.lit))).multiplyScalar(shut);
        mistUniforms.uCloudShade.value.set(...cloudTo(c.shade, slateIn(c.shade, SLATE_CLOUD.shade))).multiplyScalar(shut);
        mistUniforms.uCloudRim.value.set(...cloudTo(c.rim, slateIn([c.rim[0], c.rim[1], c.rim[2]], SLATE_CLOUD.rim)), c.rim[3]).multiplyScalar(shut);
        mistUniforms.uMistStorm.value.set(...slateIn(c.lit, SLATE_SEA), blue).multiplyScalar(1 - 0.55 * gloom()).setW(blue);
        // (Only an eye sees through the cloud to them.)
        mistUniforms.uMistWonderN.value = lens ? wondersNear(lens.eye[0], lens.eye[2], mistUniforms.uMistWonders.value) : 0;
        const sea = seaLook();
        mistUniforms.uSeaLights.value.forEach((v, i) => {
          const l = sea?.lights[i];
          if (l) v.set(l.x, l.z, Math.max(0, l.reach), 1);
          else v.set(0, 0, 0, 0);
        });
        mistUniforms.uSeaHeavy.value.set(sea ? Math.min(1, Math.max(0, sea.heavy)) : 0, sea ? 1 : 0);
        mistUniforms.uSeaLamp.value = sea && lamp ? LAMP_REACH : 0;
        const [tx, , tz] = frame.target;
        const wind = signals.wind(tx, tz);
        const carry = Math.max(0, dt) * (0.06 + 0.5 * wind.strength * (1 + w.rain + w.gust));
        mistDrift[0] += wind.dirX * carry;
        mistDrift[1] += wind.dirZ * carry;
        mistUniforms.uMistSky.value.set(mistDrift[0], mistDrift[1], Math.min(1, w.fog), Math.min(1, w.rain));
      }
      if (sf.fog > 0) {
        const paper = paperOf(sf);
        cu.uFogCol.value.set(paper[0] * grade.tint[0] + grade.lift[0], paper[1] * grade.tint[1] + grade.lift[1], paper[2] * grade.tint[2] + grade.lift[2]);
      }
      if (lens) {
        // Fly mode: the same page drawn for a perspective eye. Depth is the straight distance along
        // the view over [near, far]; everything that was "per zoom" above is worked out per pixel.
        const w = lens;
        su.uPx.value = targetPR;
        su.uCss.value = 1;
        su.uFocal.value = w.focal;
        su.uClip.value.set(w.near, w.far);
        su.uZStep.value = EYE_Z_STEP;
        su.uZOrigin.value.set(...w.eye);
        su.uZAxis.value.set(...w.forward);
        su.uCamRight.value.set(...w.right);
        su.uCamUp.value.set(...w.up);
        const sk = skyUniforms;
        sk.uEye.value.set(...w.eye);
        sk.uRight.value.set(w.right[0] * w.tanX, w.right[1] * w.tanX, w.right[2] * w.tanX);
        sk.uUp.value.set(w.up[0] * w.tanY, w.up[1] * w.tanY, w.up[2] * w.tanY);
        sk.uForward.value.set(...w.forward);
        sk.uPxAngle.value = 1 / w.focal;
        sk.uFlat.value = w.flat;
        cu.uFlat.value = w.flat;
        setSrgb(sk.uSeaWash.value, PALETTE.sea);
        // Empire: over the open sea the far water and the sky meet in a haze (the sky's own colour at the
        // horizon, skyFragment), never at a ruled line. Not for a distant eye: its picture is the builder's.
        const haze = 0;
        const pp = sk.uPaper.value, sw = sk.uSeaWash.value;
        cu.uHaze.value.set(pp.x + (sw.x - pp.x) * 0.32, pp.y + (sw.y - pp.y) * 0.32, pp.z + (sw.z - pp.z) * 0.32, haze);
        cu.uHazeAt.value.set(SEA_EYE_FAR * 0.3, SEA_EYE_FAR * 0.92);
        cu.uEye.value.copy(sk.uEye.value);
        cu.uRight.value.copy(sk.uRight.value);
        cu.uUp.value.copy(sk.uUp.value);
        cu.uForward.value.copy(sk.uForward.value);
        cu.uNear.value = w.near;
        cu.uDepthRange.value = w.far - w.near;
        cu.uCss.value = 1;
        cu.uFocal.value = w.focal;
        cu.uInkW.value.set(LOOK.inkWidthFar, LOOK.inkWidth, LOOK.inkWidthInner, LOOK.inkDetailFar);
        cu.uInkPx.value.set(LOOK.inkFarPx, LOOK.inkNearPx);
        cu.uWeights.value.set(LOOK.inkSilhouette, LOOK.inkSeam, LOOK.inkCrease);
        cu.uLightView.value.set(dotL(w.right), dotL(w.up), -dotL(w.forward));
      } else {
        su.uZStep.value = Z_STEP;
        cu.uNear.value = CAMERA_NEAR;
        cu.uDepthRange.value = CAMERA_FAR - CAMERA_NEAR;
        if (seaReach > 0) {
          cu.uNear.value = CAMERA_DISTANCE - seaReach;
          cu.uDepthRange.value = 2 * seaReach;
        }
      }
      if (halfInk && inkRT) {
        inkUniforms.uOut.value.set(inkRT.width, inkRT.height);
        inkUniforms.uPR.value = pixelRatio / 2;
      }

      stepFar();
      // (Platform 41) What broke is kept while it falls and is laid down, no longer.
      if (streaming && ++brokenIn % 900 === 0) forgetBroken();
      drawSeen();
      updateWind(signals);
      if (slots.generation !== slotGeneration) {
        slotGeneration = slots.generation;
        slotTex.dispose();
        slotTex = new THREE.DataTexture(slots.data, SLOT_WIDTH, slots.rows, THREE.RGBAFormat, THREE.FloatType);
        surfaceUniforms.uSlots.value = slotTex;
        slotTex.onUpdate = slotSent;
        slots.takeRanges(() => {});
        slotWhole = true;
        slots.dirty = true;
      }
      if (slots.dirty) {
        slots.dirty = false;
        // (Platform 31) Only the slots that changed go to the card (a span a row), not the whole table (512 KB every
        // frame anything moved). Spans wait for the upload (a frame that draws nothing with the table sends none);
        // the whole goes when the texture is new, when most rows changed, or when too many spans waited.
        const spans = slots.takeRanges((start, count) => {
          if (!slotWhole) slotTex.addUpdateRange(start, count);
        });
        if (!spans || slotTex.updateRanges.length > slots.rows * 2) slotWhole = true;
        if (slotWhole) slotTex.clearUpdateRanges();
        slotTex.needsUpdate = true;
      }
      veil();
      selectTiles();
      let overlay = false;
      let rebuilt = tilesSwapped;
      tilesSwapped = false;
      let still = 0;
      for (const p of inUse) {
        const changed = p.held && alone && shownYet ? p.syncHeld(heldRoom, arriving?.pool !== p ? 'quiet' : arriving.built ? 'now' : 'later') : p.sync();
        if (p !== movers && p !== haze) rebuilt ||= changed;
        overlay ||= p.overlay.visible;
        p.inUse = !p.idle;
        if (p.inUse) inUse[still++] = p;
      }
      inUse.length = still;
      for (let i = inHeld.length - 1; i >= 0; i--) if (!(inHeld[i]![1].pool as CardPool).waiting.size) giveBack(inHeld.splice(i, 1)[0]![0]);
      if (spentResults.length > 0) for (const r of spentResults.splice(0)) builders?.recycle(r);
      su.uGround.value = LOOK.ground;
      // A warm tint (dusk) multiplies blue water toward grey. The sea is drawn with less red and green
      // by the same measure, so after the tint it is still blue: deeper, a little violet, not grey.
      const warm = Math.min(1, Math.max(0, (grade.tint[0] - grade.tint[2]) * 4));
      const low = Math.min(grade.tint[0], grade.tint[1], grade.tint[2]);
      const keep = (channel: number): number => 1 + warm * ((low / Math.max(1e-3, grade.tint[channel]!)) ** (LOOK.seaKeep * 2.2) - 1);
      su.uSeaKeep.value.set(keep(0) * grade.sea, keep(1) * grade.sea, keep(2) * grade.sea);
      su.uSlope.value = grade.slope;
      su.uCast.value = grade.cast;
      // (Platform 36) The fine pencil comes and goes over a second: a level changed is not seen as a pop.
      su.uSeaLook.value.set(given()?.sea ?? 1, grade.stars);
      const fine = given()?.marks ?? 1, was = su.uFine.value;
      su.uFine.value = was === fine || !shownYet ? fine : was + Math.sign(fine - was) * Math.min(Math.abs(fine - was), Math.max(0, dt));
      if (seaDepthOn) {
        // (Sea 30) The whirlpools and rough water the sea has told (./sea-wild.ts): w 0 where none is told.
        const wild = seaWild();
        su.uWhirl.value.set(wild?.whirl?.x ?? 0, wild?.whirl?.z ?? 0, wild?.whirl?.r ?? 0, 1);
        su.uSeaRough.value.forEach((v, i) => {
          const p = wild?.rough[i];
          if (p) v.set(p.x, p.z, p.r, p.k);
          else v.set(0, 0, 0, 0);
        });
        const sheets = rainSheets();
        if (sheets) {
          su.uSheet.value.set(sheets.x, sheets.z, sheets.r, sheets.k);
          su.uSheetWay.value.set(sheets.dirX, sheets.dirZ, sheets.along, sheets.aside);
        } else su.uSheet.value.w = 0;
        // (Home 14) The opening's storm, while it is told.
        stormRows(seaStorm(), su.uStorm.value);
        cu.uStormSea.value.z = seaStorm() ? 1 : 0;
        stormCodeStep(seaStorm() !== null);
      }

      renderer.info.reset();
      mark(null);
      // Grounding: redraw the height picture when geometry changed; at most every other frame while a
      // lifted structure bounces; every GROUND_ITEMS frames while props and actors move (a bobbing
      // boat's shade at 15 Hz is indistinguishable, and it is the most expensive pass in the frame).
      // Things in the air (src/gen/airborne.ts) are not in the picture and never make it stale.
      // A still town pays nothing for it.
      groundAge++;
      // (Platform 31) At an eye (fly mode, the helm) chunks come in nearly every frame as it moves: the picture follows
      // them every GROUND_ITEMS frames there, as it follows moving things, not in every frame one arrives.
      if (rebuilt) groundDue = true;
      if (groundDue && (!lens || groundAge >= (given()?.shadeEvery ?? GROUND_ITEMS))) groundStale = true;
      else if (slots.urgent && groundAge >= 2) groundStale = true;
      else if (slots.moved && groundAge >= (given()?.shadeEvery ?? GROUND_ITEMS)) groundStale = true;
      // Empire: drawn far enough back the sea is a flat map (sea/flat.ts), laid over the page as it fades
      // in; once it covers everything the world is not drawn at all.
      let flatPass: { scene: THREE.Scene; camera: THREE.Camera; fade: number } | null = null;
      // The Lights: the chart is painted a few rows a frame whenever the mask or the land changed, so it
      // is ready before it is asked for (art-0 fix 11: the first M no longer waits for it).
      if (mistMask && shape && worldMapOn()) {
        const wm = (worldMap ??= {
          pass: createWorldMapPass({
            ...mistUniforms,
            uMistCol: compositeUniforms.uMistCol,
            uLampCol: compositeUniforms.uLampCol,
            uTint: compositeUniforms.uTint,
            uLift: compositeUniforms.uLift,
            uSat: compositeUniforms.uSat,
            uChroma: compositeUniforms.uChroma,
            uContrast: compositeUniforms.uContrast,
            uGlow: compositeUniforms.uGlow,
            uCss: compositeUniforms.uCss,
            uInk: compositeUniforms.uInk,
            uPaperAmt: compositeUniforms.uPaperAmt,
          }, renderer, phone),
          painted: -1,
          shape: null,
        });
        // The land is painted again only when it or what stands on it changed; the marks follow the mask.
        // (Towns, Stage 3: not in the frame of an edit: once building has paused a moment, or at once when the
        // map is asked for. A house placed is felt in its own frame.)
        if (wm.shape !== shape && wm.due !== shape) {
          wm.due = shape;
          wm.dueAt = performance.now();
        }
        // (Platform 17) The first painting waits for the loader to have gone (it was 100 ms of the start): the map is
        // never shown at the zoom a page opens at.
        // (Platform 17) And a painting under way is finished before the next begins (unless the map is showing): a world
        // growing district by district began it again from its first row every second, so the first picture was never
        // done and painting was a fifth of the frames' time while she sailed. The next is painted where it changed.
        // (Platform 35) On a phone only once the map is near (it, the helm's chart, or a zoom on its way there): the painter
        // and the whole chart's tiles waiting to be shown were 50 MB and more, as the town was still coming in.
        const mapNear = !sparing() || wm.pass.asked() || mapSw.on || mapSw.k > 0 || goal.zoom < flatStart(aspect()) * MAP_NEAR;
        const paintDue = wm.shape === null ? shownYet && mapNear : performance.now() - (wm.dueAt ?? 0) > 700 && !wm.pass.busy();
        // (Platform 33) What stands is read a little a frame (./map-cover.ts), or at once when the map is showing.
        let covered: Cover | null = null;
        if (wm.shape !== shape && (paintDue || flatFade(mapSw.k) > 0)) {
          if (wm.covering?.shape !== shape) wm.covering = { shape, steps: (wm.cover ??= createMapCover(mistMask.size, treeBone)).steps(shape) };
          const till = flatFade(mapSw.k) > 0 ? Infinity : performance.now() + slice(MAP_PAINT_MS);
          for (let r = wm.covering.steps.next(); ; r = wm.covering.steps.next()) {
            if (r.done) covered = r.value;
            if (r.done || performance.now() >= till) break;
          }
        }
        if (covered) {
          wm.shape = shape;
          wm.covering = null;
          const { cover, tone } = covered;
          wm.pass.begin({ size: mistMask.size, height: shape.terrain.height, material: shape.terrain.material, cover, tone, shelf: shape.terrain.shelf });
          if (!wm.compiled) {
            wm.compiled = true;
            // (Platform 24) Compiled as it is drawn, to the screen: a program is made for the target bound when it
            // is compiled, and one made for the frame's own target was made again at the first M (25 to 60 ms).
            const was = renderer.getRenderTarget();
            renderer.setRenderTarget(null);
            if (firsts) {
              // (Platform 33) And drawn once, with its marks, under a frame's own picture (./first-draws.ts).
              const marks = (mapMarks ??= createMapMarks());
              firsts.add([{ name: 'map', scene: wm.pass.scene, camera: wm.pass.camera, target: null }, { name: 'marks', scene: marks.scene, camera: marks.camera, target: null }]);
            } else void renderer.compileAsync(wm.pass.scene, wm.pass.camera).catch(() => undefined);
            renderer.setRenderTarget(was);
          }
        }
        // (Towns, Stage 3: the marks follow the mask handed, too: a town's smoke comes and goes with the chapter.)
        if (wm.painted !== mistVersion || wm.marked !== mistMask) {
          wm.painted = mistVersion;
          wm.marked = mistMask;
          markList = marksOfMask(mistMask);
        }
        wm.pass.stepFor(slice(MAP_PAINT_MS));
        // (Sea 26) The helm's small chart, from the same painting, when it was asked for. (Platform 28: drawn in a
        // corner of the page's own buffer when this frame's picture will cover it all after: the 3D view, no map.)
        chartWin?.step(renderer, wm.pass, flatPass === null && (lens !== null || flatFade(mapSw.k) <= 0));
        mark('chart');
      }
      if (!flatPass && worldMapOn()) {
        // (Slice 08: or as an eye sees it that leaves the map for the world: EyePose.map.)
        const eyed = lens, fade = eyed ? (eyePose?.map ?? 0) : flatFade(mapSw.k);
        if (fade > 0 && worldMap) {
          const wm = worldMap;
          const u = wm.pass.uniforms;
          const by = eyed ?? frame, wide = eyed ? eyed.tanX : frame.halfW, high = eyed ? eyed.tanY : frame.halfH;
          (u.uEye!.value as THREE.Vector3).set(...by.eye);
          (u.uRight!.value as THREE.Vector3).set(by.right[0] * wide, by.right[1] * wide, by.right[2] * wide);
          (u.uUp!.value as THREE.Vector3).set(by.up[0] * high, by.up[1] * high, by.up[2] * high);
          (u.uForward!.value as THREE.Vector3).set(...by.forward);
          u.uPersp!.value = eyed ? 1 : 0;
          u.uAlpha!.value = fade;
          if (eyed) mapCss = (eyed.focal * Math.max(0.05, -eyed.forward[1])) / Math.max(1, eyed.eye[1] - SEA_Y);
          const cssWas = u.uCss!.value as number;
          if (eyed) u.uCss!.value = mapCss;
          // (Tiles T4) The tiles this view needs are wanted (it never paints the whole chart here).
          wm.pass.ready();
          u.uCss!.value = cssWas;
          // (Platform 35) Nothing of it painted yet: the world is still what is seen.
          if (wm.pass.shows()) flatPass = { scene: wm.pass.scene, camera: wm.pass.camera, fade };
          // The marks and the boat, laid on the screen this frame.
          const marks = mapMarks ??= createMapMarks();
          const list = [...markList, ...ownMarks(), ...(lamp ? [{ id: 'boat', x: lamp.x, z: lamp.z, art: 'boat' as const, heading: lamp.heading ?? 0 }] : [])];
          const f = frame;
          marks.update(list, (x, z) => (eyed ? markAt(eyed, x, z) : project(f, [x, SEA_Y, z], width, height)), width, height, fade);
        }
      }
      const flatOnly = flatPass !== null && flatPass.fade >= 0.999;
      // (Platform 25) The map held still: nothing drawn this frame (see mapLast).
      const mapStill = flatOnly && worldMap !== null && mapUnchanged(worldMap.pass, seconds);
      if (mapStill) {
        drawCalls = 0;
        triangles = 0;
        mark('end');
        return;
      }
      if (!flatOnly) {
      straightDepth();
      if (groundStale && LOOK.ground > 0) {
        groundStale = false;
        groundDue = false;
        slots.moved = false;
        slots.urgent = false;
        groundAge = 0;
        drawGround();
        mark('ground');
      }
      // (Platform 33) The next of what is drawn once ahead of its time: under this frame's own picture.
      // (Platform 36: what can wait, one now and then once she is looking.)
      // (Behind the loader as many a frame as fit: at one a frame they were its last second, with the town long there.)
      if (firsts && !shownYet) for (const until = performance.now() + FIRST_BUILD_MS; !firsts.done(true) && firsts.ready() && performance.now() < until; ) firsts.step();
      else if (firsts && !firsts.done() && ++firstsAt % 12 === 0) firsts.step();
      // (Platform 38) Then what a blast is made of, before the first is let go.
      else if (firsts && shownYet && !blastReady) {
        const ms = blastShare.budget();
        blastReady = ms > 0 && blastAhead(ms);
      }
      surfaceUniforms.uSlab.value = TERRAIN.slabRadius;
      const eyeCamera = lens ? perspCamera : camera;
      // (Platform 33) From here the pools draw only what this eye sees (./cull.ts); the grounding picture above is of everything.
      if (culling) {
        sidesOf(viewProjection.multiplyMatrices(eyeCamera.projectionMatrix, eyeCamera.matrixWorldInverse).elements, sides);
        const lifted = seaStorm() ? STORM_REACH : 0;
        if (offCard) {
          offCard.frame(sides, slots.data);
          if (movers.pool.hasDirty()) movers.sync();
        }
        for (const p of inUse) p.see(sides, slots.data, lifted, slots.moves);
      }
      moverCaps.forEach((c, i) => (c.visible = moverPools[i]!.mesh.visible && capSlots.size > 0 && (!culling || moverPools[i]!.cutSeen > 0)));
      const depthBuffer = renderer.state.buffers.depth;
      const reversed = lens !== null && revz;
      const target = lens ? eyeTarget() : town;
      // (Look 07) The missile's blast: made, and its shaders built, while the missile's breath is held; drawn with the town.
      const blast = blastNow();
      // (Fighting 41) A light alone has none of its solid things made; whatever wants them after gets a whole one.
      if (blast && blastPass && blastPass.room < blast.big.length) {
        scene.remove(blastPass.solid);
        blastPass.dispose();
        blastPass = null;
      }
      if (blast && !blastPass) {
        blastPass = createBlastPass({ light: surfaceUniforms.uLight, page: compositeUniforms, revz, town: townPass, screen: screenGeometry, screenVertex }, blast);
        scene.add(blastPass.solid);
        const { solid, over } = blastPass.ahead(lens !== null || blastPass.room === 0);
        (firsts ??= createFirstDraws(renderer, metIn)).add([{ name: 'blast', scene: solid, camera: eyeCamera, target: target.draw, reversed }, { name: 'blast light', scene: over, camera: eyeCamera, target: null }]);
      }
      // (A light alone is told at the opening, to be made behind the loader: seen through her helm's eye only.)
      const blasting = blastPass?.take(blastPass.room === 0 && !lens ? null : blast, lens ? lens.eye : frame.eye, lens !== null, grade.glow) ?? false;
      const smalls = smallBlastsNow();
      if (smalls && !smallPass) {
        smallPass = createBlastPass({ light: surfaceUniforms.uLight, page: compositeUniforms, revz, town: townPass, screen: screenGeometry, screenVertex }, smalls);
        scene.add(smallPass.solid);
      }
      // (Fighting 48) The view she is in first, the other as soon as that is drawn: she flies home to the town while the smoke still stands,
      // and its shaders asked for only then held one frame 200 ms.
      const eyed = lens !== null, smallView = smallPass ? [eyed, !eyed].find((v) => !smallFor.has(v)) : undefined;
      if (smallPass && smallView !== undefined && (smallView === eyed || !firsts?.left)) {
        smallFor.add(smallView);
        const { solid, over } = smallPass.ahead(smallView), later = smallView !== eyed;
        (firsts ??= createFirstDraws(renderer, metIn)).add([{ name: 'small blast', scene: solid, camera: eyeCamera, target: target.draw, reversed: smallView ? revz : false, later }, { name: 'small blast light', scene: over, camera: eyeCamera, target: null, later }]);
      }
      const smallOn = smallPass?.take(smalls, lens ? lens.eye : frame.eye, lens !== null, grade.glow) ?? false;
      renderer.setRenderTarget(target.draw);
      if (reversed) depthBuffer.setReversed(true);
      renderer.clear(true, true, false);
      renderer.render(scene, eyeCamera);
      if (reversed) depthBuffer.setReversed(false);
      if (unpackScene) {
        unpackUniforms.tPacked.value = target.draw.texture;
        renderer.setRenderTarget(target.out);
        renderer.render(unpackScene, postCamera);
      }
      mark('town');
      if (halfInk) {
        renderer.setRenderTarget(inkTarget());
        renderer.render(inkScene, postCamera);
        mark('ink');
      }
      if (mistTex && mistBlocks) {
        mistBlocks.draw(lens !== null);
        mark('mist');
      }
      // (Told of clouds, it is an Empire: the sky's own are made from the opening on, not in the frame her eye first meets them.)
      if (mistTex && (skyClouds || airNow())) {
        if (!skyClouds) compositeUniforms.tClouds.value = (skyClouds = createSkyClouds(renderer)).texture;
        // (Platform 36: not while the first pictures are still being made.)
        if (shownYet) skyClouds.ahead(workTill('sky', 4, 2));
      }
      // (Only where the picture's top is over the horizon, and not by night.)
      if (mistTex && lens && grade.glow < 0.98 && lens.forward[1] + lens.up[1] * lens.tanY + Math.abs(lens.right[1]) * lens.tanX > 0) {
        if (!skyClouds) compositeUniforms.tClouds.value = (skyClouds = createSkyClouds(renderer)).texture;
        const k = (given()?.skyClouds ?? 1) * (targetPR > 1.5 || (phone && !given()) ? 0.5 : 1);
        skyClouds.draw(perspCamera, Math.max(4, Math.round(target.draw.width * k)), Math.max(4, Math.round(target.draw.height * k)), seconds);
        mark('clouds');
      }
      // (Look 07) The clouds in the world: laid over the page once it is drawn, each pixel asked how far off what it shows is;
      // those close by drawn before it, at half its size.
      const air = mistTex ? airNow() : null;
      if (air) {
        if (!airClouds) {
          airClouds = createAirClouds({ page: compositeUniforms, revz, screen: screenGeometry, screenVertex });
          (firsts ??= createFirstDraws(renderer, metIn)).add(airClouds.ahead().map((a) => ({ ...a, camera: eyeCamera })));
        }
        const { uSkyWarm: warm, uSkyDim: dim } = mistUniforms;
        airClouds.ready(renderer, eyeCamera, { eye: lens ? lens.eye : frame.eye, persp: lens !== null, half: Math.max(frame.halfW, frame.halfH), w: Math.round(width * pixelRatio), h: Math.round(height * pixelRatio), seconds, dt }, { warm: warm.value, dim: dim.value, night: Math.min(1, Math.max(0, (dim.value - 0.6) / 0.4)), storm: Math.min(1, Math.max(mistUniforms.uMistStorm.value.w, gloom())) }, air);
      }
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);
      mark('composite');
      if (air) {
        airClouds!.lay(renderer, eyeCamera);
        mark('air');
      }
      const weather = weatherOf(signals);
      const sheets = sheetRain ? rainSheets() : null;
      if (sheets && sheetRain!.update(sheets, lens ? lens.eye[0] : frame.target[0], lens ? lens.eye[2] : frame.target[2], grade, seconds, pixelRatio)) {
        if (reversed) depthBuffer.setReversed(true);
        renderer.render(sheetRain!.scene, eyeCamera);
        if (reversed) depthBuffer.setReversed(false);
        mark('sheets');
      }
      // (While a storm's rain is told in sheets, only the season's own falls beside it.)
      const rain = sheets ? sheets.plain : weather.rain;
      if (rain > 0.01 || weather.snow > 0.01) {
        const at = lens ? lens.eye : frame.target;
        const w = signals.wind(at[0], at[2]);
        const eye = lens ? { eye: { at: lens.eye, forward: lens.forward } } : {};
        if (precip.update({ pixelRatio, frame, rain, snow: weather.snow, wind: w, grade, night: grade.glow, seconds, dt: Math.max(0, dt), ...eye, ...(mistTex ? { bold: 1 } : {}), ...(SIZE_X > MAP_DEFAULT ? { world: SIZE_X } : {}) })) {
          if (reversed) depthBuffer.setReversed(true);
          renderer.render(precip.scene, eyeCamera);
          if (reversed) depthBuffer.setReversed(false);
          mark('precip');
        }
      }
      if (overlay) {
        if (reversed) depthBuffer.setReversed(true);
        renderer.clear(false, true, false);
        renderer.render(overlayScene, eyeCamera);
        if (reversed) depthBuffer.setReversed(false);
        mark('overlay');
      }
      if (smallOn) {
        const over = smallPass!.over(lens !== null, Math.round(width * pixelRatio), Math.round(height * pixelRatio));
        if (over) renderer.render(over, eyeCamera);
        mark('small blast');
      }
      if (blasting) {
        const over = blastPass!.over(lens !== null, Math.round(width * pixelRatio), Math.round(height * pixelRatio));
        if (over) renderer.render(over, eyeCamera);
        mark('blast');
      }
      if (culling) for (const p of inUse) p.whole();
      if (ghostKeys.length > 0 && !lens) {
        renderer.setRenderTarget(ghostTarget());
        renderer.clear(true, true, false);
        renderer.render(ghostScene, camera);
        renderer.setRenderTarget(null);
        renderer.render(ghostPostScene, postCamera);
        mark('ghost');
      }
      }
      if (flatPass) {
        renderer.setRenderTarget(null);
        const u = lens && worldMap ? worldMap.pass.uniforms : null, cssWas = u?.uCss!.value as number;
        if (u) u.uCss!.value = mapCss;
        renderer.render(flatPass.scene, flatPass.camera);
        if (u) u.uCss!.value = cssWas;
        if (mapMarks) renderer.render(mapMarks.scene, mapMarks.camera);
        mark('flat');
      }
      mark('end');
      drawCalls = renderer.info.render.calls;
      triangles = renderer.info.render.triangles;
    },

    airNow: () => airClouds?.now() ?? null,
    stats(): ViewStats {
      let capacity = 0, used = 0;
      const by: Record<string, number> = {};
      // (Platform 22) Each kind of pool's room and use, under `pool:<kind>:cap` and `pool:<kind>:used` (vertices).
      const kindOf = new Map<PoolMesh, string>([[dynamic, 'dynamic'], [movers, 'movers'], [haze, 'haze']]);
      for (const p of chunkPools.values()) kindOf.set(p, 'chunk');
      for (const p of finePools) if (p) kindOf.set(p, 'far');
      for (const p of coarsePools) if (p) kindOf.set(p, 'coarse');
      for (const p of blockPools) if (p) kindOf.set(p, 'block');
      for (const p of vecPools) if (p) kindOf.set(p, 'vector');
      by['tiles:built'] = tileCount.built;
      // (Tiles 4) The map's image tiles: held, waiting to go up, uploaded, the longest frame's uploads (ms), let go; the
      // painter's tiles painted, quick, made from children, sent, and its painting (ms).
      if (worldMap) {
        const m = worldMap.pass.stats();
        by['map:held'] = m.held;
        by['map:queued'] = m.queued;
        by['map:uploads'] = m.uploads;
        by['map:uploadMax'] = m.uploadMax;
        by['map:firstMs'] = m.firstMs;
        by['map:evicted'] = m.evicted;
        by['map:painted'] = m.worker?.painted ?? 0;
        by['map:quick'] = m.worker?.quick ?? 0;
        by['map:halved'] = m.worker?.halved ?? 0;
        by['map:sent'] = m.worker?.sent ?? 0;
        by['map:paintMs'] = m.worker?.paintMs ?? 0;
      }
      // (Tiles 3) Vector tiles built, of them traced (not a kept tracing), outlines simplified again; tiles drawn by level.
      by['tiles:vector'] = tileCount.vector;
      by['tiles:traced'] = tileCount.traced;
      by['tiles:retried'] = tileCount.retried;
      by['tiles:drawn0'] = tileCount.drawn0;
      by['tiles:drawn2'] = tileCount.drawn2;
      by['tiles:drawn3'] = tileCount.drawn3;
      by['tiles:drawn4'] = tileCount.drawn4;
      by['tiles:coarse'] = tileCount.coarse;
      by['tiles:blocks'] = tileCount.blocks;
      by['tiles:swaps'] = tileCount.swaps;
      by['tiles:cuts'] = tileCount.cuts;
      by['tiles:holes'] = tileCount.holes;
      by['tiles:evicted'] = tiles.evictions;
      by['tiles:heldKB'] = Math.round(tiles.held / 1024);
      by['tiles:drawn'] = tree.drawnCount;
      by['tiles:selectMs'] = tileCount.selectMs;
      // (The longest cut and the longest frame's tile building since the last look.)
      by['tiles:selectMax'] = tileCount.selectMax;
      by['tiles:buildMax'] = tileCount.buildMax;
      tileCount.selectMax = tileCount.buildMax = 0;
      // (Tiles 2) The workers: jobs posted and out, results dropped, the longest frame's uploads (ms, KB), the workers' own
      // building since the last look (ms), silhouettes built ahead to go back, and tiles built here after the loader.
      by['tiles:workers'] = builders?.count ?? 0;
      by['tiles:jobs'] = builders?.posted ?? 0;
      by['tiles:out'] = builders?.busy() ?? 0;
      by['tiles:waiting'] = builders?.done.length ?? 0;
      by['tiles:dropped'] = tileCount.dropped;
      by['tiles:uploadMax'] = tileCount.uploadMax;
      by['tiles:uploadKBMax'] = Math.round(tileCount.uploadKBMax);
      by['tiles:workerMs'] = Math.round(builders?.workMs ?? 0);
      by['tiles:parked'] = parked.size;
      by['tiles:syncBuilt'] = tileCount.syncBuilt;
      by['tiles:fitMax'] = tileCount.fitMax;
      by['tiles:postMax'] = tileCount.postMax;
      by['tiles:syncMax'] = tileCount.syncMax;
      tileCount.uploadMax = tileCount.uploadKBMax = tileCount.fitMax = tileCount.postMax = tileCount.syncMax = 0;
      if (builders) builders.workMs = 0;
      by['pool:chunk:fits'] = stillFits;
      by['stream:in'] = streamCount.in;
      by['stream:back'] = streamCount.back;
      by['stream:snap'] = streamCount.snap;
      by['stream:jumps'] = streamCount.jumps;
      by['pool:chunk:runs'] = stillRuns;
      // (Platform 25) Pools out of sight under the mist (veil), and those drawn.
      by['pool:veiled'] = allPools.filter((p) => p.veiled).length;
      by['pool:shown'] = allPools.filter((p) => p.mesh.visible).length;
      by['pool:chunk:still'] = [...stillSince.values()].filter((v) => performance.now() - v.at > FIT_STILL_MS).length;
      for (const p of allPools) {
        capacity += p.pool.capacity;
        used += p.pool.count;
        const kind = `pool:${kindOf.get(p) ?? 'other'}`;
        by[`${kind}:cap`] = (by[`${kind}:cap`] ?? 0) + p.pool.capacity;
        by[`${kind}:used`] = (by[`${kind}:used`] ?? 0) + p.pool.count;
        by[`${kind}:garbage`] = (by[`${kind}:garbage`] ?? 0) + p.pool.garbage;
        if (p.pool.capacity > 0) by[`${kind}:n`] = (by[`${kind}:n`] ?? 0) + 1;
        // (Platform 31) The vertices of the pools drawn last frame, by kind.
        if (p.mesh.visible) by[`${kind}:drawn`] = (by[`${kind}:drawn`] ?? 0) + p.pool.count;
        for (const e of p.pool.entries.values()) {
          const k = e.key.startsWith('l:') ? e.key.slice(0, e.key.indexOf(':', 2)) : e.key.slice(0, 2);
          by[k] = (by[k] ?? 0) + e.count;
        }
      }
      return { drawCalls, triangles, rebuildMs, rebuild: { ...lastSpent }, pending: pending.size, gpu: { vertices: used, bytes: capacity * VERTEX_BYTES, by } };
    },
    pending: () => pending.size,
    spreadMs: () => spreadMs,

    dispose() {
      clearGhost();
      builders?.terminate();
      builders = null;
      for (const p of allPools) p.dispose();
      for (const d of structures.values()) d.alive = false;
      structures.clear();
      layers.clear();
      items.clear();
      precip.dispose();
      sheetRain?.dispose();
      chartWin?.dispose();
      ghostRT?.depthTexture?.dispose();
      ghostRT?.dispose();
      heightRT.depthTexture?.dispose();
      heightRT.dispose();
      shadeRT.dispose();
      disposeTarget(town);
      if (eye) disposeTarget(eye);
      unpackMaterial?.dispose();
      inkRT?.dispose();
      skyClouds?.dispose();
      blastPass?.dispose();
      smallPass?.dispose();
      airClouds?.dispose();
      slotTex.dispose();
      windTex.dispose();
      noiseTex.dispose();
      lattice?.dispose();
      mistBlocks?.dispose();
      screenGeometry.dispose();
      seaDepthTex?.dispose();
      for (const m of [surfaceMaterial, bareMaterial, moverMaterial, capMaterial, overlayMaterial, paperMaterial, compositeMaterial, inkMaterial, heightMaterial, shadeMaterial, ghostMaterial, ghostComposite]) m.dispose();
      if (persp) for (const m of Object.values(persp)) m?.dispose();      renderer.dispose();
    },
  };

  // ── a profiler for the measuring tools (src/fly/testing/judder.mjs) ─────────────────────────────
  // While on, each render pass is waited for (a one-pixel read) and timed: the split of a frame's GPU
  // time between the passes. The frame itself is then slower than real, so read it for the split.
  let profile: Record<string, number> | null = null;
  let profileAt = 0;
  const px = new Uint8Array(4);
  /**
   * (Platform 25) The world under the mist, not drawn where nothing of it can show. Zoomed out in the builder's view
   * every chunk and silhouette of the chart was drawn (400 draw calls, 2.3 million triangles), though all but what she
   * has seen lies under cloud the composite paints over it whole. A chunk shows (`seenChunks`) where any column of it or
   * of a chunk beside it is seen, lit or near the light's edge, in the field shown or the one a front is leaving, and round
   * the wonders (seen through the cloud) and every ship's clearing; a pool of chunks none of which shows is veiled.
   * Only in the builder's view looking down: at an eye (the helm, fly mode) the cloud has a horizon and all is drawn.
   */
  const VEIL_EDGE = CHUNK;
  let seenAt = { version: NaN, at: -Infinity };
  let seen: Uint8Array | null = null;
  function seenChunks(): Uint8Array | null {
    if (!mist || mist.size !== SIZE_X || mist.size !== SIZE_Z) return null;
    const now = performance.now();
    // Worked out again when the mist changed, at most twice a second (a newly seen column lies within a chunk of one seen).
    if (seen && (seenAt.version === mistVersion || now - seenAt.at < 500)) return seen;
    seenAt = { version: mistVersion, at: now };
    const nx = CHUNKS_X, nz = CHUNKS_Z;
    // (Platform 33) Of the chunks, only those the mist changed in are looked at again: ./mist-fields.ts.
    const raw = mist.showing(CHUNK);
    const out = new Uint8Array(nx * nz);
    for (let cz = 0; cz < nz; cz++)
      for (let cx = 0; cx < nx; cx++) {
        if (!raw[cz * nx + cx]) continue;
        for (let dz = -1; dz <= 1; dz++)
          for (let dx = -1; dx <= 1; dx++) {
            const x = cx + dx, z = cz + dz;
            if (x >= 0 && z >= 0 && x < nx && z < nz) out[z * nx + x] = 1;
          }
      }
    return (seen = out);
  }
  function markChunks(out: Uint8Array, x0: number, z0: number, x1: number, z1: number): void {
    const a = Math.max(0, Math.floor(x0 / CHUNK)), b = Math.min(CHUNKS_X - 1, Math.floor(x1 / CHUNK));
    const c = Math.max(0, Math.floor(z0 / CHUNK)), d = Math.min(CHUNKS_Z - 1, Math.floor(z1 / CHUNK));
    for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) out[z * CHUNKS_X + x] = 1;
  }
  /** Each chunk's pool, by chunk index (allChunks' order). */
  const chunkPoolAt = [...chunkPools.values()];
  const veilShown = new Uint8Array(CHUNKS_X * CHUNKS_Z);
  /** (Tiles 1) The veil is on this frame (the far tiles' visibility reads veilShown: ./tiles/quadtree.ts TileSource). */
  let veilOn = false;
  /** Per page and block: any chunk of it shows through the mist this frame. */
  const pageShown = new Uint8Array(pagesX * pagesZ), blockShown = new Uint8Array(blocksX * blocksZ), vecShown = new Uint8Array(vecsX * vecsZ);
  function veil(): void {
    // (Home 16) And at the opening's eye (./sea-storm.ts `isFilming`): low on the water under a night's cloud, it sees the
    // cloud's bank, not the chart under it; the whole chart drawn behind it was 400 draw calls and 1.5 million triangles a frame.
    const base = streaming && ((!lens && !eyePose) || isFilming()) ? seenChunks() : null;
    if (!base) {
      for (const p of inUse) p.veiled = false;
      veilOn = false;
      return;
    }
    veilOn = true;
    veilShown.set(base);
    // Every ship's clearing (hers and the others'), as the shader parts the cloud round them.
    const r = Math.max(LAMP_REACH, NEAR_CLEAR) + VEIL_EDGE;
    // (Slice 07) The wonders, seen through the cloud; not in the opening film's morning, whose sky holds one lighthouse (./mist.ts wondersNear).
    if (!isFilming()) {
      for (const [x0, z0, x1, z1] of WONDER_BOXES) markChunks(veilShown, x0 - VEIL_EDGE, z0 - VEIL_EDGE, x1 + VEIL_EDGE, z1 + VEIL_EDGE);
      for (const [x0, z0, x1, z1] of TOWER_BOXES) markChunks(veilShown, x0, z0, x1, z1);
    }
    if (lamp) markChunks(veilShown, lamp.x - r, lamp.z - r, lamp.x + r, lamp.z + r);
    for (const o of others) markChunks(veilShown, o.x - o.reach - VEIL_EDGE, o.z - o.reach - VEIL_EDGE, o.x + o.reach + VEIL_EDGE, o.z + o.reach + VEIL_EDGE);
    for (let i = 0; i < chunkPoolAt.length; i++) chunkPoolAt[i]!.veiled = veilShown[i] === 0;
    // (Tiles 1) A page or block with no chunk showing is not visible to the cut (selectTiles), so it is not drawn.
    pageShown.fill(0);
    blockShown.fill(0);
    vecShown.fill(0);
    let h = 0;
    for (let cz = 0; cz < CHUNKS_Z; cz++)
      for (let cx = 0; cx < CHUNKS_X; cx++) {
        if (!veilShown[cz * CHUNKS_X + cx]) continue;
        h = (Math.imul(h, 31) + cz * CHUNKS_X + cx) | 0;
        pageShown[pageOf(cx, cz)] = 1;
        blockShown[(cz >> BLOCK) * blocksX + (cx >> BLOCK)] = 1;
        vecShown[(cz >> VEC) * vecsX + (cx >> VEC)] = 1;
      }
    veilHash = h;
  }
  /** (Tiles 1) What the veil shows, as one number (a change runs the cut again). */
  let veilHash = 0;

  /**
   * (Platform 35) A chunk drawn before the shapes that stand in it were worked out (on a phone the far ones come one after
   * another): there is nothing on it, and shown in place of the coarse tile over it a wonder was gone for a second.
   */
  const drawnBare = (k: number): boolean => {
    if (tileLevel(k) !== 0) return false;
    const x = tileX(k), y = tileY(k), at = chunkKeyAt[y * CHUNKS_X + x]!;
    return (byChunk.get(at)?.length ?? 0) > 0 && !finePools[pageOf(x, y)]?.pool.entries.get(`f:s:${at}`)?.count;
  };
  /** (Tiles 1) What the cut reads of each tile (./tiles/quadtree.ts). */
  const tileSource: TileSource = {
    visible: (k) => {
      if (!veilOn) return true;
      const L = tileLevel(k), x = tileX(k), y = tileY(k);
      return L === 0 ? veilShown[y * CHUNKS_X + x] === 1 : L === PAGE ? pageShown[y * pagesX + x] === 1 : L === VEC ? vecShown[y * vecsX + x] === 1 : blockShown[y * blocksX + x] === 1;
    },
    ready: (k, idx) => (tiles.state[idx]! >= TILE.ready && !(phone && tiles.state[idx] === TILE.stale && drawnBare(k))) || (tileLevel(k) === 0 && wholeAt[tileY(k) * CHUNKS_X + tileX(k)] === 1),
    stale: (_k, idx) => tiles.state[idx] === TILE.stale,
    mustRefine: (k) => {
      const L = tileLevel(k), x = tileX(k), y = tileY(k);
      return L === PAGE ? fullInPage[y * pagesX + x]! > 0 : L === VEC ? fullInVec[y * vecsX + x]! > 0 : L === BLOCK ? fullInBlock[y * blocksX + x]! > 0 : false;
    },
    error: (k, idx) => {
      const e = tiles.error[idx]!;
      const L = tileLevel(k);
      if (L === 0) return 0;
      // (Before it is built: the page's grid error, the vector tiles' tolerance.)
      return Math.max(TILE_ERROR_FLOOR, Number.isNaN(e) ? (L === PAGE ? (PAGE_STEP - 1) * Math.SQRT2 : L === VEC ? VEC_TOL : BLOCK_TOL) : e);
    },
  };
  const tileView: TileView = { perspective: false, x: 0, y: 0, z: 0, focal: 0, pxPerCol: 1 };
  /** What the last cut was made from (selectTiles). */
  const cutAt = { version: -1, states: -1, veil: -2 };
  /**
   * (Tiles 1) This frame's cut through the far tiles: which pages show their chunks, which their coarse mesh, which
   * blocks are drawn. Not while the map covers the world (nothing of it is drawn, and its far zoom would coarsen all).
   */
  function selectTiles(): void {
    if (!streaming || !shape) return;
    if (chartingNow() && mapSw.on) return;
    const t0 = performance.now();
    const persp = lens !== null;
    const x = lens ? lens.eye[0] : shown.target[0], y = lens ? lens.eye[1] : 0, z = lens ? lens.eye[2] : shown.target[2];
    const focal = lens ? lens.focal : 0, px = lens ? 0 : height / (2 * frame.halfH);
    // The cut is the same while nothing it reads moved: the tiles' states, the veil, and the view (an eye a couple of
    // columns along, a zoom by a hundredth, changes no tile's error by more than the hysteresis would hide). The
    // orthographic view's error is the same over the whole chart, so panning it alone needs no new cut.
    const v = tileView;
    const same =
      tree.coarse === (given()?.coarse ?? 1) && cutAt.version === tiles.version && cutAt.states === tileStates && cutAt.veil === (veilOn ? veilHash : -1) && v.perspective === persp &&
      (persp ? Math.hypot(v.x - x, v.y - y, v.z - z) < 2 && Math.abs(v.focal - focal) <= v.focal * 0.01 : Math.abs(v.pxPerCol - px) <= v.pxPerCol * 0.01);
    if (same) return;
    cutAt.version = tiles.version;
    cutAt.states = tileStates;
    cutAt.veil = veilOn ? veilHash : -1;
    v.perspective = persp;
    v.x = x;
    v.y = y;
    v.z = z;
    v.focal = focal;
    v.pxPerCol = px;
    tree.coarse = given()?.coarse ?? 1;
    tree.select(tileSource, tileView);
    tileCount.cuts++;
    tileFrame++;
    pageFine.fill(0);
    pageCoarse.fill(0);
    blockOn.fill(0);
    vecOn.fill(0);
    tileCount.drawn0 = tileCount.drawn2 = tileCount.drawn3 = tileCount.drawn4 = 0;
    for (let n = 0; n < tree.drawnCount; n++) {
      const k = tree.drawn[n]!, L = tileLevel(k), x = tileX(k), y = tileY(k);
      tiles.touch(k, tileFrame);
      if (L === 0) tileCount.drawn0++;
      else if (L === PAGE) tileCount.drawn2++;
      else if (L === VEC) tileCount.drawn3++;
      else tileCount.drawn4++;
      if (L === 0) {
        const pg = (y >> PAGE) * pagesX + (x >> PAGE);
        if (pageFine[pg]) continue;
        pageFine[pg] = 1;
      } else if (L === PAGE) pageCoarse[y * pagesX + x] = 1;
      else if (L === VEC) vecOn[y * vecsX + x] = 1;
      else blockOn[y * blocksX + x] = 1;
      // The tiles that would stand in for it are kept too (once a page: its chunks share them).
      for (let p = tree.parent(k); p >= 0; p = tree.parent(p)) tiles.pin(p, tileFrame);
    }
    tileCount.holes += tree.holes;
    layGaps(tree.missing);
    const show = (list: (PoolMesh | null)[], on: Uint8Array): void => {
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (!p) continue;
        const off = on[i] === 0;
        if (p.off !== off) {
          p.off = off;
          tilesSwapped = true;
          tileCount.swaps++;
        }
      }
    };
    show(finePools, pageFine);
    show(coarsePools, pageCoarse);
    show(vecPools, vecOn);
    show(blockPools, blockOn);
    tileCount.selectMs = performance.now() - t0;
    tileCount.selectMax = Math.max(tileCount.selectMax, tileCount.selectMs);
  }

  /** (Platform 25) A uniform's value as numbers, into `out` (a texture by its id and version). */
  function keyOf(out: number[], v: unknown): void {
    if (typeof v === 'number') out.push(v);
    else if (typeof v === 'boolean') out.push(v ? 1 : 0);
    else if (v === null || v === undefined) out.push(-1);
    else if (v instanceof THREE.Vector2) out.push(v.x, v.y);
    else if (v instanceof THREE.Vector3) out.push(v.x, v.y, v.z);
    else if (v instanceof THREE.Vector4 || v instanceof THREE.Quaternion) out.push(v.x, v.y, v.z, v.w);
    else if (v instanceof THREE.Color) out.push(v.r, v.g, v.b);
    else if (v instanceof THREE.Texture) out.push(v.id, v.version);
    else if (v instanceof THREE.Matrix3 || v instanceof THREE.Matrix4) for (const e of v.elements) out.push(e);
    else if (Array.isArray(v) || ArrayBuffer.isView(v)) {
      const a = v as ArrayLike<unknown>;
      for (let i = 0; i < a.length; i++) keyOf(out, a[i]);
    }
    // Anything else: never the same twice, so the map is drawn.
    else out.push(NaN);
  }
  /**
   * (Platform 25) The map shows just what it showed when last drawn (mapLast): its uniforms but the clock and the
   * wind's carry, the marks as laid, the screen, no painting under way; and the cloud's drift since less than
   * MAP_STILL_PX of a pixel. Otherwise it is drawn, and what it read is kept.
   */
  function mapUnchanged(pass: WorldMapPass, seconds: number): boolean {
    const now = mapLast.now;
    now.length = 0;
    for (const name in pass.uniforms) {
      if (name === 'uMistTime') continue;
      const v = pass.uniforms[name]!.value;
      // The wind's carry (x, z) is the drift, below; its fog and rain are read.
      if (name === 'uMistSky') now.push((v as THREE.Vector4).z, (v as THREE.Vector4).w);
      else keyOf(now, v);
    }
    now.push(width, height, pixelRatio, superSample);
    for (const m of mapMarks?.laid() ?? []) now.push(m.x, m.y, (m as { heading?: number }).heading ?? 0, m.count);
    // A painting under way (and the frame after it ends: its last rows go up in the frame it finishes) is drawn.
    if (pass.busy()) mapLast.quiet = 0;
    else mapLast.quiet++;
    const key = mapLast.key;
    let same = mapLast.drawn && mapLast.quiet > 2 && key.length === now.length;
    for (let i = 0; same && i < now.length; i++) same = key[i] === now[i];
    if (same) {
      const dt = Math.max(0, seconds - mapLast.seconds);
      const cols = Math.hypot(mistDrift[0] - mapLast.drift[0], mistDrift[1] - mapLast.drift[1]) + dt * (EDGE_DRIFT + (mistUniforms.uSeaHeavy.value.x > 0 ? SWELL_DRIFT : 0));
      const px = cols * (compositeUniforms.uCss.value as number) * pixelRatio * superSample;
      if (px < MAP_STILL_PX) return true;
    }
    mapLast.key = now;
    mapLast.now = key;
    mapLast.drift[0] = mistDrift[0];
    mapLast.drift[1] = mistDrift[1];
    mapLast.seconds = seconds;
    mapLast.drawn = true;
    return false;
  }

  /**
   * (Platform 33) The card's own time by pass, over the game's own frames (tools/frame-stutter.mjs --gpu): a timer query
   * from each mark to the next, nothing waited for. `gpuTimes` holds the finished frames' passes (ms); null while off.
   */
  let gpuTimes: Record<string, number>[] | null = null;
  let gpuFrame: Record<string, number> | null = null;
  let gpuQuery: WebGLQuery | null = null;
  const gpuWaiting: { q: WebGLQuery; name: string; into: Record<string, number>; last: boolean }[] = [];
  function markGpu(name: string | null): void {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as { TIME_ELAPSED_EXT: number } | null;
    if (!ext || !gpuTimes) return;
    if (name === null) {
      while (gpuWaiting.length && gl.getQueryParameter(gpuWaiting[0]!.q, gl.QUERY_RESULT_AVAILABLE)) {
        const w = gpuWaiting.shift()!;
        w.into[w.name] = (w.into[w.name] ?? 0) + (gl.getQueryParameter(w.q, gl.QUERY_RESULT) as number) / 1e6;
        gl.deleteQuery(w.q);
        if (w.last) gpuTimes.push(w.into);
      }
      gpuFrame = {};
    } else if (gpuQuery && gpuFrame) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      gpuWaiting.push({ q: gpuQuery, name, into: gpuFrame, last: name === 'end' });
      gpuQuery = null;
    }
    if (name !== 'end' && gpuWaiting.length < 200) {
      gpuQuery = gl.createQuery();
      if (gpuQuery) gl.beginQuery(ext.TIME_ELAPSED_EXT, gpuQuery);
    }
  }
  function mark(name: string | null): void {
    if (gpuTimes) markGpu(name);
    if (!profile || name === 'end') return;
    const gl = renderer.getContext();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const now = performance.now();
    if (name) {
      profile[name] = (profile[name] ?? 0) + (now - profileAt);
      profile[`${name}#`] = (profile[`${name}#`] ?? 0) + 1;
    } else profile['frames#'] = (profile['frames#'] ?? 0) + 1;
    profileAt = now;
  }
  // The same over the game's own frames (tools/perf.mjs): on with true; false returns the milliseconds
  // summed per pass, with how many times each pass ran (`<pass>#`) and the frames (`frames#`).
  // The map's marks as laid last (tools: CSS pixels, ids).
  (view as TownView & { mapMarks(): readonly { id: string; x: number; y: number; art: string; count: number }[] }).mapMarks = () => mapMarks?.laid() ?? [];
  // (Tools: how many shader programs exist, to see a compile on the way back from the map.)
  (view as TownView & { glPrograms(): number }).glPrograms = () => renderer.info.programs?.length ?? 0;
  // (Tools: how many raindrops and flakes were drawn last frame.)
  (view as TownView & { precipShown(): number }).precipShown = () => precip.shown;
  // (Tools: the mist's state: whether a light is spreading, what it is easing, and the explored channel at a
  // column as the field holds it, as the picture shows it, and in the field before the spread.)
  (view as TownView & { mistDebug(x: number, z: number): object }).mistDebug = (x, z) => {
    const i = (Math.floor(z) * (mistTex?.image.width ?? 1) + Math.floor(x)) * 4 + 1;
    return { spread: !!mist?.spread, version: mistVersion, ease: mistEase?.rect, field: mist?.field[i], shown: mistEase?.shownOf([Math.floor(x), Math.floor(z), Math.floor(x) + 1, Math.floor(z) + 1])[1], old: mist?.old[i], mask: mist?.bytes[Math.floor(z) * (mistTex?.image.width ?? 1) + Math.floor(x)] };
  };
  (view as TownView & { profileLive(on: boolean): Record<string, number> | null }).profileLive = (on) => {
    const got = profile;
    profile = on ? {} : null;
    return got;
  };
  (view as TownView & { profileGpu(on: boolean): Record<string, number>[] | null }).profileGpu = (on) => {
    const got = gpuTimes;
    gpuTimes = on ? [] : null;
    if (!on) gpuQuery = null;
    return got;
  };
  /** (Platform 33, tools) The pools of the scene by kind, to see what is drawn and what it weighs. */
  (view as TownView & { debugPools(): [string, PoolMesh][] }).debugPools = () => [['dynamic', dynamic], ['movers', movers], ['haze', haze], ...[...chunkPools].map(([k, p]): [string, PoolMesh] => [`chunk ${k}`, p]), ...([['page', coarsePools], ['block', blockPools], ['vec', vecPools]] as const).flatMap(([n, l]) => l.flatMap((p, i): [string, PoolMesh][] => (p ? [[`${n} ${i}`, p]] : [])))];
  /** (Platform 33, tools) The grounding picture drawn again now, whole or where it is out of date; its shade's texels. */
  (view as TownView & { debugGround(whole: boolean, read?: boolean): Uint8Array | null }).debugGround = (whole, read = true) => {
    if (whole && patch) patch.all = true;
    drawGround();
    if (!read) return null;
    const out = new Uint8Array(shadeRT.width * shadeRT.height * (wideMap ? 2 : 4));
    renderer.readRenderTargetPixels(shadeRT, 0, 0, shadeRT.width, shadeRT.height, out);
    return out;
  };
  (view as TownView & { profilePasses(frames: number, signals: Signals): Record<string, number> }).profilePasses = (frames, signals) => {
    profile = {};
    for (let i = 0; i < frames; i++) view.render(signals);
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(profile)) if (!k.endsWith('#')) out[k] = +(v / frames).toFixed(2);
    profile = null;
    return out;
  };
  return view;
}
