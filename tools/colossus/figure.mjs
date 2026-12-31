// The Colossus, part by part (World 18). Each part is shaped in its own joint's frame, looking toward −Z: the pelvis,
// the chest and the head stand up from their joints; a length of limb hangs down −Y from its own. World units (a column
// is one). The lengths between the joints are the skeleton's (src/life/lights/fighting/wonder-fights/colossus/bones.ts).
import { both, box, cap, clamp, ell, grow, half, join, less, many, mix, put, ring, rope, smin, step, tube, twin } from './sdf.mjs';
import { ARM, BODY, HEAD, LEG, newFrames, REST, stand } from '../../src/life/lights/fighting/wonder-fights/colossus/bones.ts';

/** Its colours: warm worn stone, bronze gone green, the gold that is left, cloth of paler stone. */
export const HUE = {
  skin: [232, 210, 174], hair: [214, 186, 142], cloth: [240, 226, 198], cape: [222, 190, 164], bronze: [122, 176, 156], bronzeDark: [70, 112, 108],
  gold: [240, 190, 84], leather: [150, 106, 78], dark: [92, 74, 66], moss: [150, 170, 104], glow: [255, 214, 120], rock: [200, 181, 156], grass: [176, 214, 138], leaf: [140, 194, 107], straw: [176, 134, 84], egg: [244, 240, 226], crack: [84, 68, 62],
};
const TAU = Math.PI * 2;
const solids = [];
/** One solid of a part. h: how fine it is cut; keep: triangles left; lo, hi: the box it lies in. */
const add = (part, name, f, hue, lo, hi, h, keep, o = {}) => {
  const k = /^(head|eyes|lids|brow)/.test(part) ? HEAD.size : 1, up = (v) => v.map((a) => a * k);
  solids.push({ part, name, f: k === 1 ? f : (x, y, z) => f(x / k, y / k, z / k) * k, hue, lo: up(lo), hi: up(hi), h: h * k, keep, ...o });
};
/** At rest, where a knee stands in the pelvis's frame: the kilt is drawn over the thighs. */
const kneeOf = (side) => {
  const F = stand(REST, newFrames()), P = F.pelvis, K = F[`shin-${side}`], d = [12, 13, 14].map((i) => K[i] - P[i]);
  return [0, 4, 8].map((c) => d[0] * P[c] + d[1] * P[c + 1] + d[2] * P[c + 2]);
};

// ── the pelvis: a belt, straps of bronze, a heavy kilt in folds ──
{
  // Its kilt: half widths by height (0 the waist, down to the hem), drawn tight over the thighs, folds hanging between.
  const HEM = -8.4, W = 4.35, D = 3.1;
  const legs = ['west', 'east'].map((side) => { const k = kneeOf(side), h = [BODY.hip[0] * (side === 'west' ? -1 : 1), BODY.hip[1], 0]; return cap(h, h.map((v, i) => mix(v, k[i], 0.93)), 3.0, 2.75); });
  const over = join(0.8, ...legs);
  const wide = (y) => mix(W, 6.3, step(1.2, HEM - 1.5, y)), deep = (y) => mix(D, 4.2, step(1.2, HEM - 1.5, y));
  const cone = (x, y, z) => (Math.hypot(x / wide(y), z / deep(y)) - 1) * deep(y);
  const form = (x, y, z) => smin(cone(x, y, z), over(x, y, z), 2.2);
  const kilt = (x, y, z) => {
    const a = Math.atan2(z, x * 0.75), fall = step(0, HEM + 1, y), s = a + 0.05 * Math.sin(y * 0.6);
    const f = Math.pow(0.5 + 0.5 * Math.cos(s * 13 + 0.9 * Math.sin(s * 3)), 0.8) * 0.75 + Math.cos(s * 7 + 1.3) * 0.25;
    const tight = clamp(-over(x, y, z) * 0.8 + 0.6, 0, 1);
    const side = form(x, y, z) - f * fall * mix(1, 0.4, tight);
    const hem = HEM - 0.9 + 0.35 * Math.abs(x) - 0.4 * f + 0.5 * Math.cos(a * 5);
    return Math.max(side * 0.7, (hem - y) * 0.8, y - 1.2, -(y < HEM + 2.6 ? form(x, y, z) + 1.5 : 9));
  };
  add('pelvis', 'kilt', kilt, 'cloth', [-12, -11.5, -8], [12, 1.6, 7.5], 0.2, 5600);
  // Straps of bronze over it, each with a boss of gold at its end.
  const N = 18, strap = (a) => { const t = ((a / TAU) * N) % 1, u = t < 0 ? t + 1 : t; return Math.abs(u - 0.5); };
  const straps = (x, y, z) => {
    const r = Math.hypot(x, z * 1.35), w = (strap(Math.atan2(z * 1.35, x)) * TAU * r) / N, end = -4.2 + 0.06 * x * x * 0.4;
    return Math.max(Math.abs(form(x, y, z) - 0.28) - 0.26, Math.hypot(Math.max(w - 0.18, 0), Math.max(end - y, 0)) - 0.46, y - 0.6) * 0.8;
  };
  add('pelvis', 'straps', straps, 'bronze', [-10, -5.4, -7.4], [10, 1.2, 7.4], 0.12, 3000);
  const bosses = [];
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU;
    let r = 11;
    for (; r > 2; r -= 0.02) if (form(Math.cos(a) * r, -4.0, (Math.sin(a) * r) / 1.35) < 0.5) break;
    bosses.push(ell(Math.cos(a) * r, -4.0, (Math.sin(a) * r) / 1.35, 0.42, 0.42, 0.42));
  }
  add('pelvis', 'bosses', join(0, ...bosses), 'gold', [-10.4, -5, -7.6], [10.4, -3, 7.6], 0.12, 1200);
  const oval = (rx, rz, y0, hy, r) => (x, y, z) => { const e = (Math.hypot(x / rx, z / rz) - 1) * Math.min(rx, rz), q = Math.max(Math.abs(y - y0) - hy, 0); return Math.max(Math.hypot(Math.max(e, 0), q) - r, e > 0 ? -9 : -9); };
  add('pelvis', 'belt', oval(4.3, 3.1, 0.75, 0.55, 0.32), 'leather', [-5.4, -0.4, -4.4], [5.4, 2, 4.4], 0.15, 900);
  add('pelvis', 'buckle', join(0.15, ell(0, 0.75, -3.45, 1.35, 1.35, 0.42), twin(ell(1.9, 0.75, -3.05, 0.75, 0.62, 0.42))), 'gold', [-3, -1, -4.4], [3, 2.6, -2], 0.1, 900, { deep: 0.2 });
}

