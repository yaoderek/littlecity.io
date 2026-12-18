// Shapes above the mist (Sea, order 03). Owner: Sea.
//
// From the helm the cloud lies over the sea out to the horizon, and what the player steers by stands above it:
//
//   a dead beacon   a dark pencilled tower, three to five birds wheeling round its head on uneven paths
//   a lit one       the same tower in warm stone, a glow at its lamp and a soft halo on the cloud at its foot
//   home's fire     (and any other lit light) the glow and the halo alone
//   the answer      when a beacon is relit its beam swings once across the cloud and comes to rest on the next
//                   lighthouse, whose tower pencils in over about two seconds wherever it is
//
// They are drawn on one canvas over the picture (the sea's layer), through the helm's eye: the mist is laid by
// the view over the world's own shapes, so a thing that must stand clear of it is drawn after it. A shape shrinks
// with distance as the eye sees it and is never under 14 pixels tall; at the end of far sight it thins away
// rather than stopping, and it thins as she comes up to the thing itself (her lamp shows her the real one).
// Nothing here is saved or read by the rules.

/** A shape is never under this many pixels tall. */
export const MIN_TALL = 14;
/** Columns over which a shape thins away at the end of far sight, and as she comes up to the thing itself. */
export const THIN = { far: 12, nearFrom: 13, nearTo: 22 } as const;
/** Seconds: the answering beam's swing, and the tower's pencilling in. */
export const ANSWER = { swing: 3.2, pencil: 2, rest: 7, fade: 3 } as const;

export interface Standing {
  id: string;
  /** World columns, and the world heights of its foot (the cloud's top) and its head. */
  x: number;
  z: number;
  foot: number;
  head: number;
  kind: 'dead' | 'lit' | 'glow';
  /**
   * (Lighthouses 05b) Columns farther off than THIN's at which it has thinned away: a lighthouse she is at work
   * on shows its own foot (the stage, what is carried up, the lanterns) from that far, and the far shape is not
   * painted over it.
   */
  near?: number;
}

export interface HorizonView {
  w: number;
  h: number;
  dt: number;
  /** Where a world point falls on the picture (CSS pixels), or null behind the eye. */
  project(p: readonly [number, number, number]): [number, number] | null;
  from: { x: number; z: number };
  /** Far sight now, columns. */
  sight: number;
  things: readonly Standing[];
}

/** How strongly a shape `d` columns off shows (0 to 1) with far sight `sight`; `aside` columns farther off it has thinned away (a contested lighthouse's, whose foot is to be read). */
export function shows(d: number, sight: number, aside = 0): number {
  const far = Math.max(0, Math.min(1, (sight - d) / THIN.far));
  const near = Math.max(0, Math.min(1, (d - THIN.nearFrom - aside) / (THIN.nearTo - THIN.nearFrom)));
  return far * near;
}

/** A shape's height on the picture: as the eye sees it, never under MIN_TALL. */
export function tall(footY: number, headY: number): number {
  return Math.max(MIN_TALL, footY - headY);
}

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};
const ease = (t: number): number => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

export interface Horizon {
  draw(v: HorizonView): void;
  /** A beacon was relit: its beam swings from `from` to rest on `to` (world columns), whose tower pencils in. */
  answer(from: { x: number; z: number; head: number }, to: { id: string; x: number; z: number } | null): void;
  /** Nothing drawn (out of the helm). */
  clear(): void;
  /** For tests and pictures: what was drawn last (id, its height in pixels, how strongly). */
  drawn(): readonly { id: string; kind: Standing['kind']; x: number; y: number; tall: number; alpha: number }[];
  answering(): { id: string | null; t: number } | null;
  dispose(): void;
}

