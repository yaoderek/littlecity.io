// The lights on the map (Lighthouses 10): a light she knows and has not lit is a dark lamp, a lit one glows, a line of
// light joins the lit ones to home and to each other, the goal is ringed, and by the Great Lighthouse stands how many of
// the wonders it wants are lit. The map's own renderer draws each one's small tower and its name
// (src/render/mapmarks.ts); the interface of the finds (src/ui/lights/finds.ts) lays these over it. Pure.

import type { Empire } from '@/empire/lights-api';
import { nameOf } from './chain';

const INK = '#3a2f2a';

/** One light as the map shows it. */
export interface LightMark {
  id: string;
  x: number;
  z: number;
  lit: boolean;
  /** The one to steer for: ringed. */
  goal: boolean;
  great: boolean;
  name: string;
}

type Reads = Pick<Empire, 'lighthouses' | 'nextLighthouse' | 'lightsLit'>;

/** The lights the map shows: those lit, those she knows (`known`), the goal, and, once a wonder is lit, the Great one. Never throws. */
export function lightMarks(empire: Reads, known: (id: string) => boolean): LightMark[] {
  try {
    const goal = empire.nextLighthouse()?.id ?? null;
    const some = empire.lightsLit().lit > 0;
    return empire
      .lighthouses()
      .filter((l) => l.kind !== 'fort' && (l.state === 'lit' || (l.step !== null && (l.id === goal || known(l.id) || (l.step === 'great' && some)))))
      .map((l) => ({ id: l.id, x: l.x, z: l.z, lit: l.state === 'lit', goal: l.id === goal, great: l.step === 'great', name: nameOf(l.n) }));
  } catch {
    return [];
  }
}

/** The line of light: each lit light joined to the nearest already joined, from home out (columns). */
export function lightLines(home: { x: number; z: number } | null, marks: readonly Pick<LightMark, 'x' | 'z' | 'lit'>[]): { from: { x: number; z: number }; to: { x: number; z: number } }[] {
  const left = marks.filter((m) => m.lit);
  const joined: { x: number; z: number }[] = home ? [home] : left.splice(0, 1);
  const out: { from: { x: number; z: number }; to: { x: number; z: number } }[] = [];
  while (left.length && joined.length) {
    let best = Infinity, li = 0, ji = 0;
    left.forEach((l, i) =>
      joined.forEach((j, k) => {
        const d = Math.hypot(l.x - j.x, l.z - j.z);
        if (d < best) [best, li, ji] = [d, i, k];
      }),
    );
    const to = left.splice(li, 1)[0]!;
    out.push({ from: joined[ji]!, to });
    joined.push(to);
  }
  return out;
}

/** One stretch of the line of light between two points on the screen (CSS px), lamp to lamp (`up` above each point), hung in a slight arc. */
export function linePath(a: readonly [number, number], b: readonly [number, number], up: number): string {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - up - Math.min(40, d * 0.1);
  return `M${a[0].toFixed(1)} ${(a[1] - up).toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${(b[1] - up).toFixed(1)}`;
}

/**
 * Wreckers' Rock's power: the enemy ships afloat within its reach of her ship, on water she never saw too (none while
 * it is dark). On the big map a red dot each; on the helm's small chart those past its rim stand on the rim.
 */
export function watchedFoes(empire: Pick<Empire, 'foes' | 'lightPower'>, her: { x: number; z: number }): { id: string; x: number; z: number }[] {
  const n = empire.lightPower('watch');
  if (n === null) return [];
  return empire.foes().filter((f) => f.afloat && f.taken < f.hits && f.town === undefined && Math.hypot(f.x - her.x, f.z - her.z) <= n);
}

/** Where a mark's ink sits about its point on the map (CSS px): each tower's foot stands `foot` under the point. */
export const CHART = {
  foot: 6,
  /** The ring round the goal: its middle above the point, its radius, its line. */
  ring: { up: 11, r: 25, line: 2.6 },
  /** A lit lamp: its middle above the point; its glow's radius. */
  glow: { up: 25, r: 30 },
  /** The Great one: that many times a light's tower. */
  great: 1.55,
} as const;