// ── the chest: a cuirass of bronze, a cloak pinned at the shoulders ──
{
  const ribs = join(1.6, ell(0, 6.0, 0.1, 4.9, 4.6, 3.05), ell(0, 1.2, 0.1, 3.95, 3.2, 2.75), twin(ell(4.0, 8.4, 0.2, 2.1, 1.9, 2.1)));
  const front = join(0.7, twin(ell(2.05, 7.3, -2.05, 2.25, 1.7, 1.25)), ell(0, 1.4, -1.7, 2.0, 2.6, 1.25));
  const body = join(0.8, ribs, front);
  // The marks of the muscles, pressed in: the breastbone, under the breast, the ribs' arch, the belly's rows, the spine.
  const line = (pts, w, deep) => (x, y) => { let d = 99; for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return deep * Math.exp(-((d / w) ** 2)); };
  const fore = [line([[0, 9], [0, -1]], 0.26, 0.42), line([[0.1, 5.75], [1.4, 5.35], [2.9, 5.6], [4.3, 6.9]], 0.24, 0.45), line([[0, 4.6], [1.1, 4.2], [2.3, 2.9], [3.1, 1.2]], 0.26, 0.4), line([[0, 3.2], [1.75, 3.05]], 0.2, 0.3), line([[0, 1.7], [1.95, 1.6]], 0.2, 0.3), line([[2.05, 2.9], [2.0, 0.6], [1.2, -0.8]], 0.24, 0.3)];
  const aft = [line([[0, 10], [0, -1]], 0.35, 0.5), line([[0.8, 8.6], [2.6, 6.4], [4, 6.6]], 0.3, 0.35), line([[0.5, 2.6], [3.4, 5.2]], 0.3, 0.28)];
  const worked = (x, y, z) => { let d = body(x, y, z); if (Math.abs(d) < 1) for (const c of z < 0 ? fore : aft) d += c(Math.abs(x), y) * step(0.2, 1.6, Math.abs(z)); return d; };
  const neckline = put(ell(0, 0, 0, 2.9, 2.1, 3.3), [0, 11.1, -0.5], [0.35, 0, 0]);
  const arms = twin(put(ell(0, 0, 0, 1.3, 2.35, 2.3), [6.3, 8.4, 0.1], [0, 0, 0.12]));
  const plate = less(0.3, worked, neckline, arms, half(0, 1, 0, -0.4));
  add('chest', 'cuirass', plate, 'bronze', [-6.6, -1, -4.4], [6.6, 11, 4.4], 0.14, 5200);
  // Its hems of gold: round the neck, round the arms, at the waist.
  const shell = (x, y, z) => Math.abs(body(x, y, z)) - 0.16;
  add('chest', 'hems', join(0, both(0.1, shell, grow(neckline, 0.42), (x, y, z) => -neckline(x, y, z), half(0, -1, 0, 0)), both(0.1, shell, grow(arms, 0.38), (x, y, z) => -arms(x, y, z))), 'gold', [-7, -1, -4.6], [7, 11, 4.6], 0.12, 1600);
  // The lamp's sun on its breast: a disc, twelve rays.
  const rays = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; rays.push(cap([Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0], [Math.cos(a) * (i % 2 ? 1.5 : 1.95), Math.sin(a) * (i % 2 ? 1.5 : 1.95), 0.1], 0.2, 0.06)); }
  add('chest', 'sun', put(join(0.06, ell(0, 0, 0, 0.95, 0.95, 0.42), ring([0, 0, 0], [0, 0, 1], 0.95, 0.16), ...rays), [0, 5.7, -3.22], [0.02, 0, 0]), 'gold', [-2.2, 3.5, -4], [2.2, 7.9, -2.6], 0.07, 1500);
  // Its neck and shoulders of stone.
  const neck = join(0.9, cap([0, 8.8, 0.6], [0, 13.2, -0.35], 2.0, 1.75), twin(cap([1.0, 11.3, 0.9], [5.0, 9.2, 0.35], 1.35, 1.15)), twin(cap([0.35, 9.3, -1.9], [1.55, 12.6, 0.0], 0.42, 0.5)), ell(0, 8.4, -0.7, 3.4, 1.7, 2.3));
  add('chest', 'neck', neck, 'skin', [-6.8, 6.4, -3.6], [6.8, 13.2, 3.6], 0.15, 1700);
  // The cloak: a roll of heavy folds across the shoulders, then falling down its back.
  const roll = (o, r, amp) => rope([[-5.7, 9.1 + o * 0.3, -1.5, r], [-3.8, 9.35 - o * 0.9, -2.9 - amp, r * 1.05], [0, 8.75 - o * 1.35, -3.25 - amp, r], [3.8, 9.35 - o * 0.9, -2.9 - amp, r * 1.05], [5.7, 9.1 + o * 0.3, -1.5, r]], 6);
  const drape = join(0.12, roll(-0.75, 0.4, -0.35), roll(-0.2, 0.4, -0.05), roll(0.35, 0.36, 0.02), roll(0.85, 0.28, 0.02));
  const yoke = join(0.5, twin(rope([[5.7, 9.3, -1.5, 0.75], [6.2, 9.7, 0.3, 0.85], [4.6, 10.4, 2.4, 0.95], [1.6, 10.6, 3.0, 0.9], [0, 10.4, 3.1, 0.9]], 5)));
  // (Gathered at the shoulders, opening as it falls, blown a little to the west.)
  const LOW = -14.5;
  const back = (x0, y, z) => {
    const down = step(10, -10, y), x = x0 + 2.4 * down * down, w = mix(5.5, 7.2, down);
    const mid = mix(2.9, 6.0, step(10.5, -8, y)) - 0.03 * x * x * (1 - 0.6 * down) - 0.5 * step(6, 1, y) * (1 - step(0, -7, y));
    const s = (x / w) * 5.6 + 0.35 * Math.sin(y * 0.33);
    const pleat = (t) => Math.abs(((t % 1) + 1) % 1 - 0.5) * 2, soft = (t) => t * t * (3 - 2 * t);
    const fold = mix(0.5, 1.75, down) * (soft(pleat(s * 0.36 + 0.13)) * 0.75 + soft(pleat(s * 0.83 + 0.4)) * 0.25 - 0.45);
    const hem = LOW + 0.25 * Math.abs(x) - 1.1 * step(2, -7, x) - 0.6 * fold;
    return Math.max((Math.abs(z - mid - fold) - 0.42) * 0.55, (Math.abs(x) - w) * 0.9, (hem - y) * 0.9, y - 10.4);
  };
  add('chest', 'cloak', join(0.6, back, yoke), 'cape', [-11.5, -18, -3], [8.6, 12, 9.5], 0.2, 7000);
  add('chest', 'drape', drape, 'cape', [-7, 5.5, -5], [7, 11, 0.4], 0.13, 2600);
  add('chest', 'pins', twin(join(0.08, ell(5.0, 9.45, -2.35, 1.05, 1.05, 0.5), put(ring([0, 0, 0], [0, 0, 1], 0.95, 0.2), [5.0, 9.45, -2.55], [0, -0.35, 0]))), 'gold', [-6.6, 8, -3.6], [6.6, 11, -1.4], 0.09, 1000);
}

