// The drowned field (Fighting 52, act 2; docs/studio/areas/wonders/orders/03-the-last-battle.md): what its ten outposts do
// to her while they stand. Pure. Owner: Fighting. Part of the battle's rules (./last-battle.rules.ts keeps the save and says
// what is broken); every place is the plan's. Seen: ./last-field.show.ts.
//
//   mirrors   the tower's lamp is thrown on one mirror after another, and that one sweeps its third of the field with it: the
//             lens lights first (`warns`), then the strip goes from one side to the other. It burns a ship it crosses, once a
//             pass. Behind any tall ruin there is no light. A mirror broken, its third and its turn of the time stay dark
//   mortars   three rounds on a ship that lies still, wherever in the field: closing rings, then the shells. Never while the
//             light is just about to cross her
//   flak      each outpost's guns own the sky over their third (`sky`: ../../sky takes them for its gunners)
//   lamp      in the last stand (./last-battle.rules.ts, act 4) the tower throws it itself, over the inner ring, right across the field
//   foundry   another warship out of its slip each minute or so, a few at a time (../foes/squadrons `join`)
//   each      broken, what still stands takes fewer blows (`eased`)
//   prison    broken, its three ships are hers: they keep near her in the field and fire on whatever fires, to the end
//
// Nothing of it is saved but what is broken.

import { rand } from '@/core/rand';
import { enemy, foesOf, goneOf, strikeFoe, type FoeClaim } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import { WARSHIPS, type WarshipKind } from '@/parts/actors/ships/warships/plan';
import { CELL_H } from '@/core/grid';
import type { Gunner } from '../../sky/guns';
import { FIELD as WATER, INNER, INNER_BASTIONS, MID, OUTER, OUTPOSTS, placeOf, RUINS, spotOf, turnTo, type Outpost } from '../../wonders/great-lighthouse.plan';
import { boxOfShip, hullLeft, hurtShip } from '../duel/duel.rules';
import { helmsman, type Steered } from '../foes/helmsman';
import { BIG } from '../foes/squadrons/plan';
import { warshipsOf, WAR_PREFIX } from '../foes/squadrons/squadrons.rules';
import { roundOn } from '../harpooners/blows';
import { claimDangers, type Danger } from '../mate/danger';
import { ease, shipsNow, type Mark, type Ship } from '../wonder-fights/fights';

