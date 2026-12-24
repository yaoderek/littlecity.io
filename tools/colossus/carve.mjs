// The Colossus's solids skinned, thinned and painted (World 18): what ./bake.mjs writes and ./look.mjs shows.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { clamp, mix, noise, normal, skin, step } from './sdf.mjs';
import { hard, HUE, solids } from './figure.mjs';

await MeshoptSimplifier.ready;
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

/** The colour of a point of a solid: its own, worn: darker and gilt in the creases, moss where rain lies, pale at the edges. */
function paint(s, x, y, z, n) {
  if (s.hue === 'glow') return [...HUE.glow];
  const base = HUE[s.hue], q = s.part.length * 7.3;
  const near = s.deep ?? 0.45, open = clamp(s.f(x + n[0] * near, y + n[1] * near, z + n[2] * near) / near, 0, 1);
  const worn = noise(x * 0.55 + q, y * 0.55, z * 0.55), fine = noise(x * 1.9, y * 1.9 + q, z * 1.9);
  let c = blend(base, base.map((v) => v * 0.9), step(0.35, 0.8, worn));
  if (s.hue === 'bronze') {
    // Green gone over bronze: brown where it is worn, run down in streaks.
    const run = noise(x * 1.6 + q, y * 0.22, z * 1.6);
    c = blend(c, [164, 196, 160], step(0.55, 0.85, run) * 0.55);
    c = blend(c, [168, 128, 84], step(0.6, 0.85, fine) * step(0.4, 0.8, worn) * 0.6);
  }
  const crease = 1 - step(0.25, 0.85, open);
  if (s.hue === 'skin' || s.hue === 'hair') c = blend(c, blend(HUE.gold, HUE.dark, 0.32), crease * 0.62);
  else if (s.hue === 'gold') c = blend(c, [170, 104, 58], crease * 0.8);
  else c = blend(c, blend(base, HUE.dark, 0.5), crease * 0.75);
  if (!['gold', 'leather', 'glow', 'hair', 'rock', 'grass', 'leaf', 'straw', 'egg'].includes(s.hue) && !/^(head|lids)/.test(s.part)) c = blend(c, HUE.moss, step(0.5, 0.85, n[1]) * step(0.56, 0.7, 0.6 * noise(x * 0.8 + 9 + q, y * 0.8, z * 0.8) + 0.4 * noise(x * 2.3, y * 2.3 + q, z * 2.3)) * 0.8);
  // A little light from over its brow, so that its shaded face is still a shape.
  const lit = 1 + 0.09 * (n[1] * 0.55 - n[2] * 0.6 - n[0] * 0.45);
  return c.map((v) => clamp(Math.round(v * lit), 0, 255));
}

// (Each solid is kept as carved, by what it answers at a few thousand points: only what was changed is carved again.)
const KEPT = new URL('../../.context/tmp/clay/', import.meta.url);
const VERSION = 6;
function markOf(s, others, h) {
  const m = createHash('sha1').update(JSON.stringify([VERSION, s.part, s.name, s.hue, HUE, s.lo, s.hi, h, s.keep, s.deep ?? 0]));
  const v = new Float32Array(9000);
  let q = 0.5;
  for (let i = 0; i < v.length; i++) {
    const at = [0, 1, 2].map((d) => { q = (q * 9301.17 + 0.497297) % 1; return mix(s.lo[d], s.hi[d], q); });
    v[i] = s.f(...at);
    if (i % 9 === 0) for (const o of others) v[i] += Math.max(-1, Math.min(0, o.f(...at))) * 3;
  }
  return m.update(v).digest('hex').slice(0, 20);
}

/** [{ part, name, pos, nor, col, idx }], each solid of `only` (or all). fast: coarser, for a look. */
export function carve({ only = null, fast = false } = {}) {
  const out = [];
  const by = new Map();
  for (const s of solids) by.set(s.part, [...(by.get(s.part) ?? []), s]);
  for (const s of solids) {
    if (only && !only.some((o) => s.part.startsWith(o) || `${s.part}/${s.name}` === o)) continue;
    const h = fast ? s.h * 1.5 : s.h;
    const others = by.get(s.part).filter((o) => o !== s), kept = new URL(`${markOf(s, others, h)}.json`, KEPT);
    if (fs.existsSync(kept)) { out.push(JSON.parse(fs.readFileSync(kept, 'utf8'))); continue; }
    const from = Date.now(), raw = skin(s.f, s.lo, s.hi, h);
    if (!raw.idx.length) { console.warn(`${s.part}/${s.name}: nothing there`); continue; }
    // What lies well inside another solid of its part is never seen.
    const hid = new Uint8Array(raw.pos.length / 3);
    for (let i = 0; i < hid.length; i++) {
      const x = raw.pos[i * 3], y = raw.pos[i * 3 + 1], z = raw.pos[i * 3 + 2];
      hid[i] = others.some((o) => x > o.lo[0] && x < o.hi[0] && y > o.lo[1] && y < o.hi[1] && z > o.lo[2] && z < o.hi[2] && o.f(x, y, z) < -0.12) ? 1 : 0;
    }
    const seen = [];
    for (let t = 0; t < raw.idx.length; t += 3) if (!(hid[raw.idx[t]] && hid[raw.idx[t + 1]] && hid[raw.idx[t + 2]])) seen.push(raw.idx[t], raw.idx[t + 1], raw.idx[t + 2]);
    const nor = new Float32Array(raw.pos.length);
    for (let i = 0; i < nor.length; i += 3) nor.set(normal(s.f, raw.pos[i], raw.pos[i + 1], raw.pos[i + 2], Math.min(0.05, s.h * 0.4)), i);
    const [thin] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(seen), raw.pos, 3, nor, 3, [0.35, 0.35, 0.35], null, Math.min(seen.length, s.keep * 3), 1);
    const map = new Map(), pos = [], nn = [], col = [], idx = [];
    for (const i of thin) {
      let j = map.get(i);
      if (j === undefined) {
        map.set(i, (j = pos.length / 3));
        const p = [raw.pos[i * 3], raw.pos[i * 3 + 1], raw.pos[i * 3 + 2]], n = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]];
        pos.push(...p); nn.push(...n); col.push(...paint(s, ...p, n));
      }
      idx.push(j);
    }
    const made = { part: s.part, name: s.name, hue: s.hue, pos, nor: nn, col, idx };
    fs.mkdirSync(KEPT, { recursive: true });
    fs.writeFileSync(kept, JSON.stringify(made));
    if (Date.now() - from > 1500) console.log(`  ${s.part}/${s.name}: ${Date.now() - from} ms`);
    out.push(made);
  }
  for (const { part, name, faces } of hard) {
    if (only && !only.some((o) => part.startsWith(o))) continue;
    const m = { part, name, hue: name.replace(/\d+$/, ''), pos: [], nor: [], col: [], idx: [] };
    for (const [[a, b, c, d], col] of faces) {
      const p = [0, 1, 2].map((i) => c[i] - a[i]), q = [0, 1, 2].map((i) => d[i] - b[i]), n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n) || 1, at = m.pos.length / 3;
      for (const v of [a, b, c, d]) { m.pos.push(...v); m.nor.push(n[0] / l, n[1] / l, n[2] / l); m.col.push(...col); }
      m.idx.push(at, at + 1, at + 2);
      if (Math.hypot(d[0] - c[0], d[1] - c[1], d[2] - c[2]) > 1e-6) m.idx.push(at, at + 2, at + 3);
    }
    out.push(m);
  }
  return out;
}