// ── the head ──
{
  const E = HEAD.eye;
  const skull = join(0.7,
    ell(0, 4.1, 0.25, 2.35, 2.55, 2.75), ell(0, 2.2, -0.75, 1.95, 2.0, 1.85), // brainpan, face
    twin(cap([1.85, 2.4, -0.2], [0.55, 0.45, -1.85], 0.6, 0.62)), ell(0, 0.35, -2.05, 0.8, 0.62, 0.62), // jaw, chin
    twin(ell(1.45, 2.45, -1.75, 0.72, 0.52, 0.62)), // cheekbones
    cap([0, 1.4, 0.7], [0, -1.6, 0.75], 1.75, 1.85));
  const sockets = twin(ell(E.x, E.y - 0.02, E.z - 0.42, 0.78, 0.5, 0.75));
  const brow = twin(rope([[0.32, 3.92, -2.5, 0.28], [1.0, 4.16, -2.5, 0.32], [1.75, 4.05, -2.0, 0.28], [2.12, 3.65, -1.3, 0.2]], 4, 0.1));
  const nose = join(0.28, cap([0, 4.0, -2.5], [0, 2.4, -3.2], 0.29, 0.34), cap([0, 3.3, -2.2], [0, 2.2, -2.7], 0.42, 0.5), ell(0, 2.24, -3.18, 0.4, 0.34, 0.4), twin(ell(0.42, 2.14, -2.8, 0.29, 0.26, 0.38)));
  const lips = join(0.1, rope([[-0.92, 1.18, -2.28, 0.1], [-0.4, 1.36, -2.66, 0.18], [0, 1.3, -2.74, 0.18], [0.4, 1.36, -2.66, 0.18], [0.92, 1.18, -2.28, 0.1]], 4), rope([[-0.7, 1.05, -2.34, 0.1], [0, 0.94, -2.66, 0.24], [0.7, 1.05, -2.34, 0.1]], 5));
  const ears = twin(less(0.1, ell(2.38, 3.0, 0.35, 0.26, 0.72, 0.5), ell(2.66, 3.05, 0.25, 0.2, 0.42, 0.26)));
  const face = join(0.12, join(0.3, join(0.42, less(0.35, skull, sockets), brow), nose), lips, ears);
  const nostrils = twin(ell(0.26, 1.93, -2.98, 0.12, 0.09, 0.15));
  add('head', 'face', less(0.05, face, nostrils, tube([[-0.95, 1.15, -2.5], [0, 1.17, -2.95], [0.95, 1.15, -2.5]], 0.045)), 'skin', [-3, -3.4, -4.2], [3, 7, 3.4], 0.085, 7000, { deep: 0.25 });
  // Under its eyes, the lower lids; the upper ones move, and its brows (each its own part, from its own joint).
  add('head', 'lower-lids', twin(both(0.04, ell(E.x, E.y, E.z, E.r + 0.08, E.r + 0.06, E.r + 0.08), put(half(0, 1, 0, 0), [E.x, E.y - 0.27, E.z], [0.12, 0, -0.12]))), 'skin', [-2.2, 2.3, -3.1], [2.2, 4.2, -1], 0.055, 500);
  add('eyes', 'balls', twin(ell(E.x, 0, 0, E.r, E.r, E.r)), 'glow', [-2, -0.8, -0.8], [2, 0.8, 0.8], 0.07, 700);
  add('lids', 'lids', twin(less(0.03, both(0.03, ell(E.x, 0, 0, E.r + 0.17, E.r + 0.16, E.r + 0.17), half(0, -1, 0, 0)), ell(E.x, 0, 0, E.r + 0.03, E.r + 0.03, E.r + 0.03))), 'skin', [-2.2, -0.3, -1], [2.2, 1, 1], 0.055, 900);
  for (const side of ['west', 'east']) {
    const w = side === 'west' ? -1 : 1, tufts = [];
    for (let i = 0; i < 6; i++) { const u = i / 5, x = w * u * 1.75, y = 0.24 * Math.sin(u * 2.6) - 0.1 * u, z = 0.05 + 1.05 * u * u; tufts.push(rope([[x, y - 0.12, z, 0.2], [x + w * 0.22, y + 0.12, z - 0.1 + 0.1 * u, 0.25 - 0.07 * u], [x + w * 0.52, y + 0.12, z + 0.12 + 0.3 * u, 0.09]], 3)); }
    add(`brow-${side}`, 'brow', join(0.1, ...tufts), 'hair', w < 0 ? [-2.9, -0.7, -0.7] : [-0.6, -0.7, -0.7], w < 0 ? [0.6, 1, 2.2] : [2.9, 1, 2.2], 0.06, 700, { deep: 0.15 });
  }
  // Hair and beard: a full mass, and locks laid over it one by one, each a curl.
  const lock = (list, pts) => list.push(rope(pts, 4));
  const beard = [], hair = [];
  const jaw = join(0.5, twin(cap([2.0, 2.0, -0.1], [0.95, 0.15, -1.65], 0.62, 0.95)), cap([0, 0.15, -1.7], [0, -1.3, -1.7], 1.0, 0.66));
  for (let r = 0; r < 4; r++) for (let i = 0; i <= 10; i++) {
    const u = ((i + (r % 2) * 0.5) / 10) * 2 - 1, k = u < 0 ? -1 : 1, e = Math.abs(u);
    if (e > 1.01 || (r === 0 && e < 0.55)) continue;
    // (From the chin's middle back along the jaw to the ear, each row a little lower.)
    const a = u * 1.62, w = 2.0 + 0.32 * e - 0.12 * r, y = 0.55 - r * 0.62 + 1.75 * e * e * (1 - r * 0.12), x = Math.sin(a) * w * 1.05, z = -0.35 - Math.cos(a) * (2.35 - r * 0.12);
    lock(beard, [[x * 0.94, y + 0.3, z * 0.95, 0.3], [x, y - 0.1, z - 0.04, 0.4], [x * 0.97 + 0.1 * k, y - 0.6, z, 0.34], [x * 0.9 + 0.24 * k, y - 0.92, z * 0.98, 0.17]]);
  }
  const tache = twin(rope([[0.1, 1.72, -2.86, 0.17], [0.62, 1.66, -2.78, 0.27], [1.2, 1.25, -2.42, 0.27], [1.62, 0.6, -2.08, 0.24], [1.78, 0.1, -1.95, 0.1]], 4));
  add('head', 'beard', join(0.1, less(0.12, join(0.05, jaw, many(0.045, beard)), ell(0, 1.12, -2.85, 0.92, 0.34, 0.8)), tache), 'hair', [-3.4, -2.9, -3.7], [3.4, 3.6, 1.4], 0.08, 5200, { deep: 0.2 });
  for (let r = 0; r < 5; r++) for (let i = 0; i < 11; i++) {
    // The hair, from under the crown down to the nape, drawn back behind the ears.
    const open = [1.12, 1.3, 1.62, 1.72, 1.8][r], a = mix(open, TAU - open, i / 10), y = 4.9 - r * 1.05, w = 2.5 + 0.1 * r, k = i % 2 ? 1 : -1;
    const x = Math.sin(a) * w, z = 0.35 - Math.cos(a) * (w + 0.22);
    lock(hair, [[x * 0.94, y + 0.6, z * 0.94, 0.42], [x * 1.05, y, z * 1.05, 0.5], [x * 1.06 + 0.16 * k, y - 0.7, z * 1.06, 0.42], [x * 1.02 - 0.12 * k, y - 1.15, z * 1.05, 0.22]]);
  }
  for (let i = 0; i < 9; i++) {
    // The locks over its brow, parted in the middle.
    const u = (i / 8) * 2 - 1, k = u < 0 ? -1 : 1, a = u * 1.12, x = Math.sin(a) * 2.35, z = 0.1 - Math.cos(a) * 2.6, d = 0.35 * Math.abs(u);
    lock(hair, [[x * 0.93, 5.75, z * 0.92, 0.36], [x * 1.02, 5.25 - d, z * 1.03, 0.38], [x * 1.02 + 0.3 * k, 4.92 - d, z * 1.02 + 0.1, 0.2]]);
  }
  const cap2 = join(0.4, both(0.2, ell(0, 4.4, 0.4, 2.48, 2.62, 2.85), half(0, -1, -0.6, -4.9)), ell(0, 2.4, 1.2, 2.35, 3.5, 1.9));
  add('head', 'hair', join(0.05, cap2, many(0.045, hair)), 'hair', [-3.6, -1.6, -3.4], [3.6, 7.6, 4], 0.09, 6400, { deep: 0.25 });
  // Its crown: a band, and the sun's rays standing out from it, the longest over its brow, one broken off.
  const band = (x, y, z) => { const e = (Math.hypot(x / 2.95, (z - 0.3) / 3.2) - 1) * 3, lean = y - 5.72 - 0.12 * z; return Math.max(Math.abs(e) - 0.2, Math.abs(lean) - 0.36); };
  const points = [];
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) / 4) * 1.75, sx = Math.sin(a), cz = -Math.cos(a), long = 4.3 - 0.32 * Math.abs(i - 4), from = [sx * 2.93, 5.75 + 0.36 * cz, 0.3 + cz * 3.18];
    const way = [sx * 0.62, 0.86, cz * 0.42 + 0.05], l = Math.hypot(...way), k = i === 6 ? 0.42 : 1;
    points.push(cap(from, from.map((v, d) => v + (way[d] / l) * long * k), 0.42, k < 1 ? 0.3 : 0.08));
  }
  add('head', 'crown', join(0.12, band, ...points, ell(0, 5.8, -2.85, 0.6, 0.6, 0.36)), 'gold', [-6, 4.4, -5.6], [6, 11.4, 5], 0.09, 3000);
}

