// A small stand-in Empire (the contract's sketch, docs/lights/CONTRACTS.md), so the interface can be built and
// looked at before the Rules owner's first cut lands. Owner: Interface. Deleted with ./sketch.ts then.
//
// It keeps only what the interface shows: Blocks (8 from the wreck; a structural piece costs one, fences and
// walls one per three; an erase gives one back), gold rising from stalls, people in houses, a happiness that
// sits at 50, chapter 1 until a house stands and chapter 2 after, three suggestions and the specials.
// Deterministic: time comes in through tick.

import type { CellKey } from '@/core/grid';
import type { Edit, World } from '@/core/world';
import type { Empire, EmpireEvents, Producer, SpecialPiece, Want } from './sketch';

/** Pieces that cost a block each (design 7.1). Fence and wall cost one per three. */
const STRUCTURAL = new Set(['auto', 'house', 'tower', 'arch', 'dock', 'stairs', 'marble', 'pillar']);
const SPECIAL_KINDS = new Set<string>(['stall', 'fountain', 'windmill', 'lighthouse', 'cannon', 'flag', 'monument']);
const PRICES: Record<SpecialPiece, number> = { stall: 40, fountain: 60, windmill: 120, lighthouse: 400, cannon: 150, flag: 300, monument: 500 };
const CHAPTER_SPECIALS: Record<number, readonly SpecialPiece[]> = { 1: [], 2: ['stall', 'windmill', 'fountain'] };

interface Saved {
  gold: number;
  blocks: number;
  bought: number;
  owned: Partial<Record<SpecialPiece, number>>;
  chapter: number;
}

/** What one edit costs in blocks (negative: given back) and which special piece it uses. */
export function costOf(e: Edit, world: World | null): { blocks: number; special: SpecialPiece | null } {
  if (e.type === 'placeBlock') {
    if (SPECIAL_KINDS.has(e.kind)) return { blocks: 0, special: e.kind as SpecialPiece };
    if (STRUCTURAL.has(e.kind)) return { blocks: 1, special: null };
    if (e.kind === 'fence' || e.kind === 'wall') return { blocks: 1 / 3, special: null };
    return { blocks: 0, special: null };
  }
  if (e.type === 'placeEdge') return { blocks: 1 / 3, special: null };
  if (e.type === 'eraseBlock') {
    const kind = world?.blocks.get(e.cell)?.kind;
    return { blocks: kind && STRUCTURAL.has(kind) ? -1 : 0, special: null };
  }
  return { blocks: 0, special: null };
}

