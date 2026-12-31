// FROZEN CONTRACT (Stage 0). Do not edit; see docs/swarm/CONTRACTS.md.
//
// The view: the one object the app, the UI, life, the screenshot page and the
// benchmark use to put a town on a canvas. The Look owner implements it in
// src/render/index.ts (`createTownView`); everyone else codes against this.
//
// Who does what with the camera: the VIEW owns the camera's state and maths
// (pose, clamping, projection). The UI owns input: it turns drags, pinches
// and wheel events into orbit / pan / zoomBy calls.

import type { CellKey } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import type { LifeStage, Signals } from '@/life/api';
import type { DressingPlan, ShapePlan, StructureId } from '@/resolve/plan';
import type { ChartAsk, ChartPicture } from './chart-window';
import type { MapMark } from './mapmarks';
import type { PieceMaker } from './pieces';

/** Orthographic orbit camera. Scenario cameras use the same shape. */
/** The Lights: what the view is given of the mist (setMist). */
export interface MistMask {
  size: number;
  /** A byte a column, row-major: 0 unknown, 1 seen, 2 clear, 3 seen in an area discovered. */
  bytes: Uint8Array;
  version: number;
  lights?: readonly { x: number; z: number; great?: boolean; id?: string }[];
  goal?: { x: number; z: number };
  /**
   * Finds (Stage 2): a mark per find the player has found, for the map's pins (src/life/lights/finds/finds.ts
   * `FindMark`): its column and kind. Drawn by the interface as pins over the map until the map draws them.
   */
  marks?: readonly { id: string; x: number; z: number; kind: 'wreck' | 'ruin' | 'beacon' | 'beacon-lit' | 'timber'; name?: string; done?: boolean }[];
  /** The finds (columns): each shows on the map as a pin once the ground under it has been seen. */
  finds?: readonly { x: number; z: number }[];
  /** Towns (Stage 3): a survivor town not yet met: a thin wisp of smoke over the mist where it is, faint on the map. */
  smoke?: readonly { x: number; z: number }[];
  /**
   * Stage 3 (Interface): the survivor towns on the map (./mapmarks.ts): a met town as its banner with its name
   * beside it (tapped: `town:<id>`), one not yet met as its smoke where it shows (`smoke:<id>`). Absent: none.
   */
  towns?: readonly { id: string; x: number; z: number; name: string; met: boolean }[];
  /** Stage 3 (Interface): where a raid under way comes from (a longship on the map), or null. */
  raid?: { x: number; z: number } | null;
  /**
   * Stage 5a (Nations): a nation's fort once its ground is explored, drawn with its name (tapped: `fort:<id>`), and
   * an assault's sail under way (where its lead is, turned to its heading: degrees, 0 north, growing to the west).
   */
  forts?: readonly { id: string; x: number; z: number; name: string; beaten: boolean }[];
  sails?: readonly { x: number; z: number; heading: number }[];
  /** (Neighbours 06) Nations heard of and not yet met: a soft smudge of her red on her side of the mist (columns). */
  smudges?: readonly { id: string; x: number; z: number }[];
}

export interface CameraPose {
  /** Degrees about the vertical axis. 0 looks north (toward −z); 90 looks west (toward −x). */
  yaw: number;
  /** Degrees above the horizon, clamped to 10–85 so you cannot look from under the island. */
  pitch: number;
  /** 1 fits the whole 48-column map in the view's height; 3 shows a third of it. */
  zoom: number;
  /** The point looked at, in GRID units: [x, level, z] (level is multiplied by CELL_H). */
  target: readonly [number, number, number];
}

/**
 * Added by Fly: a perspective eye (fly mode, design section 7). World units, not grid levels.
 * yaw as CameraPose (0 looks north, toward −z; 90 looks west); pitch in degrees above the horizon
 * (negative looks down); fov the vertical field of view in degrees.
 */