// ── the arms ──
{
  const U = ARM.upper, F = ARM.fore;
  const upper = join(0.6, ell(0, -0.4, 0, 2.15, 2.5, 2.15), cap([0, -0.5, 0], [0, -U, 0], 1.7, 1.4), ell(0, -U * 0.55, -0.55, 1.45, 2.4, 1.35), ell(0, -U * 0.6, 0.6, 1.4, 2.5, 1.3), ell(0, -U, 0, 1.45, 1.45, 1.5));
  for (const side of ['west', 'east']) {
    add(`upper-${side}`, 'arm', upper, 'skin', [-3, -U - 2, -3], [3, 2.6, 3], 0.17, 1500);
    add(`upper-${side}`, 'band', join(0.1, ring([0, -U * 0.36, 0], [0, 1, 0], 1.86, 0.3), ring([0, -U * 0.36 - 0.5, 0], [0, 1, 0], 1.86, 0.2)), 'gold', [-2.8, -U * 0.36 - 1.2, -2.8], [2.8, -U * 0.36 + 0.8, 2.8], 0.1, 900);
    // The shoulder's plates, lapped like a lobster's: the west one is its fighting arm.
    const plates = [];
    for (let i = 0; i < 4; i++) {
      const y0 = 0.6 - i * 1.15, r = 2.75 - i * 0.16;
      plates.push((x, y, z) => { const d = Math.hypot(x, z) , top = i ? 0 : Math.max(0, y - 0.6), q = Math.hypot(d, top * 1.15) - r - 0.22 * clamp(y0 - y, 0, 1.6); return Math.max(Math.abs(q) - 0.17, y0 - 1.5 + 0.25 * Math.cos(Math.atan2(z, x) * 2) - y, i ? y - y0 - 0.2 : -9) * 0.9; });
    }
    if (side === 'west') add('upper-west', 'pauldron', join(0, ...plates), 'bronze', [-3.6, -5.2, -3.6], [3.6, 3.6, 3.6], 0.12, 3000);
    // Forearm: a bracer of bronze from under the elbow to the wrist, gold at both ends.
    const fore = join(0.6, ell(0, 0, 0, 1.45, 1.45, 1.5), cap([0, -0.8, 0], [0, -F, 0], 1.6, 1.0), ell(0, -F * 0.28, 0, 1.6, 1.9, 1.6));
    add(`fore-${side}`, 'arm', fore, 'skin', [-2.6, -F - 1.6, -2.6], [2.6, 2, 2.6], 0.17, 1000);
    const cuff = (x, y, z) => { const u = clamp((-y - 1.9) / (F - 2.5), 0, 1), r = mix(2.0, 1.36, u) - 0.02 * Math.sin(u * Math.PI); return Math.max(Math.hypot(x, z) - r - 0.08 * Math.cos(Math.atan2(z, x) * 8), Math.abs(y + (1.9 + F - 0.6) / 2) - (F - 2.5) / 2); };
    add(`fore-${side}`, 'bracer', cuff, 'bronze', [-2.6, -F, -2.6], [2.6, -1.4, 2.6], 0.13, 1300);
    add(`fore-${side}`, 'rims', join(0, ring([0, -1.95, 0], [0, 1, 0], 2.0, 0.24), ring([0, -F + 0.65, 0], [0, 1, 0], 1.38, 0.22)), 'gold', [-2.6, -F - 0.2, -2.6], [2.6, -1.4, 2.6], 0.1, 900);
  }
  // The west hand, three ways, each a part of its own. A fist round its chain (which runs through it, down −Y), in the forearm's frame.
  const G = -F - 1.75;
  const fist = [join(0.45, cap([0, -F + 0.2, 0], [0, -F - 0.9, 0], 1.0, 1.15), box(0, G + 0.15, 0.55, 1.5, 1.35, 0.95, 0.6))];
  for (let i = 0; i < 4; i++) {
    const x = -1.23 + i * 0.82, l = i === 0 || i === 3 ? 0.93 : 1;
    fist.push(rope([[x, G + 1.1, 0.7, 0.44], [x, G + 1.15, -0.75 * l, 0.47], [x, G + 0.2, -1.5 * l, 0.46], [x, G - 0.75, -1.05 * l, 0.44], [x, G - 0.75, -0.1, 0.4]], 3));
  }
  fist.push(rope([[-1.3, G + 1.2, 0.3, 0.5], [-1.85, G + 0.5, -0.8, 0.5], [-1.0, G - 0.15, -1.95, 0.46], [0.1, G - 0.2, -2.05, 0.4]], 4));
  add('fist-west', 'fist', join(0.16, ...fist), 'skin', [-2.8, G - 2, -3], [2.8, -F + 1.4, 2.4], 0.095, 3200);
}

