// What the walled city does to her while its outposts stand (Fighting 52, 55; docs/studio/areas/wonders/orders/03, 04). Pure. Owner:
// Fighting. Part of the battle's rules (./last-battle.rules.ts keeps the save and says what is broken); every place is the city's
// (./city.ts). Seen: ./last-field.show.ts.
//
//   mirrors   the tower's lamp is thrown on one mirror after another, and that one sweeps the city with it: the lens lights first
//             (`warns`), then the strip goes from one side to the other. It burns a ship it crosses, once a pass. It comes from
//             above: behind a wall, a hill or a row of houses the water is dark, as long as they stand. A mirror broken, its turn
//             of the time stays dark
//   mortars   three rounds on a ship that lies still, wherever in the city: closing rings, then the shells. Never while the light
//             is just about to cross her. Within the inner wall its own towers throw them, and sooner
//   flak      each fort owns the sky about it (`sky`: ../../sky takes them for its gunners)
//   lamp      in the last stand the tower throws the light itself, over the inner wall, right across the city
//   prison    its three ships lie chained at its stages; broken, they are hers: they keep near her and fire on whatever fires
//
// (The foundry's ships are the tide's: ./last-battle.rules.ts.) Nothing of it is saved but what is broken.

import { CELL_H } from '@/core/grid';
import { rand } from '@/core/rand';
import { enemy, foesOf, goneOf, strikeFoe } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import type { Gunner } from '../../sky/guns';
import { MID, spotOf, TOWER } from '../../wonders/great-lighthouse.plan';
import { C, POSTS } from '../../wonders/walled-city/whole';
import { boxOfShip, hullLeft, hurtShip } from '../duel/duel.rules';
import { helmsman, type Steered } from '../foes/helmsman';
import { WAR_PREFIX } from '../foes/squadrons/squadrons.rules';
import { roundOn } from '../harpooners/blows';
import { claimDangers, type Danger } from '../mate/danger';
import { ease, shipsNow, type Ship } from '../wonder-fights/fights';
import { INNER_TOWERS, LENS, onChart, PRISONERS, sideAt, topAt } from './city';
import type { Lanes } from './lanes';

export const FIELD = {
  owner: 'last-field',
  beam: {
    /** Seconds the lens burns brighter before the light comes down; of the sweep; till the next mirror has it. */
    warns: 2.8,
    sweep: 12,
    rest: 2.6,
    /** Half the strip's width, how far it reaches and how near the mirror it begins (columns); how far either side of the way the mirror faces it goes (degrees). */
    wide: 1.6,
    far: 78,
    near: 5,
    swing: 128,
    /** The most stretches of water it lies on at once. */
    strips: 6,
    /** Share of a ship's hull it burns away: hers at the helm; one of her fleet's (never its last). */
    share: 0.2,
    fleet: 0.05,
  },
  shells: {
    /** Seconds between two salvos; a ship has lain still so long, within so many columns. */
    every: 8,
    still: 4,
    /** The same within the inner wall. */
    near: 2,
    within: 2.6,
    /** Columns from the battery it reaches; seconds its rings close; between two shells; a ring's size; how far the others fall from the first. */
    reach: 84,
    sign: 2.8,
    ripple: 0.3,
    r: 2.1,
    apart: 3.1,
    share: 0.09,
    fleet: 0.04,
    /** Seconds a shell is in the air. */
    flies: 1.7,
  },
  freed: { pace: 4.2, turn: 70, near: 38, stands: 10, reach: 14.5, load: 2.6, flies: 0.9, keep: 9 },
} as const;
const DEG = Math.PI / 180;
const turnTo = (from: number, to: number): number => ((((to - from) % 360) + 540) % 360) - 180;

/** What throws the light: a mirror, or (the last stand) the tower's own lamp. */
export interface Lens {
  id: string;
  x: number;
  z: number;
  /** World units over the sea's floor. */
  y: number;
  /** The way it faces (degrees on the chart), how near its light begins and how far it goes (columns). */
  facing: number;
  near: number;
  far: number;
}
export const MIRRORS: readonly Lens[] = POSTS.filter((p) => p.kind === 'mirror').map((p) => ({ id: p.id, ...onChart(p), y: (p.land + LENS) * CELL_H, facing: Math.atan2(C - p.z, C - p.x) / DEG, near: FIELD.beam.near, far: FIELD.beam.far }));
export const LAMP: Lens = { id: 'lamp', x: MID.x, z: MID.z, y: TOWER.lamp, facing: 0, near: 30, far: 104 };
const BATTERIES = POSTS.filter((p) => p.kind === 'mortar').map((p) => ({ id: p.id, ...onChart(p) })), FLAKS = POSTS.filter((p) => p.kind === 'flak'), PRISON = POSTS.find((p) => p.kind === 'prison')!;
const KEEPS = INNER_TOWERS.map((t) => ({ id: t.id, ...onChart(t) }));

