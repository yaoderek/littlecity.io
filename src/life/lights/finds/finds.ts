// The finds of chapter 3, "Into the mist" (design 4, 6, 8; docs/lights/CONTRACTS.md, Stage 2). Owner: Finds.
//
// What is out there to find, as the town draws and taps it: wrecks on reefs, the old empire's ruins (and
// the home landmass's ruined hut), dead beacons on headlands, the home landmass's stand of good timber.
// The list is the world plan's (`WorldPlan.finds`, the Voyage owner's); until that lands it is made here
// from the plan's holdings (`findsFromPlan`). What has become of each (found, salvaged, relit, mended) is
// the rules' (`Empire.found / salvage / relight / mend`, the Rules owner's); until those land a small
// memory stands in for tests (`memoryRules`); the game reads the real ones through `rulesOfEmpire`.
//
// The shell (src/ui/lights/finds.ts, from the interface's host) gives the town a `FindsHost` with
// `useFinds(stage, host)`; every finds system begins `const host = findsOf(stage); if (!host) return;`,
// so Free build and the plain game never run any of it.
//
// The pure decisions are here, tested beside: which bubble a find shows (`bubbleOf`), what its card
// offers (`actionsOf`), which mark it has on the map (`markOf`).

import type { Light } from '@/empire/light';
import type { Empire, Find, FindKind } from '@/empire/lights-api';
import type { LifeStage } from '@/life/api';
import { FIND_REACH } from '@/world/big/finds';

export type { Find, FindKind } from '@/empire/lights-api';

/** What has become of a find, as the rules keep it. */
export interface FindStatus {
  /** First seen: its mark is on the map. */
  found: boolean;
  /** Salvaged (a wreck, the timber), relit (a beacon), mended (a ruin). */
  done: boolean;
}

/** What the finds need of the rules (the Rules owner's Stage 2 additions to `Empire`). */
export interface FindsRules {
  status(id: string): FindStatus;
  /** First seen: true the first time (the bell, the name, the mark). */
  found(id: string): boolean;
  /** A wreck or the timber: pays blocks and gold once; null if already taken. */
  salvage(id: string): { gold: number; blocks: number } | null;
  /** A dark lighthouse whose place is won: lit, free; the great light the shell adds to the field, or null (held, or lit already). */
  relight(id: string): Light | null;
  /** A lit ruin: free; it becomes the player's. False if it cannot be mended now. */
  mend(id: string): boolean;
  /** Is this light's place won (nothing holds it: it may be lit)? */
  mayLight(id: string): boolean;
}

/** What the town of the finds is given by the shell. */
export interface FindsHost {
  readonly finds: readonly Find[];
  readonly rules: FindsRules;
  /** The mist at a column: 0 unknown, 1 seen (pencil through the mist), 2 clear (a light reaches it). */
  mist(x: number, z: number): number;
  /** (Sea 49) She has come near enough to say it is found: ground seen only because its area opened is not. Absent: always. */
  near?(x: number, z: number): boolean;
  /** Where the boat lies now (world columns), or null (still wrecked, or no boat yet). The Voyage owner's. */
  boat(): { x: number; z: number } | null;
  /** The player asked to sail to a find (the Voyage owner's helm). Absent: the card does not offer it. */
  sail?(find: Find): void;
}

const hosts = new WeakMap<LifeStage, FindsHost>();

/** The shell gives the town its finds (null: taken away). */
export function useFinds(stage: LifeStage, host: FindsHost | null): void {
  if (host) hosts.set(stage, host);
  else hosts.delete(stage);
}

/** The finds being played on this stage, or null (Free build, the plain game, tests without them). */
export function findsOf(stage: LifeStage): FindsHost | null {
  return hosts.get(stage) ?? null;
}

// ─────────────────────────────────────────────────────────── the plan ──

/** The world plan's holdings, as far as the finds read them (src/world/big/empire-world.ts). */
interface PlanLike {
  finds?: readonly Find[];
  landing: { land: number; finds?: readonly { kind: string; x: number; z: number }[] };
  lands: readonly { id: number; holds: readonly { kind: string; x: number; z: number }[] }[];
}