// (Fighting 60) Open to take what is under it: palm down, its frame at the wrist, fingers out before it (−Z) and hooked down.
{
  const [up, out] = ARM.open, P = [0, -up + 0.55, -out];
  const claw = [join(0.7, cap([0, 0.5, 0.35], [0, -0.35, -0.9], 1.15, 1.4), put(ell(0, 0, 0, 2.35, 0.95, 2.2), [P[0], P[1] + 0.35, P[2] + 0.35], [0.12, 0, 0]), ell(-1.35, P[1] + 0.05, P[2] + 1.0, 1.05, 0.9, 1.35))];
  for (const [x, a, l, k] of [[-1.75, 0.3, 0.92, 0.55], [-0.6, 0.1, 1.06, 0.6], [0.6, -0.1, 1.03, 0.58], [1.7, -0.36, 0.84, 0.5]]) {
    const at = (d, y, r) => [x - Math.sin(a) * d * l, P[1] + y, P[2] - 0.7 - Math.cos(a) * d * l, r];
    claw.push(rope([at(0, 0.3, k * 1.12), at(1.5, 0.62, k * 1.1), at(3.0, 0.2, k), at(4.0, -0.95, k * 0.9), at(4.25, -2.1, k * 0.68)], 4));
  }
  claw.push(rope([[-1.5, P[1] + 0.1, P[2] + 1.5, 0.8], [-3.0, P[1] + 0.25, P[2] + 0.7, 0.72], [-3.9, P[1] - 0.5, P[2] - 0.5, 0.62], [-3.85, P[1] - 1.7, P[2] - 1.35, 0.44]], 4));
  add('open-west', 'hand', join(0.26, ...claw), 'skin', [-5.2, -4.6, -9], [4.2, 2.2, 2.4], 0.1, 4200);
}
// A cup, palm up (its frame: as the east hand's): her hull lies along its Z, fingers up one side of it and the thumb up the other.
{
  const cup = [join(0.6, ell(0, -0.45, 0, 2.2, 0.95, 2.3), cap([0, -ARM.cup, 0], [0, -1.0, 0], 1.05, 1.5))];
  for (const [z, top, k] of [[-1.85, 1.35, 0.5], [-0.62, 1.75, 0.55], [0.62, 1.7, 0.55], [1.8, 1.2, 0.48]]) cup.push(rope([[0.9, -0.6, z * 0.8, k * 1.15], [2.15, -0.35, z, k * 1.08], [2.65, 0.7, z * 1.03, k], [2.3, top, z, k * 0.86], [1.75, top + 0.3, z * 0.97, k * 0.66]], 4));
  cup.push(rope([[-1.0, -0.6, 0.6, 0.8], [-2.3, -0.25, 0.2, 0.68], [-2.7, 0.75, -0.3, 0.6], [-2.2, 1.5, -0.7, 0.42]], 4));
  add('cup-west', 'hand', join(0.24, ...cup), 'skin', [-3.8, -4.2, -3.2], [3.8, 3, 3.2], 0.1, 3400);
}

