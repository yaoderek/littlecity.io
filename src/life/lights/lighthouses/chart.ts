// The lights on the map (Lighthouses 10): a light she knows and has not lit is a dark lamp, a lit one glows, the
// goal is ringed, and by the Great Lighthouse stands how many of
// the wonders it wants are lit. The map's own renderer draws each one's small tower and its name
// (src/render/mapmarks.ts); the interface of the finds (src/ui/lights/finds.ts) lays these over it. Pure.

import type { Empire } from '@/empire/lights-api';
import { signalReach } from '@/empire/lights/sea/gear';
import { nameOf } from './chain';
import { towerLook } from './towers';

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
  /** Which of the chain's own towers it is (Lighthouses 11): Firstlight, the Fallen Tower, Wreckers' Rock. Left out: a plain one. */
  own?: 'stripes' | 'stone' | 'rock';
  name: string;
}

type Reads = Pick<Empire, 'lighthouses' | 'nextLighthouse' | 'lightsLit'>;

const ownOf = (l: { id: string; kind: Parameters<typeof towerLook>[0]['kind'] }): Pick<LightMark, 'own'> => {
  const look = towerLook(l);
  return look === 'stripes' || look === 'stone' || look === 'rock' ? { own: look } : {};
};

/** (Fighting 50) What another says is a light (it is not): it stands on the map as one. */
const claimed = new Map<string, () => LightMark | null>();
export function claimMark(who: string, mark: () => LightMark | null): () => void {
  claimed.set(who, mark);
  return () => {
    if (claimed.get(who) === mark) claimed.delete(who);
  };
}

/** The lights the map shows: those lit, those she knows (`known`), the goal, and, once a wonder is lit, the Great one. Never throws. */
export function lightMarks(empire: Reads, known: (id: string) => boolean): LightMark[] {
  try {
    const goal = empire.nextLighthouse()?.id ?? null;
    const some = empire.lightsLit().lit > 0;
    const real: LightMark[] = empire
      .lighthouses()
      .filter((l) => l.kind !== 'fort' && (l.state === 'lit' || (l.step !== null && (l.id === goal || known(l.id) || (l.step === 'great' && some)))))
      .map((l) => ({ id: l.id, x: l.x, z: l.z, lit: l.state === 'lit', goal: l.id === goal, great: l.step === 'great', ...ownOf(l), name: nameOf(l.n) }));
    return [...real, ...[...claimed.values()].flatMap((f) => f() ?? [])];
  } catch {
    return [];
  }
}

/**
 * Wreckers' Rock's power: the enemy ships afloat within its reach of her ship, on water she never saw too (none while
 * it is dark). (World 26) Longwatch's signal fires show them too, that much further. On the big map a red dot each; on the helm's small chart those past its rim stand on the rim.
 */
