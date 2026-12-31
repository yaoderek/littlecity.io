// The ink stage (Slice 07): a small picture-maker of its own for films that are drawn, not filmed. Owner: Slice.
//
// It has its own canvas over the game's (the game draws nothing under it while it covers the page) and lets everything go when the
// film is over. A frame: `begin(eye, look)`, draw what is in it, `end(page)`. See README.md.

import { firstCorner } from '@/render/first-corner';
import type { Bent } from './arm';
import type { Packed } from './pack';
import { MANY_F, MANY_V, PAGE_F, PUFF_F, PUFF_V, SEA_F, SEA_V, SHADE_F, SKY_F, SKY_V, STROKE_F, STROKE_V, STRAND_F, STRAND_V, THING_F, THING_V, TIDE_F, WALL_F, WALL_V } from './glsl';
import { lensOf, type Eye, type Lens, type M4, mul, type V3 } from './maths';

type Num = number | readonly number[] | Float32Array;
export type Told = Record<string, Num | readonly (readonly number[])[]>;

/** The light and the air of an act: every uniform of ./glsl.ts COMMON that is colour. */
export interface Look {
  sun: V3;
  lit: V3;
  shade: V3;
  deep: V3;
  rim: V3;
  /** How much rim, where it begins, how many windows are lit. */
  rimK: V3;
  /** The far air toward the light, away from it, low over the sea. */
  airA: V3;
  airB: V3;
  airC: V3;
  /** From this far, over so far; how thick low down. */
  airFrom: number;
  airOver: number;
  airLow: number;
  ember?: { at: V3; reach: number; colour: V3 } | null;
  /** A great lamp's beam going round: the lamp, where it points (yaw: 0 along +z), half its angle, its colour, how strong. */
  beam?: { at: V3; yaw: number; half: number; colour: V3; k: number } | null;
  /** The dark running over the world: where from (x, z), how far it has come; its own dark, and what is left of the light in it. */
  gone?: { from: readonly [number, number]; far: number; dark: V3; left: V3 } | null;
}

/** What is under the canvas shows through: round a place on the water, over so much of the sky (0 to 1); `her`: how much of the things (not the white water) is still drawn; `day`: the dawn on the torn edge. */
export interface Open { at: readonly [number, number]; far: number; sky: number; her: number }
/** What the page's last pass is told (./glsl.ts PAGE_F); all left out: ink and paper alone. */
export interface Page {
  ink?: V3;
  inkDark?: number;
  /** How thick the pen is (CSS pixels at a picture 900 high), and how far off inner lines and outlines are drawn. */
  pen?: number;
  inner?: number;
  outer?: number;
  speed?: { k: number; x?: number; y?: number; near?: number; colour?: V3; a?: number };
  /** The picture gone to two tones; `blow`: what struck, drawn over it in `c` (./glsl.ts `uBlow`: which, its turn, its size, its chance). */
  impact?: { cut: number; a: V3; b: V3; x?: number; y?: number; c?: V3; blow?: readonly [number, number, number, number] } | null;
  rain?: { k: number; slant?: number; size?: number; colour?: V3 };
  fade?: { k: number; colour: V3 };
  wash?: { k: number; size?: number };
  open?: Open | null;
  /** The picture the other way round (left is right). */
  flip?: boolean;
  lift?: V3;
  gain?: V3;
  paper?: number;
}

export interface Thing {
  readonly vao: WebGLVertexArrayObject;
  readonly corners: number;
  readonly lo: readonly number[];
  readonly size: readonly number[];
  readonly buffers: WebGLBuffer[];
}
/** Many of one drawing: twelve numbers each (./glsl.ts MANY_V), or a cloud's puffs (eight). */
export interface Many {
  readonly vao: WebGLVertexArrayObject;
  readonly corners: number;
  readonly each: WebGLBuffer;
  readonly buffers: WebGLBuffer[];
  /** How many numbers each has. */
  readonly floats: number;
  count: number;
}

export interface ThingOpts {
  /** A lantern's light comes round its edge, and through it (an arm across the eye). */
  flesh?: number;
  tint?: V3;
  tintK?: number;
  glow?: V3;
  glowK?: number;
  ink?: number;
  inkAdd?: number;
  sway?: number;
  /** Nothing of it lower than this is drawn. */
  cut?: number;
  /** Laid along a spine. */
  bend?: Bent;
}

