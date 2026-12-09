// Empire's giant map on screen (design sections 8.1, 8.3 and 9.5; docs/empire/CONTRACTS.md 3.6): the
// view's `sea`. To the engine the sea is a lattice of ordinary 48 × 48 regions; here it is one
// unbroken sea with every island in view standing on it, and, drawn far enough back, the paper the
// whole world sits on turned into a sea chart.
//
// The view (../index.ts) makes one of these with every view and calls into it only once `open()` has
// been called: until then nothing here exists on the graphics card, and Free build draws byte for byte
// what it always drew. Once open:
//
//   the page wears SEA twins of its materials (../shaders/sea.ts): the slab's sides wash away, one sea
//   runs to the horizon (`plane`), a shade deeper along the channels
//   each other region is a RegionDrawing (./region.ts) at a detail chosen within the budgets
//   (./plan.ts), with its own grounding picture while it is drawn in full
//   the camera may roam the whole sea and draw back to the chart (camera.ts SeaBounds, plan.ts)
//   vessels, floating things, the chart and the stages of awake regions are in their own files
//
// Render space throughout: the focus region's corner is the origin.

import * as THREE from 'three';
import { SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { REGION, type ChartPicture, type Floating, type RegionId, type SeaView, type Vessel } from '@/empire/api';
import type { LifeStage, Signals } from '@/life/api';
import type { ShapePlan } from '@/resolve/plan';
import type { Terrain } from '@/core/world';
import { PALETTE } from '@/style/palette';
import { TERRAIN } from '@/style/terrain';
import { MeshBuilder } from '@/gen/mesh';
import type { CameraPose } from '../api';
import type { SeaBounds } from '../camera';
import type { PoolMesh } from '../poolmesh';
import type { SlotTable } from '../slots';
import { createChartPainter, inkedMask, MASK_TEXELS } from './chart';
import { createFleet, MIST_BANK, type Fleet } from './fleet';
import { CHART_COLS, CHART_MARGIN } from './chart-space';
import { rand } from '@/core/rand';
import { createSeaPlane, type SeaPlane } from './plane';
import { BUDGET_DESKTOP, BUDGET_PHONE, flatAmount, flatFade, flatPose, flatTurn, knownBounds, planDetail, rayOnSea, regionAt, revealDistance, revealFront, revealSlab } from './plan';
import { createFlatMap, type FlatMap } from './flat';
import { RegionDrawing, type FullDrawing, type RegionKit } from './region';
import { createRegionStage, type RegionStage } from './stage';

/** Which of the page's materials a twin is made from. */
export type SeaMaterialKind = 'surface' | 'bare' | 'movers' | 'overlay';

/** What the view lends the sea. Everything the sea draws goes into the view's own scenes and passes. */
export interface SeaHost {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  overlayScene: THREE.Scene;
  slots: SlotTable;
  phone: boolean;
  /** The page's uniforms, shared by every material (the sea adds its own to it when opened). */
  uniforms: Record<string, THREE.IUniform>;
  /** A SEA twin of one of the page's materials, for the orbit camera or the eye, with these uniforms (default: the page's). */
  twin(kind: SeaMaterialKind, persp: boolean, uniforms?: Record<string, THREE.IUniform>): THREE.RawShaderMaterial;
  /** The page's height material, and a shade material reading another height picture (same programs). */
  heightMaterial: THREE.Material;
  shadeTwin(tHeight: THREE.Texture): THREE.Material;
  /** A new pool in the page's scenes, in these materials. */
  pool(material: THREE.Material, overlay: THREE.Material, cull: boolean): PoolMesh;
  /** The focus's plan (parts need a plan to be drawn against). */
  focusShape(): ShapePlan | null;
  /** The quality governor is at a rough level (or this is a phone at its last levels). */
  rough(): boolean;
  /** The materials the page wears now. */
  wearing(): { fly: boolean; bare: boolean };
  /** Hands the focus's drawing over (it is about to become another region's). Null when there is none. */
  park(): FullDrawing | null;
  /** Moves the camera's target and the eye by (dx, dz) columns. */
  shift(dx: number, dz: number): void;
  /** The orbit camera's ray under a canvas point, or the eye's while it draws. */
  rayAt(x: number, y: number): { origin: Vec3; dir: Vec3 };
  /** The orbit camera's zoom and the canvas's aspect, as shown now. */
  zoom(): { zoom: number; aspect: number; width: number; height: number; target: readonly [number, number, number] };
  /** The eye's position while the eye draws. */
  eye(): Vec3 | null;
  /** The orbit camera's frame as drawn (camera.ts frameOf). */
  frame(): { eye: Vec3; right: Vec3; up: Vec3; forward: Vec3; halfW: number; halfH: number };
  /** The sea was opened (its shaders are built first: the promise says when) or closed. */
  opened(on: boolean): Promise<void>;
}

/** What the view calls, once the sea is open, at the points of its frame. */
export interface SeaHooks {
  readonly open: boolean;
  /** Open, and its shaders built: what is drawn now is the sea. */
  readonly ready: boolean;
  /** The camera's box over the sea and its widest zoom; null while closed. */
  bounds(aspect: number): SeaBounds | null;
  /** setTown is about to draw `shape` at the focus: the drawing to adopt, if the sea holds one. */
  adopt(shape: ShapePlan): FullDrawing | null;
  /** Once a frame, before anything is drawn: regions built within the budget, uniforms, vessels. */
  frame(signals: Signals, seconds: number, budgetMs: number): void;
  /** Draws every region's grounding picture that is stale (a few a frame). */
  ground(): void;
  /** Shows or hides everything of the sea's own for the focus's grounding pass. */
  showForFocusGround(on: boolean): void;
  /** The page changed materials (orbit or eye, bare trees or not). */
  dress(): void;
  /** Triangles of everything but the focus, last frame. */
  triangles(): number;
  /** How many regions are drawn at each detail, and wanted at which (tools). */
  details(): Record<string, number>;
  /** Every region is drawn as the budgets want, grounding and all (pictures and tests wait for it). */
  settled(): boolean;
  /** The pose drawn for the player's: risen overhead and turned north as the flat map takes over. */
  drawnPose(pose: CameraPose, aspect: number): CameraPose;
  /** How far the flat map has taken over at this zoom (0 to 1). */
  flatAt(zoom: number, aspect: number): number;
  /** The flat map's pass and how much of the picture it is, or null while it does not show. */
  flat(): { scene: THREE.Scene; camera: THREE.Camera; fade: number } | null;
  /** Pictures only: plays the reveal again from its start. */
  replayReveal(seconds: number): void;
  dispose(): void;
}

/** The ink ids the slab's sides are drawn with (src/gen/terrain/terrain.gen.ts, emitSlab). */
function slabInks(): [number, number, number] {
  const b = new MeshBuilder({ ink: 'terrain' });
  return [b.inkOf('seaside'), b.inkOf('slab'), b.inkOf('slabfoot')];
}

const srgbToLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const linearOf = (hex: string): THREE.Vector3 => {
  const n = Number.parseInt(hex.slice(1), 16);
  return new THREE.Vector3(srgbToLinear(((n >> 16) & 255) / 255), srgbToLinear(((n >> 8) & 255) / 255), srgbToLinear((n & 255) / 255));
};

/** A wind texture for the regions round the focus (the page's own covers the focus alone). */
const WIDE = { texels: 48, x0: -REGION * 2 - 16, size: REGION * 5 + 32 };

export function createSea(host: SeaHost): SeaView & { hooks: SeaHooks } {
  let isOpen = false;
  let ready = false;
  /** Render-space corner of region 0. */
  let origin: [number, number] = [0, 0];
  /**
   * The reveal (design 8.1): played once, when the empire is founded, and never again in this view. Its
   * time is counted frame by frame (the town's clock starts again on a change of island: measured against
   * it, a reveal began again whenever the focus moved). `played` once it has run, or once the sea opened
   * without one.
   */
  let reveal: { elapsed: number; total: number; last: number | null } = { elapsed: 0, total: 0, last: null };
  let revealPlayed = false;
  const regions = new Map<RegionId, RegionDrawing>();
  /** The drawing of the region the focus is moving to (refocus), kept for setTown to adopt. */
  let adopting: RegionDrawing | null = null;
  /** The old focus's drawing, until setRegions says which region it is. */
  let parked: { full: FullDrawing; offset: [number, number] } | null = null;
  let inked: ReadonlySet<RegionId> | null = null;
  let chart: ChartPicture | null = null;
  let chartDirty = false;
  let painter: { p: ReturnType<typeof createChartPainter>; tex: THREE.CanvasTexture; names: THREE.CanvasTexture; namesFar: THREE.CanvasTexture; local: THREE.CanvasTexture; localNames: THREE.CanvasTexture; localNamesFar: THREE.CanvasTexture } | null = null;
  /** The known sea with its ragged edge (chart.ts inkedMask): the mist on the water and the chart's wash. */
  let mask: Float32Array | null = null;
  /** Where banks of mist stand along the edge of the known sea (sea positions), and those shown now. */
  let banks: [number, number][] = [];
  let banksShown = '';
  let bankFloats: Floating[] = [];
  /** The known sea's mask at a render-space point: 1 known, 0 deep in the mist. */
  const knownAt = (x: number, z: number): number => {
    if (!mask) return 1;
    const n = MASK_TEXELS;
    const i = Math.round(((x - origin[0] + CHART_MARGIN) / CHART_COLS) * n - 0.5), j = Math.round(((z - origin[1] + CHART_MARGIN) / CHART_COLS) * n - 0.5);
    return i < 0 || j < 0 || i >= n || j >= n ? 0 : mask[j * n + i]!;
  };
  /** The grounds of every region the view has been given, for the chart's coastlines. */
  const terrains = new Map<RegionId, Terrain>();
  let plane: SeaPlane | null = null;
  let fleet: Fleet | null = null;
  let safe = { top: 110, right: 24, bottom: 120, left: 24 };
  let vessels: readonly Vessel[] = [];
  let floating: readonly Floating[] = [];
  let lastTriangles = 0;
  let chartNow = 0;
  /** The flat map: how far it has taken over (plan.ts flatAmount), and its pass. */
  let flatNow = 0;
  let flat: FlatMap | null = null;
  let paintedAt = -1e9;
  /** A chart for the map when the session has not given one: the known regions, unnamed. */
  const pictureOf = (): ChartPicture => ({
    origin,
    regions: [...(inked ?? [])].map((id) => ({ id, bounty: 'island' as const, name: '', yours: false, inked: true })),
    routes: [],
  });
  /** The ring round the island the player is on: the middle of its land and its reach (render space). */
  const focusRing = (): [number, number, number] => {
    const t = host.focusShape()?.terrain;
    if (!t) return [24, 24, 20];
    let sx = 0, sz = 0, n = 0, far = 0;
    for (let z = 0; z < REGION; z++) for (let x = 0; x < REGION; x++) if (t.height[x + z * REGION]! > 0) { sx += x; sz += z; n++; }
    if (!n) return [24, 24, 12];
    const cx = sx / n + 0.5, cz = sz / n + 0.5;
    for (let z = 0; z < REGION; z++) for (let x = 0; x < REGION; x++) if (t.height[x + z * REGION]! > 0) far = Math.max(far, Math.hypot(x + 0.5 - cx, z + 0.5 - cz));
    // Wide enough to take in the island's name, lettered under it.
    return [cx, cz + 3, far + 9];
  };
  let frames = 0;

  // ── made when first opened ───────────────────────────────────────────────
  let made: {
    noNames: THREE.DataTexture;
    wideWind: THREE.DataTexture;
    wideData: Uint8Array;
    inkedTex: THREE.DataTexture;
    inkedData: Uint8Array;
    chartTex: THREE.Texture;
    flat: THREE.Material;
    groundSize: number;
    mapCamera: THREE.OrthographicCamera;
    postCamera: THREE.OrthographicCamera;
  } | null = null;
  const u = host.uniforms;

  const make = (): NonNullable<typeof made> => {
    if (made) return made;
    const wideData = new Uint8Array(WIDE.texels * WIDE.texels * 4).fill(128);
    const wideWind = new THREE.DataTexture(wideData, WIDE.texels, WIDE.texels, THREE.RGBAFormat, THREE.UnsignedByteType);
    wideWind.minFilter = wideWind.magFilter = THREE.LinearFilter;
    wideWind.needsUpdate = true;
    const inkedData = new Uint8Array(MASK_TEXELS * MASK_TEXELS * 4).fill(255);
    const inkedTex = new THREE.DataTexture(inkedData, MASK_TEXELS, MASK_TEXELS, THREE.RGBAFormat, THREE.UnsignedByteType);
    inkedTex.minFilter = inkedTex.magFilter = THREE.LinearFilter;
    inkedTex.wrapS = inkedTex.wrapT = THREE.ClampToEdgeWrapping;
    inkedTex.needsUpdate = true;
    const chartTex = new THREE.DataTexture(new Uint8Array([242, 237, 227, 0]), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
    chartTex.needsUpdate = true;
    const noNames = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
    noNames.needsUpdate = true;
    const [a, b, c] = slabInks();
    // The sea's own uniforms, on the page's shared record: the focus's and the open sea's materials read
    // them from there, each region's from a copy with its own offset and grounding.
    Object.assign(u, {
      // (w −0.25: the focus, always shown and never inked in by the reveal; −1 is the open sea, 0 and up a region.)
      uOffset: { value: new THREE.Vector4(0, 0, 0, -0.25) },
      uWindMap: { value: new THREE.Vector4(-8, -8, 1 / 64, 0) },
      uSlabInk: { value: new THREE.Vector4(a, b, c, TERRAIN.slabRadius) },
      uReveal: { value: new THREE.Vector4(0, 1e6, SEA_Y, 0) },
      uSea4: { value: new THREE.Vector4() },
      uChart: { value: 0 },
      tChart: { value: chartTex },
      tNames: { value: noNames },
      uFar: { value: 0 },
      tInked: { value: inkedTex },
      uMist: { value: linearOf(PALETTE.paper) },
      uIdSalt: { value: 0 },
    });
    const mapCamera = new THREE.OrthographicCamera(-40, 40, 40, -40, 1, 120);
    const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    made = { noNames, wideWind, wideData, inkedTex, inkedData, chartTex, flat: host.twin('surface', false), groundSize: host.phone ? 256 : 512, mapCamera, postCamera };
    return made;
  };

  // ── regions ──────────────────────────────────────────────────────────────
  interface Look {
    uniforms: Record<string, THREE.IUniform>;
    materials: Partial<Record<`${SeaMaterialKind}${'' | '-fly'}`, THREE.RawShaderMaterial>>;
    ground: { height: THREE.WebGLRenderTarget; shade: THREE.WebGLRenderTarget; shadeMaterial: THREE.Material; scene: THREE.Scene; views: THREE.Mesh[] } | null;
  }
  const looks = new Map<RegionDrawing, Look>();
  /** The awake regions' stages (one, on a desktop: the region left last). */
  const stages = new Map<RegionDrawing, { rs: RegionStage; pool: PoolMesh }>();
  const sleep = (r: RegionDrawing): void => {
    const st = stages.get(r);
    if (!st) return;
    st.rs.dispose();
    stages.delete(r);
    r.awake = null;
    kit.drop(st.pool);
  };
  const poolsOf = new Map<PoolMesh, RegionDrawing>();

  const lookOf = (r: RegionDrawing): Look => {
    let look = looks.get(r);
    if (!look) {
      const uniforms: Record<string, THREE.IUniform> = {
        ...u,
        uOffset: { value: new THREE.Vector4() },
        uGround: { value: 0 },
        tHeight: { value: u.tHeight!.value },
        tShade: { value: u.tShade!.value },
        uIdSalt: { value: 0 },
        uWind: { value: make().wideWind },
        uWindMap: { value: new THREE.Vector4(WIDE.x0, WIDE.x0, 1 / WIDE.size, 0) },
      };
      look = { uniforms, materials: {}, ground: null };
      looks.set(r, look);
      r.uniforms = uniforms;
      place(r);
    }
    return look;
  };
  const materialOf = (r: RegionDrawing, kind: SeaMaterialKind, fly: boolean): THREE.RawShaderMaterial => {
    const look = lookOf(r);
    const k = `${kind}${fly ? '-fly' : ''}` as const;
    return (look.materials[k] ??= host.twin(kind, fly, look.uniforms));
  };
  /** Puts a region's uniforms and pools at its place on the sea. */
  const place = (r: RegionDrawing): void => {
    const look = looks.get(r);
    const [ox, oz] = r.input.offset;
    if (look) {
      (look.uniforms.uOffset!.value as THREE.Vector4).set(ox, 0, oz, revealDistance(r.input.offset));
      // A salt for the ink ids, different for every neighbour round about.
      const gx = Math.round(ox / REGION), gz = Math.round(oz / REGION);
      look.uniforms.uIdSalt!.value = (1 + ((((gx % 5) + 5) % 5) * 5 + (((gz % 5) + 5) % 5))) / 255;
    }
    for (const [p, owner] of poolsOf) {
      if (owner !== r) continue;
      for (const m of [p.mesh, p.overlay]) {
        m.matrix.makeTranslation(ox, 0, oz);
        m.matrixWorldNeedsUpdate = true;
      }
    }
  };
  const kit: RegionKit = {
    pool(r, cull) {
      const { fly } = host.wearing();
      const p = host.pool(materialOf(r, 'surface', fly), materialOf(r, 'overlay', fly), cull);
      poolsOf.set(p, r);
      const [ox, oz] = r.input.offset;
      for (const m of [p.mesh, p.overlay]) {
        m.matrix.makeTranslation(ox, 0, oz);
        m.matrixWorldNeedsUpdate = true;
      }
      const look = lookOf(r);
      if (look.ground) look.ground.views.push(...[p.addView(host.heightMaterial)].map((v) => (look.ground!.scene.add(v), v)));
      return p;
    },
    drop(p) {
      poolsOf.delete(p);
      p.dispose();
    },
  };

  const dropRegion = (r: RegionDrawing): void => {
    sleep(r);
    r.dispose();
    const look = looks.get(r);
    if (look) {
      for (const m of Object.values(look.materials)) m?.dispose();
      if (look.ground) {
        look.ground.height.depthTexture?.dispose();
        look.ground.height.dispose();
        look.ground.shade.dispose();
        look.ground.shadeMaterial.dispose();
      }
      looks.delete(r);
    }
    regions.delete(r.id);
  };

  /** A region drawn in full gets its own grounding picture; any other has none. */
  const groundFor = (r: RegionDrawing, on: boolean): void => {
    const look = lookOf(r);
    if (on && !look.ground) {
      const size = make().groundSize;
      const height = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false, generateMipmaps: false });
      height.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
      const shade = new THREE.WebGLRenderTarget(size / 2, size / 2, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, colorSpace: THREE.NoColorSpace });
      const scene = new THREE.Scene();
      const views: THREE.Mesh[] = [];
      for (const [p, owner] of poolsOf) {
        if (owner !== r) continue;
        const v = p.addView(host.heightMaterial);
        scene.add(v);
        views.push(v);
      }
      look.ground = { height, shade, shadeMaterial: host.shadeTwin(height.depthTexture), scene, views };
      look.uniforms.tHeight!.value = height.depthTexture;
      look.uniforms.tShade!.value = shade.texture;
      r.groundStale = true;
    }
    look.uniforms.uGround!.value = on ? u.uGround!.value : 0;
  };

  // ── the frame ────────────────────────────────────────────────────────────
  const updateWide = (signals: Signals): void => {
    const m = make();
    const n = WIDE.texels;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const w = signals.wind(WIDE.x0 + ((i + 0.5) / n) * WIDE.size, WIDE.x0 + ((j + 0.5) / n) * WIDE.size);
        const k = (j * n + i) * 4;
        m.wideData[k] = Math.round(Math.min(1, Math.max(0, (w.dirX * w.strength) / 2.5 + 0.5)) * 255);
        m.wideData[k + 1] = Math.round(Math.min(1, Math.max(0, (w.dirZ * w.strength) / 2.5 + 0.5)) * 255);
        m.wideData[k + 3] = 255;
      }
    }
    m.wideWind.needsUpdate = true;
  };

  const updateInked = (): void => {
    const m = make();
    mask = inkedMask((id) => !inked || inked.has(id));
    // Banks of mist along its edge, a few columns into the mist, every twenty columns or so.
    banks = [];
    const n = MASK_TEXELS, cols = CHART_COLS / n;
    for (let j = 1; j < n - 1; j += 2) {
      for (let i = 1; i < n - 1; i += 2) {
        const v = mask[j * n + i]!;
        if (v < 0.2 || v > 0.5 || rand(j, i, 'bank') < 0.45) continue;
        banks.push([(i + 0.5 + (rand(i, j, 'bx') - 0.5)) * cols - CHART_MARGIN, (j + 0.5 + (rand(i, j, 'bz') - 0.5)) * cols - CHART_MARGIN]);
      }
    }
    banksShown = '';
    // The mist lifts off what was newly inked over a couple of seconds (liftMist), and falls at once.
    if (!shownMask) {
      shownMask = mask.slice();
      uploadMask();
    } else lifting = true;
    void m;
  };
  /** The mask as drawn: it follows `mask`, the mist lifting slowly. */
  let shownMask: Float32Array | null = null;
  let lifting = false;
  const uploadMask = (): void => {
    const m = make();
    for (let i = 0; i < shownMask!.length; i++) {
      const v = Math.round(shownMask![i]! * 255);
      m.inkedData[i * 4] = m.inkedData[i * 4 + 1] = m.inkedData[i * 4 + 2] = v;
      m.inkedData[i * 4 + 3] = 255;
    }
    m.inkedTex.needsUpdate = true;
  };
  const liftMist = (dt: number): void => {
    if (!lifting || !mask || !shownMask) return;
    let moving = false;
    const step = dt * 0.45;
    for (let i = 0; i < mask.length; i++) {
      const to = mask[i]!, at = shownMask[i]!;
      if (to === at) continue;
      shownMask[i] = to < at ? to : Math.min(to, at + step);
      if (shownMask[i] !== to) moving = true;
    }
    lifting = moving;
    uploadMask();
  };

  const seaUniforms = (): void => {
    const focusCorner: [number, number] = [-origin[0], -origin[1]];
    const mod = (v: number): number => ((v % 240) + 240) % 240;
    (u.uSea4!.value as THREE.Vector4).set(origin[0], origin[1], mod(focusCorner[0]), mod(focusCorner[1]));
  };

  const hooks: SeaHooks = {
    get open() {
      return isOpen;
    },
    get ready() {
      return isOpen && ready;
    },
    bounds(aspect) {
      return isOpen ? knownBounds(origin, inked, aspect) : null;
    },
    adopt(shape) {
      const r = adopting;
      adopting = null;
      if (!r) return null;
      sleep(r);
      const full = r.adoptable(shape);
      if (full) {
        r.give();
        for (const p of [...full.chunks.values()]) poolsOf.delete(p);
        kit.drop(full.props);
      }
      dropRegionDrawing(r);
      return full;
    },
    frame(signals, seconds, budgetMs) {
      if (!isOpen) return;
      frames++;
      // The reveal: the sea runs out from the slab's edge over its seconds.
      if (reveal.last !== null) reveal.elapsed += Math.min(0.1, Math.max(0, seconds - reveal.last));
      reveal.last = seconds;
      const s = reveal.elapsed;
      liftMist(Math.min(0.1, Math.max(0, seconds - (reveal.last ?? seconds))) || 1 / 60);
      if (reveal.total > 0 && s >= reveal.total) reveal.total = 0;
      const ru = u.uReveal!.value as THREE.Vector4;
      ru.set(revealSlab(s, reveal.total), Math.min(1e6, revealFront(s, reveal.total)), SEA_Y, 0);
      seaUniforms();
      const z = host.zoom();
      // The flat map: 0 the 3D view to 1 the drawn chart, by zoom (plan.ts flatAmount). The old chart on
      // the water (uChart) and the 3D rose are gone: drawn back, the map takes over altogether.
      // (Never under an eye: fly mode, or a job's, sees the 3D world whatever the builder's zoom was.)
      flatNow = host.eye() ? 0 : flatAmount(z.zoom, z.aspect);
      const fade = flatFade(flatNow);
      chartNow = fade;
      u.uChart!.value = 0;
      const pxPerCol = (z.height * z.zoom) / 48;
      // (A narrow change-over: two sets of names half over each other read as a smudge.)
      const far = Math.min(1, Math.max(0, (2.5 - pxPerCol) / 0.25));
      u.uFar!.value = far * far * (3 - 2 * far);
      // The chart is painted the first time the map shows, and again when it changed (at most every 1.5 s).
      if (flatNow > 0 && chartDirty && seconds - paintedAt > 1.5) {
        chartDirty = false;
        paintedAt = seconds;
        if (!painter) {
          const p = createChartPainter(host.phone);
          const texOf = (c: HTMLCanvasElement | OffscreenCanvas): THREE.CanvasTexture => {
            const tex = new THREE.CanvasTexture(c as HTMLCanvasElement);
            tex.colorSpace = THREE.NoColorSpace;
            tex.flipY = false;
            tex.anisotropy = 8;
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            return tex;
          };
          painter = { p, tex: texOf(p.canvas), names: texOf(p.names), namesFar: texOf(p.namesFar), local: texOf(p.local.canvas), localNames: texOf(p.local.names), localNamesFar: texOf(p.local.namesFar) };
          u.tChart!.value = painter.tex;
          u.tNames!.value = painter.names;
        }
        if (!mask) updateInked();
        const plansNow = new Map<RegionId, ShapePlan>();
        for (const r of regions.values()) if (r.input.plans) plansNow.set(r.id, r.input.plans.shape);
        const focus = regionAt(origin, 24, 24);
        const focusShape = host.focusShape();
        if (focus && focusShape) {
          plansNow.set(focus.id, focusShape);
          terrains.set(focus.id, focusShape.terrain);
        }
        // The sharp layer covers the focus region and three regions round it.
        painter.p.local.window = { x0: -origin[0] - REGION * 3, z0: -origin[1] - REGION * 3, span: REGION * 7 };
        painter.p.paint(chart ?? pictureOf(), terrains, mask!, plansNow);
        painter.names.needsUpdate = true;
        painter.local.needsUpdate = true;
        painter.localNames.needsUpdate = true;
        painter.namesFar.needsUpdate = true;
        painter.localNamesFar.needsUpdate = true;
        // A handle for the tools (pictures of the chart itself).
        (globalThis as { __lcChart?: unknown }).__lcChart = painter.p.canvas;
        painter.tex.needsUpdate = true;
      }
      if (fade > 0 && painter) {
        flat ??= createFlatMap({ chart: painter.tex, names: painter.names, namesFar: painter.namesFar, local: painter.local, localNames: painter.localNames, localNamesFar: painter.localNamesFar });
        const fu = flat.uniforms;
        const lw = painter.p.local.window!;
        (fu.uLocal!.value as THREE.Vector3).set(lw.x0, lw.z0, lw.span);
        const fr = host.frame();
        (fu.uEye!.value as THREE.Vector3).set(...fr.eye);
        (fu.uRight!.value as THREE.Vector3).set(fr.right[0] * fr.halfW, fr.right[1] * fr.halfW, fr.right[2] * fr.halfW);
        (fu.uUp!.value as THREE.Vector3).set(fr.up[0] * fr.halfH, fr.up[1] * fr.halfH, fr.up[2] * fr.halfH);
        (fu.uForward!.value as THREE.Vector3).set(...fr.forward);
        (fu.uOrigin!.value as THREE.Vector2).set(origin[0], origin[1]);
        fu.uAlpha!.value = fade;
        fu.uFar!.value = u.uFar!.value;
        (fu.uOut!.value as THREE.Vector2).set(z.width, z.height);
        fu.uPxPerCol!.value = pxPerCol;
        fu.uTime!.value = seconds;
        const ships = fu.uShips!.value as THREE.Vector4[];
        for (let i = 0; i < ships.length; i++) {
          const v = vessels[i];
          if (v) ships[i]!.set(v.x, v.z, (v.heading * Math.PI) / 180, v.kind === 'longship' || v.kind === 'trader' ? 0 : 1);
          else ships[i]!.set(0, 0, 0, -1);
        }
        (fu.uFocus!.value as THREE.Vector3).set(...focusRing());
        const R = 54;
        (fu.uRose!.value as THREE.Vector3).set(safe.left + R * 1.4, safe.bottom + R * 1.4, R);
      }
      // Under a map that covers everything nothing of the world is drawn or built.
      if (fade >= 0.999) {
        lastTriangles = 0;
        return;
      }
      if (frames % 2 === 1) updateWide(signals);
      // The open sea follows the camera.
      plane ??= createSeaPlane(host, made!);
      plane.follow(host.eye() ?? [z.target[0], 0, z.target[2]], host.eye() !== null, z.zoom, z.aspect);
      if (!fleet) {
        fleet = createFleet(host);
        fleet.setVessels(vessels);
        fleet.setFloating(floating);
      }
      // The banks of mist near the camera stand on the water as floating fog (the fleet draws them).
      if (frames % 20 === 1) {
        const cx = (host.eye()?.[0] ?? z.target[0]) - origin[0], cz = (host.eye()?.[2] ?? z.target[2]) - origin[1];
        // Every bank within reach (no "nearest so many": as the camera moved that list changed in the middle
        // of the picture and banks popped). Whatever is passed to the fleet keeps them (setFloating below).
        const near = banks.map((b, i) => [i, Math.hypot(b[0] - cx, b[1] - cz)] as const).filter(([, d]) => d < 700);
        const key = near.map(([i]) => i).join(',');
        if (key !== banksShown) {
          banksShown = key;
          bankFloats = near.map(([i]): Floating => ({ id: MIST_BANK + i, kind: 'fog', x: banks[i]![0] + origin[0], z: banks[i]![1] + origin[1] }));
          fleet.setFloating([...floating, ...bankFloats]);
        }
      }
      // Hidden: whatever is in the mist, and while the sea is first opening, whatever the water has not reached.
      const front = ru.y;
      fleet.frame(seconds, 0, pxPerCol, (x, zz) => knownAt(x, zz) < 0.45 || Math.max(Math.abs(x - 24), Math.abs(zz - 24)) - 24 > front);
      // Regions: what the budgets allow, nearest first; then work on them within the time given.
      const asks = [...regions.values()].map((r) => ({ id: r.id, offset: r.input.offset, cost: r.costs(), hidden: inked !== null && !inked.has(r.id), shown: r.shown }));
      const plan = planDetail(asks, host.phone ? BUDGET_PHONE : BUDGET_DESKTOP, host.rough(), flatNow > 0.3);
      const deadline = performance.now() + budgetMs;
      let tris = 0;
      // The quick drawings first (a far island's few thousand triangles), then the long builds, nearest first.
      const slow = (r: RegionDrawing): number => (plan.get(r.id) === 'full' || plan.get(r.id) === 'masses' ? 1 : 0);
      const order = [...regions.values()].sort((a, b) => slow(a) - slow(b) || Math.hypot(...a.input.offset) - Math.hypot(...b.input.offset));
      for (const r of order) {
        r.want = plan.get(r.id) ?? null;
        r.step(deadline);
        groundFor(r, r.shown === 'full');
        stages.get(r)?.rs.frame();
        for (const p of r.pools()) p.sync();
        tris += r.triangles();
      }
      lastTriangles = tris;
    },
    ground() {
      if (!isOpen) return;
      const m = make();
      let done = 0;
      for (const r of regions.values()) {
        const look = looks.get(r);
        if (!look?.ground || !r.groundStale || r.shown !== 'full' || done >= 2) continue;
        r.groundStale = false;
        done++;
        const g = look.ground;
        const rt = host.renderer;
        // The region's own space: its corner at 0, as the focus's map (shaders/ground.ts) frames it.
        m.mapCamera.position.set(24 + r.input.offset[0], 80, 24 + r.input.offset[1]);
        m.mapCamera.up.set(0, 0, -1);
        m.mapCamera.lookAt(24 + r.input.offset[0], 0, 24 + r.input.offset[1]);
        m.mapCamera.updateMatrixWorld(true);
        const shown = new Set(r.pools());
        for (const v of g.views) v.visible = [...shown].some((p) => p.mesh.geometry === v.geometry);
        rt.setRenderTarget(g.height);
        rt.clear(true, true, false);
        rt.render(g.scene, m.mapCamera);
        const shadeScene = new THREE.Scene();
        const quad = new THREE.Mesh(screenTriangle(), g.shadeMaterial);
        quad.frustumCulled = false;
        shadeScene.add(quad);
        rt.setRenderTarget(g.shade);
        rt.render(shadeScene, m.postCamera);
        quad.geometry.dispose();
      }
    },
    showForFocusGround(on) {
      for (const p of poolsOf.keys()) {
        if (!on) {
          (p as PoolMesh & { seaWas?: boolean }).seaWas = p.mesh.visible;
          p.mesh.visible = false;
        } else p.mesh.visible = (p as PoolMesh & { seaWas?: boolean }).seaWas ?? p.mesh.visible;
      }
      plane?.show(on);
      fleet?.show(on);
    },
    dress() {
      const { fly, bare } = host.wearing();
      for (const [p, r] of poolsOf) {
        p.mesh.material = materialOf(r, bare ? 'bare' : 'surface', fly);
        p.overlay.material = materialOf(r, 'overlay', fly);
      }
      plane?.dress(fly);
      fleet?.dress(fly);
    },
    triangles: () => lastTriangles,
    details() {
      const out: Record<string, number> = {};
      for (const r of regions.values()) {
        const k = `${r.shown}/${r.want}`;
        out[k] = (out[k] ?? 0) + 1;
      }
      return out;
    },
    drawnPose(pose, aspect) {
      return isOpen && ready ? flatPose(pose, flatTurn(flatAmount(pose.zoom, aspect))) : pose;
    },
    flatAt(zoom, aspect) {
      return isOpen && ready ? flatAmount(zoom, aspect) : 0;
    },
    flat() {
      const fade = flatFade(flatNow);
      return flat && fade > 0 ? { scene: flat.scene, camera: flat.camera, fade } : null;
    },
    replayReveal(total) {
      reveal = { elapsed: 0, total, last: null };
    },
    settled() {
      for (const r of regions.values()) if (!r.settled() || (r.shown === 'full' && r.groundStale)) return false;
      return true;
    },
    dispose() {
      for (const r of [...regions.values()]) dropRegion(r);
      plane?.dispose();
      fleet?.dispose();
      flat?.dispose();
      if (made) {
        made.wideWind.dispose();
        made.inkedTex.dispose();
        made.chartTex.dispose();
        made.noNames.dispose();
        painter?.tex.dispose();
        painter?.names.dispose();
        painter?.local.dispose();
        painter?.localNames.dispose();
        painter?.namesFar.dispose();
        painter?.localNamesFar.dispose();
      }
    },
  };

  const dropRegionDrawing = (r: RegionDrawing): void => {
    if (regions.get(r.id) === r) regions.delete(r.id);
    sleep(r);
    const look = looks.get(r);
    r.dispose();
    if (look) {
      for (const m of Object.values(look.materials)) m?.dispose();
      if (look.ground) {
        look.ground.height.depthTexture?.dispose();
        look.ground.height.dispose();
        look.ground.shade.dispose();
        look.ground.shadeMaterial.dispose();
      }
      looks.delete(r);
    }
  };

  const view: SeaView & { hooks: SeaHooks } = {
    hooks,
    open(sea) {
      if (!sea) {
        isOpen = false;
        ready = false;
        void host.opened(false);
        for (const r of [...regions.values()]) dropRegion(r);
        plane?.dispose();
        plane = null;
        fleet?.dispose();
        fleet = null;
        parked = null;
        adopting = null;
        return;
      }
      make();
      origin = [sea.origin[0], sea.origin[1]];
      // A reveal is played only when the sea first opens in this view; asked for again it is ignored.
      if (!isOpen) {
        reveal = { elapsed: 0, total: revealPlayed ? 0 : (sea.reveal ?? 0), last: null };
        revealPlayed = true;
      }
      if (!isOpen) {
        isOpen = true;
        updateInked();
        void host.opened(true).then(() => {
          ready = isOpen;
        });
      }
      seaUniforms();
    },
    refocus(delta) {
      if (!isOpen) return;
      const [dx, dz] = delta;
      origin = [origin[0] - dx, origin[1] - dz];
      host.shift(-dx, -dz);
      banksShown = '';
      bankFloats = bankFloats.map((b) => ({ ...b, x: b.x - dx, z: b.z - dz }));
      chartDirty = true;
      // The region now at the origin is kept aside for setTown to adopt; everything else moves.
      if (adopting) dropRegionDrawing(adopting);
      adopting = null;
      for (const r of [...regions.values()]) {
        const off: [number, number] = [r.input.offset[0] - dx, r.input.offset[1] - dz];
        r.setInput({ ...r.input, offset: off });
        if (off[0] === 0 && off[1] === 0) {
          regions.delete(r.id);
          adopting = r;
        }
        place(r);
      }
      const full = host.park();
      if (parked) for (const p of [...parked.full.chunks.values(), parked.full.props]) kit.drop(p);
      parked = full ? { full, offset: [-dx, -dz] } : null;
      seaUniforms();
    },
    setRegions(list) {
      if (!isOpen) return;
      const seen = new Set<RegionId>();
      for (const input of list) {
        seen.add(input.id);
        if (terrains.get(input.id) !== input.terrain) {
          terrains.set(input.id, input.terrain);
          chartDirty = true;
        }
        let r = regions.get(input.id);
        if (!r) {
          r = new RegionDrawing(kit, input);
          regions.set(input.id, r);
          // The focus that was: its drawing is taken over as it stands.
          if (parked && input.plans && input.plans.shape === parked.full.shape) {
            const full = parked.full;
            parked = null;
            adoptParked(r, full);
          }
        } else r.setInput(input);
        place(r);
      }
      for (const r of [...regions.values()]) if (!seen.has(r.id)) dropRegion(r);
      if (parked) {
        for (const p of [...parked.full.chunks.values(), parked.full.props]) kit.drop(p);
        parked = null;
      }
    },
    stageFor(id: RegionId): LifeStage | null {
      if (!isOpen) return null;
      let r = regions.get(id);
      // The region just left: its drawing is the one handed over at refocus, not yet named by setRegions.
      if (!r && parked && parked.full.shape) {
        const full = parked.full;
        r = new RegionDrawing(kit, { id, offset: parked.offset, terrain: full.shape.terrain, plans: { shape: full.shape, dressing: full.dressing! }, version: -1 });
        parked = null;
        regions.set(id, r);
        adoptParked(r, full);
      }
      if (!r || r.shown !== 'full' || !r.full || !r.full.dressing) return null;
      const st = stages.get(r);
      if (st) return st.rs.stage;
      for (const other of [...stages.keys()]) sleep(other);
      const pool = kit.pool(r, false);
      const rs = createRegionStage(r.full, pool, host.slots);
      stages.set(r, { rs, pool });
      r.awake = pool;
      r.full.props.mesh.visible = r.full.props.overlay.visible = false;
      return rs.stage;
    },
    setVessels(v) {
      vessels = v;
      fleet?.setVessels(v);
    },
    setFloating(f) {
      // (Called every frame by the voyage: the banks of mist stay as they are.)
      floating = f;
      fleet?.setFloating(bankFloats.length ? [...f, ...bankFloats] : f);
    },
    setInked(set) {
      inked = set;
      chartDirty = true;
      if (made) updateInked();
    },
    setChart(c) {
      chart = c;
      chartDirty = c !== null;
      if (!c && painter) {
        u.tChart!.value = made!.chartTex;
        u.tNames!.value = made!.noNames;
      } else if (c && painter) {
        u.tChart!.value = painter.tex;
        u.tNames!.value = painter.names;
      }
    },
    setSafeArea(insets) {
      safe = { ...insets };
    },
    get charting() {
      return isOpen && chartNow >= 0.5;
    },
    pick(x, y) {
      if (!isOpen) return null;
      const ray = host.rayAt(x, y);
      const hit = rayOnSea(ray.origin, ray.dir, (cx, cz) => heightAt(cx, cz));
      if (!hit) return null;
      const r = regionAt(origin, hit[0], hit[1]);
      if (!r) return null;
      return { region: r.id, x: hit[0] - (origin[0] + r.gx * REGION), z: hit[1] - (origin[1] + r.gz * REGION) };
    },
  };

  /** A region takes over the drawing the focus handed over. */
  function adoptParked(r: RegionDrawing, full: FullDrawing): void {
    lookOf(r);
    for (const p of [...full.chunks.values(), full.props]) {
      poolsOf.set(p, r);
      if (looks.get(r)!.ground) looks.get(r)!.ground!.scene.add(p.addView(host.heightMaterial));
    }
    r.take(full);
    place(r);
    hooks.dress();
  }

  /** The ground's height (levels) at a render-space column, from the terrains the sea holds. */
  const heightAt = (x: number, z: number): number => {
    const r = regionAt(origin, x, z);
    if (!r) return 0;
    const lx = x - (origin[0] + r.gx * REGION), lz = z - (origin[1] + r.gz * REGION);
    let terrain = regions.get(r.id)?.input.terrain;
    if (!terrain && origin[0] + r.gx * REGION === 0 && origin[1] + r.gz * REGION === 0) terrain = host.focusShape()?.terrain;
    return terrain ? terrain.height[lx + lz * REGION]! : 0;
  };

  return view;
}

function screenTriangle(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
}
