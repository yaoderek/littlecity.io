// The chain on the map (Lighthouses, order 04): which lighthouses get more than the map's plain tower, and the
// ink for it. The next one is ringed, its gold beside it; the far one has a thinner ring and its gold (a fort:
// crossed swords and no gold); the Great one is a larger tower once it has been seen. The map's own renderer
// (src/render/mapmarks.ts) draws every lighthouse's small tower, lit warm or dead dark, and its name; the
// interface of the finds (src/ui/lights/finds.ts) lays these over it. Pure: strings and numbers.

import type { Empire } from '@/empire/lights-api';
import { chaseOf, GREAT, nameOf, type Chase } from './chain';

/** The map's ink and paper (src/render/mapmarks.ts INK, PAPER), and its stones for a dead tower and a lit one. */
const INK = '#3a2f2a';
const STONE = { dead: '#4a413d', lit: '#5a4f45' } as const;

/** One lighthouse's own mark on the map, over the renderer's small tower. */
export interface ChainMark {
  id: string;
  x: number;
  z: number;
  /** Ringed as the next to steer for, thinly as the far one, or not ringed (the Great one, seen, not yet either). */
  role: Chase;
  great: boolean;
  lit: boolean;
  /** A fort holds it: crossed swords beside its ring and no gold (it is fought for), its name the fort's own mark's. */
  fort: boolean;
  name: string;
  /** Its own price, beside the ring; null where no gold is shown. */
  gold: number | null;
}

/**
 * The chain's own marks now: the next and the far lighthouse, and the Great one. `marked` says whether the map
 * already marks the find of that id (it has been seen or pointed out); a fort's lighthouse is no find, so its
 * ring stands wherever the beam pointed. An old world without the chain has none; never throws.
 */
export function chainMarks(empire: Pick<Empire, 'lighthouses' | 'nextLighthouse' | 'farLighthouse' | 'lighthousePrice'>, marked: (id: string) => boolean): ChainMark[] {
  const out: ChainMark[] = [];
  try {
    const { next, far } = chaseOf(empire);
    for (const l of empire.lighthouses()) {
      const role: Chase = l.id === next ? 'next' : l.id === far ? 'far' : null;
      const great = l.n === GREAT.n;
      const fort = l.kind === 'fort';
      if ((!role && !great) || (!fort && !marked(l.id))) continue;
      out.push({ id: l.id, x: l.x, z: l.z, role, great, lit: l.state === 'lit', fort, name: nameOf(l.n), gold: role && !fort ? (empire.lighthousePrice(l.id)?.gold ?? null) : null });
    }
  } catch {
    return [];
  }
  return out;
}

/** Where a mark's ink sits about its point on the map (CSS px; the renderer's tower is 30 px, its foot 8 px under the point's middle). */
export const CHART = {
  /** A lesser tower's ring: its middle above the point, its radius. */
  ring: { up: 6.6, r: 19 },
  /** The Great one's: the larger tower's box (its foot at 18, 46), and its ring. */
  great: { w: 36, h: 48, footX: 18, footY: 46, up: 23, r: 31 },
  /** The ring's line: the next one's, the far one's. */
  line: { next: 2.2, far: 1.1 },
  /** The label's gap from the ring. */
  gap: 7,
} as const;

/** A pencil's ring of radius `r` about (0, 0): not quite round, its end running a little past its start. */
export function ringPath(r: number, seed: number = 1): string {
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

/** The ring's drawing (inline SVG, its middle at the box's middle): the next one's in a firm line over a warm wash, the far one's thin and bare. */
export function ringSvg(role: 'next' | 'far', r: number = CHART.ring.r): string {
  const box = r + 5;
  const wash =
    role === 'next'
      ? `<defs><radialGradient id="lc-chain-wash"><stop offset="0" stop-color="#ffd678" stop-opacity="0.42"/><stop offset="0.72" stop-color="#ffd678" stop-opacity="0.24"/><stop offset="1" stop-color="#ffd678" stop-opacity="0"/></radialGradient></defs><circle r="${r + 3}" fill="url(#lc-chain-wash)"/>`
      : '';
  const line = `fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"`;
  const ring = role === 'next' ? `<path d="${ringPath(r, 1)}" ${line} stroke-width="${CHART.line.next}"/>` : `<path d="${ringPath(r, 2.4)}" ${line} stroke-width="${CHART.line.far}" opacity="0.9"/>`;
  return `<svg class="lc-chain-ring" viewBox="${-box} ${-box} ${box * 2} ${box * 2}" width="${box * 2}" height="${box * 2}" aria-hidden="true">${wash}${ring}</svg>`;
}

/** The Great one's tower (inline SVG, 36 × 48, its foot at 18, 46): twice a lesser one's height on a plinth, two galleries, dark until it burns. */
export function greatSvg(lit: boolean): string {
  const s = lit ? STONE.lit : STONE.dead;
  const ink = `stroke="${INK}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"`;
  const thin = `stroke="${INK}" stroke-width="1" stroke-linecap="round" fill="none"`;
  const halo = lit
    ? `<defs><radialGradient id="lc-chain-halo"><stop offset="0" stop-color="#ffd678" stop-opacity="0.9"/><stop offset="1" stop-color="#ffd278" stop-opacity="0"/></radialGradient></defs><circle cx="18" cy="5.5" r="15" fill="url(#lc-chain-halo)"/>`
    : '';
  return (
    `<svg class="lc-chain-great" viewBox="0 0 ${CHART.great.w} ${CHART.great.h}" width="${CHART.great.w}" height="${CHART.great.h}" aria-hidden="true">${halo}` +
    `<path d="M8.5 46 L10 41.5 L26 41.5 L27.5 46 Z" fill="${s}" ${ink}/>` +
    `<path d="M11.5 41.5 L13.8 17 L22.2 17 L24.5 41.5 Z" fill="${s}" ${ink}/>` +
    `<path d="M12.6 33.5 L23.4 33.5 M13.4 25.5 L22.6 25.5" ${thin}/>` +
    `<path d="M12 17 L24 17 L24 15 L12 15 Z" fill="${s}" ${ink} stroke-width="1.2"/>` +
    `<path d="M14.6 15 L15.4 9.8 L20.6 9.8 L21.4 15 Z" fill="${s}" ${ink}/>` +
    `<path d="M14 9.8 L22 9.8 L22 8.2 L14 8.2 Z" fill="${s}" ${ink} stroke-width="1.2"/>` +
    `<path d="M15.2 8.2 L20.8 8.2 L20.8 3.8 L15.2 3.8 Z" fill="${lit ? '#ffd96e' : '#2f2b2e'}" ${ink} stroke-width="1.2"/>` +
    `<path d="M14.4 3.8 L18 1 L21.6 3.8 Z" fill="#3d3a3f" ${ink} stroke-width="1.1"/>` +
    `</svg>`
  );
}

/** Crossed swords, in ink (inline SVG, 14 × 14): a lighthouse held by a fort is fought for, not paid for. */
export const SWORDS =
  `<svg class="lc-chain-swords" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">` +
  `<path d="M4 3 L16.5 15.5 M20 3 L7.5 15.5"/><path d="M13.5 18.5 L19.5 12.5 M4.5 12.5 L10.5 18.5"/><path d="M17 16 L21 20 M7 16 L3 20"/></svg>`;