// ── the east hand: open, palm up (its frame: +Y out of the palm, fingers curling up round what it holds) ──
{
  const hand = [join(0.6, ell(0, -0.35, 0, 2.15, 0.95, 1.9), cap([0, -2.6, 0.2], [0, -0.9, 0.1], 1.05, 1.5))];
  const finger = (a, r0, up, thick, out = 0.35) => { const c = Math.cos(a), s = Math.sin(a), at = (r, y, k) => [c * r, y, s * r, k]; return rope([at(1.0, -0.6, thick * 1.15), at(r0, -0.35, thick * 1.08), at(r0 + out, up * 0.5, thick), at(r0 + out * 0.45, up, thick * 0.86), at(r0 - 0.15, up + 0.35, thick * 0.66)], 4); };
  for (const [a, r, up, k] of [[-0.62, 2.0, 1.7, 0.47], [-0.18, 2.15, 2.0, 0.5], [0.26, 2.15, 1.9, 0.5], [0.72, 2.0, 1.55, 0.44]]) hand.push(finger(a, r, up, k));
  hand.push(finger(Math.PI - 0.55, 1.95, 1.45, 0.56, 0.45));
  add('hand-east', 'hand', join(0.24, ...hand), 'skin', [-3.8, -4, -3.2], [3.8, 3, 3.2], 0.1, 3400);
}