/** Where the light along `a` (degrees) lies on the water: from and to, columns from its lens. `top`: the level of what stands at a column. */
export function litAlong(o: Lens, a: number, top: (x: number, z: number) => number): [number, number][] {
  const dx = Math.cos(a * DEG), dz = Math.sin(a * DEG), out: [number, number][] = [], high = o.y / CELL_H;
  let dark = o.near, on = false;
  for (let d = Math.floor(o.near); d < o.far; d++) {
    const h = top(Math.floor(o.x + dx * (d + 0.5)), Math.floor(o.z + dz * (d + 0.5)));
    // (What stands there keeps the light off the water behind it, the farther out the longer.)
    if (h > 0) dark = Math.max(dark, h >= high - 0.5 ? Infinity : ((d + 1) * high) / (high - h));
    const lit = h === 0 && d >= dark;
    if (lit && on) out[out.length - 1]![1] = d + 1;
    else if (lit && out.length === FIELD.beam.strips) break;
    else if (lit) out.push([d, d + 1]);
    on = lit;
    if (dark === Infinity) break;
  }
  return out;
}

export interface Beam {
  lens: Lens;
  phase: 'warns' | 'sweeps' | 'rests';
  t: number;
  /** Which way round it goes. */
  way: 1 | -1;
  /** Where it points now (degrees on the chart), and where it lies on the water. */
  a: number;
  lit: readonly (readonly [number, number])[];
  burnt: Set<string>;
}
export interface Shell {
  x: number;
  z: number;
  r: number;
  from: { x: number; z: number };
  by: string;
  /** Seconds since it was laid; at which it falls. */
  t: number;
  at: number;
  fired: boolean;
}
export interface Freed extends Steered<'sloop'> {
  i: number;
  way: number;
  ready: number;
}
export interface FieldTold {
  what: 'light' | 'burnt' | 'shell' | 'struck' | 'splash' | 'freed' | 'shot';
  at: number;
  x: number;
  z: number;
  /** A shot's, a shell's: where it came from. */
  from?: { x: number; z: number };
  her?: boolean;
  /** The outpost that did it. */
  by?: string;
  /** A shot of one of the freed: which. */
  i?: number;
}
export interface Field {
  readonly beam: Readonly<Beam> | null;
  readonly shells: readonly Shell[];
  /** The prison's three: in chains, or hers. */
  readonly freed: readonly Freed[];
  readonly told: readonly FieldTold[];
  sky(): readonly Gunner[];
}
export interface FieldOn {
  /** A ship of hers is in the city; the tower throws the light itself. */
  in: boolean;
  lamp: boolean;
}

const SLOOP = { long: 3.4, beam: 1 } as const;
/** How far the strip has swung from the middle of its sweep, `t` seconds into it (degrees). */
const swung = (t: number): number => FIELD.beam.swing * (2 * (0.25 * ease(t / FIELD.beam.sweep) + 0.75 * Math.max(0, Math.min(1, t / FIELD.beam.sweep))) - 1);

