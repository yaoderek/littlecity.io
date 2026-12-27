// The Empire's clouds by day, seen from an eye (the helm, the missile). Derek, 2026-12-25, of painted ones: "the silhouettes are very
// low poly, but then like the clouds are a little realistic … it really kind of removes depth from the faraway silhouettes".
//
// So they are things, as the wonders are: a few low-poly heaps, made once from a density (blobs on a flat foot), cut into facets, the
// light worked out by marching through that density (the sun through the cloud, and how shut in each place is), and strewn over a
// wide field at their true places, so they stand one behind another, pass as she sails, and go into the distance as the wonders do.
//
// Drawn by themselves into a picture of their own (r light, g openness, b how far off, a there); the page colours them in the sky's
// own light (./shaders/day-sky.ts). Made from the opening on, in what each frame has left (`ahead`).

import * as THREE from 'three';

/** Where the sun stands, for the sky, the mist's billows and the light in the clouds: its bearing (from +z toward +x) and height. */
export const SUN = { az: 5.44, el: 0.42 } as const;

const FIELD = 5600, MANY = 120, SHAPES = 7, FOOT = 128;

const mulberry = (a: number) => (): number => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

interface Heap { position: Float32Array; lit: Float32Array }
/** One heap: 1 wide each way from its middle, its foot at 0. `position`, and `lit` (light, openness), one value a facet. Forty
 *  milliseconds' work, so it stops at each row: whoever makes it goes on as time allows. */
