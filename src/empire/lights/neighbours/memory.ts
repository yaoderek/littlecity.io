// What a survivor town remembers of her (Neighbours 10). Owner: Neighbours. Pure. Derek, 2026-12-24: "it should be more
// obvious when you're antagonizing … We'll remember this, buddy. And then later on … Haverstock is back for their revenge."
//
//   an act against it   a shot of hers that comes down on the town or beside it (`shotLanded`: every gun tells where its ball
//                       fell, never where it was fired from); one meant for an enemy's ship near by is none. A shot at the
//                       town's own ship is one too (`wrongTown`). The balls of one broadside are one act.
//   at the first        (Derek, 2026-12-25: "should immediately turn aggro") it says so there and then and is hostile: it runs its
//                       cannon out and fires back while she goes on firing (`firesAt`). It trades still, and asks more for
//                       all it sells till she has made it up (Home 45: SORE.asks; src/life/lights/towns/stall).
//   its cannon lost     it is hers, taken by force as an enemy's place is (`fellTo`; src/life/lights/towns/mood/mood.rules.ts).
//   revenge             MEMORY.revenge seconds of play later its own ships come for her home, in the place of the next raid
//                       (`revengeDue`, asked by the raids' one clock: ../fighting/rules.ts). Beaten, it is over and the town is
//                       wary still; got off with her gold, or not beaten, they come once more, and then never again.
//   sorry               gold at its pier or on its trader's card, any time: all of it forgotten, no ships, the plain prices again.
//                       Always less than what the dearest thing on its shelf costs her more (`shelfSays`).
//   kindness            raiders sunk near it, or MEMORY.deals deals: it thanks her when she next comes by, and once sends a
//                       ship when her home is attacked.
//
// Kept in the town's part of the neighbours' bag (./bag.ts `mem`), written only once something has happened: an old save's
// towns stand as they stood. What was done just now (`deedsOf`) is for the drawing and is not saved.

import { key } from '@/core/grid';
import { rand } from '@/core/rand';
import { enemy, foesOf } from '../fighting/foes';
import type { Ctx } from '../shared/context';
import { at, PAY, stageOf } from '../sea/pay';
import { neighboursBag, townBag, type TownMemory } from './bag';
import { MEMORY, SORE, STANDING } from './tuning';

export type DeedWhat = 'first' | 'again' | 'sorry' | 'thanks' | 'quits' | 'once-more';
/** What passed between her and a town just now. */
export interface Deed {
  what: DeedWhat;
  town: string;
  /** Where the shot came down. */
  x: number;
  z: number;
  at: number;
  /** It was the town's ship she fired on: that has words of its own (town-ships). */
  ship?: boolean;
}

/** Her town's name for the guns it fires back with, as foes. */
export const TOWN_GUNS = 'town-guns';

const deeds = new WeakMap<Ctx, Deed[]>();
/** The last MEMORY.told seconds' deeds, the same objects each time. */
export const deedsOf = (ctx: Ctx): readonly Deed[] => deeds.get(ctx) ?? [];
function tell(ctx: Ctx, d: Omit<Deed, 'at'>): void {
  const now = ctx.s.played;
  deeds.set(ctx, [...(deeds.get(ctx) ?? []).filter((q) => q.at >= now - MEMORY.told), { ...d, at: now }]);
}

/** What it remembers, or null: nothing. */
export const memoryOf = (ctx: Pick<Ctx, 's'>, id: string): Readonly<TownMemory> | null => neighboursBag(ctx.s).towns[id]?.mem ?? null;
const make = (ctx: Ctx, id: string): TownMemory => (townBag(ctx.s, id).mem ??= { wrongs: 0, last: 0, sore: false, due: null, came: 0, deals: 0, thanks: 'none', aid: 'none' });