export function createEmpire(seed: number, saved: unknown | null, now: number): Empire {
  void seed;
  const s: Saved = { gold: 0, blocks: 8, bought: 0, owned: {}, chapter: 1, ...(saved && typeof saved === 'object' ? (saved as Partial<Saved>) : {}) };
  let world: World | null = null;
  let producers: Producer[] = [];
  let people = 0;
  let homes = 0;
  let last = now;
  /** Fractions of a block spent on fences and walls. */
  let owe = 0;
  const listeners = new Map<keyof EmpireEvents, Set<(p: never) => void>>();
  const emit = <E extends keyof EmpireEvents>(e: E, p: EmpireEvents[E]): void => {
    for (const fn of listeners.get(e) ?? []) (fn as (p: EmpireEvents[E]) => void)(p);
  };
  const happiness = 50;
  const wants = (): Record<Want, number | null> => ({ food: people >= 6 ? 0.3 : null, green: people >= 12 ? 0.6 : null, fun: null, pride: null, safety: null });

  const api: Empire = {
    get gold() {
      return s.gold;
    },
    get rate() {
      return producers.reduce((sum, p) => sum + (p.staffed ? p.rate : 0), 0);
    },
    get blocks() {
      return Math.floor(s.blocks);
    },
    get people() {
      return people;
    },
    get homes() {
      return homes;
    },
    get happiness() {
      return happiness;
    },
    get wants() {
      return wants();
    },
    get lowestWant() {
      const w = wants();
      let low: Want | null = null;
      for (const k of Object.keys(w) as Want[]) if (w[k] !== null && (low === null || w[k]! < w[low]!)) low = k;
      return low;
    },
    get chapter() {
      return s.chapter;
    },
    get goal() {
      return s.chapter === 1
        ? { line: 'Get a roof up and a fire lit before dark', done: homes > 0 ? 1 : 0, of: 2 }
        : { line: '12 people, a stall earning and the flag raised', done: Math.min(12, people), of: 12 };
    },
    producers: () => producers,
    ripe: () => [],
    suggestions: () => [{ entry: 'chapel' }, { entry: 'shop' }, { entry: 'inn' }],
    specials: () => (CHAPTER_SPECIALS[s.chapter] ?? CHAPTER_SPECIALS[2]!).map((piece) => ({ piece, price: PRICES[piece] })),
    blockPrice: (n) => {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += Math.round(10 * (1 + (s.bought + i) / 20));
      return sum;
    },
    on(e, fn) {
      let set = listeners.get(e);
      if (!set) listeners.set(e, (set = new Set()));
      set.add(fn as (p: never) => void);
      return () => void set.delete(fn as (p: never) => void);
    },
    allows(edits) {
      let blocks = 0;
      const used: Partial<Record<SpecialPiece, number>> = {};
      for (const e of edits) {
        const c = costOf(e, world);
        blocks += c.blocks;
        if (c.special) used[c.special] = (used[c.special] ?? 0) + 1;
      }
      for (const [p, n] of Object.entries(used)) if ((s.owned[p as SpecialPiece] ?? 0) < n) return { ok: false, why: 'special' };
      if (blocks > 0 && Math.ceil(blocks + owe - 1e-9) > s.blocks) return { ok: false, why: 'blocks' };
      // Taken: paid for now (the shell shows the edit next).
      owe += blocks;
      const whole = owe > 0 ? Math.ceil(owe - 1e-9) : Math.trunc(owe);
      s.blocks -= whole;
      owe -= whole;
      for (const [p, n] of Object.entries(used)) s.owned[p as SpecialPiece] = (s.owned[p as SpecialPiece] ?? 0) - n;
      emit('changed', null);
      return { ok: true, edits };
    },
    buyBlocks(n) {
      const price = api.blockPrice(n);
      if (s.gold < price) return false;
      s.gold -= price;
      s.blocks += n;
      s.bought += n;
      emit('blocks', { at: null, n, why: 'bought' });
      emit('changed', null);
      return true;
    },
    buySpecial(piece) {
      const price = PRICES[piece];
      if (s.gold < price) return false;
      s.gold -= price;
      s.owned[piece] = (s.owned[piece] ?? 0) + 1;
      emit('changed', null);
      return true;
    },
    gather: () => null,
    carried() {},
    jobPaid: () => ({ gold: 0, blocks: 0 }),
    see(w) {
      world = w;
      const next: Producer[] = [];
      let houses = 0;
      for (const [cell, b] of w.blocks) {
        if (b.kind === 'house') houses++;
        if (b.kind === 'stall') next.push({ key: `stall@${cell}`, kind: 'stall', at: cell as CellKey, rate: 0.8, staffed: true });
      }
      producers = next;
      homes = houses;
      people = Math.min(houses * 2, Math.max(people, houses > 0 ? 2 : 0));
      if (s.chapter === 1 && houses > 0) {
        s.chapter = 2;
        emit('chapter', { n: 2 });
      }
      emit('changed', null);
    },
    tick(t) {
      const dt = Math.max(0, Math.min(10, (t - last) / 1000));
      last = t;
      const gain = api.rate * dt;
      if (gain > 0) {
        s.gold += gain;
        emit('changed', null);
      }
    },
    snapshot: () => ({ ...s, owned: { ...s.owned } }),
  };
  return api;
}