// ── the legs ──
{
  const T = LEG.thigh, S = LEG.shin;
  const thigh = join(0.9, cap([0, 0.6, 0], [0, -T, 0], 2.6, 1.75), ell(0.1, -T * 0.42, -0.65, 2.25, 4.0, 2.0), ell(0, -T * 0.45, 0.75, 2.05, 3.8, 1.9), ell(0, -T + 0.2, -0.15, 1.85, 1.9, 1.9));
  for (const side of ['west', 'east']) {
    const w = side === 'west' ? -1 : 1;
    add(`thigh-${side}`, 'thigh', thigh, 'skin', [-3.4, -T - 2.4, -3.6], [3.4, 3.4, 3.6], 0.2, 1500);
    const shin = join(0.8, ell(0, 0, 0, 1.75, 1.75, 1.8), cap([0, -0.6, 0], [0, -S, 0], 1.75, 1.2), ell(0, -S * 0.32, 0.75, 1.75, 2.9, 1.6), ell(0, -S, 0.05, 1.3, 1.1, 1.4));
    // The west knee is bare and cracked: a wedge gone out of it, cracks running down.
    const crack = join(0, rope([[0.3, 1.9, -2.2, 0.3], [-0.35, 0.9, -2.1, 0.2], [0.35, 0.1, -2.15, 0.26], [-0.2, -0.9, -2.1, 0.17], [0.5, -2.1, -2.0, 0.12], [0.15, -3.4, -1.9, 0.05]], 1), rope([[0.35, 0.1, -2.15, 0.2], [1.2, 0.6, -1.7, 0.13], [1.9, 0.4, -0.9, 0.06]], 1), rope([[-0.2, -0.9, -2.1, 0.15], [-1.0, -1.1, -1.8, 0.12], [-1.7, -0.7, -1.0, 0.05]], 1), ell(1.2, 1.5, -1.9, 0.75, 0.55, 0.6));
    add(`shin-${side}`, 'shin', side === 'west' ? less(0.04, join(0.4, shin, ell(0, 0.15, -1.15, 1.35, 1.5, 1.0)), crack) : shin, 'skin', [-2.8, -S - 1.6, -3], [2.8, 2.4, 3], side === 'west' ? 0.11 : 0.18, side === 'west' ? 3000 : 1200, side === 'west' ? { deep: 0.3 } : {});
    // Greaves: open behind, a face of bronze before, a sun on the knee of the whole one.
    const topY = side === 'west' ? -3.1 : -1.0;
    const greave = less(0.12, both(0.15, grow(shin, 0.36), half(0, 0, 1, 0.75), half(0, 1, 0, topY), half(0, -1, 0, S - 0.2)), cap([0, topY, -2.6], [0, topY - 0.01, -2.6], 0.01));
    const ridge = cap([0, topY - 0.3, -2.05], [0, -S + 0.4, -1.55], 0.3, 0.2);
    add(`shin-${side}`, 'greave', join(0.35, greave, ridge), 'bronze', [-2.9, -S - 0.4, -3], [2.9, 0.2, 1.4], 0.13, 1700);
    add(`shin-${side}`, 'straps', join(0, ...[0.42, 0.78].map((u) => { const y = mix(topY, -S, u); return both(0.05, grow(shin, 0.3), half(0, 0, -1, -0.5), box(0, y, 0, 4, 0.34, 4)); }), both(0.08, grow(shin, 0.56), half(0, 0, 1, 0.8), box(0, topY - 0.1, 0, 4, 0.3, 4)), both(0.08, grow(shin, 0.56), half(0, 0, 1, 0.8), box(0, -S + 0.45, 0, 4, 0.28, 4))), 'gold', [-3, -S - 0.4, -3], [3, 0.6, 3.4], 0.12, 1500);
    if (side === 'east') add('shin-east', 'knee', join(0.2, ell(0, 0.1, -1.3, 1.7, 1.75, 1.15), ell(0, 0.1, -2.35, 0.7, 0.7, 0.4), ring([0, 0.1, -1.95], [0, 0, 1], 1.15, 0.2)), 'bronze', [-2.4, -2.2, -3.2], [2.4, 2.4, 0.2], 0.11, 1200, { deep: 0.2 });
    // Its foot in a sandal; the ankle is the joint, the sole LEG.ankle under it.
    const A = LEG.ankle, toes = [];
    const foot = [ell(0, -0.1, 0.1, 1.35, 1.35, 1.5), rope([[0, -A + 0.95, 1.5, 1.05], [0, -A + 1.15, 0.2, 1.25], [0.05 * w, -A + 0.95, -1.6, 1.15], [0.1 * w, -A + 0.72, -3.0, 0.95]], 4), ell(0.55 * w, -A + 0.75, -2.4, 1.1, 0.75, 1.3), ell(-0.6 * w, -A + 0.7, -2.2, 1.05, 0.7, 1.3), ell(0, -A + 0.8, 1.4, 1.15, 0.95, 1.05)];
    for (let i = 0; i < 5; i++) { const x = -w * (1.28 - i * 0.66), z = -3.15 - [0.55, 0.62, 0.45, 0.2, -0.12][i], r = [0.55, 0.42, 0.4, 0.37, 0.34][i]; toes.push(rope([[x * 0.92, -A + 0.72, z + 1.3, r], [x, -A + 0.7, z + 0.4, r * 0.95], [x * 1.02, -A + 0.48, z - 0.25, r]], 3)); }
    add(`foot-${side}`, 'foot', both(0.1, join(0.2, join(0.7, ...foot), ...toes), half(0, -1, 0, A - 0.28)), 'skin', [-3, -A - 0.4, -5], [3, 1.8, 3.4], 0.11, 2600);
    const print = (x, z) => { const u = clamp((z + 4.3) / 7, 0, 1); return Math.max(Math.abs(x + 0.02 * w) - mix(1.95, 1.4, step(0.15, 0.7, u)), Math.abs(z + 0.75) - 3.55); };
    add(`foot-${side}`, 'sole', (x, y, z) => Math.max(print(x, z), Math.abs(y + A - 0.18) - 0.2) * 0.9, 'leather', [-2.6, -A - 0.3, -5], [2.6, -A + 0.7, 3.4], 0.13, 500);
    const f = join(0.7, ...foot), over = (n, d, t) => both(0.04, grow(f, 0.16), (x, y, z) => Math.abs((y * n[1] + z * n[2] + x * n[0]) - d) - t, half(0, -1, 0, A - 0.2));
    add(`foot-${side}`, 'thongs', join(0, over([0, 0.2, 0.98], -2.55, 0.28), over([0, 0.55, 0.835], -1.55, 0.26), over([0, 0.95, -0.3], -0.5, 0.26)), 'gold', [-3, -A - 0.4, -5], [3, 1.8, 3.4], 0.11, 1100);
  }
}

