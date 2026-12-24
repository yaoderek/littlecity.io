// The Colossus's clay (World 18): solids as signed distance fields, and the skin drawn over them. Pure; used by
// ./bake.mjs (the game's file) and ./look.mjs (quick pictures while it is shaped). A field is f(x, y, z) → distance,
// negative inside; it need not be exact, only never much too large.

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** An ellipsoid at c, radii r. */
export const ell = (cx, cy, cz, rx, ry, rz) => (x, y, z) => {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz;
  const k0 = Math.sqrt(a * a + b * b + c * c), k1 = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
/** A limb from a to b, its radius ra to rb. */
export const cap = (a, b, ra, rb = ra) => {
  const [ax, ay, az] = a, dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az, l = dx * dx + dy * dy + dz * dz || 1e-9;
  return (x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az, t = clamp((px * dx + py * dy + pz * dz) / l, 0, 1);
    const ex = px - dx * t, ey = py - dy * t, ez = pz - dz * t;
    return Math.sqrt(ex * ex + ey * ey + ez * ez) - (ra + (rb - ra) * t);
  };
};
/** A tube along points, a radius at each; joined softly by k. */
export const tube = (pts, rs, k = 0) => {
  const list = [];
  for (let i = 0; i + 1 < pts.length; i++) list.push(cap(pts[i], pts[i + 1], Array.isArray(rs) ? rs[i] : rs, Array.isArray(rs) ? rs[i + 1] : rs));
  return near(join(k, ...list), pts, Array.isArray(rs) ? Math.max(...rs) : rs);
};
/** f, asked only close to it: farther off than FAR from the ball round its points, how far that ball is will do. */
const FAR = 0.8;
const near = (f, pts, r) => {
  const c = [0, 1, 2].map((d) => (Math.min(...pts.map((p) => p[d])) + Math.max(...pts.map((p) => p[d]))) / 2);
  const R = Math.max(...pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]))) + r;
  const g = (x, y, z) => { const a = x - c[0], b = y - c[1], e = z - c[2], q = a * a + b * b + e * e; return q > (R + FAR) * (R + FAR) ? Math.sqrt(q) - R : f(x, y, z); };
  return Object.assign(g, { ball: [...c, R] });
};
/** Many tubes joined by k: a point asks only those near its own cell. */
export const many = (k, list) => {
  const cells = new Map(), C = 0.6;
  return (x, y, z) => {
    const i = Math.floor(x / C), j = Math.floor(y / C), l = Math.floor(z / C), id = (i + 200) * 160000 + (j + 200) * 400 + l + 200;
    let here = cells.get(id);
    if (!here) cells.set(id, (here = list.filter(({ ball: [a, b, c, R] }) => Math.hypot(a - (i + 0.5) * C, b - (j + 0.5) * C, c - (l + 0.5) * C) < R + FAR + C)));
    if (!here.length) return FAR;
    let d = here[0](x, y, z);
    for (let n = 1; n < here.length; n++) d = smin(d, here[n](x, y, z), k);
    return Math.min(d, FAR + 2);
  };
};
/** A smooth curve through points, n steps a span (Catmull-Rom); w: values carried along (radii). */
export const curve = (pts, n = 5) => {
  const out = [], at = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i + 1 < pts.length; i++) for (let j = 0; j < n; j++) {
    const t = j / n, [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push(q.map((_, d) => 0.5 * (2 * q[d] + (r[d] - p[d]) * t + (2 * p[d] - 5 * q[d] + 4 * r[d] - s[d]) * t * t + (3 * q[d] - p[d] - 3 * r[d] + s[d]) * t * t * t)));
  }
  out.push(pts[pts.length - 1]);
  return out;
};
/** A tube through points [x, y, z, r], curved. */
export const rope = (pts, n = 4, k = 0) => {
  const c = curve(pts, n);
  return tube(c, c.map((p) => p[3]), k);
};
export const box = (cx, cy, cz, hx, hy, hz, r = 0) => (x, y, z) => {
  const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r;
  const ox = Math.max(a, 0), oy = Math.max(b, 0), oz = Math.max(c, 0);
  return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(a, b, c), 0) - r;
};
/** A ring round the axis through c along `n` (unit), radius R, thickness r. */
export const ring = (c, n, R, r) => (x, y, z) => {
  const px = x - c[0], py = y - c[1], pz = z - c[2], h = px * n[0] + py * n[1] + pz * n[2];
  const q = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - h * h)) - R;
  return Math.sqrt(q * q + h * h) - r;
};
export const smin = (a, b, k) => {
  if (k <= 0) return a < b ? a : b;
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const join = (k, ...fs) => (x, y, z) => {
  let d = fs[0](x, y, z);
  for (let i = 1; i < fs.length; i++) d = smin(d, fs[i](x, y, z), k);
  return d;
};
export const less = (k, f, ...cuts) => (x, y, z) => {
  let d = f(x, y, z);
  for (const c of cuts) d = -smin(-d, c(x, y, z), k);
  return d;
};
export const both = (k, ...fs) => (x, y, z) => {
  let d = fs[0](x, y, z);
  for (let i = 1; i < fs.length; i++) d = -smin(-d, -fs[i](x, y, z), k);
  return d;
};
export const grow = (f, r) => (x, y, z) => f(x, y, z) - r;
/** The same on both sides of x = 0. */
export const twin = (f) => (x, y, z) => f(Math.abs(x), y, z);
/** The half space on the side n points away from (n·p < d is inside). */
export const half = (nx, ny, nz, d) => { const l = Math.hypot(nx, ny, nz); return (x, y, z) => (x * nx + y * ny + z * nz - d) / l; };
/** f turned (radians about x, then y, then z) and moved. */
export const put = (f, [tx, ty, tz], [rx = 0, ry = 0, rz = 0] = [], s = 1) => {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
  return (x, y, z) => {
    x -= tx; y -= ty; z -= tz;
    const x1 = cz * x + sz * y, y1 = -sz * x + cz * y;
    const x2 = cy * x1 - sy * z, z2 = sy * x1 + cy * z;
    return f(x2 / s, (cx * y1 + sx * z2) / s, (-sx * y1 + cx * z2) / s) * s;
  };
};
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y, z) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k);
  const l = (a, b, c) => h3(i + a, j + b, k + c);
  return mix(mix(mix(l(0, 0, 0), l(1, 0, 0), u), mix(l(0, 1, 0), l(1, 1, 0), u), v), mix(mix(l(0, 0, 1), l(1, 0, 1), u), mix(l(0, 1, 1), l(1, 1, 1), u), v), w);
};