export function createHorizon(layer: HTMLElement): Horizon {
  const canvas = document.createElement('canvas');
  canvas.className = 'lc-sea-horizon';
  layer.prepend(canvas);
  const g = canvas.getContext('2d');
  let time = 0;
  let empty = true;
  let last: { id: string; kind: Standing['kind']; x: number; y: number; tall: number; alpha: number }[] = [];
  let beam: { from: { x: number; z: number; head: number }; to: { id: string; x: number; z: number } | null; t: number; side: number } | null = null;
  // Each tower's own presence, eased (so far sight widening with the glass pencils them in, never a pop).
  const presence = new Map<string, number>();

  const glow = (x: number, y: number, r: number, a: number, rgb = '255, 205, 128'): void => {
    if (!g || a <= 0.01) return;
    empty = false;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(255, 240, 205, ${a})`);
    grad.addColorStop(0.25, `rgba(${rgb}, ${a * 0.75})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const halo = (x: number, y: number, rx: number, ry: number, a: number): void => {
    if (!g || a <= 0.01) return;
    empty = false;
    g.save();
    g.translate(x, y);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, `rgba(255, 214, 150, ${a})`);
    grad.addColorStop(0.5, `rgba(255, 196, 128, ${a * 0.45})`);
    grad.addColorStop(1, 'rgba(255, 190, 120, 0)');
    g.fillStyle = grad;
    g.fillRect(-rx, -rx, rx * 2, rx * 2);
    g.restore();
  };
  /** The tower: a tapered shaft, a gallery, the lamp room and its cap, pencilled (two passes a hair apart). */
  const tower = (x: number, footY: number, hpx: number, a: number, lit: boolean, pencil: number, seed: number): void => {
    if (!g || a <= 0.01) return;
    empty = false;
    const w = Math.max(4, hpx * 0.24);
    const shaft = hpx * 0.74, room = hpx * 0.14, cap = hpx * 0.12;
    const top = footY - shaft;
    const path = (dx: number, dy: number): void => {
      g.beginPath();
      g.moveTo(x - w / 2 + dx, footY + dy);
      g.lineTo(x - w * 0.3 + dx, top + dy);
      g.lineTo(x - w * 0.42 + dx, top + dy);
      g.lineTo(x - w * 0.42 + dx, top - 1 + dy);
      g.lineTo(x - w * 0.24 + dx, top - 1 + dy);
      g.lineTo(x - w * 0.24 + dx, top - room + dy);
      g.lineTo(x + dx, top - room - cap + dy);
      g.lineTo(x + w * 0.24 + dx, top - room + dy);
      g.lineTo(x + w * 0.24 + dx, top - 1 + dy);
      g.lineTo(x + w * 0.42 + dx, top - 1 + dy);
      g.lineTo(x + w * 0.42 + dx, top + dy);
      g.lineTo(x + w * 0.3 + dx, top + dy);
      g.lineTo(x + w / 2 + dx, footY + dy);
    };
    g.save();
    // Its foot is in the cloud: the fill thins away over the lowest quarter.
    const body = g.createLinearGradient(0, footY - hpx, 0, footY);
    const ink = lit ? '150, 112, 96' : '74, 52, 78';
    body.addColorStop(0, `rgba(${ink}, ${0.86 * a * pencil * pencil})`);
    body.addColorStop(0.72, `rgba(${ink}, ${0.7 * a * pencil * pencil})`);
    body.addColorStop(1, `rgba(${ink}, 0)`);
    path(0, 0);
    g.fillStyle = body;
    g.fill();
    // The pencil: the outline drawn on from the foot up as it pencils in.
    const line = g.createLinearGradient(0, footY - hpx, 0, footY);
    const lead = lit ? '104, 72, 62' : '52, 36, 58';
    line.addColorStop(0, `rgba(${lead}, ${0.9 * a})`);
    line.addColorStop(0.8, `rgba(${lead}, ${0.6 * a})`);
    line.addColorStop(1, `rgba(${lead}, 0)`);
    g.strokeStyle = line;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const around = (hpx * 2 + w * 2) * 1.1;
    for (const [dx, dy, lw] of [[0, 0, hpx > 40 ? 1.4 : 1.1], [(seed - 0.5) * 1.2, 0.5, 0.7]] as const) {
      path(dx, dy);
      g.lineWidth = lw;
      if (pencil < 1) g.setLineDash([around * pencil * 0.5, around]);
      g.stroke();
      if (pencil < 1) {
        // (From the other foot too: both sides rise together.)
        g.lineDashOffset = -around * (1 - pencil * 0.5) + around * 0.045;
        g.setLineDash([around, around]);
        g.stroke();
        g.lineDashOffset = 0;
      }
      g.setLineDash([]);
    }
    // A band or two of hatching on the shaft, the pencil's.
    if (hpx > 26 && pencil >= 1) {
      g.lineWidth = 0.7;
      g.strokeStyle = `rgba(${lead}, ${0.35 * a})`;
      for (const k of [0.3, 0.55]) {
        const y = footY - shaft * k, half = (w / 2) * (1 - 0.4 * k) * 0.8;
        g.beginPath();
        g.moveTo(x - half, y + (seed - 0.5));
        g.lineTo(x + half, y - (seed - 0.5));
        g.stroke();
      }
    }
    g.restore();
  };
  const bird = (x: number, y: number, s: number, flap: number, bank: number, a: number): void => {
    if (!g) return;
    empty = false;
    const up = s * (0.25 + 0.35 * flap);
    g.save();
    g.translate(x, y);
    g.rotate(bank);
    g.beginPath();
    g.moveTo(-s, -up);
    g.quadraticCurveTo(-s * 0.45, -up - s * 0.25, 0, 0);
    g.quadraticCurveTo(s * 0.45, -up - s * 0.25, s, -up);
    g.strokeStyle = `rgba(58, 40, 62, ${0.85 * a})`;
    g.lineWidth = Math.max(1, s * 0.22);
    g.lineCap = 'round';
    g.stroke();
    g.restore();
  };

  return {
    draw(v) {
      if (!g) return;
      const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      if (canvas.width !== Math.round(v.w * dpr) || canvas.height !== Math.round(v.h * dpr)) {
        canvas.width = Math.round(v.w * dpr);
        canvas.height = Math.round(v.h * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // (Platform 31) Cleared only when something was drawn the frame before (an empty horizon, the open sea with
      // no tower in sight, paints nothing at all); each shape drawn marks it.
      if (!empty) g.clearRect(0, 0, v.w, v.h);
      empty = true;
      time += v.dt;
      last = [];
      if (beam) {
        beam.t += v.dt;
        if (beam.t > ANSWER.swing + ANSWER.rest + ANSWER.fade) beam = null;
      }
      const pencilOf = (id: string): number => (beam && beam.to?.id === id ? ease((beam.t - ANSWER.swing * 0.8) / ANSWER.pencil) : 1);
      const seenNow = new Set<string>();
      // Far ones first, so a near shape stands over a far one's halo.
      const order = [...v.things].map((s) => ({ s, d: Math.hypot(s.x - v.from.x, s.z - v.from.z) })).sort((a, b) => b.d - a.d);
      for (const { s, d } of order) {
        const answered = beam !== null && beam.to?.id === s.id;
        const aside = s.near ?? 0;
        const want = answered ? Math.max(shows(d, v.sight, aside), d > THIN.nearTo + aside ? 1 : 0) : shows(d, v.sight, aside);
        const was = presence.get(s.id) ?? (time < 0.5 ? want : 0);
        const now = was + (want - was) * Math.min(1, v.dt * 2.2);
        if (now < 0.004 && want <= 0) {
          presence.delete(s.id);
          continue;
        }
        presence.set(s.id, now);
        seenNow.add(s.id);
        const foot = v.project([s.x, s.foot, s.z]);
        const head = v.project([s.x, s.head, s.z]);
        if (!foot || !head) continue;
        const hpx = tall(foot[1], head[1]);
        if (foot[0] < -200 || foot[0] > v.w + 200 || foot[1] < -50 || foot[1] - hpx > v.h + 50) continue;
        const x = foot[0], footY = foot[1];
        const pencil = answered ? pencilOf(s.id) : 1;
        const a = now * (answered ? Math.min(1, pencil * 1.5) : 1);
        last.push({ id: s.id, kind: s.kind, x, y: footY - hpx, tall: hpx, alpha: a });
        const seed = hash(s.id);
        if (s.kind === 'glow') {
          const r = Math.max(22, Math.min(90, hpx * 2.2));
          halo(x, footY, r * 3.4, r * 0.6, 0.5 * a);
          glow(x, footY - hpx * 0.5, r, 0.95 * a);
          continue;
        }
        if (s.kind === 'lit') halo(x, footY, Math.max(36, hpx * 1.5), Math.max(7, hpx * 0.22), 0.55 * a);
        tower(x, footY, hpx, a, s.kind === 'lit', pencil, seed);
        const lampY = footY - hpx * 0.81;
        if (s.kind === 'lit') {
          glow(x, lampY, Math.max(12, hpx * 0.55), 0.95 * a);
        } else if (pencil >= 1) {
          // Birds wheel round its head: each its own ring, pace and lean, none in step with another.
          const n = 3 + Math.floor(seed * 3);
          for (let i = 0; i < n; i++) {
            const q = hash(s.id + i);
            const dir = q > 0.3 ? 1 : -1;
            const pace = 0.42 + q * 0.38;
            const ang = q * 6.283 + time * pace * dir + Math.sin(time * 0.23 + i * 1.7) * 0.6;
            const ring = Math.max(7, hpx * (0.28 + 0.3 * hash(s.id + i + 'r'))) * (1 + 0.22 * Math.sin(time * 0.31 + i * 2.1));
            const bx = x + Math.cos(ang) * ring;
            const by = lampY - hpx * (0.06 + 0.2 * q) + Math.sin(ang) * ring * 0.3 + Math.sin(time * 0.47 + i) * hpx * 0.03;
            // Nearer the eye (the ring's front) a bird is a little larger.
            const size = Math.max(2.4, hpx * 0.06) * (1 + 0.25 * Math.sin(ang));
            bird(bx, by, size, 0.5 + 0.5 * Math.sin(time * (1.6 + q) + i * 2.3), -Math.cos(ang) * 0.35 * dir, a);
          }
        }
      }
      for (const id of presence.keys()) if (!seenNow.has(id)) presence.delete(id);
      // The answering light: a soft beam from the relit lamp, swung round once to rest on the next lighthouse.
      if (beam) {
        const b = beam;
        const fade = b.t > ANSWER.swing + ANSWER.rest ? 1 - (b.t - ANSWER.swing - ANSWER.rest) / ANSWER.fade : Math.min(1, b.t / 0.6);
        const rest = b.to ? Math.atan2(b.to.z - b.from.z, b.to.x - b.from.x) : 0;
        const k = ease(b.t / ANSWER.swing);
        // One whole turn less a little, slowing onto its mark (with no next lighthouse it only turns once).
        const ang = rest - b.side * (1 - k) * Math.PI * 1.7;
        const reach = b.to ? Math.hypot(b.to.x - b.from.x, b.to.z - b.from.z) : 60;
        const cx = Math.cos(ang), cz = Math.sin(ang);
        // (A stretch behind the eye is left out; the rest of the beam is still drawn.)
        const pts: ([number, number, number] | null)[] = [];
        for (const u of [0, 0.02, 0.05, 0.1, 0.16, 0.23, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78, 0.86, 0.93, 1]) {
          const dist = Math.max(0.6, u * reach);
          // It leaves the lamp and comes down onto the cloud's top, lying along it from there.
          const y = b.from.head + (1.6 - b.from.head) * ease(Math.min(1, u / 0.7));
          const p = v.project([b.from.x + cx * dist, y, b.from.z + cz * dist]);
          pts.push(p ? [p[0], p[1], u] : null);
        }
        empty = false;
        g.save();
        // (Butt ends: round ones would bead where the stretches meet.)
        g.lineCap = 'butt';
        g.globalCompositeOperation = 'lighter';
        // Two passes: a wide soft wash and a narrower warm core.
        for (const [wide, strong] of [[2.6, 0.22], [1, 0.5]] as const)
          for (let i = 1; i < pts.length; i++) {
            const p = pts[i - 1], q = pts[i];
            if (!p || !q || Math.hypot(q[0] - p[0], q[1] - p[1]) > v.w) continue;
            const grad = g.createLinearGradient(p[0], p[1], q[0], q[1]);
            grad.addColorStop(0, `rgba(255, 214, 140, ${strong * fade * (1 - 0.45 * p[2])})`);
            grad.addColorStop(1, `rgba(255, 214, 140, ${strong * fade * (1 - 0.45 * q[2])})`);
            g.strokeStyle = grad;
            g.lineWidth = wide * (5 + 8 * (1 - q[2]));
            g.beginPath();
            g.moveTo(p[0], p[1]);
            g.lineTo(q[0], q[1]);
            g.stroke();
          }
        g.restore();
        // Come to rest, it lights the head of the tower it found.
        const end = pts[pts.length - 1];
        if (b.to && end && k > 0.9) glow(end[0], end[1] - 10, 30, 0.55 * fade * ease((k - 0.9) / 0.1));
        const o = v.project([b.from.x, b.from.head, b.from.z]);
        if (o) glow(o[0], o[1], 46, 0.8 * fade);
      }
    },
    answer(from, to) {
      beam = { from, to, t: 0, side: hash(to?.id ?? 'none') > 0.5 ? 1 : -1 };
      if (to) presence.set(to.id, 0);
    },
    clear() {
      if (empty || !g) return;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      empty = true;
      last = [];
      presence.clear();
      time = 0;
    },
    drawn: () => last,
    answering: () => (beam ? { id: beam.to?.id ?? null, t: beam.t } : null),
    dispose() {
      canvas.remove();
    },
  };
}