const STILL: M4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const NOTHING = new Float32Array(256);
class Prog {
  private readonly at = new Map<string, { loc: WebGLUniformLocation; type: number; n: number }>();
  constructor(private readonly gl: WebGL2RenderingContext, readonly p: WebGLProgram) {
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const u = gl.getActiveUniform(p, i)!, name = u.name.replace(/\[0\]$/, '');
      this.at.set(name, { loc: gl.getUniformLocation(p, u.name)!, type: u.type, n: u.size });
    }
  }
  /** What was told of it since it was last begun. */
  private readonly told = new Set<string>();
  /** Each drawing starts from nothing: what it does not say is 0, never what the drawing before it (another shot, another film) said. */
  begin(): void {
    const gl = this.gl;
    for (const k of this.told) {
      const { loc, type, n } = this.at.get(k)!;
      if (type === gl.FLOAT) gl.uniform1fv(loc, NOTHING, 0, n);
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(loc, NOTHING, 0, n * 2);
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(loc, NOTHING, 0, n * 3);
      else if (type === gl.FLOAT_VEC4) gl.uniform4fv(loc, NOTHING, 0, n * 4);
    }
    this.told.clear();
  }
  set(name: string, v: Num | readonly (readonly number[])[]): void {
    const u = this.at.get(name);
    if (!u) return;
    this.told.add(name);
    const gl = this.gl;
    const a: Float32List = typeof v === 'number' ? [v] : ((Array.isArray(v) && Array.isArray(v[0]) ? (v as number[][]).flat() : v) as number[]);
    if (u.type === gl.FLOAT) gl.uniform1fv(u.loc, a);
    else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.loc, a);
    else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.loc, a);
    else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.loc, a);
    else if (u.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u.loc, false, a);
    else gl.uniform1i(u.loc, v as number);
  }
  all(o: Told): void {
    for (const k in o) this.set(k, o[k]!);
  }
}

// (In the order they are asked of the card: what a quiet shot needs first.)
const SOURCES = {
  page: [SKY_V, PAGE_F],
  sea: [SEA_V, SEA_F],
  sky: [SKY_V, SKY_F],
  thing: [THING_V, THING_F],
  stroke: [STROKE_V, STROKE_F],
  puff: [PUFF_V, PUFF_F],
  shade: [THING_V, SHADE_F],
  wall: [WALL_V, WALL_F],
  tide: [WALL_V, TIDE_F],
  many: [MANY_V, MANY_F],
  strand: [STRAND_V, STRAND_F],
} as const;
export type ProgName = keyof typeof SOURCES;

/** Chance baked small: smooth in two grains, and lumps in two sizes; it repeats every way. */
function noiseBytes(n: number): Uint8Array {
  const out = new Uint8Array(n * n * n * 4);
  let s = 90210;
  const roll = (): number => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  // (Platform 44) What a point asks of its place along one way is the same for its whole row: worked out once a grain.
  const f = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
  const along = (m: number): { i: Int32Array; u: Float64Array; f: Float64Array } => {
    const i = new Int32Array(n), u = new Float64Array(n), e = new Float64Array(n);
    for (let x = 0; x < n; x++) {
      const at = (x / n) * m;
      i[x] = Math.floor(at);
      u[x] = at;
      e[x] = f(at - i[x]!);
    }
    return { i, u, f: e };
  };
  const smooth = (m: number): ((x: number, y: number, z: number) => number) => {
    const g = Float32Array.from({ length: m * m * m }, roll), { i: I, f: F } = along(m);
    return (x, y, z) => {
      const i = I[x]!, j = I[y]!, k = I[z]!, u = F[x]!, v = F[y]!, w = F[z]!, i1 = (i + 1) % m;
      const j0 = j * m, j1 = ((j + 1) % m) * m, k0 = k * m * m, k1 = ((k + 1) % m) * m * m;
      return (
        g[i + j0 + k0]! * (1 - u) * (1 - v) * (1 - w) + g[i1 + j0 + k0]! * u * (1 - v) * (1 - w) +
        g[i + j1 + k0]! * (1 - u) * v * (1 - w) + g[i1 + j1 + k0]! * u * v * (1 - w) +
        g[i + j0 + k1]! * (1 - u) * (1 - v) * w + g[i1 + j0 + k1]! * u * (1 - v) * w +
        g[i + j1 + k1]! * (1 - u) * v * w + g[i1 + j1 + k1]! * u * v * w
      );
    };
  };
  const lump = (m: number): ((x: number, y: number, z: number) => number) => {
    const g = Float32Array.from({ length: m * m * m * 3 }, roll), { i: I, u: U } = along(m);
    return (px, py, pz) => {
      const i = I[px]!, j = I[py]!, k = I[pz]!, x = U[px]!, y = U[py]!, z = U[pz]!, fx = x - i, fy = y - j, fz = z - k;
      let best = 9;
      // (Its own box first; one whose nearest side is no nearer than the best so far holds nothing.)
      for (let c = 0; c < 3; c++) {
        const cc = c === 2 ? -1 : c, wz = cc < 0 ? fz : cc > 0 ? 1 - fz : 0;
        if (wz * wz >= best) continue;
        const kk = ((k + cc + m) % m) * m * m;
        for (let b = 0; b < 3; b++) {
          const bb = b === 2 ? -1 : b, wy = bb < 0 ? fy : bb > 0 ? 1 - fy : 0;
          if (wz * wz + wy * wy >= best) continue;
          const jj = kk + ((j + bb + m) % m) * m;
          for (let a = 0; a < 3; a++) {
            const aa = a === 2 ? -1 : a, wx = aa < 0 ? fx : aa > 0 ? 1 - fx : 0;
            if (wz * wz + wy * wy + wx * wx >= best) continue;
            const o = (jj + ((i + aa + m) % m)) * 3;
            const dx = i + aa + g[o]! - x, dy = j + bb + g[o + 1]! - y, dz = k + cc + g[o + 2]! - z, d = dx * dx + dy * dy + dz * dz;
            if (d < best) best = d;
          }
        }
      }
      return Math.max(0, 1 - Math.sqrt(best));
    };
  };
  const a1 = smooth(5), a2 = smooth(11), b1 = smooth(13), b2 = smooth(16), c1 = lump(5), c2 = lump(9);
  const spread = (v: number): number => Math.max(0, Math.min(255, (0.5 + (v - 0.5) * 1.7) * 255));
  let o = 0;
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    out[o++] = spread(a1(x, y, z) * 0.66 + a2(x, y, z) * 0.34);
    out[o++] = spread(b1(x, y, z) * 0.6 + b2(x, y, z) * 0.4);
    out[o++] = Math.min(255, c1(x, y, z) * 255);
    out[o++] = Math.min(255, c2(x, y, z) * 255);
  }
  return out;
}