/** The skin over f inside the box lo..hi, cells `h` wide: { pos, idx } (surface nets, drawn onto the surface). */
export function skin(f, lo, hi, h) {
  const N = [0, 1, 2].map((d) => Math.ceil((hi[d] - lo[d]) / h) + 2), [nx, ny, nz] = N;
  const v = new Float32Array(nx * ny * nz).fill(1e3), B = 6, at = (i, j, k) => i + nx * (j + ny * k);
  // (Only the blocks the surface may pass through are asked point by point.)
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const m = B / 2, d = f(lo[0] + (i + m) * h, lo[1] + (j + m) * h, lo[2] + (k + m) * h);
    if (Math.abs(d) > B * h * 1.75) {
      if (d < 0) for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) v.fill(-1e3, at(i, b, c), at(Math.min(nx, i + B), b, c));
      continue;
    }
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) v[at(a, b, c)] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [], e = h * 0.25;
  for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
    let n = 0, x = 0, y = 0, z = 0;
    const g = (a, b, c) => v[at(i + a, j + b, k + c)];
    const s0 = g(0, 0, 0) < 0;
    if (s0 === g(1, 0, 0) < 0 && s0 === g(0, 1, 0) < 0 && s0 === g(1, 1, 0) < 0 && s0 === g(0, 0, 1) < 0 && s0 === g(1, 0, 1) < 0 && s0 === g(0, 1, 1) < 0 && s0 === g(1, 1, 1) < 0) continue;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      let p = g(0, a, b), q = g(1, a, b);
      if (p < 0 !== q < 0) { n++; x += clamp(p / (p - q), 0, 1); y += a; z += b; }
      p = g(a, 0, b); q = g(a, 1, b);
      if (p < 0 !== q < 0) { n++; x += a; y += clamp(p / (p - q), 0, 1); z += b; }
      p = g(a, b, 0); q = g(a, b, 1);
      if (p < 0 !== q < 0) { n++; x += a; y += b; z += clamp(p / (p - q), 0, 1); }
    }
    let px = lo[0] + (i + x / n) * h, py = lo[1] + (j + y / n) * h, pz = lo[2] + (k + z / n) * h;
    for (let t = 0; t < 2; t++) {
      const d = f(px, py, pz), gx = f(px + e, py, pz) - f(px - e, py, pz), gy = f(px, py + e, pz) - f(px, py - e, pz), gz = f(px, py, pz + e) - f(px, py, pz - e);
      const l2 = gx * gx + gy * gy + gz * gz;
      if (l2 < 1e-12) break;
      const s = clamp((d * 2 * e) / l2, -h / Math.sqrt(l2) / 3, h / Math.sqrt(l2) / 3);
      px -= gx * s; py -= gy * s; pz -= gz * s;
    }
    id[at(i, j, k)] = pos.length / 3;
    pos.push(px, py, pz);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, d, c, a, c, b); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) {
    const s = v[at(i, j, k)] < 0;
    if (s !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

/** The way out of f at a point (unit). */
export function normal(f, x, y, z, e) {
  const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l];
}