const FROM_HOLDING: Readonly<Record<string, FindKind>> = {
  wreck: 'wreck',
  ruins: 'ruin',
  'ruined-hut': 'ruin',
  'dead-beacon': 'beacon',
  'good-timber': 'timber',
  shoal: 'shoal',
};

/**
 * The finds of a world plan: `plan.finds` when the generator gives them (Voyage), else read from every
 * landmass's holdings (wreck, ruins, the ruined hut, dead beacon, good timber, shoal), each with a stable id.
 */
export function findsFromPlan(plan: PlanLike): Find[] {
  if (plan.finds) return plan.finds.map((f) => ({ ...f }));
  const out: Find[] = [];
  for (const land of plan.lands) {
    for (const h of land.holds) {
      const kind = FROM_HOLDING[h.kind];
      if (!kind) continue;
      const id = h.kind === 'ruined-hut' ? 'hut' : h.kind === 'good-timber' ? 'timber' : `${kind}@${h.x},${h.z}`;
      out.push({ id, kind, x: h.x, z: h.z, landmass: land.id });
    }
  }
  return out;
}

/** The home landmass's ruined hut: a ruin on the landing's own land (drawn smaller, named apart). */
export const isHut = (f: Find): boolean => f.id === 'hut';

// ────────────────────────────────────────────────────── the decisions ──

/** Columns from a find within which the boat lies "by it" (salvage from the boat, relight from the shore): the Voyage owner's reach. */
export const BY_BOAT = FIND_REACH;

/** (Home 35) Columns from a ruin's middle within which her boat lies by it. */
export const BY_RUIN = 9;

export const near = (a: { x: number; z: number }, b: { x: number; z: number }, r: number): boolean => Math.hypot(a.x - b.x, a.z - b.z) <= r;

export type Bubble = 'salvage' | 'mend' | null;

/**
 * The bubble a find shows over it now: a bottle with the boat lying by it, salvage; a ruin
 * not yet mended with a light reaching it (Home 35, one worth mending: once she has seen it), mend; nothing else (a beacon is relit from its card or by the
 * Voyage owner's landing, the timber is felled one tree at a time).
 */
export function bubbleOf(f: Find, s: FindStatus, mist: number, boat: { x: number; z: number } | null): Bubble {
  if (!s.found || s.done) return null;
  // (Sea 50: a wreck gives up what is in her as she is sailed by, with nothing to press: ../sea/wrecks.)
  if (f.kind === 'fragment') return boat && near(boat, f, BY_BOAT) ? 'salvage' : null;
  // (Home 35: a ruin overseas is mended from her ship.)
  if (f.kind === 'ruin') return mist >= (f.what ? 1 : 2) || (!!f.what && !!boat && near(boat, f, BY_RUIN)) ? 'mend' : null;
  return null;
}

export type Action =
  | { kind: 'sail' }
  | { kind: 'salvage' }
  | { kind: 'relight' }
  | { kind: 'mend' };

/** What a find's card offers now (nothing for a find that is done; "Sail there" only if the boat can). */
export function actionsOf(f: Find, s: FindStatus, mist: number, boat: { x: number; z: number } | null, mayLight: boolean, canSail: boolean): Action[] {
  if (s.done || f.kind === 'timber' || f.kind === 'shoal') return [];
  const by = !!boat && near(boat, f, BY_BOAT);
  const sail: Action[] = canSail && boat && !by && f.kind !== 'ruin' ? [{ kind: 'sail' }] : [];
  if (f.kind === 'wreck') return sail;
  if (f.kind === 'fragment') return by ? [{ kind: 'salvage' }] : sail;
  if (f.kind === 'beacon') return by && mayLight ? [{ kind: 'relight' }] : sail;
  // A ruin: mended once a light reaches it, one worth mending (Home 35) once it is seen.
  return mist >= (f.what ? 1 : 2) ? [{ kind: 'mend' }] : [];
}

export type MarkKind = 'wreck' | 'ruin' | 'beacon' | 'beacon-lit' | 'timber';

/** The pin a find has on the map once found, or null (not found yet; shoals and fragments have none here). */
export function markOf(f: Find, s: FindStatus): MarkKind | null {
  if (!s.found) return null;
  if (f.kind === 'beacon') return s.done ? 'beacon-lit' : 'beacon';
  if (f.kind === 'wreck' || f.kind === 'ruin' || f.kind === 'timber') return f.kind;
  return null;
}