/** Corners sent to a phone's card in one piece (InkStage.sends). */
const PIECE = 300000;

interface Asked {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  pending: Map<ProgName, { p: WebGLProgram; v: WebGLShader; f: WebGLShader }>;
}
/** The card's pixels to a length of the page's: two to a point at most. */
const pixels = (length: number): number => Math.max(2, Math.round(length * Math.min(2, window.devicePixelRatio || 1)));
/** A canvas of its own, and all its programs asked for at once, so the browser builds them side by side. */
function askInk(): Asked {
  const canvas = document.createElement('canvas'), page = document.documentElement;
  // (Platform 44) As large as it will be over the page (InkStage.size), before it has a card's picture: made larger after its programs were
  // asked for, the page stood till every one was built.
  [canvas.width, canvas.height] = [page.clientWidth, page.clientHeight].map(pixels) as [number, number];
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('ink: no webgl2');
  gl.getExtension('KHR_parallel_shader_compile');
  // (Platform 44) And the other it will want (firstCorner), before any shader: asked for the first time after them, the page stood till all were built.
  gl.getExtension('WEBGL_provoking_vertex');
  const pending: Asked['pending'] = new Map();
  for (const name of Object.keys(SOURCES) as ProgName[]) {
    const [vs, fs] = SOURCES[name], p = gl.createProgram();
    const make = (kind: number, src: string): WebGLShader => {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      return s;
    };
    const v = make(gl.VERTEX_SHADER, vs), f = make(gl.FRAGMENT_SHADER, fs);
    gl.linkProgram(p);
    pending.set(name, { p, v, f });
  }
  gl.flush();
  return { canvas, gl, pending };
}
let soon: Asked | null = null;
/**
 * (Platform 44) The next stage's programs, asked for ahead of it: the opening's, as soon as a new Empire is known. Asked for as the film
 * is made they stood behind some forty of the game's, seconds each where Windows draws (Direct3D), and the first picture is the film's.
 */
export function sendForInk(): void {
  try {
    soon ??= askInk();
  } catch {
    // (Asked for again, and said, when the film is made.)
  }
}