export interface EyePose {
  eye: readonly [number, number, number];
  yaw: number;
  pitch: number;
  fov: number;
  /**
   * (Platform 24) A glide's eye (into or out of a job, fly mode's way in and out): where a big world's stream centres
   * while it is drawn, and how far the eye's height lifts it (./stream.ts eyeFocus, liftOf). Without it the stream
   * centres a little ahead of the eye. A dolly zoom's eye stands thousands of columns back: centred on it, every chunk
   * near the view went back to its silhouette and was built again, most of it in one frame, at the glide's end.
   */
  stream?: readonly [x: number, z: number, lift: number];
  /** (Fighting 36) The eye leaned over to its right (degrees): a missile's turn. Left out: level. */
  roll?: number;
  /**
   * (Slice 08) How much of the picture is the drawn map, 0 to 1: laid on the sea as this eye sees it, so a view that leaves
   * the map for the world (and comes back to it) goes in one move. At 1 nothing else is drawn.
   */
  map?: number;
}

export interface Ray {
  /** World space. */
  origin: Vec3;
  /** Unit length. */
  dir: Vec3;
}

/** The ghost preview (design section 7). */
export interface Ghost {
  /** The what-if plan from StagedResolver.preview(). */
  plan: ShapePlan;
  /** Structures of that plan to draw translucent (the new piece, without decorations). */
  show: readonly StructureId[];
  /** Auto neighbours whose resolved kind would change: these shimmer. */
  shimmer?: readonly CellKey[];
  /** An illegal target: drawn as a red outline instead of a piece. */
  refuse?: CellKey;
  /** Empire, over the mist while pressed: the refused cell as a soft red tint on its floor, not the wire frame. */
  refuseSoft?: boolean;
  /**
   * (Sea 31) Empire: the shown pieces wear the moving parts life hangs on them (a Windmill's cap and sails, drawn as
   * actors at its 'mill-hub', so its ghost was a faint white stub). Free build never sets it: its ghost is as it was.
   */
  dress?: boolean;
}

export interface ViewStats {
  drawCalls: number;
  triangles: number;
  /** Milliseconds the last setTown / setDressing spent rebuilding geometry. */
  rebuildMs: number;
  /**
   * Added by Look. Where the last setTown / setDressing spent that time, in milliseconds, so a slow
   * rebuild can be laid at the right door: `generators` is time inside structure generators (and the
   * parts they call), `layers` inside layer hash() and build(), `parts` inside prop and actor parts,
   * `view` everything the renderer itself did (packing into pools, layout, bookkeeping). `structures`
   * and `vertices` count what was rebuilt.
   */
  rebuild?: { generators: number; layers: number; parts: number; view: number; structures: number; vertices: number };
  /** Added for mischief. Structures whose new drawing is still waiting (setTown's `spread`); their old one shows meanwhile. */
  pending: number;
  /**
   * Added by World 02. The geometry the view holds on the graphics card: vertices in use, and the bytes of the
   * buffers that hold them (with their room to grow).
   */
  gpu?: { vertices: number; bytes: number; by?: Record<string, number> };
}

export interface ViewOptions {
  /** Device pixel ratio cap; default min(devicePixelRatio, 2). */
  pixelRatio?: number;
  /** Keep the drawing buffer readable (screenshots, postcard export). Default false. */
  preserveDrawingBuffer?: boolean;
  /** Added by Platform 33 (Empire). False: the opening's storm is not told in this visit, so its code is left out of the sea from the start. */
  storm?: boolean;
  /** Added by Platform 33 (Empire). Where the opening's storm will come in, if it may be told: round it the sea stays cut small, to be lifted. */
  stormAt?: { x: number; z: number };
  /** Added by Platform 33 (Empire): smaller steps between the sharp levels (./quality.ts `qualityLevels`). */
  fineLevels?: boolean;
  /** (Platform 35) The world is drawn in full only this near (columns), not NEAR (./stream.ts): a phone. */
  near?: number;
  /**
   * Added by Look (Stage 1). Where the ink lines are computed: 'full' at the
   * canvas resolution, 'half' at half of it (softer lines, far cheaper; the
   * phone fallback of design section 14). Default 'auto': 'half' on a small
   * touch screen, 'full' elsewhere.
   */
  ink?: 'auto' | 'full' | 'half';
  /**
   * Draw the town into one packed target (src/render/packed.ts). Default: only where the browser draws
   * through Direct3D (Windows). For the tests.
   */
  packed?: boolean;
}