/** The marks for the map: one per found find (CONTRACTS Stage 2; handed to the view beside the lights). */
export interface FindMark {
  id: string;
  x: number;
  z: number;
  kind: MarkKind;
}

export function marksOf(host: Pick<FindsHost, 'finds' | 'rules'>): FindMark[] {
  const out: FindMark[] = [];
  for (const f of host.finds) {
    const kind = markOf(f, host.rules.status(f.id));
    if (kind) out.push({ id: f.id, x: f.x, z: f.z, kind });
  }
  return out;
}

// ────────────────────────────────────────────── the rules, standing in ──

/**
 * The rules' finds kept in memory (until the Rules owner's `found / salvage / relight / mend` land): what
 * each find pays comes from `o`.
 */
export function memoryRules(o: {
  pay?: (f: Find) => { gold: number; blocks: number };
  finds: () => readonly Find[];
}): FindsRules {
  const found = new Set<string>(), done = new Set<string>();
  const byId = (id: string): Find | undefined => o.finds().find((f) => f.id === id);
  return {
    status: (id) => ({ found: found.has(id), done: done.has(id) }),
    found(id) {
      if (found.has(id) || !byId(id)) return false;
      found.add(id);
      return true;
    },
    salvage(id) {
      const f = byId(id);
      if (!f || done.has(id) || (f.kind !== 'wreck' && f.kind !== 'timber' && f.kind !== 'fragment')) return null;
      done.add(id);
      found.add(id);
      return o.pay ? o.pay(f) : { gold: 120, blocks: 10 };
    },
    relight(id) {
      const f = byId(id);
      if (!f || f.kind !== 'beacon' || done.has(id)) return null;
      done.add(id);
      found.add(id);
      return { id: `beacon:${id}`, x: f.x, z: f.z, great: true, reach: 16 };
    },
    mend(id) {
      const f = byId(id);
      if (!f || f.kind !== 'ruin' || done.has(id)) return false;
      done.add(id);
      found.add(id);
      return true;
    },
    mayLight: () => true,
  };
}

/** The rules' finds as the real `Empire` keeps them (src/empire/lights-api.ts, Stage 2). */
export function rulesOfEmpire(e: Pick<Empire, 'finds' | 'found' | 'salvage' | 'relight' | 'mend'> & Partial<Pick<Empire, 'relightBlock'>>): FindsRules {
  // (Only ever added to: the lists' lengths say when to read them again.)
  let last = '';
  let seen = new Set<string>(), done = new Set<string>();
  const sets = (): void => {
    const now = e.finds();
    const k = `${now.seen.length}|${now.salvaged.length}|${now.relit.length}|${now.mended.length}`;
    if (k === last) return;
    last = k;
    seen = new Set(now.seen);
    done = new Set([...now.salvaged, ...now.relit, ...now.mended]);
  };
  return {
    status(id) {
      sets();
      return { found: seen.has(id) || done.has(id), done: done.has(id) };
    },
    found: (id) => e.found(id),
    salvage: (id) => e.salvage(id),
    relight: (id) => e.relight(id),
    mend: (id) => e.mend(id),
    mayLight: (id) => !e.relightBlock?.(id),
  };
}

// ─────────────────────────────────────────────────── what the town says ──

/** Something the finds did, for the interface (a card to open; a lighthouse's lamp catching: the bell). */
export type FindsEvent = { type: 'found'; find: Find } | { type: 'tapped'; find: Find } | { type: 'lit'; find: Find } | { type: 'mended'; find: Find; line: string };

const listeners = new WeakMap<LifeStage, Set<(e: FindsEvent) => void>>();

export function onFinds(stage: LifeStage, fn: (e: FindsEvent) => void): () => void {
  let set = listeners.get(stage);
  if (!set) listeners.set(stage, (set = new Set()));
  set.add(fn);
  return () => set!.delete(fn);
}

export function tellFinds(stage: LifeStage, e: FindsEvent): void {
  for (const fn of listeners.get(stage) ?? []) fn(e);
}