// ── what people have made on it since: hard-edged things, each a list of flat faces ──
const hard = [];
/** Faces of one thing on a part, painted as they are laid: quad(a, b, c, d, colour), in a frame at (x, y, z) turned by yaw. */
const make = (part, name, [ox, oy, oz], yaw, draw, on = 1) => {
  const c = Math.cos(yaw), s = Math.sin(yaw), faces = [];
  const at = ([x, y, z]) => [ox + (x * c + z * s) * on, oy + y * on, oz + (-x * s + z * c) * on];
  const quad = (a, b, d, e, col) => faces.push([[a, b, d, e].map(at), col]);
  const block = (x0, y0, z0, x1, y1, z1, col) => {
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col); quad([x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y0, z0], col);
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col); quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], col);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col); quad([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], col);
  };
  draw({ quad, block });
  hard.push({ part, name, faces });
};
const WALLS = [[246, 215, 124], [245, 176, 166], [176, 220, 198], [250, 243, 230], [243, 197, 154]], ROOFS = [[228, 122, 102], [109, 141, 207], [234, 166, 92]];
const WOOD = [169, 122, 80], PANE = [255, 217, 110];
/** A cottage about a column wide: its door looks to its own −z. */
export const cottage = (part, i, at, yaw, on = 1, floors = 1) => {
  const col = WALLS[i % 5], roof = ROOFS[i % 3], h = 0.75 * floors, w = 0.46, d = 0.42;
  make(part, `house${i}`, at, yaw, ({ quad, block }) => {
    block(-w, -0.5, -d, w, h, d, col);
    quad([w, h, d], [w, h, -d], [w, h + 0.5, 0], [w, h + 0.5, 0], col); quad([-w, h, -d], [-w, h, d], [-w, h + 0.5, 0], [-w, h + 0.5, 0], col);
  });
  make(part, `roof${i}`, at, yaw, ({ quad }) => {
    const e = 0.1, y = h - 0.1, t = h + 0.56, z = d + 0.1;
    quad([-w - e, y, z], [w + e, y, z], [w + e, t, 0], [-w - e, t, 0], roof); quad([w + e, y, -z], [-w - e, y, -z], [-w - e, t, 0], [w + e, t, 0], roof);
    quad([w + e, y - 0.08, z], [-w - e, y - 0.08, z], [-w - e, t - 0.1, 0], [w + e, t - 0.1, 0], roof); quad([-w - e, y - 0.08, -z], [w + e, y - 0.08, -z], [w + e, t - 0.1, 0], [-w - e, t - 0.1, 0], roof);
  }, on);
  make(part, `door${i}`, at, yaw, ({ block }) => {
    block(-0.32, -0.02, -d - 0.03, -0.06, 0.42, -d, WOOD);
    for (let f = 0; f < floors; f++) { block(0.1, 0.24 + f * 0.75, -d - 0.03, 0.34, 0.5 + f * 0.75, -d, PANE); block(w, 0.24 + f * 0.75, -0.14, w + 0.03, 0.5 + f * 0.75, 0.14, PANE); }
    block(0.12, h + 0.2, 0.05, 0.3, h + 0.75, 0.22, [217, 138, 108]);
  }, on);
};

// The islet its light stands on, in the hollow of its hand (its top is the lighthouse's foot).
{
  const T = 1.9, rock = (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x), w = mix(1.0, 2.05, step(-0.5, 1.5, y)) + 0.14 * Math.cos(a * 5 + y * 1.5) + 0.1 * Math.cos(a * 9 + 1); return Math.max((r - w) * 0.8, y - T + 0.22, -0.6 - y); };
  add('hand-east', 'rock', rock, 'rock', [-2.6, -0.8, -2.6], [2.6, 2.4, 2.6], 0.11, 900);
  add('hand-east', 'green', (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); return Math.max((r - 2.16 - 0.16 * Math.cos(a * 5 + 2) - 0.08 * Math.cos(a * 11)) * 0.8, Math.abs(y - T + 0.12) - 0.13); }, 'grass', [-2.7, 1.4, -2.7], [2.7, 2.2, 2.7], 0.1, 700);
  cottage('hand-east', 0, [-1.35, T, 0.35], 0.5, 0.95);
  add('hand-east', 'tree', join(0.1, cap([1.2, T, 0.95], [1.2, T + 0.6, 0.95], 0.1, 0.08), ell(1.2, T + 0.86, 0.95, 0.52, 0.4, 0.52), ell(0.92, T + 1.2, 0.8, 0.36, 0.34, 0.36), ell(1.5, T + 1.22, 1.1, 0.36, 0.33, 0.36), ell(1.2, T + 1.55, 0.95, 0.36, 0.36, 0.36)), 'leaf', [0.4, T - 0.2, 0.2], [2.1, T + 2.1, 1.8], 0.07, 600);
}
// On its shoulder and on its foot. (Fighting 60: no ladders hung from them: from the sea they read as posts under the houses.)
{
  cottage('chest', 1, [4.0, 11.15, 1.6], 0.35, 1, 1);
  cottage('chest', 2, [2.75, 11.35, 2.3], -0.2, 0.9, 2);
  cottage('foot-west', 3, [0.1, 0.02, -2.35], 0.3, 0.9);
}
// Birds have built on it: a nest on its crown's band, one in the crook of its shoulder.
for (const [part, x, y, z, k] of [['head', 1.0, 6.75, 1.4, 1], ['upper-west', 0.2, 2.95, 0.2, 1.15]]) {
  add(part, 'nest', less(0.08, join(0.05, ring([x, y, z], [0, 1, 0], 0.62 * k, 0.24 * k), ring([x + 0.05, y + 0.16, z], [0.1, 0.99, 0], 0.68 * k, 0.17 * k), ell(x, y - 0.1, z, 0.75 * k, 0.24 * k, 0.75 * k)), ell(x, y + 0.45, z, 0.5 * k, 0.45 * k, 0.5 * k)), 'straw', [x - 1.2, y - 0.6, z - 1.2], [x + 1.2, y + 0.7, z + 1.2], 0.07, 420);
  add(part, 'eggs', join(0, ell(x - 0.15, y + 0.1, z, 0.19 * k, 0.24 * k, 0.19 * k), ell(x + 0.2, y + 0.08, z + 0.1, 0.19 * k, 0.24 * k, 0.19 * k)), 'egg', [x - 0.6, y - 0.3, z - 0.5], [x + 0.7, y + 0.5, z + 0.5], 0.06, 160);
}
export { hard, solids };
