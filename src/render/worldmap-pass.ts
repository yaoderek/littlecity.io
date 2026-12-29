// The one world's map on screen (./worldmap.ts paints the land): one pass over the finished page. Where each
// pixel's ray meets the sea's level the land is read, and over it lies the same mist as the 3D view's (its
// field, its grey, its mottle on the ground, the lamplight at its edge, seen land faintly through it), so the
// map is the world seen from straight above. Past the world's edge it is mist as deep as it gets: the map
// has no edge, frame or margin. Its opacity is the change between the 3D view and the map (sea/plan.ts
// flatFade, timed); once it covers everything the world is not drawn.
//
// (Tiles T4) The land is a pyramid of image tiles (./tiles/image-tiles.ts), painted in a worker (./worldmap.worker.ts)
// a tile at a time and uploaded at most two a frame into layers of one texture array; a 16 × 16 indirection texture
// points each finest tile's square at the finest tile held over it, and a parent shows until all four of its children
// are there. Before: one 4096 × 4096 picture (64 MB, and its mipmaps made again whole when the last of its 64 bands
// went up), and a map asked for before the worker's first answer was painted whole on the page's thread (18 to 20 s
// on the software-rendered VM).

import * as THREE from 'three';
import { stillScene } from './still-scene';
import { SEA_Y } from '@/core/grid';
import { MIST_GLSL, SEEN_SEA } from './mist';
import { screenVertex } from './shaders/composite';
import { withBakedNoise } from './shaders/baked-noise';
import { DAY_SKY_TONES } from './shaders/day-sky';
import { NOISE } from './shaders/surface';
import { MAP_WHIRL, mapWhirls } from './map-whirls';
import { createImageHost, mipOffset, pyramidOf, resolveIndirection, TILE, TILE_MIPS, TileLayers, tileKey, wantedTiles, type HostCounts, type ImageHost, type MapView, type Pyramid, type TileOut } from './tiles/image-tiles';
import { COAST_AT, type WorldMapInput } from './worldmap';
import type { MapAnswer, MapAsk } from './worldmap.worker';