export interface TownView {
  readonly canvas: HTMLCanvasElement;
  /** How life moves things. */
  readonly stage: LifeStage;

  /**
   * Shows a town. Rebuilds only what changed (by structure, layer-chunk and
   * prop hash). Pass `dressing: null` right after an edit; the previous
   * props stay until setDressing delivers the new ones.
   *
   * Added for mischief: with `spread`, changed structures already drawn are rebuilt a few a frame
   * (within REBUILD_BUDGET_MS, in frames that run no setTown or setDressing) and keep their old
   * drawing until then. New and removed structures and the layers still change at once. Without
   * it, anything still waiting is rebuilt now. `'waiting'` (the player's own edit) builds everything
   * it changed now but leaves what was already waiting, and kept its cells and edges, waiting.
   */
  setTown(shape: ShapePlan, dressing: DressingPlan | null, opts?: { spread?: boolean | 'waiting' }): void;
  /** Delivers the dressing for the shape last passed to setTown. */
  setDressing(dressing: DressingPlan, spread?: boolean): void;
  /**
   * (Platform 41) With `spread`, a big map's dressing that only adds districts gives its new things their places a few at a time:
   * each call some of them, false once all have one (setTown and setDressing give the rest theirs first). Life is told after that.
   */
  dressMore?(whole?: boolean): boolean;
  /**
   * Makes the meshes of what the dressing just delivered shows. A prop or actor is drawn only once it is
   * seen (life hides some as it syncs: the festival's lights, the plan's own people), so call this after
   * life.sync to pay for it there; render() draws whatever is left.
   */
  drawSeen?(): void;
  /** (World 19) Empire: the level the steep rock of a column is drawn at, 0 where it is not rock (src/gen/terrain/crag.ts). */
  rockAt?(x: number, z: number): number;
  setGhost(ghost: Ghost | null): void;
  /** (Platform 33) Who draws a big world's pieces off the page's thread (./pieces.ts); null: the view does. */
  setPieces?(maker: PieceMaker | null): void;

  getCamera(): CameraPose;
  /** Sets any part of the pose (values are clamped). */
  setCamera(pose: Partial<CameraPose>): void;
  /** Turns the camera by degrees. */
  orbit(dYaw: number, dPitch: number): void;
  /** Slides the target so the picture moves by this many CSS pixels. */
  pan(dxPixels: number, dyPixels: number): void;
  /** Multiplies zoom, keeping the point under (x, y) CSS pixels fixed if given. */
  zoomBy(factor: number, x?: number, y?: number): void;
  /**
   * Added by Empire's navigation (src/ui/nav.ts): the camera moved as a map while the sea is open. Free
   * build never calls it.
   */
  nav?: ViewNav;
  /** The world-space ray under a point of the canvas, in CSS pixels from its top-left. */
  screenToRay(x: number, y: number): Ray;
  /** CSS pixel position of a world point. */
  worldToScreen(p: Vec3): [number, number];