export function fieldIn(o: { ctx: Ctx; seed: number; lanes: Lanes; broken(id: string): boolean }): Field & { tick(dt: number, on: FieldOn | null): void } {
  const { ctx, seed, broken, lanes } = o, s = ctx.s;
  let told: FieldTold[] = [];
  const tell = (what: FieldTold['what'], at: { x: number; z: number }, more: Partial<FieldTold> = {}): void => void told.push({ what, at: s.played, x: at.x, z: at.z, ...more });
  const top = (x: number, z: number): number => topAt(ctx.world ?? null, x, z);
  /** Hers at the helm may be sunk by it; one of her fleet is left its last. */
  const hurt = (q: Ship, share: number, fleet: number): void => {
    const h = hullLeft(ctx, q.craft);
    if (!h || goneOf(ctx, q.craft)) return;
    const n = Math.max(1, Math.round(h.of * (q.helm ? share : fleet)));
    const most = q.helm ? n : h.of - h.hits - 1;
    if (most > 0) hurtShip(ctx, q.craft, Math.min(n, most));
  };

  // ── the light ──
  let beam: Beam | null = null, turn = -1, passes = 0;
  /** How far round the sweep a ship at `p` lies from its middle, if the light falls on her there. */
  const seenBy = (m: Lens, p: { x: number; z: number; heading?: number }): { rel: number; half: number } | null => {
    const d = Math.hypot(p.x - m.x, p.z - m.z), rel = turnTo(m.facing, Math.atan2(p.z - m.z, p.x - m.x) / DEG);
    if (d < m.near || d > m.far || Math.abs(rel) > FIELD.beam.swing) return null;
    const [fx, fz] = p.heading === undefined ? [0, 0] : directionOf(p.heading);
    let on = 0;
    for (const k of [-1.3, 0, 1.3]) {
      const x = p.x + fx * k - m.x, z = p.z + fz * k - m.z, dd = Math.hypot(x, z);
      if (litAlong(m, Math.atan2(z, x) / DEG, top).some(([a, b]) => dd >= a && dd <= b)) on++;
    }
    return on >= 2 ? { rel, half: Math.atan((FIELD.beam.wide + 0.6) / d) / DEG } : null;
  };
  /** Seconds till the light crosses a ship lying at `p`; Infinity: it does not, this pass. */
  const crosses = (p: { x: number; z: number; heading?: number }): number => {
    if (!beam || beam.phase === 'rests') return Infinity;
    const q = seenBy(beam.lens, p);
    if (!q) return Infinity;
    const from = beam.phase === 'warns' ? 0 : beam.t, lead = beam.phase === 'warns' ? FIELD.beam.warns - beam.t : 0;
    if (swung(from) > q.rel * beam.way + q.half) return Infinity;
    for (let t = from; t <= FIELD.beam.sweep; t += 0.2) if (swung(t) >= q.rel * beam.way - q.half) return lead + t - from;
    return Infinity;
  };
  const light = (dt: number, ships: readonly Ship[], lamp: boolean): void => {
    const B = FIELD.beam;
    if (beam && broken(beam.lens.id) && beam.phase !== 'rests') [beam.phase, beam.t] = ['rests', 0];
    // (The tower takes it from the mirrors at once.)
    if (beam && lamp && beam.lens.id !== LAMP.id) beam = null;
    if (!beam || (beam.phase === 'rests' && (beam.t += dt) >= B.rest)) {
      const her = ships[0];
      // (The first is the one nearest her.)
      if (turn < 0) turn = her ? MIRRORS.indexOf(MIRRORS.reduce((a, m) => (Math.hypot(m.x - her.x, m.z - her.z) < Math.hypot(a.x - her.x, a.z - her.z) ? m : a))) : 0;
      else turn = (turn + 1) % MIRRORS.length;
      // (The lamp looks for her itself.)
      const m = lamp ? { ...LAMP, facing: her ? spotOf(her.x, her.z).bearing : 0 } : MIRRORS[turn]!;
      // (A broken one's turn passes in the dark.)
      const way = passes++ % 2 ? 1 : -1, dark = broken(m.id), a = m.facing + swung(0) * way;
      beam = { lens: m, phase: dark ? 'rests' : 'warns', t: dark ? -(B.warns + B.sweep) * 0.6 : 0, way, a, lit: dark ? [] : litAlong(m, a, top), burnt: new Set() };
      if (beam.phase === 'warns') tell('light', m, { by: m.id });
      return;
    }
    if (beam.phase === 'rests') return;
    beam.t += dt;
    if (beam.phase === 'warns') {
      if (beam.t >= B.warns) [beam.phase, beam.t] = ['sweeps', 0];
      return;
    }
    const at = swung(beam.t);
    beam.a = beam.lens.facing + at * beam.way;
    beam.lit = litAlong(beam.lens, beam.a, top);
    for (const q of ships) {
      if (beam.burnt.has(q.key)) continue;
      // (Most frames it is nowhere near her.)
      const rel = turnTo(beam.lens.facing, Math.atan2(q.z - beam.lens.z, q.x - beam.lens.x) / DEG);
      if (Math.abs(at - rel * beam.way) > 25) continue;
      const lit = seenBy(beam.lens, q);
      if (!lit || Math.abs(at - lit.rel * beam.way) > lit.half + 1) continue;
      beam.burnt.add(q.key);
      hurt(q, B.share, B.fleet);
      tell('burnt', q, { her: q.helm, by: beam.lens.id });
    }
    if (beam.t >= B.sweep) [beam.phase, beam.t] = ['rests', 0];
  };

  // ── the mortars ──
  let shells: Shell[] = [], next = 0, salvo = 0;
  const lain = new Map<string, { x: number; z: number; since: number }>();
  const mortars = (dt: number, ships: readonly Ship[]): void => {
    const M = FIELD.shells;
    for (const q of ships) {
      const was = lain.get(q.key);
      if (!was || Math.hypot(q.x - was.x, q.z - was.z) > M.within) lain.set(q.key, { x: q.x, z: q.z, since: s.played });
    }
    if (!shells.length && s.played >= next) {
      for (const q of ships) {
        const side = sideAt(q.x, q.z), since = s.played - lain.get(q.key)!.since;
        if (goneOf(ctx, q.craft) || side < 1 || since < (side > 1 ? M.near : M.still) || crosses(q) < M.sign + 1) continue;
        const away = (p: { x: number; z: number }): number => Math.hypot(p.x - q.x, p.z - q.z);
        const by = (side > 1 ? KEEPS.filter((b) => !broken(`${b.id}-0`)) : BATTERIES.filter((b) => !broken(b.id) && away(b) < M.reach && away(b) > 9)).sort((a, b) => away(a) - away(b))[0];
        if (!by) continue;
        const a = rand(seed, 'shell', ++salvo) * 360;
        shells = [0, 1, 2].map((i) => ({ x: q.x + (i ? Math.cos((a + i * 150) * DEG) * M.apart : 0), z: q.z + (i ? Math.sin((a + i * 150) * DEG) * M.apart : 0), r: M.r, from: by, by: by.id, t: 0, at: M.sign + i * M.ripple, fired: false }));
        next = s.played + M.every;
        break;
      }
    }
    if (!shells.length) return;
    shells = shells.filter((h) => {
      h.t += dt;
      if (!h.fired && h.t >= h.at - M.flies) {
        h.fired = true;
        tell('shell', h, { from: h.from });
      }
      if (h.t < h.at) return true;
      const q = ships.find((v) => !goneOf(ctx, v.craft) && roundOn(boxOfShip(v), h.x, h.z, h.r * 0.85));
      if (q) hurt(q, M.share, M.fleet);
      tell(q ? 'struck' : 'splash', h, { her: q?.helm === true, by: h.by });
      return false;
    });
  };

  // ── the prison's ──
  const freed: Freed[] = PRISONERS.map((p, i) => ({ kind: 'sloop', i, ...p, way: 0, ready: 0 }));
  let loose = false;
  const helm = helmsman<'sloop'>(ctx, { sloop: SLOOP }, 0.6);
  let shots: { foe: string; at: number }[] = [];
  const allies = (dt: number, her: Ship | undefined): void => {
    if (!broken(PRISON.id) || !helm.known()) return;
    if (!loose) {
      loose = true;
      tell('freed', onChart(PRISON));
    }
    for (const q of shots) if (s.played >= q.at) strikeFoe(ctx, q.foe);
    shots = shots.filter((q) => s.played < q.at);
    const F = FIELD.freed, foes = her ? foesOf(ctx).filter((f) => f.afloat && enemy(f) && !f.passes && (f.armed || f.id.startsWith(WAR_PREFIX)) && f.taken < f.hits && !f.waits && Math.hypot(f.x - her.x, f.z - her.z) < F.near) : [];
    for (const q of freed) {
      if (!her) {
        q.way = 0;
        continue;
      }
      let foe: (typeof foes)[number] | null = null, d = Infinity;
      for (const f of foes) {
        const dd = Math.hypot(f.x - q.x, f.z - q.z);
        if (dd < d) [foe, d] = [f, dd];
      }
      // (Down the canals to her; then round what fires at her, or beside her.)
      const lane = foe && d < F.reach ? null : lanes.toHer(q, 'small'), to = foe ?? her;
      if (lane === 'shut') helm.steer(`freed-${q.i}`, q, q.heading, 0.2, F.turn, dt);
      else if (lane) helm.steer(`freed-${q.i}`, q, headingOf(lane.x - q.x, lane.z - q.z), F.pace, F.turn, dt);
      else {
        const a = Math.atan2(q.z - to.z, q.x - to.x) + (foe ? 0.5 : 0), r = foe ? F.stands : F.keep + q.i * 3, p = { x: to.x + Math.cos(a) * r, z: to.z + Math.sin(a) * r };
        if (lanes.roomAt(p.x, p.z) > 1 && Math.hypot(p.x - q.x, p.z - q.z) > 1.5) helm.sailTo(`freed-${q.i}`, q, p, F.pace, F.turn, dt);
        else helm.steer(`freed-${q.i}`, q, q.heading, 0.3, F.turn, dt);
      }
      q.way = helm.ways.get(`freed-${q.i}`) ?? 0;
      if (!foe || d > F.reach || s.played < q.ready) continue;
      q.ready = s.played + F.load * (0.85 + 0.3 * rand(seed, q.i, Math.floor(s.played)));
      shots.push({ foe: foe.id, at: s.played + F.flies });
      tell('shot', foe, { from: { x: q.x, z: q.z }, i: q.i });
    }
  };

  /** Dark water near her, while the light is on its way. */
  let shade: { pass: number; at: number; to: { x: number; z: number } | undefined } = { pass: -1, at: -9, to: undefined };
  const shadeFor = (b: Beam, her: Ship): { x: number; z: number } | undefined => {
    if (shade.pass === passes && s.played - shade.at < 1) return shade.to;
    let to: { x: number; z: number } | undefined;
    for (let r = 4; r <= 16 && !to; r += 4) for (let k = 0; k < 10 && !to; k++) {
      const p = { x: her.x + Math.cos(k * 0.628) * r, z: her.z + Math.sin(k * 0.628) * r };
      if (lanes.roomAt(p.x, p.z) >= 2 && lanes.clear(her, p, 1.2) && !seenBy(b.lens, p)) to = p;
    }
    shade = { pass: passes, at: s.played, to };
    return to;
  };
  claimDangers(ctx, FIELD.owner, () => {
    const out: Danger[] = [], her = shipsNow(ctx)[0], b = beam;
    const till = b && b.phase !== 'rests' && her ? crosses(her) : Infinity;
    if (b && her && till < 7) {
      const lead = b.phase === 'warns' ? FIELD.beam.warns - b.t : 0, from = b.phase === 'warns' ? 0 : b.t, to = shadeFor(b, her);
      out.push({
        id: `${FIELD.owner}-light-${passes}`, ends: till + 0.6, ...(to ? { to } : {}),
        hits(t, q) {
          if (t < lead || from + t - lead > FIELD.beam.sweep) return false;
          const lit = seenBy(b.lens, q);
          return !!lit && Math.abs(swung(from + t - lead) - lit.rel * b.way) <= lit.half + 1;
        },
      });
    }
    if (shells.length) out.push({ id: `${FIELD.owner}-shells-${salvo}`, ends: Math.max(...shells.map((h) => h.at - h.t)), hits: (t, q) => shells.some((h) => Math.abs(t - (h.at - h.t)) < 0.06 && Math.hypot(q.x - h.x, q.z - h.z) < h.r + 1.4) });
    return out;
  });

  return {
    get beam() {
      return beam;
    },
    get shells() {
      return shells;
    },
    freed,
    get told() {
      return told;
    },
    sky: () => FLAKS.filter((f) => !broken(f.id)).map((f): Gunner => ({ id: `${FIELD.owner}-sky-${f.id}`, ...onChart(f), y: (f.gunLevel + 3) * CELL_H + 1, crew: 'flak' })),
    tick(dt, on) {
      if (told.length && told[0]!.at < s.played - 8) told = told.filter((t) => t.at >= s.played - 8);
      const ships = on ? shipsNow(ctx) : [], her = ships[0];
      allies(dt, her);
      if (!on || !her || !(on.in || on.lamp)) {
        // (She is out of it: the light goes home, and begins again over her.)
        beam = null;
        turn = -1;
        shells = [];
        return;
      }
      if (on.lamp || MIRRORS.some((m) => !broken(m.id))) light(dt, ships, on.lamp);
      else beam = null;
      mortars(dt, ships);
    },
  };
}
