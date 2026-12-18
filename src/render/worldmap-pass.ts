// The one world's map on screen (./worldmap.ts paints the land): one pass over the finished page. Where each
// pixel's ray meets the sea's level the land is read, and over it lies the same mist as the 3D view's (its
// field, its grey, its mottle on the ground, the lamplight at its edge, seen land faintly through it), so the
// map is the world seen from straight above. Past the world's edge it is mist as deep as it gets: the map
// has no edge, frame or margin. Its opacity is the change between the 3D view and the map (sea/plan.ts
// flatFade, timed); once it covers everything the world is not drawn.

import * as THREE from 'three';
import { stillScene } from './still-scene';
import { SEA_Y } from '@/core/grid';
import { MIST_GLSL, SEEN_SEA } from './mist';
import { screenVertex } from './shaders/composite';
import { NOISE } from './shaders/surface';
import { chartPainter, chartWorld, COAST_AT, dirtyRect, mapScale, type ChartWorld, type WorldMapInput } from './worldmap';
import type { MapAnswer, MapAsk } from './worldmap.worker';

const fragment = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 oColor;
uniform sampler2D tMap;
uniform float uSize;      // the world, columns a side
uniform vec3 uEye;
uniform vec3 uRight;      // camera right × half width
uniform vec3 uUp;         // camera up × half height
uniform vec3 uForward;
uniform float uAlpha;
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
const vec3 LUM = vec3(0.299, 0.587, 0.114);
vec3 grade(vec3 c){
  vec3 g = mix(vec3(dot(c, LUM)), c, uChroma);
  g *= pow(max(dot(g, LUM), 1e-3), uContrast - 1.0);
  g *= uTint;
  return mix(vec3(dot(g, LUM)), g, uSat) + uLift;
}
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 p3 = uEye + uRight * ndc.x + uUp * ndc.y;
  vec3 hit = p3 + uForward * ((${SEA_Y.toFixed(4)} - p3.y) / min(uForward.y, -1e-4));
  vec2 p = hit.xz;
  float px = 1.0 / max(uCss, 1e-3);   // columns a CSS pixel
  vec4 tm = texture(tMap, clamp(p / uSize, 0.0, 1.0));
  vec3 raw = tm.rgb;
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
  // Explored: the land and sea in their own colours, muted, under the same thin veil as the 3D view's, so the
  // map fills in as she sails; the unexplored under the whole mist. (The boat's lamp is not on the map.)
  vec3 under = mc;
  // (Explored water all but clear: her track plain on the map; the ships' live clearings are not drawn here.)
  float water = 1.0 - smoothstep(${COAST_AT.toFixed(2)} - 0.08, ${COAST_AT.toFixed(2)} + 0.02, tm.a);
  float fogged = (1.0 - lit) * max(mistCover(p, seen, night, water, 0.0), water * smoothstep(0.1, 0.9, seen) * hazed * ${SEEN_SEA.map.toFixed(2)});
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
  'tMist' | 'tMistOld' | 'uMistSize' | 'uMistReveal' | 'uMistTime' | 'uMistLamps' | 'uMistSky' | 'uCloudLit' | 'uCloudShade' | 'uCloudRim' | 'uMistCol' | 'uLampCol' | 'uTint' | 'uLift' | 'uSat' | 'uChroma' | 'uContrast' | 'uGlow' | 'uCss' | 'uInk' | 'uPaperAmt',
  THREE.IUniform
>;

export interface WorldMapPass {
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  readonly uniforms: Record<string, THREE.IUniform>;
  /**
   * The land or what stands on it changed: painted again where it changed (all of it the first time); the
   * old picture shows until it is done.
   */
  begin(input: WorldMapInput): void;
  /** Paints a few more rows (about 2 ms); true while there is more to do. */
  step(rows?: number): boolean;
  /**
   * (Platform 17) Paints rows for about `ms` (a row at a time); true while there is more to do. On the 1024 chart a
   * row of land is a millisecond or more, and sixteen of them were frames of 20 ms while she sailed.
   */
  stepFor(ms: number): boolean;
  /** (Platform 17) A painting is under way. */
  busy(): boolean;
  /** A map exists to show (finishes the one under way at once if there is none yet). */
  ready(): void;
  dispose(): void;
}