  /**
   * Added by Fly. Draws from a perspective eye instead of the orbit camera (fly mode), or goes back
   * to the orbit camera with null. The orbit pose (getCamera) is left untouched, so leaving fly mode
   * shows exactly the view that was there before. screenToRay and worldToScreen keep to the orbit camera.
   */
  setEyeCamera(pose: EyePose | null): void;
  /** The perspective eye drawn from now, or null while the orbit camera draws. */
  getEyeCamera(): EyePose | null;
  /**
   * Added by Fly. Gets the perspective eye ready ahead of time (its shaders compiled, its target
   * made), so the first take-off does not stall a frame. Call when the page is idle; harmless twice.
   * Resolves once the shaders are ready (never rejects).
   */
  prepareEye?(): Promise<void>;
  /**
   * Added by the lights (Lighthouses 10). The eye is about to be shown a far place: its silhouettes, `reach` columns
   * round (x, z), are built now by the workers, and kept a while, so it stands whole as it is seen.
   */
  expectAt?(x: number, z: number, reach: number): void;
  /**
   * Added by the lights (Platform 33). Said each frame while it is so: the view is about to be set down at (x, z) (she wakes
   * at home after a sinking). What stands near it is built ahead, a little a frame, so it is whole when it is shown.
   */
  aheadAt?(x: number, z: number, reach?: number): void;
  /** Added by the lights (Slice 06). All within `aheadAt`'s reach (40 columns unless said) stands built in full. */
  aheadWhole?(): boolean;
  /** The place `expectAt` was told of, for that while; null: none (its shapes are worked out first: src/app/main.ts). */
  expecting?(): { x: number; z: number } | null;
  /** (Fighting 36) All that `expectAt` asked for has its shapes (nothing asked for: true). */
  expectWhole?(): boolean;
  /**
   * (Platform 38) What `drawAhead` left for later is drawn once now, a few a call, and the card given time to have done with it: for a
   * moment when nothing on the page is seen to move. Whether all of it is done.
   */
  drawRest?(): boolean;
  /** (Platform 44) Whether the last `render` drew: on Direct3D it leaves the picture there was while the shaders it needs are still built. */
  drew?(): boolean;
  /**
   * Gets the held piece's ghost ready ahead of time (its two shaders compiled), so the first hover
   * does not stall a frame. Call when the page is idle; harmless twice.
   */
  prepareGhost?(): void;
  /**
   * Added by Platform 33 (Empire). What later first shows itself in the middle of play (the helm's eye, the piece in hand,
   * the map, rain, a step of the sharpness) is drawn once behind the loader, which waits for it (`started`): the first
   * drawing of a shader stops the picture for 60 to 400 ms (src/render/first-draws.ts). Call before the first frame.
   */
  drawAhead?(o: { /** The pointer hovers: the piece in hand is shown under it. */ hover: boolean }): void;
  /**
   * False while the first frame is still waiting for its shaders to be built (Windows: seconds, in the
   * background): render draws nothing until then. Absent or true: what render drew is on screen.
   */
  started?(): boolean;
  /**
   * False where building a shader stops the page for seconds and cannot be done in the background (Firefox
   * on Windows): there, the shaders that many never need (fly mode's, the bare trees') are left until they
   * are needed. Absent or true: they are built ahead, while the page is idle.
   */
  buildsAhead?(): boolean;

  /**
   * Added for the quality governor (src/render/quality.ts). How sharp the page is drawn: the levels
   * this view has, sharpest first, and the one in use. A view made with a fixed pixel ratio or ink
   * has one level.
   */
  quality?(): { level: number; levels: { pixelRatio: number; superSample: number; halfInk: boolean; rough?: true }[] };
  /** Dev (F8, src/app/caught.ts): every drawn face standing over a point of the sea, read back from the card. Slow. */
  covers?(x: number, z: number): { pool: string; key: string; y: number; slot: number; pattern: number; colour: number[]; vertices: number; face: number[]; matrix: number[] }[];
  /** The graphics driver's name, as the browser tells it ('' where it does not). */
  gpu?(): string;
  /** (Platform 14.) The column the world streams in round (a little ahead of an eye, or the middle of the view). */
  streamFocus?(): [number, number];
  /** (Platform 31) Zoomed out in the builder's view: the world drawn from its tiles, nothing built in full or dressed for it. */
  tiled?(): boolean;
  /** Changes to a level (an index into quality().levels). */
  setQuality?(level: number): void;
  /**
   * (Slice 11) While the opening film is over the page: drawn with at most so many pixels, never finer than its level and never
   * super-sampled; null: at its level again.
   */
  setFilmPixels?(most: number | null): void;
  /**
   * (Platform 33) What drawing a frame took the graphics card (ms), handed over a few frames later for one frame in a few
   * (./card-clock.ts), from now on. False: this browser does not tell.
   */
  onCardTime?(told: (ms: number) => void): boolean;
  /**
   * (Platform 33) Called in frames when nothing moves and nobody is at the page: what is made once, at its first use, and
   * holds that frame up (the room for the map's tiles) may be made in this one.
   */
  makeAhead?(): void;
  /**
   * The Lights (docs/lights/CONTRACTS.md): the mist over what no light reaches, from the Light owner's mask
   * (a byte a column, row-major, size × size: 0 unknown, 1 seen, 2 clear). Redrawn only when `version`
   * changes. Null (Free build, and until a mask is given) draws no mist at all. `lights` (optional): the
   * player's lights (the landing's fire has id 'fire'): a change of light spreads from the lamp that
   * changed, and each is marked on the flat map. `goal` (optional): the Great Lighthouse's column, hinted
   * on the map.
   */
  setMist?(mask: MistMask | null): void;
  /**
   * The Lights (Voyage): the lamp the boat carries, where she is now and her heading (degrees, 0 north,
   * growing to the west), or null while she is wrecked. Every frame: a soft clearing of the mist round her
   * (no border, nothing owned, nothing on the map but her own mark), and her mark on the map.
   */
  setLamp?(at: { x: number; z: number; heading?: number } | null): void;
  /**
   * Other ships parting the cloud as they go (the player's cogs on their routes, a visiting trader's cog): each
   * a clearing of `reach` columns (8 if not said) round it, every frame; at most three beside the boat.
   * Marking their tracks explored is the caller's (the light field).
   */
  setLamps?(ships: readonly { x: number; z: number; heading?: number; reach?: number }[]): void;
  /** The find whose mark on the map is under (x, y) CSS pixels, or null (nothing there, or the map not shown). */
  markAt?(x: number, y: number): string | null;
  /**
   * (Sea 26) The helm's small chart: the world map's own painting with its mist, straight down and north up, round
   * (x, z) over `span` columns, drawn into `px` pixels a side and handed to `done` a frame or two later (the latest
   * ask only; copy its pixels at once). False: no map in this world (Free build).
   */
  chart?(ask: ChartAsk, done: (p: ChartPicture) => void): boolean;
  /** (Sea 26) The marks the map draws now (mapmarks.ts `marksOfMask`: home, the great lights, the finds, the towns). */
  chartMarks?(): readonly MapMark[];

