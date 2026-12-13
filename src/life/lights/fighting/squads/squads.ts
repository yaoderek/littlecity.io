// The squads (Fighting, order 09a): every `squads/<name>/<name>.rules.ts` found by file name, trained, kept and sent
// home by name (nothing here names one). Fighting's rules (src/empire/lights/fighting/rules.ts) train through here.
//
// Saved: a squad is where it always was (`s.squads`); its kind in Fighting's bag `s.content['@squads']`, only when it
// is not the first kind, so a squad with no kind written (every squad of an old save) is the first kind (`spears`),
// and a town that trains only the first kind saves as before. The bag also holds, by squad id, when a squad that
// fell back is whole and ready again (`mend`, seconds of play).

import type { DefencePiece } from '@/empire/lights/fighting/defence';
import type { Ctx } from '@/empire/lights/shared/context';
import { collectSquads, type SquadKind } from './define';

export const SQUADS: readonly SquadKind[] = collectSquads(import.meta.glob('/src/life/lights/fighting/squads/*/*.rules.ts', { eager: true }));

export const squadNamed = (name: string): SquadKind | null => SQUADS.find((q) => q.name === name) ?? null;

/** The kind trained when none is asked for: the one that says `first`, else the cheapest. */
export const firstSquad = (): SquadKind => SQUADS[0]!;

/** Fighting's bag for the squads. */
export const SQUADS_BAG = '@squads';

export interface SquadsBag {
  /** A squad's kind by its id, when it is not the first kind. */
  kinds: Record<string, string>;
  /** A squad that fell back: whole and ready at its barracks at this many seconds of play. */
  mend: Record<string, number>;
}

const read = new WeakSet<object>();

/** The bag, read once (anything broken takes its new value); `keep`: put it in the save (only when something is written, so a town with only the first kind saves as before). */
export function squadsBag(ctx: Ctx, keep = false): SquadsBag {
  const raw = ctx.s.content[SQUADS_BAG];
  if (typeof raw === 'object' && raw !== null && read.has(raw)) {
    if (keep) ctx.s.content[SQUADS_BAG] = raw;
    return raw as SquadsBag;
  }
  const o = (typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const rec = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
  const kinds: Record<string, string> = {};
  for (const [k, v] of Object.entries(rec(o.kinds))) if (/^\d+$/.test(k) && typeof v === 'string') kinds[k] = v;
  const mend: Record<string, number> = {};
  for (const [k, v] of Object.entries(rec(o.mend))) if (/^\d+$/.test(k) && typeof v === 'number' && Number.isFinite(v)) mend[k] = v;
  const bag: SquadsBag = { kinds, mend };
  read.add(bag);
  if (keep || raw !== undefined) ctx.s.content[SQUADS_BAG] = bag;
  return bag;
}

/** A squad's kind: what was written for it, else the first kind (an old save's, or one of a kind no longer in the game). */
export function kindOf(ctx: Ctx, squad: number): SquadKind {
  const name = squadsBag(ctx).kinds[String(squad)];
  return (name !== undefined ? squadNamed(name) : null) ?? firstSquad();
}

/** Every kind a barracks may train, the first first: its name, price, people and seconds. */
export function kindsOf(): { name: string; price: number; people: number; seconds: number }[] {
  return SQUADS.map((q) => ({ name: q.name, price: q.price, people: q.people, seconds: q.seconds }));
}

/** Progress (0..1) of a squad in training, on the clock. */
export function trainedShare(ctx: Ctx, q: { id: number; startedAt: number }): number {
  return Math.min(1, (ctx.s.now - q.startedAt) / (kindOf(ctx, q.id).seconds * 1000));
}

/** May barracks `key` train a squad of `kind` now (gold, its town's people, none training there)? */
export function canTrain(ctx: Ctx, key: string, kind: SquadKind): boolean {
  const s = ctx.s;
  const b = ctx.barracksList.find((x) => x.key === key);
  if (!b || s.squads.some((q) => q.barracks === key && q.state === 'training') || s.gold < kind.price) return false;
  const t = Math.max(0, ctx.homeTownsAt.findIndex((h) => h.id === b.town));
  return (ctx.townPeople[t] ?? 0) >= kind.people && s.people >= kind.people;
}

/** Trains a squad of `name` (null: the first kind) at barracks `key`: false when it may not. */
export function trainSquad(ctx: Ctx, key: string, name: string | null): boolean {
  const kind = name === null ? firstSquad() : squadNamed(name);
  if (!kind || !canTrain(ctx, key, kind)) return false;
  const s = ctx.s;
  const b = ctx.barracksList.find((x) => x.key === key)!;
  s.gold -= kind.price;
  s.people -= kind.people; // they leave their homes for the barracks: the homes take settlers again
  const id = s.nextSquad++;
  s.squads.push({ id, barracks: key, town: b.town, state: 'training', ship: null, startedAt: s.now });
  if (kind !== firstSquad()) squadsBag(ctx, true).kinds[String(id)] = kind.name;
  ctx.restaff();
  ctx.emit('changed', null);
  return true;
}

/** Squads trained by now (on the clock): each is ready. True: one was. */
export function trainTick(ctx: Ctx): boolean {
  let changed = false;
  for (const q of ctx.s.squads)
    if (q.state === 'training' && ctx.s.now - q.startedAt >= kindOf(ctx, q.id).seconds * 1000) {
      q.state = 'ready';
      ctx.emit('trained', { squad: q.id, barracks: q.barracks });
      changed = true;
    }
  return changed;
}

/** A squad that fell back is at its barracks: whole and ready `after` seconds of play from now, free. */
export function sendHome(ctx: Ctx, squad: number, after: number): void {
  const q = ctx.s.squads.find((x) => x.id === squad);
  if (!q) return;
  q.state = 'ashore';
  q.ship = null;
  squadsBag(ctx, true).mend[String(squad)] = ctx.s.played + Math.max(0, after);
}

/** Seconds of play left before a squad sent home is ready (null: it is not mending). */
export function mendingFor(ctx: Ctx, squad: number): number | null {
  const at = squadsBag(ctx).mend[String(squad)];
  return at === undefined ? null : Math.max(0, at - ctx.s.played);
}

/** Squads sent home whose time is up: ready at their barracks. True: one was. */
export function mendTick(ctx: Ctx): boolean {
  const bag = squadsBag(ctx);
  let changed = false;
  for (const [k, at] of Object.entries(bag.mend)) {
    if (ctx.s.played < at) continue;
    delete bag.mend[k];
    const q = ctx.s.squads.find((x) => x.id === Number(k));
    if (q && q.state === 'ashore') {
      q.state = 'ready';
      q.ship = null;
    }
    changed = true;
  }
  return changed;
}

/**
 * Her squads at home as the defences' slot sees them (`defencesOf(pieces)`): one piece for each squad ready at its
 * barracks (not aboard, not mending) whose kind does something at home, of the kind its rules name (`home`), where
 * its barracks stands (`at`, life's: null, it is not drawn).
 */
export function homePieces(ctx: Ctx, at: (barracks: string) => { x: number; z: number } | null): DefencePiece[] {
  const out: DefencePiece[] = [];
  for (const q of ctx.s.squads) {
    if (q.state !== 'ready' || q.ship !== null) continue;
    const home = kindOf(ctx, q.id).home;
    const p = home ? at(q.barracks) : null;
    if (home && p && Number.isFinite(p.x) && Number.isFinite(p.z)) out.push({ kind: home, x: p.x, z: p.z });
  }
  return out;
}