export function watchedFoes(empire: Pick<Empire, 'foes' | 'lightPower'>, her: { x: number; z: number }, bag?: unknown): { id: string; x: number; z: number }[] {
  const n = (empire.lightPower('watch') ?? 0) + signalReach(bag);
  if (n <= 0) return [];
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
 * banded in its own colours (a plain one red and white), what stands on its lantern as it is, with its lamp burning in a glow; dark, grey and weathered with a black lantern. The Great one
 * stands in three storeys under a gold dome and wears its rays, one for each wonder it needs, those lit burning.
 */
export function lampSvg(m: Pick<LightMark, 'lit' | 'great' | 'own'>, count: { lit: number; need: number }): string {
  const { r, up } = CHART.glow, k = m.great ? CHART.great : 1;
  const ink = `stroke="${INK}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"`;
  const foot = up + CHART.foot;
  const lit = { stripes: ['#fff6e6', '#dc5a40', '#f2b632'], stone: ['#efd6a4', '#d9b679', '#e0bf86'], rock: ['#fff6e6', '#3f4a6b', '#3f4a6b'], plain: ['#fff6e6', '#dc5a40', '#c9452f'] }[m.own ?? 'plain'];
  const [wall, band, roof, lamp] = m.lit ? [...lit, '#ffd75a'] as [string, string, string, string] : ['#8f877e', '#6f655f', '#4b4448', '#2c282c'];
  let rays = '';
  if (m.great)
    for (let i = 0; i < count.need; i++) {
      const on = m.lit || i < count.lit;
      rays += `<path transform="rotate(${((i + 0.5) * 360) / count.need})" d="M-2 -9.5 L-4 -19 Q0 -21.5 4 -19 L2 -9.5 Z" fill="${on ? '#ffcf4a' : '#fbf7ee'}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"${on ? '' : ' opacity="0.6"'}/>`;
    }
  const glow = m.lit ? `<circle r="${r}" fill="url(#lc-chain-glow)"/>` : '';
  // (Lighthouses 11) The Great Lighthouse's own shape: three storeys drawing in, its gold dome over the lamp.
  const [stone, shade, gold] = m.lit ? ['#fbeccb', '#dcbf8d', '#f2b632'] : ['#938b80', '#70685f', '#5a5250'];
  const pharos = (): string =>
    `<path d="M-13.5 ${foot} L-11.5 18.5 H11.5 L13.5 ${foot} Z M-7.6 16 L-6.6 6.5 H6.6 L7.6 16 Z" fill="${stone}" ${ink}/>` +
    `<path d="M4.4 18.5 H11.5 L13.5 ${foot} H5.6 Z M2.6 6.5 H6.6 L7.6 16 H3 Z" fill="${shade}"/>` +
    `<path d="M-13 15.6 H13 V18.8 H-13 Z M-8 3.8 H8 V6.8 H-8 Z" fill="${stone}" ${ink}/>` +
    `<path d="M-2.2 ${foot} V26 Q0 22.6 2.2 26 V${foot} Z" fill="${INK}"/><path d="M-8.4 25.6 V22.6 M8.4 25.6 V22.6 M0 13 V10" fill="none" ${ink}/>` +
    `<path d="M-3.9 -4 H3.9 V3.8 H-3.9 Z" fill="${lamp}" ${ink}/><path d="M-5.6 -4 Q-5 -11.4 0 -13 Q5 -11.4 5.6 -4 Z" fill="${gold}" ${ink}/>` +
    (m.lit ? '' : `<path d="M-9 19.6 L-7 23 L-9.4 27" fill="none" stroke="${INK}" stroke-width="1"/><path d="M11 ${foot} q-2 -5 1 -9 q3 4 1.4 9 z" fill="#5d7f4c"/>`);
  // The chain's three by what stands on their lanterns: a crown of rays, four horns, a wreck's mast.
  const head =
    m.own === 'stripes'
      ? `<path d="M-5.4 -4 L-8.4 -13 L-3.4 -8 L0 -16 L3.4 -8 L8.4 -13 L5.4 -4 Z" fill="${roof}" ${ink}/>`
      : m.own === 'stone'
        ? `<path d="M-5.6 2.4 Q-9.6 -8 -3 -15 Q-5.4 -6 -3.4 2.4 Z M5.6 2.4 Q9.6 -8 3 -15 Q5.4 -6 3.4 2.4 Z" fill="${roof}" ${ink}/>`
        : `<path d="M-5.2 -4 Q0 -11 5.2 -4 Z" fill="${roof}" ${ink}/>${m.own === 'rock' ? `<path d="M0 -8 V-17 M-5 -13.4 H5" fill="none" ${ink}/><path d="M-6 21 L-14 17.4 Q-12 25 -5.6 27 Z" fill="${m.lit ? '#a5693c' : '#6b5d52'}" ${ink}/>` : ''}`;
  const tower = m.great ? pharos() :
    `<path d="M-3.9 4.5 L-6.2 ${foot} H6.2 L3.9 4.5 Z" fill="${wall}" ${ink}/>` +
    `<path d="M-4.6 12 H4.6 L5.2 18.4 H-5.2 Z" fill="${band}"/><path d="M-5.6 24.4 H5.6 L6.1 29.4 H-6.1 Z" fill="${band}"/>` +
    `<path d="M-3.9 4.5 L-6.2 ${foot} H6.2 L3.9 4.5 Z" fill="none" ${ink}/>` +
    `<path d="M-6 2.4 H6 V5 H-6 Z" fill="${roof}" ${ink}/><path d="M-3.6 -4 H3.6 V2.4 H-3.6 Z" fill="${lamp}" ${ink}/>${head}` +
    (m.lit ? '' : `<path d="M1.4 7 L-0.6 11 L1 14.4" fill="none" stroke="${INK}" stroke-width="1"/><path d="M-6 ${foot - 1} q-1.6 -5 1 -9 q2.6 4 0.6 9 z" fill="#5d7f4c"/>`);
  return `<svg class="lc-chain-lamp" viewBox="${-r} ${-r} ${r * 2} ${r + foot + 2}" width="${r * 2 * k}" height="${(r + foot + 2) * k}" aria-hidden="true"><defs><radialGradient id="lc-chain-glow"><stop offset="0" stop-color="#ffc94a" stop-opacity="0.95"/><stop offset="0.4" stop-color="#ffd678" stop-opacity="0.55"/><stop offset="1" stop-color="#ffd678" stop-opacity="0"/></radialGradient></defs>${glow}${rays}${tower}</svg>`;
}