function* heap(seed: number): Generator<void, Heap> {
  const r = mulberry(seed * 7919 + 17);
  const blobs: [number, number, number, number][] = [];
  const peaks = 2 + Math.floor(r() * 2);
  const tops = Array.from({ length: peaks }, (_, i) => ({ x: ((i + 0.5) / peaks) * 1.3 - 0.65 + (r() - 0.5) * 0.3, h: 0.35 + 0.5 * r() }));
  tops[Math.floor(r() * peaks)]!.h = 0.85;
  const crown = (x: number): number => Math.max(0.16, ...tops.map((t) => t.h * Math.exp(-(((x - t.x) / 0.34) ** 2))));
  for (let i = 0; i < 9; i++) {
    const x = (i / 8) * 1.7 - 0.85;
    blobs.push([x, 0.1, (r() - 0.5) * 0.35, 0.24 + 0.12 * r()]);
  }
  for (let i = 0; i < 22; i++) {
    const x = r() * 1.4 - 0.7, y = Math.sqrt(r()) * crown(x) * 0.85;
    blobs.push([x, y, (r() - 0.5) * 0.6 * (1 - 0.55 * (y / 0.9)), (0.17 + 0.12 * r()) * (1.15 - 0.4 * (y / 0.9))]);
  }
  // (Small round heads all over it, on its outside: they make it cloud and not a pebble.)
  for (let i = 0; i < 46; i++) {
    const x = r() * 1.7 - 0.85, w = r() * Math.PI, c = crown(x);
    blobs.push([x, 0.08 + Math.sin(w) * c * (0.8 + 0.12 * r()), Math.cos(w) * (0.26 + 0.16 * c), 0.09 + 0.085 * r()]);
  }
  const at = (x: number, y: number, z: number): number => {
    let s = 0;
    for (const b of blobs) {
      const q = 1 - ((x - b[0]) ** 2 + ((y - b[1]) * 1.1) ** 2 + (z - b[2]) ** 2) / (b[3] * b[3] * 1.55);
      if (q > 0) s += q * q;
    }
    return s - 0.2 - Math.max(0, 0.06 - y) * 9;
  };
  // Cut into facets: a net of points, one in each cell the surface goes through, four round each edge that crosses it.
  const S = 0.066, nx = 38, ny = 20, nz = 25, o = [-nx * S * 0.5, -0.17, -nz * S * 0.5] as const;
  const ix = (i: number, j: number, k: number): number => i + nx * (j + ny * k);
  const f = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) {
    yield;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (i === 0 && j === ny >> 1) yield;
      f[ix(i, j, k)] = at(o[0] + i * S, o[1] + j * S, o[2] + k * S);
    }
  }
  const pts = new Map<number, [number, number, number]>();
  const ends = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]] as const;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (i === 0 && j % 5 === 0) yield;
    let n = 0, x = 0, y = 0, z = 0;
    for (let a = 0; a < 8; a++) for (const d of [1, 2, 4]) {
      if (a & d) continue;
      const p = ends[a]!, q = ends[a | d]!, u = f[ix(i + p[0], j + p[1], k + p[2])]!, v = f[ix(i + q[0], j + q[1], k + q[2])]!;
      if (u > 0 === v > 0) continue;
      const t = u / (u - v);
      n++;
      x += p[0] + (q[0] - p[0]) * t;
      y += p[1] + (q[1] - p[1]) * t;
      z += p[2] + (q[2] - p[2]) * t;
    }
    if (n) pts.set(ix(i, j, k), [o[0] + (i + x / n) * S, o[1] + (j + y / n) * S, o[2] + (k + z / n) * S]);
  }
  const sun = [Math.sin(SUN.az) * Math.cos(SUN.el), Math.sin(SUN.el), Math.cos(SUN.az) * Math.cos(SUN.el)] as const;
  const position: number[] = [], lit: number[] = [];
  // (One facet is a square's four corners: one light all over it.)
  const face = (a: readonly number[], b: readonly number[], c: readonly number[], e: readonly number[]): void => {
    const u = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!], v = [e[0]! - b[0]!, e[1]! - b[1]!, e[2]! - b[2]!];
    let n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const l = Math.hypot(n[0]!, n[1]!, n[2]!);
    if (l < 1e-7) return;
    n = n.map((q) => q / l);
    const m = [0, 1, 2].map((q) => (a[q]! + b[q]! + c[q]! + e[q]!) / 4 + n[q]! * 0.03);
    // The sun through the cloud before it.
    let thick = 0;
    for (let s = 1; s <= 9; s++) thick += Math.max(0, at(m[0]! + sun[0] * s * 0.07, m[1]! + sun[1] * s * 0.07, m[2]! + sun[2] * s * 0.07));
    const facing = n[0]! * sun[0] + n[1]! * sun[1] + n[2]! * sun[2];
    const light = Math.exp(-0.42 * thick) * Math.max(0, 0.3 + 0.7 * facing) + 0.1 * (0.5 + 0.5 * n[1]!);
    // How shut in it is: what lies about it, out along its own facing and the ways beside that.
    let shut = 0;
    for (let q = 0; q < 14; q++) {
      const w = q * 2.399963, h = (q + 0.5) / 14, e = Math.sqrt(1 - h * h);
      const d = [Math.cos(w) * e, Math.sin(w) * e, 2 * h - 1], side = d[0]! * n[0]! + d[1]! * n[1]! + d[2]! * n[2]!;
      const g = side < 0 ? -1 : 1;
      for (const far of [0.08, 0.2]) shut += Math.min(1, Math.max(0, at(m[0]! + g * d[0]! * far, m[1]! + g * d[1]! * far, m[2]! + g * d[2]! * far) * 1.6)) * Math.abs(side);
    }
    const open = Math.exp(-0.16 * shut) * (0.5 + 0.5 * Math.min(1, Math.max(0, m[1]!) / 0.45)) * (0.82 + 0.18 * n[1]!);
    position.push(...a, ...b, ...c, ...a, ...c, ...e);
    for (let q = 0; q < 6; q++) lit.push(Math.min(1, light), open);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    if (i === 1) yield;
    const u = f[ix(i, j, k)]! > 0;
    const quad = (v: boolean, a: number, b: number, c: number, d: number): void => {
      if (u === v) return;
      const p = pts.get(a), q = pts.get(b), s = pts.get(c), t = pts.get(d);
      if (!p || !q || !s || !t) return;
      if (u) face(p, q, s, t);
      else face(p, t, s, q);
    };
    quad(f[ix(i + 1, j, k)]! > 0, ix(i, j - 1, k - 1), ix(i, j, k - 1), ix(i, j, k), ix(i, j - 1, k));
    quad(f[ix(i, j + 1, k)]! > 0, ix(i - 1, j, k - 1), ix(i - 1, j, k), ix(i, j, k), ix(i, j, k - 1));
    quad(f[ix(i, j, k + 1)]! > 0, ix(i - 1, j - 1, k), ix(i, j - 1, k), ix(i, j, k), ix(i - 1, j, k));
  }
  return { position: new Float32Array(position), lit: new Float32Array(lit) };
}