/** Rows of the map painted a frame: about 2 ms on a laptop; the whole map (2048 rows) in about two seconds. */
const ROWS_A_FRAME = 16;
/** (Platform 17b) Rows of a whole new picture sent to the graphics card a frame (a 4096 picture in 64 frames, about a second; 512 rows were a 33 ms upload). */
const BAND_ROWS = 64;

/**
 * (Platform 17b) Copies a small texture's pixels into the map's at (x, y) (the renderer's copyTextureToTexture). Given,
 * and where the page has workers, the map is painted in one (./worldmap.worker.ts), off the page's thread: before, its
 * painting was a steady 2 ms of each frame while the world changed, working out what is near each column a spike of 50
 * to 100 ms each time, and its first upload 50 ms.
 */
export type MapPut = (src: THREE.Texture, dst: THREE.Texture, x: number, y: number) => void;

export function createWorldMapPass(shared: MapShared, init: (tex: THREE.Texture) => void = () => {}, put?: MapPut): WorldMapPass {
  let tex: THREE.DataTexture | null = null;
  let world: ChartWorld | null = null;
  let job: { painter: ReturnType<typeof chartPainter>; size: number; full: boolean; input: WorldMapInput } | null = null;
  /** What the picture last finished shows. */
  let done: WorldMapInput | null = null;
  let buffer: Uint8ClampedArray | null = null;
  const uniforms: Record<string, THREE.IUniform> = {
    ...shared,
    tMap: { value: null },
    uSize: { value: 1 },
    uEye: { value: new THREE.Vector3() },
    uRight: { value: new THREE.Vector3() },
    uUp: { value: new THREE.Vector3() },
    uForward: { value: new THREE.Vector3(0, -1, 0) },
    uAlpha: { value: 0 },
  };
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: screenVertex,
    fragmentShader: fragment,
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
  /** Uploads what was painted: all of it, or (a change) only its rows' spans. */
  const upload = (px: Uint8ClampedArray, size: number, rect: [number, number, number, number] | null): void => {
    const w = size * mapScale(size);
    if (!tex || tex.image.width !== w) {
      tex?.dispose();
      tex = new THREE.DataTexture(new Uint8Array(px.buffer, px.byteOffset, px.byteLength), w, w, THREE.RGBAFormat, THREE.UnsignedByteType);
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = 4;
      rect = null;
    }
    tex.clearUpdateRanges();
    if (rect) {
      const S = mapScale(size);
      for (let y = rect[1] * S; y < rect[3] * S; y++) tex.addUpdateRange((y * w + rect[0] * S) * 4, (rect[2] - rect[0]) * S * 4);
    }
    tex.needsUpdate = true;
    // Sent to the graphics card now: a later change's rows would otherwise be the only rows ever sent, if the
    // map was not drawn in between (art: the map came up black but for the last change).
    init(tex);
    uniforms.tMap!.value = tex;
    uniforms.uSize!.value = size;
  };
  const step = (rows = ROWS_A_FRAME): boolean => {
    if (!job) return false;
    if (!job.painter.step(rows)) return true;
    upload(job.painter.out, job.size, job.full ? null : job.painter.rect);
    done = job.input;
    job = null;
    return false;
  };
  // ── (Platform 17b) Painted in a worker ──
  let worker: Worker | null = null;
  /** The last world begun (painted on the page instead, if the map must show before the worker has answered). */
  let last: WorldMapInput | null = null;
  /** A world waiting for the worker to be free (the latest only). */
  let pending: WorldMapInput | null = null;
  let asked = 0;
  let inFlight = false;
  /** A whole new picture going to the graphics card a band a frame; shown when all of it is there. */
  let bands: { px: Uint8ClampedArray; size: number; next: number } | null = null;
  const newTexture = (w: number, data: Uint8Array | null): THREE.DataTexture => {
    const t = new THREE.DataTexture(data, w, w, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    return t;
  };
  const ask = (input: WorldMapInput): void => {
    inFlight = true;
    // (Copied, a few MB: the land is the world's own, and the last world is kept here in case it must be painted here.)
    worker!.postMessage({ id: ++asked, input } satisfies MapAsk);
  };
  /** One band of the new picture to the graphics card; the picture shown once it is all there. */
  const sendBand = (): void => {
    const b = bands!;
    const W = b.size * mapScale(b.size);
    if (!tex || tex.image.width !== W || b.next === 0) {
      if (!tex || tex.image.width !== W) {
        tex?.dispose();
        tex = newTexture(W, null);
        // (Room for it only; its pixels come a band at a time.)
        tex.source.dataReady = false;
        tex.mipmapsAutoUpdate = false;
        tex.needsUpdate = true;
        init(tex);
        uniforms.tMap!.value = null;
      }
    }
    const y0 = b.next, y1 = Math.min(W, y0 + BAND_ROWS);
    const src = new THREE.DataTexture(new Uint8Array(b.px.buffer, b.px.byteOffset + y0 * W * 4, (y1 - y0) * W * 4), W, y1 - y0, THREE.RGBAFormat, THREE.UnsignedByteType);
    // (The last band makes the mipmaps.)
    tex.mipmapsAutoUpdate = y1 >= W;
    put!(src, tex, 0, y0);
    src.dispose();
    b.next = y1;
    if (y1 >= W) {
      bands = null;
      uniforms.tMap!.value = tex;
      uniforms.uSize!.value = b.size;
    }
  };
  const answered = (a: MapAnswer): void => {
    inFlight = false;
    if (a.px && a.rect) {
      const S = mapScale(a.size), W = a.size * S;
      if (a.full || !tex || tex.image.width !== W || bands) {
        // A whole picture (a change while a whole one is still going up is painted whole: rare, at the start).
        if (a.full) bands = { px: a.px, size: a.size, next: 0 };
      } else {
        const [x0, z0, x1, z1] = a.rect;
        const w = (x1 - x0) * S, h = (z1 - z0) * S;
        const src = new THREE.DataTexture(new Uint8Array(a.px.buffer, a.px.byteOffset, a.px.byteLength), w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
        put!(src, tex, x0 * S, z0 * S);
        src.dispose();
      }
    }
    if (pending) {
      const next = pending;
      pending = null;
      ask(next);
    }
  };
  const startWorker = (): boolean => {
    if (worker) return true;
    if (!put || typeof Worker !== 'function') return false;
    try {
      worker = new Worker(new URL('./worldmap.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      put = undefined;
      return false;
    }
    worker.onmessage = (e: MessageEvent<MapAnswer>) => answered(e.data);
    worker.onerror = () => {
      // Painted on the page from now on, as before.
      worker?.terminate();
      worker = null;
      put = undefined;
      inFlight = false;
      bands = null;
      const again = pending ?? last;
      pending = null;
      if (again) mainBegin(again);
    };
    return true;
  };
  const mainBegin = (input: WorldMapInput): void => {
    // Painted again from what was last finished: only where anything differs since (all of it the first
    // time, or when the world's size changed).
    const rect = done && buffer && done.size === input.size ? dirtyRect(done, input) : null;
    world = chartWorld(input, world);
    if (done && buffer && done.size === input.size && !rect) {
      job = null;
      return;
    }
    const W = input.size * mapScale(input.size);
    if (!buffer || buffer.length !== W * W * 4) buffer = new Uint8ClampedArray(W * W * 4);
    job = { painter: chartPainter(world, buffer, rect ?? undefined), size: input.size, full: !rect, input };
  };
  return {
    scene,
    camera,
    uniforms,
    begin(input) {
      if (startWorker()) {
        last = input;
        if (inFlight) pending = input;
        else ask(input);
        return;
      }
      mainBegin(input);
    },
    step,
    busy() {
      return job !== null || inFlight || pending !== null || bands !== null;
    },
    stepFor(ms) {
      if (bands) {
        sendBand();
        return true;
      }
      if (worker) return inFlight || pending !== null;
      const until = performance.now() + ms;
      let more = step(1);
      while (more && performance.now() < until) more = step(1);
      return more;
    },
    ready() {
      if (uniforms.tMap!.value) return;
      if (bands) {
        while (bands) sendBand();
        return;
      }
      if (worker && last) {
        // Asked for before the worker has answered (the first seconds): painted here at once, as before.
        tex?.dispose();
        tex = null;
        mainBegin(last);
      }
      if (!tex) while (step(1 << 20));
    },
    dispose() {
      worker?.terminate();
      worker = null;
      tex?.dispose();
      material.dispose();
      g.dispose();
    },
  };
}