/** It has been fired on, and she has not made it up. */
export const isSore = (ctx: Pick<Ctx, 's'>, id: string): boolean => memoryOf(ctx, id)?.sore === true;
/** Fired on, and its ships not yet beaten for it: it fires back. */
export const isHostile = (ctx: Pick<Ctx, 's'>, id: string): boolean => (memoryOf(ctx, id)?.wrongs ?? 0) >= 1;
/** It is firing back now: hostile, and she has fired on it in the last MEMORY.fires seconds. */
export const firesAt = (ctx: Pick<Ctx, 's'>, id: string): boolean => isHostile(ctx, id) && ctx.s.played - memoryOf(ctx, id)!.last <= MEMORY.fires;

/** An act against a town. False: it is hers, or unknown, or this is the same act still (a broadside's next ball). */
export function wrongTown(ctx: Ctx, id: string, o: { x: number; z: number; ship?: boolean; grave?: boolean }): boolean {
  if (!ctx.townList.some((t) => t.id === id) || ctx.townOf(id).joined) return false;
  const m = make(ctx, id), now = ctx.s.played;
  if (m.wrongs > 0 && now - m.last < MEMORY.one) return false;
  const was = m.wrongs;
  m.wrongs = o.grave ? Math.max(2, was + 1) : was + 1;
  [m.last, m.sore] = [now, true];
  if (m.thanks === 'owed') m.thanks = 'none';
  // Wary at once, however fond of her it was; fired on again, at the bottom.
  const to = m.wrongs >= 2 ? 0 : MEMORY.wary;
  ctx.addStanding(id, Math.min(0, to - ctx.townOf(id).standing));
  if (m.due === null) {
    const [least, most] = MEMORY.revenge;
    m.due = now + least + rand(ctx.s.seed, 'revenge', id, Math.floor(now)) * (most - least);
    m.came = 0;
    apart(ctx, id);
    // (One clock: no raid of another's before it. The next after it is set as it ends.)
    const r = ctx.s.raid;
    if (r.nextAt !== null && r.count > 0) r.nextAt = Math.max(r.nextAt, m.due + MEMORY.apart);
  }
  tell(ctx, { what: m.wrongs >= 2 ? 'again' : 'first', town: id, x: o.x, z: o.z, ...(o.ship ? { ship: true } : {}) });
  ctx.emit('changed', null);
  return true;
}

/** Two towns' ships never come close after one another. */
function apart(ctx: Ctx, id: string): void {
  const m = memoryOf(ctx, id) as TownMemory;
  for (const [other, b] of Object.entries(neighboursBag(ctx.s).towns)) {
    const d = b.mem?.due;
    if (other !== id && typeof d === 'number' && m.due !== null && Math.abs(d - m.due) < MEMORY.apart) m.due = d + MEMORY.apart;
  }
}

/** The town is on this column or within MEMORY.beside of it: its ground, its pier, its houses. */
function onOrBeside(ctx: Ctx, x: number, z: number): boolean {
  const n = MEMORY.beside, cx = Math.floor(x), cz = Math.floor(z);
  for (let dz = -n; dz <= n; dz++)
    for (let dx = -n; dx <= n; dx++) {
      const px = cx + dx, pz = cz + dz;
      if (px < 0 || pz < 0) continue;
      if ((ctx.isWater && !ctx.isWater(px, pz)) || ctx.world?.blocks.has(key(px, 0, pz))) return true;
    }
  return false;
}

/** An enemy lies so near (x, z) that a shot come down there was meant for it. */
export const meantForFoe = (ctx: Ctx, x: number, z: number): boolean =>
  foesOf(ctx).some((f) => enemy(f) && f.owner !== TOWN_GUNS && f.taken < f.hits && Math.hypot(f.x - x, f.z - z) <= MEMORY.meant + (f.long ? f.long / 2 : f.r));

/** (World 28) Towns that have a fight on off their harbour by their own wish (Marmora's arena), till when (seconds of play): a stray ball wrongs none of them. */
const games = new WeakMap<Ctx, Map<string, number>>();
export function gamesOff(ctx: Ctx, id: string, till: number): void {
  if (!games.has(ctx)) games.set(ctx, new Map());
  games.get(ctx)!.set(id, till);
}