const fragment = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 oColor;
// (Tiles T4) The chart as image tiles (./tiles/image-tiles.ts): a layer of tTiles a tile, and tIndir, a texel a finest
// tile, the layer and depth of the finest tile held over it (alpha 0: none yet).
uniform highp sampler2DArray tTiles;
uniform highp sampler2D tIndir;
uniform float uSize;      // the world, columns a side
uniform float uCell;      // columns a finest tile
uniform float uGrid;      // finest tiles a side
uniform float uDepth;     // the finest depth
uniform vec3 uEye;
uniform vec3 uRight;      // camera right × half width
uniform vec3 uUp;         // camera up × half height
uniform vec3 uForward;
uniform float uAlpha;
uniform float uPersp;     // (Slice 08) 1: the eye is a point (EyePose.map), uRight and uUp its half widths one unit off
uniform vec3 uInk;
// The page's grade (the composite's): the land is graded as the 3D world's lit faces are.
uniform vec3 uTint;
uniform vec3 uLift;
uniform float uSat;
uniform float uChroma;
uniform float uContrast;
uniform float uGlow;
uniform float uCss;       // CSS pixels a world unit
uniform float uPaperAmt;
${MIST_GLSL}
uniform vec3 uMistCol;
uniform vec3 uLampCol;
${NOISE}
${DAY_SKY_TONES}${MAP_WHIRL}const vec3 LUM = vec3(0.299, 0.587, 0.114);
float gHave = 0.0;
/** The chart at p (columns): its finest tile held there, sampled with p's own gradients (a tile's mips are its own). */
vec4 chartAt(vec2 p){
  vec2 q = clamp(p, vec2(0.0), vec2(uSize - 1e-3));
  vec4 e = floor(texelFetch(tIndir, ivec2(min(floor(q / uCell), vec2(uGrid - 1.0))), 0) * 255.0 + 0.5);
  gHave = step(0.5, e.w);
  float span = uCell * exp2(uDepth - e.y);
  vec2 uv = (q - floor(q / span) * span) / span;
  vec4 c = textureGrad(tTiles, vec3(uv, e.x), dFdx(p) / span, dFdy(p) / span);
  return c * gHave;
}
/** Cloud from straight above, 0 in shade to 1 in the sun: round heaps, each over the ones behind it. px: a pixel, in heaps. */
float puffs(vec2 q, float px){
  vec2 cell = floor(q);
  float all = 0.0, lit = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = cell + vec2(i, j);
    float a = h1(c + 3.7), r = 0.45 + 0.65 * h1(c + 19.1);
    vec2 d = (q - c - 0.5 - 0.7 * (vec2(a, h1(c + 41.3)) - 0.5)) / r;
    float up = r * (1.0 - dot(d, d)) + 0.1 * a;
    // (Look 09: heaps run into one another. The highest alone, each met the next in a crease, and the cloud read as crumpled paper.)
    float w = exp(7.0 * up);
    all += w;
    lit += w * (0.78 + 0.4 * dot(d, vec2(sin(uSunAz), cos(uSunAz))) - 0.3 * min(dot(d, d), 1.5));
  }
  return mix(lit / all, 0.62, smoothstep(0.08, 0.35, px));
}
vec3 grade(vec3 c){
  vec3 g = mix(vec3(dot(c, LUM)), c, uChroma);
  g *= pow(max(dot(g, LUM), 1e-3), uContrast - 1.0);
  g *= uTint;
  return mix(vec3(dot(g, LUM)), g, uSat) + uLift;
}
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 over = uRight * ndc.x + uUp * ndc.y;
  vec3 p3 = uEye + over * (1.0 - uPersp), way = uForward + over * uPersp;
  vec3 hit = p3 + way * ((${SEA_Y.toFixed(4)} - p3.y) / min(way.y, -1e-4));
  vec2 p = hit.xz;
  float px = 1.0 / max(uCss, 1e-3);   // columns a CSS pixel
  vec4 tm = chartAt(p);
  vec3 raw = tm.rgb;
  float open = 0.0;   // (Look 12b) the mist off a whirlpool she has found
  if (tm.a < ${COAST_AT.toFixed(2)}) raw = mapWhirl(raw, p, px, open);
  // The coast, inked as the 3D land's outline is: one even line about a pixel and a half wide at any zoom,
  // along the smoothed land's edge (alpha), wavering a little as a pen does.
  {
    float wob = (n2(p * 1.3 + 5.0) - 0.5) * 0.05 + (n2(p * 4.1) - 0.5) * 0.02;
    float cd = abs(tm.a - ${COAST_AT.toFixed(2)} - wob) / max(fwidth(tm.a), 1e-4);
    raw = mix(raw, uInk, (1.0 - smoothstep(0.45, 1.25, cd)) * 0.9);
  }
  // By night the land under the light stays readable: graded as the page is, but kept nearer its own colours.
  vec3 land = mix(grade(raw), raw * vec3(0.66, 0.7, 0.86), 0.6 * clamp(uGlow, 0.0, 1.0));

  // The mist, as the 3D view lays it (shaders/composite.ts, LIGHT_MIST): what no light reaches under one still
  // grey, seen land faintly through it, the lamplight warm where the light ends; past the edge, all mist.
  vec4 m = mistAt(p);
  // Sea 16f. The map draws explored sea in its own colours: no dark water (and no plum ring round a town) here.
  // The helm's dark water, wine and plum, lives in shaders/composite.ts and is left as it is.
  // (Sea 25) ... but water explored past lit water lies under a thin warm haze (SEEN_SEA.map), so her voyages are a
  // chart of their own on the map, lighter than the unexplored and plainly not lit water: seen, not hers.
  float hazed = seaShut();
  gSeaEdge = min(gSeaEdge, 0.0);
  gSeaPool = 0.0;
  float lit = m.r, seen = m.g;
  vec2 inner = min(p, uMistSize.x - p);
  seen *= smoothstep(0.5, 2.5, min(inner.x, inner.y));
  float night = clamp(uGlow, 0.0, 1.0);
  vec3 mc0 = uMistCol * uTint + uLift;
  float mott = n2(p * 0.045) * 0.55 + n2(p * 0.013 + 7.0) * 0.45;
  float fine = (n2(p * 0.19 + 3.0) - 0.5) * (1.0 - smoothstep(0.04, 0.12, px * 0.19));
  // The same warm cloud and the same banks as the 3D view's (mist.ts mistTone, mistCover).
  vec3 mc = mistTone(mott + 0.35 * fine);
  // By day an Empire's cloud is in its clear sky's light, white over soft blue, as it is from an eye (./shaders/day-sky.ts).
  // (Look 09) By night the same heaps in the night's tones, where a coarse noise stood as square blotches.
  if (seaOn() > 0.5) {
    vec2 bent = p + 9.0 * (vec2(n2(p * 0.05 + 11.0), n2(p * 0.05 + 23.0)) - 0.5);
    float k = 0.62 * puffs(bent / 52.0, px / 52.0) + 0.38 * puffs(bent / 19.0 + 7.3, px / 19.0);
    vec3 day = mix(mix(puffShade(), skyLow(), 0.35), mix(puffLit(), skyLow(), 0.15), clamp(k + 0.3 * (mott - 0.5), 0.0, 1.0));
    mc = mix(mistTone(0.5 + 1.1 * (k - 0.62)), day, 1.0 - night);
  }
  // Explored: the land and sea in their own colours, muted, under the same thin veil as the 3D view's, so the
  // map fills in as she sails; the unexplored under the whole mist. (The boat's lamp is not on the map.)
  vec3 under = mc;
  // (Explored water all but clear: her track plain on the map; the ships' live clearings are not drawn here.)
  float water = 1.0 - smoothstep(${COAST_AT.toFixed(2)} - 0.08, ${COAST_AT.toFixed(2)} + 0.02, tm.a);
  float fogged = (1.0 - lit) * max(mistCover(p, seen, night, water, 0.0), water * smoothstep(0.1, 0.9, seen) * hazed * ${SEEN_SEA.map.toFixed(2)} * (1.0 - gSeaKnown));
  fogged *= 1.0 - open;
  // (Tiles T4) No tile held there yet (the first moment): all mist.
  fogged = max(fogged, 1.0 - gHave);
  float rim = (1.0 - smoothstep(0.2, 2.6, gMistEdge)) * smoothstep(-0.3, 0.3, gMistEdge);
  under = mix(under, uLampCol * vec3(0.8, 0.74, 0.62), rim * rim * 0.32 * night);
  land = mix(land, vec3(dot(land, LUM)), 0.28 * (1.0 - water) * smoothstep(0.0, 0.25, fogged) * (1.0 - lit));
  vec3 col = mix(land, under, fogged);

  // The paper's tooth (as the page has it), its mottle on the ground in the mist so it slides with the map.
  vec2 fc = gl_FragCoord.xy;
  float speck = h1(floor(fc)) - 0.5;
  float mo = mix((n2(fc * 0.011) - 0.5) + 0.6 * (n2(fc * 0.032 + 5.0) - 0.5), (n2(p / px * 0.011) - 0.5) + 0.6 * (n2(p / px * 0.032 + 5.0) - 0.5), fogged);
  col += uPaperAmt * (speck * 0.05 + mo * 0.05) * mix(0.5, 1.0, fogged) * (0.4 + 0.6 * dot(uTint, vec3(0.3333)));
  oColor = vec4(col, uAlpha);
}
`;

/** The page's uniforms the map shares (the same objects, so it is graded and misted as the page is). */
export type MapShared = Record<
  'tMist' | 'tMistOld' | 'uMistSize' | 'uMistReveal' | 'uMistTime' | 'uMistLamps' | 'uMistSky' | 'uCloudLit' | 'uCloudShade' | 'uCloudRim' | 'uMistCol' | 'uLampCol' | 'uTint' | 'uLift' | 'uSat' | 'uChroma' | 'uContrast' | 'uGlow' | 'uCss' | 'uInk' | 'uPaperAmt' | 'uSkyWarm' | 'uSkyDim' | 'uSunAz',
  THREE.IUniform
>;

/** (Tiles T4) What the map's tiles are doing, for the stutter tool. */
export interface MapTileStats {
  held: number;
  queued: number;
  uploads: number;
  uploadMax: number;
  /** The frame the texture array was made and its first tile went up (ms): apart, as it clears the whole array. */
  firstMs: number;
  evicted: number;
  worker: HostCounts | null;
}

export interface WorldMapPass {
  /** (Platform 33) The context was lost and is back: every tile painted is gone with it, and asked for again. */
  restored(): void;
  /**
   * (Platform 33) Nothing moves and nobody is at it: the room for the tiles made now, one size of them a call (the card clears
   * all 128 layers of it, 45 MB, at the first tile put there: 25 to 50 ms, in the frame the map first opened). False: it is there.
   */
  makeAhead(): boolean;
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  readonly uniforms: Record<string, THREE.IUniform>;
  /**
   * The land or what stands on it changed: painted again where it changed (all of it the first time); the
   * old picture shows until it is done.
   */
  begin(input: WorldMapInput): void;
  /** (Tiles T4) Once a frame: up to two painted tiles to the graphics card (`ms` only bounds painting on the page, with no worker); true while there is more to do. */
  stepFor(ms: number): boolean;
  /** (Platform 17) A painting the map shows is under way. */
  busy(): boolean;
  /** (Tiles T4) The map is about to be shown: its view (from its uniforms) is what the tiles are wanted for. Never paints the whole chart. */
  ready(): void;
  /** (Tiles T4) Another view of the chart (the helm's small chart): its tiles are wanted too, for a few seconds. */
  look(view: MapView): void;
  /** A view of it was asked for (the map's, the helm's chart's). */
  asked(): boolean;
  /** True once anything of the land is there to show. */
  shows(): boolean;
  stats(): MapTileStats;
  dispose(): void;
}

/** Layers of the tile array: 128 tiles of 256 × 256 (32 MB, 43 MB with mips; the 4096 picture was 64 MB, 85 MB with mips). */
const LAYERS = 128;
/**
 * (Platform 39) On a phone it begins with so many (11 MB) and grows by as many whenever what the views want would not go in with
 * SPARE to spare: the helm's small chart holds about 21 tiles and had the whole array on the card in every fight.
 */
const STEP = 32, SPARE = 4;
/** Tiles uploaded a frame at most (a tile with its mips is 341 KB). */
const UPLOADS_A_FRAME = 2;
/** How long a view's tiles stay wanted after it was last seen (ms): the map's, the helm chart's. */
const VIEW_KEEP = 1000, LOOK_KEEP = 4000;

/**
 * (Tiles T4) `renderer`: the page's (the tiles go up through its own GL context, its state kept in step). Without it
 * (Node) the pass works out what to show but uploads nothing.
 */
export function createWorldMapPass(shared: MapShared, renderer?: THREE.WebGLRenderer, sparing = false): WorldMapPass {
  const uniforms: Record<string, THREE.IUniform> = {
    ...shared,
    tTiles: { value: null },
    tIndir: { value: null },
    uSize: { value: 1 },
    uCell: { value: 1 },
    uGrid: { value: 1 },
    uDepth: { value: 0 },
    uEye: { value: new THREE.Vector3() },
    uRight: { value: new THREE.Vector3() },
    uUp: { value: new THREE.Vector3() },
    uForward: { value: new THREE.Vector3(0, -1, 0) },
    uPersp: { value: 0 },
    uAlpha: { value: 0 },
    uWhirls: { value: mapWhirls },
  };
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: screenVertex,
    // (Its uniforms are the page's, the noise's pictures with them: only the Empire has a map.)
    fragmentShader: withBakedNoise(fragment),
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  const scene = stillScene().add(mesh);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ── The tiles held: a texture array's layers, and the indirection over them ──
  let pyr: Pyramid | null = null;
  const layers = new TileLayers(sparing ? STEP : LAYERS);
  let indir: THREE.DataTexture | null = null;
  const gl = renderer ? (renderer.getContext() as WebGL2RenderingContext) : null;
  let glTex: WebGLTexture | null = null;
  let arrayTex: THREE.ExternalTexture | null = null;
  const queue: TileOut[] = [];
  let wanted: number[] = [];
  let wantedSet = new Set<number>();
  let wantedSig = '';
  let workerDone = true;
  let changed = false;
  const views = { map: null as MapView | null, mapAt: -Infinity, look: null as MapView | null, lookAt: -Infinity };
  const st: MapTileStats = { held: 0, queued: 0, uploads: 0, uploadMax: 0, firstMs: 0, evicted: 0, worker: null };
  const root = tileKey(0, 0, 0);

  // ── The painting: in a worker, or (none) the same host on the page a little a frame ──
  let worker: Worker | null = null;
  let host: ImageHost | null = null;
  const send = (m: MapAsk, t?: Transferable[]): void => {
    if (worker) worker.postMessage(m, t ?? []);
    else if (host) {
      if (m.kind === 'world') host.setWorld(lastInput!);
      else if (m.kind === 'want') host.want(m.keys);
      else if (m.kind === 'drop') for (const k of m.keys) host.drop(k);
      else host.back(m.buf);
    }
  };
  const answered = (a: MapAnswer): void => {
    for (const t of a.tiles) queue.push(t);
    workerDone = a.wantedDone;
    st.worker = a.counts;
  };
  const start = (): void => {
    if (worker || host) return;
    if (typeof Worker === 'function') {
      try {
        worker = new Worker(new URL('./worldmap.worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = (e: MessageEvent<MapAnswer>) => answered(e.data);
        worker.onerror = () => {
          // Painted on the page from now on.
          worker?.terminate();
          worker = null;
          host = createImageHost();
          if (lastInput) host.setWorld(lastInput);
          host.want(wanted);
          for (const k of layers.keys()) host.drop(k);
          layers.clear();
          changed = true;
        };
        return;
      } catch {
        worker = null;
      }
    }
    host = createImageHost();
  };
  let lastInput: WorldMapInput | null = null;

  const setPyramid = (size: number): void => {
    if (pyr && pyr.size === size) return;
    pyr = pyramidOf(size);
    layers.clear();
    queue.length = 0;
    wantedSig = '';
    uniforms.uSize!.value = size;
    uniforms.uCell!.value = pyr.cell;
    uniforms.uGrid!.value = pyr.grid;
    uniforms.uDepth!.value = pyr.depth;
    indir?.dispose();
    indir = new THREE.DataTexture(new Uint8Array(pyr.grid * pyr.grid * 4), pyr.grid, pyr.grid, THREE.RGBAFormat, THREE.UnsignedByteType);
    indir.minFilter = THREE.NearestFilter;
    indir.magFilter = THREE.NearestFilter;
    indir.generateMipmaps = false;
    indir.needsUpdate = true;
    uniforms.tIndir!.value = indir;
    changed = true;
  };
  const makeArray = (): void => {
    if (glTex || !gl || !renderer) return;
    const made = gl.createTexture();
    glTex = made;
    renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, made);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, TILE_MIPS, gl.RGBA8, TILE, TILE, layers.capacity);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // (Platform 33) What three was told as the page began: asked here, the first map opened waited 22 ms for the card.
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, renderer.capabilities.getMaxAnisotropy()));
    arrayTex = new THREE.ExternalTexture(made);
  };
  /** The array (made, if it is not) bound, and bytes read as they lie. */
  const bindArray = (gl: WebGL2RenderingContext, renderer: THREE.WebGLRenderer): void => {
    makeArray();
    const s = renderer.state;
    s.bindTexture(gl.TEXTURE_2D_ARRAY, glTex!);
    s.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    s.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    s.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    s.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    s.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 0);
    s.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
    s.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    s.pixelStorei(gl.UNPACK_SKIP_IMAGES, 0);
  };
  /** (Platform 39) More layers: the array made anew, and what it held copied into it on the card, all within the frame. */
  const enlarge = (to: number): void => {
    const old = glTex, was = arrayTex, had = layers.capacity;
    layers.grow(to);
    if (!old || !gl || !renderer) return;
    glTex = null;
    makeArray();
    renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, glTex!);
    const bound = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING) as WebGLFramebuffer | null, from = gl.createFramebuffer();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    for (const k of layers.keys()) {
      const l = layers.layerOf(k);
      if (l >= had) continue;
      for (let m = 0; m < TILE_MIPS; m++) {
        gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, old, m, l);
        gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, m, 0, 0, l, 0, 0, TILE >> m, TILE >> m);
      }
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, bound);
    gl.deleteFramebuffer(from);
    if (uniforms.tTiles!.value) uniforms.tTiles!.value = arrayTex;
    was?.dispose();
    gl.deleteTexture(old);
  };
  /** Sizes of tile whose layers `makeAhead` has had cleared. */
  let cleared = 0;
  const pinned = (k: number): boolean => k === root || wantedSet.has(k);
  /** One painted tile into its layer (its buffer goes back to the painter). */
  const upload = (t: TileOut, dropped: number[]): void => {
    const layer = pyr ? layers.take(t.key, pinned, (k) => dropped.push(k)) : -1;
    if (layer < 0) dropped.push(t.key);
    else if (gl && renderer) {
      bindArray(gl, renderer);
      for (let m = 0; m < TILE_MIPS; m++) {
        const n = TILE >> m;
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, m, 0, 0, layer, n, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(t.buf, mipOffset(m), n * n * 4));
      }
    }
    if (layer >= 0) changed = true;
    st.uploads++;
    send({ kind: 'back', buf: t.buf }, [t.buf]);
  };
  /** The map's view from its own uniforms (as the shader casts its rays onto the sea). */
  const mapView = (): MapView => {
    const e = uniforms.uEye!.value as THREE.Vector3, r = uniforms.uRight!.value as THREE.Vector3, u = uniforms.uUp!.value as THREE.Vector3, f = uniforms.uForward!.value as THREE.Vector3;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let c = 0; c < 4; c++) {
      const a = c & 1 ? 1 : -1, b = c & 2 ? 1 : -1;
      const ox = r.x * a + u.x * b, oy = r.y * a + u.y * b, oz = r.z * a + u.z * b;
      const eye = uniforms.uPersp!.value as number, flat = 1 - eye;
      const px = e.x + ox * flat, py = e.y + oy * flat, pz = e.z + oz * flat;
      // (An eye that sees the horizon wants no more of the chart than is near.)
      const t = Math.min((SEA_Y - py) / Math.min(f.y + oy * eye, -1e-4), eye > 0 ? 4 * (e.y - SEA_Y) : Infinity);
      const hx = px + (f.x + ox * eye) * t, hz = pz + (f.z + oz * eye) * t;
      x0 = Math.min(x0, hx);
      z0 = Math.min(z0, hz);
      x1 = Math.max(x1, hx);
      z1 = Math.max(z1, hz);
    }
    return { x0, z0, x1, z1, css: (uniforms.uCss!.value as number) || 1 };
  };
  /** (Tiles 5) The views the wanted tiles were last worked out for: how many, then x0, z0, x1, z1, css each. */
  const lastViews = new Float64Array(11);
  /** The tiles the views shown lately want; posted to the painter when they change. */
  const rewant = (now: number): void => {
    if (!pyr) return;
    const vs: MapView[] = [];
    if (views.map && now - views.mapAt < VIEW_KEEP) vs.push(views.map);
    if (views.look && now - views.lookAt < LOOK_KEEP) vs.push(views.look);
    // (No view: what was wanted last stays wanted, and held.)
    if (vs.length === 0 && wanted.length > 0) return;
    // (Tiles 5) The same views as last time want the same tiles: not worked out (and joined into a string) again
    // every frame the map stands still.
    let same = wantedSig !== '' && lastViews[0] === vs.length;
    for (let i = 0; i < vs.length; i++) {
      const v = vs[i]!, o = 1 + i * 5;
      if (lastViews[o] !== v.x0 || lastViews[o + 1] !== v.z0 || lastViews[o + 2] !== v.x1 || lastViews[o + 3] !== v.z1 || lastViews[o + 4] !== v.css) same = false;
      lastViews[o] = v.x0;
      lastViews[o + 1] = v.z0;
      lastViews[o + 2] = v.x1;
      lastViews[o + 3] = v.z1;
      lastViews[o + 4] = v.css;
    }
    lastViews[0] = vs.length;
    if (same) return;
    const next = wantedTiles(pyr, vs, LAYERS - 8);
    const sig = next.join(',');
    if (sig === wantedSig) return;
    wantedSig = sig;
    wanted = next;
    wantedSet = new Set(next);
    if (next.length + SPARE > layers.capacity && layers.capacity < LAYERS) enlarge(Math.min(LAYERS, Math.ceil((next.length + SPARE) / STEP) * STEP));
    layers.touch(next);
    workerDone = false;
    send({ kind: 'want', keys: next });
  };
  const resolve = (): void => {
    if (!changed || !pyr || !indir) return;
    changed = false;
    if (resolveIndirection(pyr, (k) => layers.layerOf(k), indir.image.data as Uint8Array)) indir.needsUpdate = true;
    st.held = layers.size;
    if (layers.layerOf(root) >= 0 && arrayTex) uniforms.tTiles!.value = arrayTex;
  };
  let uploadedNow = false;
  /**
   * Asked for yet (the map or the helm's chart): nothing goes to the graphics card before. Making the array clears all of
   * it, which software rendering does on the CPU (1 to 4 s on the VM, in the first seconds of the page otherwise).
   */
  let asked = false;

  return {
    scene,
    camera,
    uniforms,
    makeAhead() {
      if (!gl || !renderer || asked || cleared >= TILE_MIPS) return false;
      bindArray(gl, renderer);
      // (The smallest first: a pixel put in one layer has the card clear that size in all of them.)
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, TILE_MIPS - 1 - cleared++, 0, 0, 0, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return true;
    },
    restored() {
      cleared = 0;
      glTex = null;
      arrayTex = null;
      uniforms.tTiles!.value = null;
      const held = [...layers.keys()];
      layers.clear();
      if (indir) indir.needsUpdate = true;
      changed = true;
      if (!worker && !host) return;
      send({ kind: 'drop', keys: held });
      workerDone = false;
      send({ kind: 'want', keys: wanted });
    },
    begin(input) {
      start();
      setPyramid(input.size);
      const was = lastInput, sameLand = was?.size === input.size && was.height === input.height && was.material === input.material && was.shelf === input.shelf;
      lastInput = input;
      // (Copied: the land is the world's own, and goes over only when it is another.)
      send({ kind: 'world', input: sameLand ? { size: input.size, cover: input.cover, tone: input.tone } : input });
      rewant(performance.now());
      workerDone = false;
    },
    busy() {
      return !workerDone || (asked && (queue.length > 0 || uploadedNow));
    },
    stepFor(ms) {
      const now = performance.now();
      if (!worker && host) {
        // (No worker: painted here, a tile at a time while there is time.)
        const until = now + ms;
        do {
          const r = host.pump();
          for (const t of r.out) queue.push(t);
          workerDone = r.wantedDone;
          st.worker = host.counts;
          if (!r.more) break;
        } while (performance.now() < until);
      }
      rewant(now);
      const t0 = performance.now();
      const dropped: number[] = [];
      let n = 0;
      while (asked && queue.length > 0 && n < UPLOADS_A_FRAME) {
        upload(queue.shift()!, dropped);
        n++;
      }
      if (dropped.length > 0) {
        st.evicted += dropped.length;
        send({ kind: 'drop', keys: dropped });
      }
      uploadedNow = n > 0;
      if (n > 0 && st.firstMs === 0) st.firstMs = performance.now() - t0;
      else if (n > 0) st.uploadMax = Math.max(st.uploadMax, performance.now() - t0);
      resolve();
      st.queued = queue.length;
      return queue.length > 0 || !workerDone;
    },
    ready() {
      asked = true;
      views.map = mapView();
      views.mapAt = performance.now();
    },
    look(view) {
      asked = true;
      views.look = view;
      views.lookAt = performance.now();
    },
    asked: () => asked,
    shows() {
      return uniforms.tTiles!.value !== null;
    },
    stats() {
      return { ...st };
    },
    dispose() {
      worker?.terminate();
      worker = null;
      host = null;
      if (gl && glTex) gl.deleteTexture(glTex);
      glTex = null;
      arrayTex?.dispose();
      indir?.dispose();
      material.dispose();
      g.dispose();
    },
  };
}
