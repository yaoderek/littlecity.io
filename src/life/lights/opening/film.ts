// The opening (Home 04): twelve seconds, once, for a new Empire. Owner: Home.
//
//   0 to 3 s    a dark sea in warm indigo and plum, slanting pencilled rain, and "Welcome to Empire mode"
//               written across the sky, gone by 3 s
//   2 to 7 s    one small boat with one amber lantern climbs the swells toward the island; lightning at
//               3.5 and 5.5 s lights a cloud from inside, rose-white (70 ms, a part of the sky only)
//   7 s         the third flash shows black rocks and the island; she strikes, the mast goes over
//   7 to 12 s   the storm thins away over the real beach: the view comes down and round to the town's
//               usual angle while dawn rises, the two come up from the water's edge with a crate, one
//               kneels and the fire catches (src/life/lights/landfall.system.ts, `landfallFilm`)
//   12 s        the hand-over: the interface rises. The same whether the film ran, was skipped (any tap
//               or key after the first second) or was never played (`&opening=0`, `ready=landfall`).
//
// The storm is a drawing on one canvas over the page (seen from above the sea, never from the deck); the
// beach under it is the game itself. Loaded only by src/app/lights.ts for a new Empire (its own chunk).
// `&openingAt=<seconds>` holds the film at one moment (for pictures). `window.__lcOpening` says where it is.

import { t } from '@/i18n';
import type { TownView } from '@/render/api';
import { landfallFilm, landfallOn } from '../landfall.system';
import lines from './opening.lines';

/** Seconds: the film's length, the strike, the storm gone from over the beach, and no skipping before. */
export const OPENING = { length: 12, strike: 7, clear: 8.9, noSkip: 1 } as const;
/** The lightning: when, and how long each lights its cloud (never over 80 ms). */
export const FLASHES = [3.5, 5.5, 7] as const;
export const FLASH_SECONDS = 0.07;
/** How far into the dawn the hand-over stands (0 its first dark, 1 full day): rose and gold, the ground green. */
export const DAWN_AT = 0.62;

const INK = '226,205,232';
const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const ease = (v: number): number => {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
};
const frac = (v: number): number => v - Math.floor(v);
const noise = (i: number, k: number): number => frac(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);

export interface OpeningHandle {
  /** Seconds into the film. */
  t: number;
  /** The hand-over has been reached. */
  over: boolean;
  /** The slowest drawing of the storm after its first second, ms. */
  worst: number;
  /** Where the two people are (for tests and pictures). */
  who(): unknown;
}

/** The sky, its cloud banks and the sea's ground colour: drawn once. */
function backdrop(w: number, h: number, hz: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, '#2a1a3e');
  sky.addColorStop(1, '#4b2b57');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, hz);
  const sea = g.createLinearGradient(0, hz, 0, h);
  sea.addColorStop(0, '#412752');
  sea.addColorStop(0.35, '#33214a');
  sea.addColorStop(1, '#231736');
  g.fillStyle = sea;
  g.fillRect(0, hz, w, h - hz);
  // Soft rounded cloud banks along the top, plum over indigo, their undersides darker.
  for (let i = 0; i < 26; i++) {
    const x = noise(i, 1) * w * 1.1 - w * 0.05, y = noise(i, 2) * hz * 0.8, r = (0.07 + noise(i, 3) * 0.09) * w;
    const lobe = g.createRadialGradient(x, y - r * 0.2, r * 0.1, x, y, r);
    lobe.addColorStop(0, i % 3 === 0 ? 'rgba(112,74,120,0.55)' : 'rgba(94,60,108,0.5)');
    lobe.addColorStop(1, 'rgba(60,36,76,0)');
    g.fillStyle = lobe;
    g.beginPath();
    g.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2);
    g.fill();
  }
  // The far water's soft edge under the cloud.
  const haze = g.createLinearGradient(0, hz - h * 0.03, 0, hz + h * 0.05);
  haze.addColorStop(0, 'rgba(96,60,104,0)');
  haze.addColorStop(0.5, 'rgba(96,60,104,0.5)');
  haze.addColorStop(1, 'rgba(96,60,104,0)');
  g.fillStyle = haze;
  g.fillRect(0, hz - h * 0.03, w, h * 0.08);
  return c;
}