export const gamesOn = (ctx: Ctx, id: string): boolean => (games.get(ctx)?.get(id) ?? -1) > ctx.s.played;

/** A shot of hers came down at (x, z). `block`: on something that stands. `meant`: it was laid on an enemy. Answers the town it wronged. */
export function shotLanded(ctx: Ctx, x: number, z: number, o: { block?: boolean; meant?: boolean } = {}): string | null {
  if (o.meant || !Number.isFinite(x) || !Number.isFinite(z)) return null;
  const t = ctx.townList.find((q) => Math.hypot(q.x - x, q.z - z) <= MEMORY.town && !ctx.townOf(q.id).joined);
  if (!t || gamesOn(ctx, t.id) || (!o.block && !onOrBeside(ctx, x, z)) || meantForFoe(ctx, x, z)) return null;
  return wrongTown(ctx, t.id, { x, z }) ? t.id : null;
}

// ── making up ──

/** Its stall (src/life/lights/towns/stall): what the dearest thing on this town's shelf costs her more while it is sore, or null: no shelf of its is out. */
const shelves = new WeakMap<Ctx, (town: string) => number | null>();
export const shelfSays = (ctx: Ctx, more: (town: string) => number | null): void => void shelves.set(ctx, more);

/** What sorry costs now, or null: nothing to be sorry for. By its water, and always under what she would pay more on its shelf. */
export function sorryPrice(ctx: Ctx, id: string): number | null {
  const t = ctx.townList.find((q) => q.id === id);
  if (!t || !isSore(ctx, id) || ctx.townOf(id).joined) return null;
  const price = at(PAY.sorry, stageOf(ctx.s, t.x, t.z)), more = shelves.get(ctx)?.(id) ?? null;
  if (more === null) return price;
  const most = more * SORE.sorry;
  return Math.min(price, Math.max(1, most >= 100 ? Math.floor(most / 10) * 10 : Math.floor(most)));
}
/** She says sorry with gold. False: nothing to be sorry for, or not the gold. */
export function saySorry(ctx: Ctx, id: string): boolean {
  const price = sorryPrice(ctx, id);
  if (price === null || ctx.s.gold < price) return false;
  ctx.s.gold -= price;
  const m = make(ctx, id), t = ctx.townList.find((q) => q.id === id)!;
  Object.assign(m, { wrongs: 0, sore: false, due: null, came: 0 });
  ctx.addStanding(id, Math.max(0, MEMORY.made - ctx.townOf(id).standing));
  tell(ctx, { what: 'sorry', town: id, x: t.x, z: t.z });
  ctx.emit('changed', null);
  return true;
}

/** Taken by force: nothing of it is held against her, and no ships come. */
export function fellTo(ctx: Ctx, id: string): void {
  Object.assign(make(ctx, id), { wrongs: 0, sore: false, due: null, came: 0, thanks: 'none', aid: 'none' });
}

// ── revenge ──