const VERTEX = /* glsl */ `
in vec3 position;
in vec2 lit;
in vec4 place;    // x, z in the field; how wide; how tall for that
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uEye;
uniform vec2 uDrift;
flat out vec2 vLit;
out float vFar;
void main(){
  vec2 rel = mod(place.xy + uDrift - uEye.xz + ${(FIELD / 2).toFixed(1)}, ${FIELD.toFixed(1)}) - ${(FIELD / 2).toFixed(1)};
  float d = length(rel);
  // (Look 09) A heap is made to be seen from off: right overhead one facet of it filled a quarter of the sky, a blue pane with
  // a ruled edge. As she comes under one it thins away to nothing, and grows again behind her.
  float wide = place.z * smoothstep(0.8, 2.3, d / place.z);
  vec3 at = vec3(rel.x, ${FOOT.toFixed(1)} + max(uEye.y - 40.0, 0.0) + place.z * 0.12 * (place.w - 1.0), rel.y) + position * vec3(wide, wide * place.w, wide);
  vLit = lit;
  vFar = max(1.0 - exp(-pow(d / 1500.0, 1.4)), smoothstep(2000.0, 2700.0, d));
  gl_Position = projectionMatrix * viewMatrix * vec4(at + uEye * vec3(1.0, 0.0, 1.0), 1.0);
}`;
const FRAGMENT = /* glsl */ `
precision highp float;
flat in vec2 vLit;
in float vFar;
out vec4 outColor;
void main(){ outColor = vec4(vLit, vFar, 1.0); }`;

export interface SkyClouds {
  /** The picture of them this frame, for the page. */
  readonly texture: THREE.Texture;
  /** Goes on making them until then (by the page's clock). Nothing to do once all are made. */
  ahead(until: number): void;
  /** Draws them as `eye` sees them, into a picture `w` by `h`. */
  draw(eye: THREE.PerspectiveCamera, w: number, h: number, seconds: number): void;
  dispose(): void;
}

export function createSkyClouds(renderer: THREE.WebGLRenderer): SkyClouds {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: true, stencilBuffer: false, colorSpace: THREE.NoColorSpace });
  const uniforms = { uEye: { value: new THREE.Vector3() }, uDrift: { value: new THREE.Vector2() } };
  const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, side: THREE.DoubleSide });
  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false;
  const camera = new THREE.PerspectiveCamera();
  camera.matrixAutoUpdate = false;
  const clear = new THREE.Color(), black = new THREE.Color(0);
  const r = mulberry(41);
  // (Strewn by a grid, each a little off its place, so no two stand in one another and none leaves a hole.)
  const side = Math.ceil(Math.sqrt(MANY)), places: number[][] = Array.from({ length: SHAPES }, () => []);
  for (let i = 0; i < side * side; i++) {
    const grow = r();
    if (r() < 0.16) continue;
    places[Math.floor(r() * SHAPES)]!.push(((i % side) + 0.15 + 0.7 * r()) * (FIELD / side), (Math.floor(i / side) + 0.15 + 0.7 * r()) * (FIELD / side), 70 + 150 * grow * grow + 40 * r(), 0.75 + 0.55 * r());
  }
  let made = 0, making: Generator<void, Heap> | null = null;
  const ahead = (until: number): void => {
    while (made < SHAPES && performance.now() < until) {
      const next = (making ??= heap(made + 1)).next();
      if (next.done) {
        const { position, lit } = next.value, g = new THREE.InstancedBufferGeometry(), at = places[made]!;
        g.setAttribute('position', new THREE.BufferAttribute(position, 3));
        g.setAttribute('lit', new THREE.BufferAttribute(lit, 2));
        g.setAttribute('place', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
        g.instanceCount = at.length / 4;
        const mesh = new THREE.Mesh(g, material);
        mesh.frustumCulled = false;
        scene.add(mesh);
        made++;
        making = null;
      }
    }
  };
  return {
    texture: target.texture,
    ahead,
    draw(eye, w, h, seconds) {
      if (target.width !== w || target.height !== h) target.setSize(w, h);
      camera.fov = eye.fov;
      camera.aspect = eye.aspect;
      camera.near = 20;
      camera.far = 6000;
      camera.updateProjectionMatrix();
      camera.matrix.copy(eye.matrixWorld);
      camera.matrixWorld.copy(eye.matrixWorld);
      camera.matrixWorldInverse.copy(eye.matrixWorldInverse);
      camera.matrixWorldAutoUpdate = false;
      uniforms.uEye.value.setFromMatrixPosition(eye.matrixWorld);
      uniforms.uDrift.value.set(seconds * 1.6, seconds * 0.7);
      const was = renderer.getRenderTarget(), a = renderer.getClearAlpha();
      renderer.getClearColor(clear);
      renderer.setRenderTarget(target);
      renderer.setClearColor(black, 0);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);
      renderer.setClearColor(clear, a);
      renderer.setRenderTarget(was);
    },
    dispose() {
      target.dispose();
      material.dispose();
      for (const m of scene.children) (m as THREE.Mesh).geometry.dispose();
    },
  };
}