/** The island's shape and its black rocks, seen across the water. `lit`: 0 a shadow in the dark to 1 under the flash. */
function island(g: CanvasRenderingContext2D, w: number, h: number, hz: number, lit: number): void {
  if (lit <= 0) return;
  g.save();
  g.globalAlpha *= 0.3 + 0.7 * lit;
  g.fillStyle = '#150d20';
  g.beginPath();
  g.moveTo(w * 0.5, hz + h * 0.012);
  g.bezierCurveTo(w * 0.58, hz - h * 0.05, w * 0.66, hz - h * 0.1, w * 0.76, hz - h * 0.085);
  g.bezierCurveTo(w * 0.86, hz - h * 0.07, w * 0.93, hz - h * 0.03, w * 1.02, hz - h * 0.02);
  g.lineTo(w * 1.02, hz + h * 0.07);
  g.bezierCurveTo(w * 0.9, hz + h * 0.1, w * 0.7, hz + h * 0.085, w * 0.5, hz + h * 0.012);
  g.fill();
  // The rocks off its shore, where she strikes.
  const rocks: [number, number, number][] = [[0.6, 0.135, 0.03], [0.655, 0.16, 0.042], [0.705, 0.13, 0.026], [0.565, 0.17, 0.02], [0.74, 0.165, 0.03]];
  for (const [rx, ry, rs] of rocks) {
    const x = w * rx, y = hz + h * ry, s = w * rs;
    g.beginPath();
    g.moveTo(x - s, y + s * 0.3);
    g.lineTo(x - s * 0.55, y - s * 0.5);
    g.lineTo(x - s * 0.1, y - s * 0.95);
    g.lineTo(x + s * 0.3, y - s * 0.4);
    g.lineTo(x + s * 0.75, y - s * 0.6);
    g.lineTo(x + s, y + s * 0.3);
    g.closePath();
    g.fill();
    if (lit > 0.6) {
      // The flash's rose-white on their upper edges.
      g.strokeStyle = `rgba(255,226,234,${0.7 * lit})`;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x - s * 0.55, y - s * 0.5);
      g.lineTo(x - s * 0.1, y - s * 0.95);
      g.lineTo(x + s * 0.3, y - s * 0.4);
      g.lineTo(x + s * 0.75, y - s * 0.6);
      g.stroke();
    }
  }
  g.restore();
}