export const FIELD = {
  /** Balls a mirror, and the foundry, take; each outpost broken before takes so great a share of it off. */
  mirror: 140,
  foundry: 225,
  eased: 0.05,
  owner: 'last-field',
  beam: {
    /** Seconds the lens burns brighter before the light comes down; of the sweep; till the next mirror has it. */
    warns: 2.8,
    sweep: 11,
    rest: 2.2,
    /** Half the strip's width, how far it reaches and how near the mirror it begins (columns); how far either side of the way the mirror faces it goes (degrees). */
    wide: 1.6,
    far: 78,
    near: 7,
    swing: 128,
    /** Share of a ship's hull it burns away: hers at the helm; one of her fleet's (never its last). */
    share: 0.2,
    fleet: 0.05,
  },
  shells: {
    /** Seconds between two salvos; a ship has lain still so long, within so many columns. */
    every: 8,
    still: 4,
    /** The same in the lagoon behind the inner ring. */
    near: 1.5,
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
  launch: { first: 9, every: 65, most: 2, ships: ['gunboat', 'gunboat', 'gunboat', 'cruiser'] as readonly WarshipKind[] },
  freed: { pace: 4.2, turn: 70, near: 38, stands: 10, reach: 14.5, load: 2.6, flies: 0.9, keep: 9 },
  /** The lane the foundry's ships sail, columns from the middle. */
  lane: 83.5,
} as const;

export const MIRRORS: readonly Outpost[] = OUTPOSTS.filter((o) => o.kind === 'mirror');
const BATTERIES = OUTPOSTS.filter((o) => o.kind === 'mortar'), FLAKS = OUTPOSTS.filter((o) => o.kind === 'flak');
const FOUNDRY = OUTPOSTS.find((o) => o.kind === 'foundry'), PRISON = OUTPOSTS.find((o) => o.kind === 'prison');
const DEG = Math.PI / 180;

/** Where the light from `o` along `a` (degrees) stops: a tall ruin, either ring, or its reach. */
const CIRCLES = RUINS.map((r) => ({ ...placeOf(r), r: r.rad }));
export function lightTo(o: { x: number; z: number }, a: number, most: number = FIELD.beam.far): number {
  const dx = Math.cos(a * DEG), dz = Math.sin(a * DEG);
  let far = most;
  const meets = (x: number, z: number, r: number, inside: boolean): void => {
    const mx = x - o.x, mz = z - o.z, along = mx * dx + mz * dz, off = mx * mx + mz * mz - along * along, q = r * r - off;
    if (q <= 0) return;
    const s = along + (inside ? 1 : -1) * Math.sqrt(q);
    if (s > 0 && s < far) far = s;
  };
  for (const c of CIRCLES) meets(c.x, c.z, c.r, false);
  meets(MID.x, MID.z, INNER.out, false);
  meets(MID.x, MID.z, OUTER.in, true);
  return far;
}

export interface Beam {
  /** What throws it: a mirror, or (the last stand) the tower's own lamp, over the inner ring. */
  mirror: Outpost;
  x: number;
  z: number;
  /** How near it begins on the water (columns). */
  near: number;
  phase: 'warns' | 'sweeps' | 'rests';
  t: number;
  /** Which way round it goes. */
  way: 1 | -1;
  /** Where it points now (degrees on the chart), and how far the light runs. */
  a: number;
  far: number;
  burnt: Set<string>;
}
export interface Shell {
  x: number;
  z: number;
  r: number;
  from: { x: number; z: number };
  /** Seconds since it was laid; at which it falls. */
  t: number;
  at: number;
  fired: boolean;
}
export interface Freed extends Steered<'sloop'> {
  i: number;
  way: number;
  ready: number;
  /** Clear of the prison's own water. */
  free: boolean;
}
export interface FieldTold {
  what: 'light' | 'burnt' | 'shell' | 'struck' | 'splash' | 'launch' | 'freed' | 'shot';
  at: number;
  x: number;
  z: number;
  /** A shot's, a shell's: where it came from. */
  from?: { x: number; z: number };
  her?: boolean;
  /** A shot of one of the freed: which. */
  i?: number;
}
export interface Field {
  readonly beam: Readonly<Beam> | null;
  readonly shells: readonly Shell[];
  readonly freed: readonly Freed[];
  readonly told: readonly FieldTold[];
  sky(): readonly Gunner[];
  /** The mirrors, and the foundry, as something to be broken. */
  claims(): FoeClaim[];
  /** What to aim at of an outpost with no guns. */
  markOf(o: Outpost): Mark;
}
export const fieldFoe = (o: Outpost): string => `${FIELD.owner}-${o.id}`;
export const outpostOf = (foe: string): Outpost | undefined => OUTPOSTS.find((o) => foe === fieldFoe(o));
/** Blows it takes with `n` of the ten broken before (none: its guns are what is counted). */
export const hitsOfPost = (o: Outpost, n = 0): number => Math.round((o.kind === 'mirror' ? FIELD.mirror : o.kind === 'foundry' ? FIELD.foundry : 0) * (1 - FIELD.eased * n));

/** The last stand's: the tower itself, dark at its own foot. */
export const LAMP: Outpost = { id: 'lamp', kind: 'mirror', bearing: 0, r: 0, facing: 0, island: 0, land: 0, top: 0, guns: [], gunLevel: 0, berths: [] };
const SLOOP = { long: 3.4, beam: 1 } as const;
/** How far the strip has swung from the middle of its sweep, `t` seconds into it (degrees). */
const swung = (t: number): number => FIELD.beam.swing * (2 * (0.25 * ease(t / FIELD.beam.sweep) + 0.75 * Math.max(0, Math.min(1, t / FIELD.beam.sweep))) - 1);

export function fieldIn(o: { ctx: Ctx; seed: number; broken(id: string): boolean; taken(id: string): number }): Field & { tick(dt: number, on: boolean, lamp?: boolean): void } {
  const { ctx, seed, broken } = o, s = ctx.s;
  let told: FieldTold[] = [];
  const tell = (what: FieldTold['what'], at: { x: number; z: number }, more: Partial<FieldTold> = {}): void => void told.push({ what, at: s.played, x: at.x, z: at.z, ...more });
  const inside = (p: { x: number; z: number }): boolean => {
    const r = spotOf(p.x, p.z).r;
    return r > WATER.in - 2 && r < WATER.out + 1;
  };
  const inLagoon = (p: { x: number; z: number }): boolean => spotOf(p.x, p.z).r < INNER.in;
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
  /** The mirror whose third she is in, and the light on a ship lying at `p` (how far round the sweep she lies from its middle), if any falls there. */
  const seenBy = (m: Pick<Beam, 'x' | 'z' | 'near' | 'mirror'>, p: { x: number; z: number; heading?: number }): { rel: number; half: number } | null => {
    const d = Math.hypot(p.x - m.x, p.z - m.z), a = Math.atan2(p.z - m.z, p.x - m.x) / DEG, rel = turnTo(m.mirror.facing, a);
    if (d < m.near || Math.abs(rel) > FIELD.beam.swing) return null;
    const [fx, fz] = p.heading === undefined ? [0, 0] : directionOf(p.heading);
    let lit = 0;
    for (const k of [-1.3, 0, 1.3]) {
      const x = p.x + fx * k - m.x, z = p.z + fz * k - m.z;
      if (Math.hypot(x, z) < farOf(m, Math.atan2(z, x) / DEG)) lit++;
    }
    return lit >= 2 ? { rel, half: Math.atan((FIELD.beam.wide + 0.6) / d) / DEG } : null;
  };
  /** Seconds till the light crosses a ship lying at `p`; Infinity: it does not, this pass. */
  const crosses = (p: { x: number; z: number; heading?: number }): number => {
    if (!beam || beam.phase === 'rests') return Infinity;
    const q = seenBy(beam, p);
    if (!q) return Infinity;
    const from = beam.phase === 'warns' ? 0 : beam.t, lead = beam.phase === 'warns' ? FIELD.beam.warns - beam.t : 0;
    for (let t = from; t <= FIELD.beam.sweep; t += 0.2) if (swung(t) >= q.rel * beam.way - q.half) return swung(from) > q.rel * beam.way + q.half ? Infinity : lead + t - from;
    return Infinity;
  };
  const farOf = (m: Pick<Beam, 'x' | 'z' | 'mirror'>, a: number): number => lightTo(m, a, m.mirror.id === LAMP.id ? OUTER.in : FIELD.beam.far);
  const light = (dt: number, ships: readonly Ship[], lamp: boolean): void => {
    const B = FIELD.beam;
    if (beam && broken(beam.mirror.id) && beam.phase !== 'rests') [beam.phase, beam.t] = ['rests', 0];
    if (!beam || (beam.phase === 'rests' && (beam.t += dt) >= B.rest)) {
      const her = ships[0];
      // (The first is the one over her.)
      if (turn < 0) turn = her ? MIRRORS.indexOf(MIRRORS.reduce((a, m) => (Math.abs(turnTo(m.bearing, spotOf(her.x, her.z).bearing)) < Math.abs(turnTo(a.bearing, spotOf(her.x, her.z).bearing)) ? m : a))) : 0;
      else turn = (turn + 1) % MIRRORS.length;
      // (The lamp looks for her itself.)
      const m = lamp ? { ...LAMP, facing: her ? spotOf(her.x, her.z).bearing : 0 } : MIRRORS[turn]!;
      // (A broken one's turn passes in the dark.)
      const way = passes++ % 2 ? 1 : -1;
      beam = { mirror: m, ...placeOf(m), near: lamp ? INNER.out + 1 : B.near, phase: broken(m.id) ? 'rests' : 'warns', t: broken(m.id) ? -(B.warns + B.sweep) * 0.6 : 0, way, a: m.facing + swung(0) * way, far: 0, burnt: new Set() };
      beam.far = farOf(beam, beam.a);
      if (beam.phase === 'warns') tell('light', beam);
      return;
    }
    if (beam.phase === 'rests') return;
    beam.t += dt;
    if (beam.phase === 'warns') {
      if (beam.t >= B.warns) [beam.phase, beam.t] = ['sweeps', 0];
      return;
    }
    const at = swung(beam.t);
    beam.a = beam.mirror.facing + at * beam.way;
    beam.far = farOf(beam, beam.a);
    for (const q of ships) {
      if (beam.burnt.has(q.key) || !inside(q)) continue;
      const lit = seenBy(beam, q);
      if (!lit || Math.abs(at - lit.rel * beam.way) > lit.half + 1) continue;
      beam.burnt.add(q.key);
      hurt(q, B.share, B.fleet);
      tell('burnt', q, { her: q.helm });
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
      const up = BATTERIES.filter((b) => !broken(b.id));
      for (const q of ships) {
        const was = lain.get(q.key)!;
        const lagoon = inLagoon(q);
        if (goneOf(ctx, q.craft) || (lagoon ? s.played - was.since < M.near : !inside(q) || s.played - was.since < M.still || crosses(q) < M.sign + 1)) continue;
        // (In the lagoon the ring's own guns, that look outward, throw down at her.)
        const by = lagoon ? INNER_BASTIONS.filter((b) => !b.guns.every((_, i) => broken(`${b.id}-${i}`))).map((b) => ({ ...placeOf(b) })).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0] : up.map((b) => ({ ...placeOf(b) })).filter((p) => Math.hypot(p.x - q.x, p.z - q.z) < M.reach && Math.hypot(p.x - q.x, p.z - q.z) > 11).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0];
        if (!by) continue;
        const a = rand(seed, 'shell', ++salvo) * 360;
        shells = [0, 1, 2].map((i) => ({ x: q.x + (i ? Math.cos((a + i * 150) * DEG) * M.apart : 0), z: q.z + (i ? Math.sin((a + i * 150) * DEG) * M.apart : 0), r: M.r, from: by, t: 0, at: M.sign + i * M.ripple, fired: false }));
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
      tell(q ? 'struck' : 'splash', h, { her: q?.helm === true });
      return false;
    });
  };

  // ── the foundry ──
  let due = 0, built = 0;
  const launches = (dt: number, her: Ship | undefined): void => {
    if (!FOUNDRY || broken(FOUNDRY.id) || !her || !inside(her)) return;
    due -= dt;
    const war = warshipsOf(ctx);
    if (due > 0 || !war) return;
    const up = war.now?.ships.filter((p) => p.phase !== 'sunk') ?? [];
    // (What the walls sent out after her cannot come in: it goes, once out of sight. One great ship at a time.)
    if (war.now?.sent && war.now.sent.round.r > OUTER.in && !war.recall()) return void (due = 2);
    if (up.length >= FIELD.launch.most) return void (due = 6);
    const kinds = FIELD.launch.ships, turn = kinds[built % kinds.length]!, kind = BIG.has(turn) && up.some((p) => BIG.has(p.kind)) ? 'gunboat' : turn;
    const m = placeOf(FOUNDRY), a = FOUNDRY.facing * DEG, out = 2.5 + WARSHIPS[kind].long / 2, at = { x: m.x + Math.cos(a) * out, z: m.z + Math.sin(a) * out };
    const went = war.join({ side: 'iron', ships: [kind], ...at, heading: headingOf(Math.cos(a), Math.sin(a)), round: { x: MID.x, z: MID.z, r: FIELD.lane, water: 215 } });
    due = went ? FIELD.launch.every : 3;
    if (!went) return;
    built++;
    tell('launch', at);
  };

  // ── the freed ──
  let freed: Freed[] = [];
  const helm = helmsman<'sloop'>(ctx, { sloop: SLOOP }, 0.6);
  let shots: { foe: string; at: number }[] = [];
  const allies = (dt: number, her: Ship | undefined): void => {
    if (!PRISON || !broken(PRISON.id)) return;
    if (!freed.length) {
      if (!helm.known()) return;
      const a = PRISON.facing * DEG;
      freed = PRISON.berths.map((q, i) => ({ kind: 'sloop', i, ...placeOf(q), heading: headingOf(Math.cos(a), Math.sin(a)), way: 0, ready: 0, free: false }));
      tell('freed', placeOf(PRISON));
    }
    for (const q of shots) if (s.played >= q.at) strikeFoe(ctx, q.foe);
    shots = shots.filter((q) => s.played < q.at);
    const F = FIELD.freed, foes = her ? foesOf(ctx).filter((f) => f.afloat && enemy(f) && !f.passes && (f.armed || f.id.startsWith(WAR_PREFIX)) && f.taken < f.hits && Math.hypot(f.x - her.x, f.z - her.z) < F.near && inside(f)) : [];
    for (const q of freed) {
      if (!q.free) {
        // (Out by its mouth, one after another.)
        const m = placeOf(PRISON);
        q.free = Math.hypot(q.x - m.x, q.z - m.z) > PRISON.island + 4;
        helm.steer(`freed-${q.i}`, q, headingOf(Math.cos(PRISON.facing * DEG), Math.sin(PRISON.facing * DEG)), F.pace * (1 - q.i * 0.22), F.turn, dt);
        q.way = helm.ways.get(`freed-${q.i}`) ?? 0;
        continue;
      }
      let foe: (typeof foes)[number] | null = null, d = Infinity;
      for (const f of foes) {
        const dd = Math.hypot(f.x - q.x, f.z - q.z);
        if (dd < d) [foe, d] = [f, dd];
      }
      const to = foe ?? her;
      if (to) {
        // Round what it fights, a third of the way about from the next; beside her while there is nothing.
        const a = Math.atan2(q.z - to.z, q.x - to.x) + (foe ? 0.5 : 0), r = foe ? F.stands : F.keep + q.i * 3, p = { x: to.x + Math.cos(a) * r, z: to.z + Math.sin(a) * r };
        if (inside(p) && Math.hypot(p.x - q.x, p.z - q.z) > 1.5) helm.sailTo(`freed-${q.i}`, q, p, F.pace, F.turn, dt);
        else helm.steer(`freed-${q.i}`, q, q.heading, 0.3, F.turn, dt);
        q.way = helm.ways.get(`freed-${q.i}`) ?? 0;
      }
      if (!foe || d > F.reach || s.played < q.ready) continue;
      q.ready = s.played + F.load * (0.85 + 0.3 * rand(seed, q.i, Math.floor(s.played)));
      shots.push({ foe: foe.id, at: s.played + F.flies });
      tell('shot', foe, { from: { x: q.x, z: q.z }, i: q.i });
    }
  };

  claimDangers(ctx, FIELD.owner, () => {
    const out: Danger[] = [], her = shipsNow(ctx)[0];
    if (beam && beam.phase !== 'rests' && her && crosses(her) < 7) {
      const b = beam, lead = b.phase === 'warns' ? FIELD.beam.warns - b.t : 0, from = b.phase === 'warns' ? 0 : b.t;
      // (Into the nearest ruin's dark.)
      let to: { x: number; z: number } | undefined, d = 26;
      for (const c of CIRCLES) {
        const a = Math.atan2(c.z - b.z, c.x - b.x), p = { x: c.x + Math.cos(a) * (c.r + 2.6), z: c.z + Math.sin(a) * (c.r + 2.6) }, dd = Math.hypot(p.x - her.x, p.z - her.z);
        if (dd < d && inside(p)) [to, d] = [p, dd];
      }
      out.push({
        id: `${FIELD.owner}-light-${passes}`, ends: crosses(her) + 0.6, ...(to ? { to } : {}),
        hits(t, q) {
          if (t < lead || from + t - lead > FIELD.beam.sweep) return false;
          const lit = seenBy(b, q);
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
    get freed() {
      return freed;
    },
    get told() {
      return told;
    },
    sky: () => FLAKS.filter((f) => !broken(f.id)).flatMap((f): Gunner[] => {
      const p = placeOf(f);
      return [{ id: `${FIELD.owner}-sky-${f.id}`, x: p.x, y: f.top * CELL_H + 1.4, z: p.z, crew: 'flak' }];
    }),
    claims: () => {
      const n = OUTPOSTS.filter((p) => broken(p.id)).length;
      return OUTPOSTS.filter((p) => hitsOfPost(p) > 0 && !broken(p.id)).map((p): FoeClaim => ({ id: fieldFoe(p), ...placeOf(p), r: p.kind === 'mirror' ? 2.6 : 5, hits: hitsOfPost(p, n), taken: Math.min(hitsOfPost(p, n) - 1, Math.floor(o.taken(p.id))), afloat: true, moves: 'drift' }));
    },
    markOf: (p) => ({ id: fieldFoe(p), ...placeOf(p), y: p.top * CELL_H + 2 }),
    tick(dt, on, lamp = false) {
      if (told.length && told[0]!.at < s.played - 8) told = told.filter((t) => t.at >= s.played - 8);
      const ships = on ? shipsNow(ctx) : [], her = ships[0];
      allies(dt, her);
      if (!her || (!lamp && !ships.some((q) => inside(q) || inLagoon(q)))) {
        // (She is out of it: the light goes home, and begins again over her.)
        beam = null;
        turn = -1;
        shells = [];
        due = Math.max(due, FIELD.launch.first);
        return;
      }
      if (lamp || MIRRORS.some((m) => !broken(m.id))) light(dt, ships, lamp);
      else beam = null;
      mortars(dt, ships);
      launches(dt, her);
    },
  };
}