/** The town whose ships are due at her home now, or null. */
export function revengeDue(ctx: Ctx): string | null {
  let best: string | null = null, when = ctx.s.played;
  for (const t of ctx.townList) {
    const due = memoryOf(ctx, t.id)?.due ?? null;
    if (due !== null && due <= when && !ctx.townOf(t.id).joined) [best, when] = [t.id, due];
  }
  return best;
}
/** Seconds that do not count toward it (nobody at the game, a fight or a card on), and none before `soonest`. True: one was put off. */
export function holdRevenge(ctx: Ctx, by: number, soonest = 0): boolean {
  let off = false;
  for (const b of Object.values(neighboursBag(ctx.s).towns))
    if (b.mem && b.mem.due !== null) {
      off ||= b.mem.due + by < soonest;
      b.mem.due = Math.max(b.mem.due + by, soonest);
    }
  return off;
}
/** How its ships fared. Beaten: over, and wary. Not: once more, then over. */
export function revengeOver(ctx: Ctx, id: string, beaten: boolean): void {
  const m = memoryOf(ctx, id) as TownMemory | null, t = ctx.townList.find((q) => q.id === id);
  if (!m || !t || !m.sore) return;
  m.came++;
  const more = !beaten && m.came < 2;
  if (more) {
    const [least, most] = MEMORY.revenge;
    m.due = ctx.s.played + least + rand(ctx.s.seed, 'revenge-again', id, Math.floor(ctx.s.played)) * (most - least);
    apart(ctx, id);
    if (ctx.s.raid.nextAt !== null) ctx.s.raid.nextAt = Math.max(ctx.s.raid.nextAt, m.due + MEMORY.apart);
  } else {
    [m.due, m.wrongs] = [null, 0];
    ctx.addStanding(id, Math.max(0, MEMORY.wary - ctx.townOf(id).standing));
  }
  tell(ctx, { what: more ? 'once-more' : 'quits', town: id, x: t.x, z: t.z });
  ctx.emit('changed', null);
}
/** Their gold was won back after they had got off with it: that is a beating after all. */
export function revengeUndone(ctx: Ctx, id: string): void {
  const m = memoryOf(ctx, id) as TownMemory | null;
  if (!m || !m.sore) return;
  [m.due, m.wrongs] = [null, 0];
  ctx.addStanding(id, Math.max(0, MEMORY.wary - ctx.townOf(id).standing));
  ctx.emit('changed', null);
}

// ── kindness ──

/** She did a town a good turn. */
export function helpTown(ctx: Ctx, id: string): void {
  if (isSore(ctx, id) || ctx.townOf(id).joined) return;
  const m = make(ctx, id);
  // (Thanked once for each kindness, not for each hull of a fight.)
  if (m.thanks !== 'owed' && (m.thanks === 'none' || ctx.s.played - m.last > MEMORY.kindly)) {
    [m.thanks, m.last] = ['owed', ctx.s.played];
    ctx.addStanding(id, STANDING.want);
  }
  if (m.aid === 'none') m.aid = 'owed';
}
/** An enemy went down at (x, z): the nearest town it lay off is the better for it. */
export function raiderSunk(ctx: Ctx, x: number, z: number): void {
  let best: string | null = null, d = MEMORY.near as number;
  for (const t of ctx.townList) {
    const e = Math.hypot(t.x - x, t.z - z);
    if (e <= d) [best, d] = [t.id, e];
  }
  if (best) helpTown(ctx, best);
}
/** A deal done with it: MEMORY.deals of them are a long trade. */
export function dealCounted(ctx: Ctx, id: string): void {
  const m = make(ctx, id);
  if (++m.deals === MEMORY.deals) helpTown(ctx, id);
}
/** She is by a town that owes her thanks: it says them now. */
export function comesBy(ctx: Ctx, x: number, z: number): void {
  for (const t of ctx.townList) {
    const m = memoryOf(ctx, t.id) as TownMemory | null;
    if (m?.thanks !== 'owed' || ctx.s.played - m.last < MEMORY.breath || Math.hypot(t.x - x, t.z - z) > MEMORY.by) continue;
    m.thanks = 'said';
    tell(ctx, { what: 'thanks', town: t.id, x: t.x, z: t.z });
    ctx.emit('changed', null);
    return;
  }
}
/** A town that owes her a ship, or null. */
export const aidOwed = (ctx: Ctx): string | null => ctx.townList.find((t) => memoryOf(ctx, t.id)?.aid === 'owed' && !isSore(ctx, t.id))?.id ?? null;
export function aidGiven(ctx: Ctx, id: string): void {
  const m = memoryOf(ctx, id) as TownMemory | null;
  if (m) m.aid = 'given';
}