/** The swells: pencilled crests in rows down the water, nearer rows wider apart and taller. */
function swells(g: CanvasRenderingContext2D, w: number, h: number, hz: number, t: number): void {
  g.lineCap = 'round';
  for (let r = 0; r < 13; r++) {
    const depth = (r + 1) / 13, y0 = hz + (h - hz) * depth * depth * 1.02 + 6;
    const amp = 3 + depth * 20, k = (2.6 - depth * 1.5) / (w * 0.09);
    g.strokeStyle = `rgba(${INK},${0.1 + depth * 0.16})`;
    g.lineWidth = 1 + depth * 1.4;
    g.beginPath();
    for (let x = -20; x <= w + 20; x += 36) {
      const y = y0 + Math.sin(x * k + t * (1.3 + depth * 0.5) + r * 1.9) * amp + Math.sin(x * k * 0.37 - t * 0.7 + r) * amp * 0.6;
      if (x === -20) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
}

/** Where the water's face is at (x, row depth), for the boat to ride on. */
const swellAt = (x: number, w: number, depth: number, t: number): number => Math.sin((x * (2.6 - depth * 1.5)) / (w * 0.09) + t * (1.3 + depth * 0.5)) * (3 + depth * 20);

/** The boat: a small hull, one mast and a scrap of sail, one amber lantern at her stern. `fall`: the mast going over, 0 to 1. */
function boat(g: CanvasRenderingContext2D, x: number, y: number, s: number, lean: number, fall: number): void {
  g.save();
  g.translate(x, y);
  // The lantern's light on the water under her.
  const pool = g.createRadialGradient(0, 4 * s, 0, 0, 4 * s, 70 * s);
  pool.addColorStop(0, 'rgba(255,186,84,0.42)');
  pool.addColorStop(0.4, 'rgba(255,170,80,0.14)');
  pool.addColorStop(1, 'rgba(255,170,80,0)');
  g.fillStyle = pool;
  g.beginPath();
  g.ellipse(0, 4 * s, 70 * s, 34 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.rotate(lean);
  // Hull, seen from above her quarter.
  g.fillStyle = '#1c1226';
  g.beginPath();
  g.moveTo(-30 * s, -3 * s);
  g.quadraticCurveTo(-4 * s, -15 * s, 34 * s, -4 * s);
  g.quadraticCurveTo(-2 * s, 14 * s, -30 * s, 6 * s);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(214,170,150,0.75)';
  g.lineWidth = 1.4 * s;
  g.beginPath();
  g.moveTo(-30 * s, -3 * s);
  g.quadraticCurveTo(-4 * s, -15 * s, 34 * s, -4 * s);
  g.stroke();
  // Mast and sail: over the side as she strikes.
  g.save();
  g.translate(2 * s, -6 * s);
  g.rotate(fall * 1.45);
  g.strokeStyle = '#1c1226';
  g.lineWidth = 3 * s;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -52 * s);
  g.stroke();
  g.fillStyle = 'rgba(206,182,200,0.82)';
  g.beginPath();
  g.moveTo(2 * s, -50 * s);
  g.quadraticCurveTo(26 * s, -32 * s, 22 * s, -8 * s);
  g.lineTo(2 * s, -10 * s);
  g.closePath();
  g.fill();
  g.restore();
  // The lantern.
  g.fillStyle = '#ffc463';
  g.beginPath();
  g.arc(-24 * s, -12 * s, 3.6 * s, 0, Math.PI * 2);
  g.fill();
  const glow = g.createRadialGradient(-24 * s, -12 * s, 0, -24 * s, -12 * s, 30 * s);
  glow.addColorStop(0, 'rgba(255,196,99,0.7)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(-24 * s, -12 * s, 30 * s, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/** Slanting pencilled rain: `n` strokes. */
function rain(g: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, alpha: number): void {
  if (n <= 0 || alpha <= 0) return;
  g.strokeStyle = `rgba(${INK},${alpha})`;
  g.lineWidth = 1.2;
  g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const len = 26 + noise(i, 5) * 24, speed = 900 + noise(i, 6) * 500;
    const y = frac(noise(i, 7) + (t * speed) / (h + 80)) * (h + 80) - 40;
    const x = frac(noise(i, 8) - (t * speed * 0.36) / (w + 80)) * (w + 80) - 40;
    g.moveTo(x, y);
    g.lineTo(x - len * 0.36, y + len);
  }
  g.stroke();
}

/** A cloud lit from inside, rose-white, with a pencilled fork under it: a part of the sky only. */
function flash(g: CanvasRenderingContext2D, w: number, h: number, hz: number, which: number): void {
  const x = w * [0.3, 0.62, 0.72][which]!, y = hz * [0.42, 0.36, 0.5][which]!, r = w * 0.15;
  const lit = g.createRadialGradient(x, y, 0, x, y, r);
  lit.addColorStop(0, 'rgba(255,232,238,0.92)');
  lit.addColorStop(0.35, 'rgba(255,206,220,0.5)');
  lit.addColorStop(1, 'rgba(255,196,214,0)');
  g.fillStyle = lit;
  g.beginPath();
  g.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(255,236,240,0.9)';
  g.lineWidth = 2;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(x, y + r * 0.1);
  g.lineTo(x - r * 0.12, y + r * 0.42);
  g.lineTo(x + r * 0.04, y + r * 0.5);
  g.lineTo(x - r * 0.1, hz + h * 0.01);
  g.stroke();
}

/** Starts the opening over the page (or goes straight to its hand-over). */
export function playOpening(o: { view: TownView; parent: HTMLElement; hud?: { hide(on: boolean): void } | undefined }): void {
  const params = new URLSearchParams(window.location.search);
  const handle: OpeningHandle = { t: 0, over: false, worst: 0, who: () => landfallOn(o.view.stage)?.settlers ?? null };
  (window as unknown as { __lcOpening?: OpeningHandle }).__lcOpening = handle;
  const stage = o.view.stage;
  const home = o.view.getCamera();
  const none = params.get('opening') === '0' || params.get('ready') === 'landfall';
  const held = params.has('openingAt') ? Number(params.get('openingAt')) : null;

  let canvas: HTMLCanvasElement | null = null;
  let stopped = false;
  const handOver = (rise: boolean): void => {
    if (handle.over) return;
    handle.over = true;
    handle.t = OPENING.length;
    const film = landfallFilm(stage);
    film?.sky(DAWN_AT);
    film?.done();
    o.view.setCamera(home);
    canvas?.remove();
    canvas = null;
    window.removeEventListener('pointerdown', skip, true);
    window.removeEventListener('keydown', skip, true);
    o.parent.style.visibility = '';
    // The build bar rises with the House in hand.
    if (rise) o.parent.animate?.([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  };
  const skip = (e: Event): void => {
    if (handle.over || handle.t < OPENING.noSkip || held !== null) return;
    e.stopPropagation();
    e.preventDefault();
    handOver(true);
  };

  if (none) {
    // No film: the hand-over as soon as the landing is up.
    const wait = (n: number): void => {
      if (landfallFilm(stage)?.beach || n > 600) handOver(false);
      else requestAnimationFrame(() => wait(n + 1));
    };
    wait(0);
    return;
  }

  const w = Math.max(320, window.innerWidth), h = Math.max(240, window.innerHeight), hz = Math.round(h * 0.24);
  canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.dataset.ui = 'opening';
  canvas.setAttribute('aria-label', lines.line('opening.welcome'));
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483000;touch-action:none;';
  document.body.append(canvas);
  const g = canvas.getContext('2d')!;
  const back = backdrop(w, h, hz);
  g.drawImage(back, 0, 0);
  o.parent.style.visibility = 'hidden';
  window.addEventListener('pointerdown', skip, true);
  window.addEventListener('keydown', skip, true);
  const title = lines.line('opening.welcome') || t('Welcome to Empire mode');
  const family = getComputedStyle(o.parent).fontFamily || 'sans-serif';
  // From above and round the beach, down to the town's usual angle.
  const from = { yaw: home.yaw + 58, pitch: Math.min(82, home.pitch + 24), zoom: home.zoom * 0.5 };
  const t0 = performance.now();
  let isHeld = false, ashore = false;

  const draw = (t: number): void => {
    const g2 = g;
    g2.clearRect(0, 0, w, h);
    // The storm over the page, thinning away after the strike.
    const storm = 1 - ease((t - (OPENING.strike + 0.5)) / (OPENING.clear - OPENING.strike - 0.5));
    if (storm > 0) {
      g2.globalAlpha = storm;
      g2.drawImage(back, 0, 0);
      const which = FLASHES.findIndex((f) => t >= f && t < f + FLASH_SECONDS);
      // The island: a shadow from the second flash on, plain under the third.
      island(g2, w, h, hz, which === 2 ? 1 : which === 1 ? 0.5 : t > 5.5 ? 0.12 + 0.5 * ease((t - 5.6) / 1.4) : 0);
      swells(g2, w, h, hz, t);
      if (t >= 2) {
        // She comes up the swells from the near water to the rocks.
        const p = ease((t - 2) / (OPENING.strike - 2)) * 0.5 + clamp((t - 2) / (OPENING.strike - 2)) * 0.5;
        const depth = 0.86 - p * 0.5;
        const s = 1.25 - p * 0.55;
        const x = w * (0.16 + p * 0.47), y = hz + (h - hz) * depth * depth + swellAt(x, w, depth, t) * 0.9 - 6;
        const struck = clamp((t - OPENING.strike) / 0.5);
        boat(g2, x, y, s, struck > 0 ? 0.3 * ease(struck) : Math.cos((x * (2.6 - depth * 1.5)) / (w * 0.09) + t * (1.3 + depth * 0.5)) * 0.16, ease(struck));
      }
      if (which >= 0) flash(g2, w, h, hz, which);
      // The words, written across the sky in pencil, gone by 3 s.
      const fade = 1 - clamp((t - 2.45) / 0.5);
      if (fade > 0) {
        const size = Math.round(Math.min(h * 0.085, (w * 0.8) / Math.max(8, title.length) / 0.5));
        g2.font = `600 ${size}px ${family}`;
        g2.textAlign = 'left';
        g2.textBaseline = 'middle';
        const tw = g2.measureText(title).width, x = (w - tw) / 2, y = hz * 0.56;
        g2.save();
        g2.beginPath();
        g2.rect(x - 8, y - size, (tw + 16) * ease((t - 0.2) / 1.4), size * 2);
        g2.clip();
        g2.globalAlpha = storm * fade;
        // The pencil hand: a soft fill, and the outline gone over twice, not quite in the same place.
        g2.fillStyle = 'rgba(246,232,240,0.9)';
        g2.fillText(title, x, y);
        g2.lineJoin = 'round';
        g2.lineWidth = 1.4;
        g2.strokeStyle = 'rgba(58,34,74,0.85)';
        g2.strokeText(title, x, y);
        g2.lineWidth = 0.9;
        g2.strokeStyle = 'rgba(58,34,74,0.5)';
        g2.strokeText(title, x + 1.6, y + 1.1);
        g2.restore();
      }
      g2.globalAlpha = 1;
    }
    // Dawn rising over the beach as the storm goes: rose above, gold below, a wash that comes and goes.
    const wash = Math.sin(Math.PI * clamp((t - OPENING.strike - 0.6) / (OPENING.length - OPENING.strike - 0.6)));
    if (wash > 0.01) {
      const dawn = g2.createLinearGradient(0, 0, 0, h);
      dawn.addColorStop(0, `rgba(238,150,150,${0.3 * wash})`);
      dawn.addColorStop(1, `rgba(250,196,112,${0.26 * wash})`);
      g2.fillStyle = dawn;
      g2.fillRect(0, 0, w, h);
    }
    // The rain: over everything, thinning to nothing by 11 s.
    const thin = 1 - ease((t - OPENING.strike) / 4);
    rain(g2, w, h, t, Math.round(150 * thin), 0.3 * (0.4 + 0.6 * thin));
  };

  const frame = (): void => {
    if (stopped || handle.over) return;
    const t = held !== null ? held : (performance.now() - t0) / 1000;
    handle.t = t;
    const film = landfallFilm(stage);
    if (film?.beach) {
      if (!isHeld) {
        isHeld = true;
        film.hold();
      }
      // The beach under the storm: dark until the strike, then dawn rising; the view coming down and round.
      const k = ease((t - OPENING.strike) / (OPENING.length - 0.4 - OPENING.strike));
      film.sky(DAWN_AT * ease((t - OPENING.strike) / (OPENING.length - OPENING.strike)));
      o.view.setCamera({ yaw: from.yaw + (home.yaw - from.yaw) * k, pitch: from.pitch + (home.pitch - from.pitch) * k, zoom: from.zoom + (home.zoom - from.zoom) * k, target: home.target });
      if (!ashore && t >= OPENING.strike + 0.6) {
        ashore = true;
        film.ashore();
      }
    }
    if (t >= OPENING.length) {
      handOver(true);
      return;
    }
    const at = performance.now();
    draw(t);
    if (t > 1) handle.worst = Math.max(handle.worst, performance.now() - at);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  // The page left mid-film: nothing keeps drawing.
  window.addEventListener('pagehide', () => (stopped = true), { once: true });
}