/** A pencil's ring of radius `r` about (0, 0): not quite round, its end running a little past its start. */
export function ringPath(r: number, seed = 1): string {
  const pts: string[] = [];
  const n = 34, past = 0.45;
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const a = -2.3 + k * (Math.PI * 2 + past);
    const rr = r * (1 + 0.04 * Math.sin(a * 2 + seed) + 0.018 * Math.sin(a * 5 + seed * 3)) + (k - 0.5) * 1.6;
    pts.push(`${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)}`);
  }
  return `M${pts.join('L')}`;
}

/** The goal's ring (inline SVG, its middle at the box's middle). */
export function ringSvg(): string {
  const { r, line } = CHART.ring, box = r + 5;
  return `<svg class="lc-chain-ring" viewBox="${-box} ${-box} ${box * 2} ${box * 2}" width="${box * 2}" height="${box * 2}" aria-hidden="true"><path d="${ringPath(r)}" fill="none" stroke="${INK}" stroke-width="${line}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/**
 * A light's own tower on the map (inline SVG in a box of `glow.r` round its lamp, its foot `foot` under the point): lit,
 * banded red and white with its lamp burning in a glow; dark, grey and weathered with a black lantern. The Great one
 * wears its rays, one for each wonder it needs, those lit burning.
 */
export function lampSvg(m: Pick<LightMark, 'lit' | 'great'>, count: { lit: number; need: number }): string {
  const { r, up } = CHART.glow, k = m.great ? CHART.great : 1;
  const ink = `stroke="${INK}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"`;
  const foot = up + CHART.foot;
  const [wall, band, roof, lamp] = m.lit ? ['#fff6e6', '#dc5a40', '#c9452f', '#ffd75a'] : ['#8f877e', '#6f655f', '#4b4448', '#2c282c'];
  let rays = '';
  if (m.great)
    for (let i = 0; i < count.need; i++) {
      const on = m.lit || i < count.lit;
      rays += `<path transform="rotate(${((i + 0.5) * 360) / count.need})" d="M-2 -9.5 L-4 -19 Q0 -21.5 4 -19 L2 -9.5 Z" fill="${on ? '#ffcf4a' : '#fbf7ee'}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"${on ? '' : ' opacity="0.6"'}/>`;
    }
  const glow = m.lit ? `<circle r="${r}" fill="url(#lc-chain-glow)"/>` : '';
  const tower =
    `<path d="M-3.9 4.5 L-6.2 ${foot} H6.2 L3.9 4.5 Z" fill="${wall}" ${ink}/>` +
    `<path d="M-4.6 12 H4.6 L5.2 18.4 H-5.2 Z" fill="${band}"/><path d="M-5.6 24.4 H5.6 L6.1 29.4 H-6.1 Z" fill="${band}"/>` +
    `<path d="M-3.9 4.5 L-6.2 ${foot} H6.2 L3.9 4.5 Z" fill="none" ${ink}/>` +
    `<path d="M-6 2.4 H6 V5 H-6 Z" fill="${roof}" ${ink}/><path d="M-3.6 -4 H3.6 V2.4 H-3.6 Z" fill="${lamp}" ${ink}/><path d="M-5.2 -4 Q0 -11 5.2 -4 Z" fill="${roof}" ${ink}/>` +
    (m.lit ? '' : `<path d="M1.4 7 L-0.6 11 L1 14.4" fill="none" stroke="${INK}" stroke-width="1"/><path d="M-6 ${foot - 1} q-1.6 -5 1 -9 q2.6 4 0.6 9 z" fill="#5d7f4c"/>`);
  return `<svg class="lc-chain-lamp" viewBox="${-r} ${-r} ${r * 2} ${r + foot + 2}" width="${r * 2 * k}" height="${(r + foot + 2) * k}" aria-hidden="true"><defs><radialGradient id="lc-chain-glow"><stop offset="0" stop-color="#ffc94a" stop-opacity="0.95"/><stop offset="0.4" stop-color="#ffd678" stop-opacity="0.55"/><stop offset="1" stop-color="#ffd678" stop-opacity="0"/></radialGradient></defs>${glow}${rays}${tower}</svg>`;
}