export class InkStage {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  private readonly progs = new Map<ProgName, Prog>();
  private readonly pending: Asked['pending'];
  private noise: WebGLTexture;
  /** Its lumps alone, for the sums that must say what a shader says. */
  private readonly lump: Uint8Array;
  private color!: WebGLTexture;
  private id!: WebGLTexture;
  private depth!: WebGLTexture;
  private target!: WebGLFramebuffer;
  private shadow: WebGLTexture;
  private shadowTo: WebGLFramebuffer;
  private quad: WebGLVertexArrayObject;
  private grid: { vao: WebGLVertexArrayObject; n: number };
  private sheet: { vao: WebGLVertexArrayObject; n: number };
  private strokes: { vao: WebGLVertexArrayObject; buf: WebGLBuffer };
  private readonly made: WebGLBuffer[] = [];
  private w = 0;
  private h = 0;
  /** The pictures' size against the page's own pixels: 1.5 on a strong machine (sharper lines), down to 0.6 on a weak one. */
  scale = 1.25;
  lens!: Lens;
  private look!: Look;
  private t = 0;
  private shadowVP: M4 | null = null;

  constructor(parent: HTMLElement, z = 2147482980) {
    const { canvas, gl, pending } = soon ?? askInk();
    soon = null;
    this.canvas = canvas;
    this.gl = gl;
    this.pending = pending;
    canvas.style.cssText = `position:fixed;inset:0;width:100%;height:100%;z-index:${z};pointer-events:none;`;
    canvas.dataset.ui = 'ink';
    parent.append(canvas);
    // (Or WebKit writes a list of every corner again for each drawing: the lighthouse's 37 MB held 450 on an iPhone's card.)
    firstCorner(gl);
    this.noise = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, this.noise);
    const N = 48, bytes = noiseBytes(N);
    this.lump = bytes.filter((_, i) => i % 4 === 2);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, N, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.REPEAT);
    // The shadows' own depth. (A small picture shows no finer one.)
    this.shadowTo = gl.createFramebuffer();
    this.shadow = this.shadowOf(this.high * this.w < 1.2e6 ? 1024 : 2048);
    this.quad = this.layout([[0, 2, new Float32Array([-1, -1, 3, -1, -1, 3])]]);
    this.grid = this.fan(260, 220);
    this.sheet = this.uvSheet(260, 150);
    const vao = gl.createVertexArray(), buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    [4, 4, 4, 2].forEach((n, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 56, i * 16);
    });
    gl.bindVertexArray(null);
    this.strokes = { vao, buf };
    this.made.push(buf);
  }

  private shadowOf(size: number): WebGLTexture {
    const gl = this.gl, t = gl.createTexture();
    this.shadowSize = size;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    gl.drawBuffers([gl.NONE]);
    return t;
  }
  private shadowSize = 0;
  /** No shadow is cast from here on: its map is let go. */
  noShadows(): void {
    this.gl.deleteTexture(this.shadow);
    this.shadow = this.shadowOf(1);
  }

  /** Its programs are built: all of them, or those named (asked each frame: it never stops the page to wait for them). */
  ready(names?: readonly ProgName[]): boolean {
    const gl = this.gl, ext = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
    for (const [name, { p, v, f }] of this.pending) {
      if (ext && !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)) continue;
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`ink ${name}: ${gl.getShaderInfoLog(v) ?? ''}${gl.getShaderInfoLog(f) ?? ''}${gl.getProgramInfoLog(p) ?? ''}`);
      gl.deleteShader(v);
      gl.deleteShader(f);
      this.progs.set(name, new Prog(gl, p));
      this.pending.delete(name);
    }
    return names ? names.every((n) => this.progs.has(n)) : this.pending.size === 0;
  }

  private layout(attrs: [number, number, Float32Array][]): WebGLVertexArrayObject {
    const gl = this.gl, vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    for (const [i, n, data] of attrs) {
      const b = gl.createBuffer();
      this.made.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0);
    }
    gl.bindVertexArray(null);
    return vao;
  }

  private indexed(nx: number, ny: number, at: (i: number, j: number) => [number, number]): { vao: WebGLVertexArrayObject; n: number } {
    const p = new Float32Array((nx + 1) * (ny + 1) * 2), idx = new Uint32Array(nx * ny * 6);
    let o = 0;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const [a, b] = at(i, j);
      p[o++] = a;
      p[o++] = b;
    }
    o = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      idx.set([a, b, d, a, d, c], o);
      o += 6;
    }
    const gl = this.gl, vao = this.layout([[0, 2, p]]), eb = gl.createBuffer();
    this.made.push(eb);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: idx.length };
  }
  private fan(out: number, round: number): { vao: WebGLVertexArrayObject; n: number } {
    return this.indexed(round, out, (i, j) => [j / out, (i / round) * 2 - 1]);
  }
  private uvSheet(nu: number, nv: number): { vao: WebGLVertexArrayObject; n: number } {
    return this.indexed(nu, nv, (i, j) => [(i / nu) * 2 - 1, j / nv]);
  }

  /** One of the game's drawings, put on the card. */
  thing(p: Packed): Thing {
    const gl = this.gl, vao = gl.createVertexArray(), b = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, p.bytes, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, true, 16, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.BYTE, true, 16, 8);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 16, 12);
    gl.bindVertexArray(null);
    return { vao, corners: p.corners, lo: p.lo, size: p.size, buffers: [b] };
  }
  drop(t: Thing | Many): void {
    for (const b of t.buffers) this.gl.deleteBuffer(b);
    this.gl.deleteVertexArray(t.vao);
  }

  /** Many of one small drawing. `floats`: how many numbers each has (12: MANY_V; 8: a puff). */
  many(position: Float32Array, normal: Float32Array | null, floats: 8 | 12): Many {
    const gl = this.gl, vao = gl.createVertexArray(), buffers: WebGLBuffer[] = [];
    gl.bindVertexArray(vao);
    const put = (i: number, data: Float32Array): void => {
      const b = gl.createBuffer();
      buffers.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
    };
    put(0, position);
    if (normal) put(1, normal);
    const each = gl.createBuffer(), first = normal ? 2 : 1;
    buffers.push(each);
    gl.bindBuffer(gl.ARRAY_BUFFER, each);
    for (let k = 0; k < floats / 4; k++) {
      gl.enableVertexAttribArray(first + k);
      gl.vertexAttribPointer(first + k, 4, gl.FLOAT, false, floats * 4, k * 16);
      gl.vertexAttribDivisor(first + k, 1);
    }
    gl.bindVertexArray(null);
    return { vao, corners: position.length / 3, each, buffers, floats, count: 0 };
  }
  place(m: Many, data: Float32Array, count: number, moving = false): void {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, m.each);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, count * m.floats), moving ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    m.count = count;
  }

  /** A phone's page: what is very many may be fewer there, and larger. */
  get small(): boolean {
    return Math.min(this.canvas.clientWidth, this.canvas.clientHeight) < 520;
  }
  /** A very large picture is drawn a step smaller while another is drawn beside it. */
  eased = false;
  private size(): void {
    const gl = this.gl, dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = pixels(this.canvas.clientWidth), ch = pixels(this.canvas.clientHeight);
    if (this.canvas.width !== cw || this.canvas.height !== ch) [this.canvas.width, this.canvas.height] = [cw, ch];
    // (A screen of two pixels to a point, or a very large one, is already fine: never drawn larger than itself there.)
    const s = dpr > 1.4 ? Math.min(1, this.scale) * Math.min(1, 1.6 / dpr) : this.scale * (ch > 1200 ? (this.eased ? 0.64 : 0.8) : 1);
    const w = Math.max(2, Math.round(cw * s)), h = Math.max(2, Math.round(ch * s));
    if (w === this.w && h === this.h) return;
    [this.w, this.h] = [w, h];
    if (this.target) {
      gl.deleteFramebuffer(this.target);
      for (const t of [this.color, this.id, this.depth]) gl.deleteTexture(t);
    }
    const tex = (kind: number, filter: number): WebGLTexture => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, kind, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    gl.activeTexture(gl.TEXTURE0);
    this.color = tex(gl.RGBA8, gl.LINEAR);
    this.id = tex(gl.RGBA8, gl.NEAREST);
    this.depth = tex(gl.DEPTH_COMPONENT24, gl.NEAREST);
    this.target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.color, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.id, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0);
  }
  /** How many pixels high its pictures are drawn. */
  get high(): number {
    this.size();
    return this.h;
  }
  get aspect(): number {
    return this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
  }

  /** What draws with a program that is not built yet draws nothing: the page is never stopped to wait for one. */
  private use(name: ProgName): Prog {
    const gl = this.gl, p = this.progs.get(name)!, L = this.look, e = this.lens;
    gl.useProgram(p.p);
    p.begin();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_3D, this.noise);
    p.set('tNoise', 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.shadow);
    p.set('tShadow', 1);
    p.all({
      uVP: e.vp, uEye: e.eye, uT: this.t, uTwo: Math.floor(this.t * 12) / 12, uSun: L.sun, uLit: L.lit, uShade: L.shade, uDeep: L.deep, uRim: L.rim, uRimK: [...L.rimK, 0],
      uAirA: [...L.airA, L.airFrom], uAirB: [...L.airB, L.airOver], uAirC: [...L.airC, L.airLow], uEmber: L.ember ? [...L.ember.at, L.ember.reach] : [0, 0, 0, 0], uEmberC: L.ember?.colour ?? [0, 0, 0],
      uShadowOn: this.shadowVP ? 1 : 0, uGone: L.gone ? [...L.gone.from, L.gone.far, 1] : [0, 0, 0, 0], uGoneC: L.gone?.dark ?? [0, 0, 0], uGoneL: L.gone?.left ?? [0, 0, 0],
      uBeam: L.beam ? [L.beam.at[0], L.beam.at[2], L.beam.yaw, L.beam.half] : [0, 0, 0, 0], uBeamC: L.beam ? [...L.beam.colour, L.beam.k] : [0, 0, 0, 0], uBeamUp: L.beam?.at[1] ?? 0,
    });
    if (this.shadowVP) p.set('uShadowVP', this.shadowVP);
    return p;
  }

  /** The shadows of what `draw` draws, cast over `reach` round `mid`. Before `begin`'s first drawing. */
  shadows(mid: V3, reach: number, draw: () => void): void {
    const gl = this.gl, s = this.look.sun, eye: V3 = [mid[0] + s[0] * reach * 2, mid[1] + s[1] * reach * 2, mid[2] + s[2] * reach * 2];
    const v = lensOf({ eye, at: mid, fov: 40 }, 1);
    const view = new Float32Array([v.right[0], v.up[0], -v.fwd[0], 0, v.right[1], v.up[1], -v.fwd[1], 0, v.right[2], v.up[2], -v.fwd[2], 0, 0, 0, 0, 1]);
    for (let r = 0; r < 3; r++) view[12 + r] = -(view[r]! * eye[0] + view[4 + r]! * eye[1] + view[8 + r]! * eye[2]);
    const far = reach * 4, o = new Float32Array([1 / reach, 0, 0, 0, 0, 1 / reach, 0, 0, 0, 0, -2 / far, 0, 0, 0, -1, 1]);
    const keep = this.lens;
    this.lens = { ...keep, vp: mul(o, view) };
    this.shading = true;
    this.shadowVP = null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTo);
    gl.viewport(0, 0, this.shadowSize, this.shadowSize);
    this.sent = 0;
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
    draw();
    this.shading = false;
    this.shadowVP = this.lens.vp;
    this.lens = keep;
    this.toPicture();
  }
  private shading = false;

  /** (Platform 39) Corners drawn into the target since it was bound, or since the card was last sent what it had; a phone's page. */
  private sent = 0;
  private sparing = false;
  /**
   * A phone's card keeps every triangle of a picture until the picture is done, in a store of its own that it never gives back: the great
   * wave's three million corners left 40 MB of it. So there a heavy picture is sent in pieces, drawn over one another as they would have been.
   */
  private sends(corners: number): void {
    if (!this.sparing) return;
    if (this.sent && this.sent + corners > PIECE) {
      this.gl.flush();
      this.sent = 0;
    }
    this.sent += corners;
  }

  private toPicture(): void {
    const gl = this.gl;
    this.sent = 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.target);
    gl.viewport(0, 0, this.w, this.h);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  }

  /** The lumps of the noise at a place (./glsl.ts no3(...).b). */
  lumps(x: number, y: number, z: number): number {
    const N = 48, at = (v: number): [number, number, number] => { const q = (v - Math.floor(v)) * N - 0.5, i = Math.floor(q); return [(i + N) % N, (i + 1) % N, q - i]; };
    const [x0, x1, fx] = at(x), [y0, y1, fy] = at(y), [z0, z1, fz] = at(z), d = this.lump, row = (j: number, k: number): number => { const o = (k * N + j) * N; return d[o + x0]! * (1 - fx) + d[o + x1]! * fx; };
    return ((row(y0, z0) * (1 - fy) + row(y1, z0) * fy) * (1 - fz) + (row(y0, z1) * (1 - fy) + row(y1, z1) * fy) * fz) / 255;
  }

  begin(eye: Eye, look: Look, t: number): Lens {
    const gl = this.gl;
    this.size();
    this.t = t;
    this.look = look;
    this.shadowVP = null;
    this.sparing = this.small;
    this.lens = lensOf(eye, this.aspect);
    this.toPicture();
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    return this.lens;
  }

  things(list: readonly (readonly [Thing, M4])[], o: ThingOpts = {}): void {
    if (!list.length || !this.progs.has(this.shading ? 'shade' : 'thing')) return;
    const gl = this.gl, p = this.use(this.shading ? 'shade' : 'thing');
    p.all({ uTint: [...(o.tint ?? [0, 0, 0]), o.tintK ?? 0], uGlowC: [...(o.glow ?? [1, 0.86, 0.5]), o.glowK ?? 1], uInkK: o.ink ?? 1, uInkAdd: o.inkAdd ?? 0, uSway: [o.sway ?? 0, 0], uCut: o.cut ?? -1e6, uFlesh: o.flesh ?? 0 });
    if (o.bend) p.all({ uBend: 1, uSpine: o.bend.spine, uUnder: o.bend.under, uSmear: [...(o.bend.smear ?? [0, 0, 0]), 0] });
    for (const [t, m] of list) {
      p.set('uM', m);
      p.set('uLo', t.lo as number[]);
      p.set('uSize', t.size as number[]);
      // (Drawn the other way round, its faces wind the other way.)
      gl.frontFace(m[0]! * (m[5]! * m[10]! - m[6]! * m[9]!) - m[4]! * (m[1]! * m[10]! - m[2]! * m[9]!) + m[8]! * (m[1]! * m[6]! - m[2]! * m[5]!) < 0 ? gl.CW : gl.CCW);
      gl.bindVertexArray(t.vao);
      this.sends(t.corners);
      gl.drawArrays(gl.TRIANGLES, 0, t.corners);
    }
    gl.frontFace(gl.CCW);
  }

  /** Arms, each the one drawing laid along its own spine (./arm.ts). */
  bent(t: Thing, arms: readonly Bent[], o: ThingOpts = {}): void {
    for (const a of arms) this.things([[t, STILL]], { ...o, bend: a, inkAdd: a.ink });
  }

  private drawMany(name: 'puff' | 'many', m: Many, told: Told): void {
    if (!m.count || this.shading || !this.progs.has(name)) return;
    const gl = this.gl;
    this.use(name).all(told);
    gl.bindVertexArray(m.vao);
    this.sends(m.corners * m.count);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, m.corners, m.count);
  }
  puffs(m: Many, told: Told): void {
    this.drawMany('puff', m, told);
  }
  crowd(m: Many, told: Told): void {
    this.drawMany('many', m, told);
  }

  sea(told: Told, near = 0.6, far = 4000): void {
    if (!this.progs.has('sea')) return;
    const gl = this.gl, e = this.lens, p = this.use('sea');
    // (The fan opens the way the eye looks, wide enough for its corners; looking steeply down, all round.)
    const flat = Math.hypot(e.fwd[0], e.fwd[2]), a = Math.atan2(Math.hypot(e.tanX, e.tanY), 1) * 1.15 + (1 - flat) * 2.2;
    const half = Math.abs(e.fwd[1]) + Math.atan(e.tanY) * 0.9 > 0.95 ? Math.PI : Math.min(Math.PI, a);
    p.all({ uGrid: [e.fwd[0] / (flat || 1), e.fwd[2] / (flat || 1), half, near], uGridFar: far });
    p.all(told);
    gl.bindVertexArray(this.grid.vao);
    this.sends(this.grid.n);
    gl.drawElements(gl.TRIANGLES, this.grid.n, gl.UNSIGNED_INT, 0);
  }

  wall(m: M4, told: Told, near = false): void {
    if (!this.progs.has(near ? 'tide' : 'wall')) return;
    const gl = this.gl, p = this.use(near ? 'tide' : 'wall');
    p.set('uM', m);
    p.all(told);
    gl.bindVertexArray(this.sheet.vao);
    this.sends(this.sheet.n);
    gl.drawElements(gl.TRIANGLES, this.sheet.n, gl.UNSIGNED_INT, 0);
  }

  private bay: WebGLTexture | null = null;
  /** How far up from the water's edge each place of the bay lies (`w` by `h` bytes, 0 to 255 for -16 to 16 columns). */
  shore(bytes: Uint8Array, w: number, h: number): void {
    const gl = this.gl;
    if (this.bay) gl.deleteTexture(this.bay);
    this.bay = gl.createTexture();
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, this.bay);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  }
  /** The bay's floor and its beach (./glsl.ts STRAND_F says what it is told). */
  strand(told: Told): void {
    if (!this.progs.has('strand') || !this.bay) return;
    const gl = this.gl, p = this.use('strand');
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, this.bay);
    p.set('tShore', 5);
    p.all(told);
    gl.bindVertexArray(this.sheet.vao);
    this.sends(this.sheet.n);
    gl.drawElements(gl.TRIANGLES, this.sheet.n, gl.UNSIGNED_INT, 0);
  }

  /** The painted sky, behind all that is drawn already. */
  sky(told: Told): void {
    if (!this.progs.has('sky')) return;
    const gl = this.gl, e = this.lens, p = this.use('sky');
    const by = (v: V3, k: number): number[] => [v[0] * k, v[1] * k, v[2] * k];
    p.all({ uRight: by(e.right, e.tanX), uUp: by(e.up, e.tanY), uFwd: e.fwd, uDark: [-1, 1, 0, 0], uSeaLine: -2, uGlow: [0, 0, 0, 0], uMirror: [0, 0, 0, 0] });
    p.all(told);
    gl.depthMask(false);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);
  }

  /** Strokes of light over what is drawn (./strokes.ts makes them). `kind`: 0 solid, 1 a beam; `halo`: discs of light. */
  light(data: Float32Array, corners: number, o: { kind?: 0 | 1; halo?: boolean; add?: number } = {}): void {
    if (!corners || !this.progs.has('stroke')) return;
    const gl = this.gl, p = this.use('stroke');
    p.all({ uHalo: o.halo ? 1 : 0, uKind: o.kind ?? 0 });
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    // (The picture's alpha says how much ink it takes: left as it is.)
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.bindVertexArray(this.strokes.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.strokes.buf);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, corners * 14), gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, corners);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  }

  end(o: Page = {}): void {
    const gl = this.gl, p = this.use('page'), size = this.h / 900;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.DEPTH_TEST);
    [this.color, this.id, this.depth].forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE2 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    const s = o.speed, m = o.impact, r = o.rain, f = o.open, e = this.lens, by = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k];
    p.all({
      tColor: 2, tId: 3, tDepth: 4, uPx: [1 / this.w, 1 / this.h], uLens: [this.lens.near, this.lens.far, (o.pen ?? 1.5) * size, this.aspect], uAspect: this.aspect,
      uInk: [...(o.ink ?? [0.2, 0.12, 0.16]), o.inkDark ?? 0.9], uInkK: [o.inner ?? 160, o.outer ?? 1400, 0.9 * size, 1],
      uSpeed: [s?.k ?? 0, s?.x ?? 0, s?.y ?? 0, s?.near ?? 0.7], uSpeedC: [...(s?.colour ?? [1, 1, 1]), s?.a ?? 0.8],
      uImpact: [m ? 1 : 0, m?.cut ?? 0.5, m?.x ?? 0, m?.y ?? 0], uImpactA: m?.a ?? [0, 0, 0], uImpactB: m?.b ?? [1, 1, 1], uImpactC: m?.c ?? [1, 1, 1], uBlow: m?.blow ?? [0, 0, 1, 0],
      uRain: [r?.k ?? 0, r?.slant ?? 0.35, 1, r?.size ?? 1], uRainC: r?.colour ?? [0.8, 0.86, 1],
      uFade: [...(o.fade?.colour ?? [0, 0, 0]), o.fade?.k ?? 0], uWash: [o.wash?.k ?? 0, o.wash?.size ?? 0.8, 0, 0],
      uGrade: [o.lift ?? [0, 0, 0], o.gain ?? [1, 1, 1]], uPaper: o.paper ?? 0.07, uFlip: o.flip ? -1 : 1,
      uOpen: f ? [1, f.far, f.sky, f.her] : [0, 0, 0, 1], uOpenAt: f ? [f.at[0], f.at[1], e.eye[1]] : [0, 0, 1], uRay: [by(e.right, e.tanX), by(e.up, e.tanY), e.fwd], uFrom: e.eye,
    });
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }

  /** Everything let go: the card's memory too. */
  /** Let go of, a piece at a time: all at once it holds a frame up for eighty milliseconds, in the middle of what follows it. */
  release(): void {
    const { gl, canvas } = this, drop = (...t: (WebGLTexture | null)[]): void => t.forEach((x) => gl.deleteTexture(x));
    canvas.style.visibility = 'hidden';
    [
      (): void => (gl.deleteFramebuffer(this.target), drop(this.color)),
      (): void => drop(this.id, this.depth),
      (): void => drop(this.shadow, this.noise, this.bay),
      (): void => canvas.remove(),
      (): void => gl.getExtension('WEBGL_lose_context')?.loseContext(),
      // (Last: while its context lives, a canvas made small waits for the card, 65 ms.)
      (): void => void ([canvas.width, canvas.height] = [1, 1]),
      // (Its context goes only once the eye has come to rest over the town: that holds one picture up, and nothing moves there.)
    ].forEach((f, i) => setTimeout(() => (f(), gl.flush()), 150 * (i + 1) + (i > 2 ? 6500 : 0)));
  }
}