  /** Match the canvas's CSS size. Call on window resize. */
  resize(width: number, height: number): void;
  /** Draws one frame. Reads time of day and wind from `signals`; never reads the clock itself. */
  render(signals: Signals): void;
  stats(): ViewStats;
  /** (Look 07, tools) How deep the eye is in a cloud of the world (0 to 1) how many cards of them are drawn, and where the nearest with body is. */
  airNow?(): { inside: number; cards: number; body: readonly [number, number, number] | null } | null;
  /** Added for mischief. ViewStats.pending without making the stats: cheap enough to ask every frame. */
  pending(): number;
  /** Milliseconds the last frame spent on those waiting rebuilds (held to a budget, src/render/rebuild-budget.ts). */
  spreadMs?(): number;
  dispose(): void;
}

/** The orbit camera, moved as a map (TownView.nav): what is shown, and moves that are not eased. */
export interface ViewNav {
  /** The player's pose as shown this frame (the goal is getCamera()). */
  shown(): CameraPose;
  /** The pose drawn for a pose of the player's: risen overhead and turned north as the map takes over (the pose itself in the 3D view). */
  drawn(pose: CameraPose): CameraPose;
  /** Sets the goal and the shown pose at once (a glide's step): unlike setCamera it is not a cut, so the map's change runs its course. */
  put(pose: CameraPose): void;
  /**
   * The change between the 3D view and the map (src/render/sea/plan.ts): heading for the map or not, how far
   * it has got (0 the 3D view, 1 the map), and whether it is under way.
   */
  map(): { on: boolean; k: number; moving: boolean };
  /**
   * The pointer a zoom was made about (CSS pixels), or null: if the change to or from the map starts within a
   * moment of it, the ground under that point is kept under it all the way through.
   */
  hold(x: number, y: number): void;
  hold(none: null): void;
  /** Sets the goal only: the shown pose eases to it (values are clamped). */
  aim(pose: CameraPose): void;
  /** Moves the goal's target and the shown pose's by the same amount (columns, levels, columns): a pan that does not lag. Clamped. */
  move(dx: number, dy: number, dz: number): void;
  /** The canvas's size in CSS pixels. */
  size(): { width: number; height: number };
}

/** The signature of `createTownView` in src/render/index.ts. */
export type CreateTownView = (canvas: HTMLCanvasElement, opts?: ViewOptions) => TownView;
