// (Platform 33) How a district's plan travels from the worker (./district-work.ts) to the page: in pieces, a message each.
// A message's data is copied into the page in one go when it is read, and a harbour's plan is three megabytes: 10 to 16 ms
// of one frame, each time a town came near, a house was placed in one, or a shot fell on one. The pieces are about half a
// millisecond each, and are read within the frame's slice. What the page can make itself from the rest (the features by
// their structure, the sockets by their owner) does not travel.

import type { DistrictResult } from './district-work';
import type { Feature, Socket, StructureId } from './plan';

/** Some of a plan's fields, or runs of its long lists, by name. */
export type DistrictPiece = readonly (readonly [field: string, value: unknown])[];
export interface DistrictHead {
  id: number;
  hash: number;
  /** How many pieces follow. */
  pieces: number;
}

/** About what a piece may cost to read, µs, and what an entry of each field costs (M5, Chrome 149). */
const PIECE = 500;
const EACH: Record<string, number> = { features: 0.4, sockets: 0.3, props: 0.6, actors: 0.6, nodes: 0.25, links: 0.3, doors: 0.4, structures: 0.45, roles: 0.2, roofRegions: 1 };
/** The lists that are cut into runs. */
const CUT = new Set(['features', 'sockets', 'props', 'actors', 'nodes', 'links']);
/** Made anew by the page. */
const MADE = new Set(['featuresByStructure', 'socketsByOwner']);

const sizeOf = (v: unknown): number => {
  const c = v as { size?: number; length?: number; list?: readonly unknown[] } | null | undefined;
  return c?.size ?? c?.length ?? c?.list?.length ?? 1;
};

/** A result cut for the way. */
export function cutResult(r: DistrictResult): { head: DistrictHead; pieces: DistrictPiece[] } {
  const pieces: [string, unknown][][] = [];
  let left = 0;
  const put = (field: string, v: unknown, us: number): void => {
    if (us > left || pieces.length === 0) {
      pieces.push([]);
      left = PIECE;
    }
    pieces.at(-1)!.push([field, v]);
    left -= us;
  };
  const all = (group: string, of: object): void => {
    for (const [name, v] of Object.entries(of)) {
      const rules = group === 'facts';
      if (!rules && MADE.has(name)) continue;
      const field = `${group}.${name}`, us = EACH[name] ?? 0.1;
      if (!rules && name === 'nav') all('nav', v as object);
      else if (rules || !CUT.has(name)) put(field, v, us * sizeOf(v));
      else {
        // (At least one run, though empty; no scrap of one at a piece's end.)
        const list = v as readonly unknown[];
        let from = 0;
        do {
          if (left < PIECE / 4) left = 0;
          const run = list.slice(from, from + Math.floor((left || PIECE) / us));
          put(field, run, us * run.length);
          from += run.length;
        } while (from < list.length);
      }
    }
  };
  if (r.shape) all('shape', r.shape);
  if (r.dressing) all('dressing', r.dressing);
  all('facts', Object.fromEntries(r.facts));
  return { head: { id: r.id, hash: r.hash, pieces: pieces.length }, pieces };
}

/** A result put together again as its pieces are read. */
export class ResultInPieces {
  private readonly groups: Record<string, Record<string, unknown>> = {};
  private readonly byStructure = new Map<StructureId, Feature[]>();
  private readonly byOwner = new Map<string, Socket[]>();
  private had = 0;
  constructor(readonly head: DistrictHead) {}
  get whole(): boolean {
    return this.had === this.head.pieces;
  }
  add(piece: DistrictPiece): void {
    this.had++;
    for (const [field, v] of piece) {
      const dot = field.indexOf('.'), group = (this.groups[field.slice(0, dot)] ??= {}), name = field.slice(dot + 1);
      const list = group[name] as unknown[] | undefined;
      if (list) for (const x of v as unknown[]) list.push(x);
      else group[name] = v;
      // (As the engine files them, engine/run.ts: in the order they were put.)
      if (field === 'shape.features') for (const f of v as Feature[]) file(this.byStructure, f.structure, f);
      else if (field === 'shape.sockets') for (const s of v as Socket[]) if (s.owner !== undefined) file(this.byOwner, s.owner, s);
    }
  }
  result(): DistrictResult {
    const { shape, dressing, nav, facts } = this.groups;
    return {
      id: this.head.id,
      hash: this.head.hash,
      shape: shape ? ({ ...shape, featuresByStructure: this.byStructure, socketsByOwner: this.byOwner } as unknown as DistrictResult['shape']) : null,
      dressing: dressing ? ({ ...dressing, nav } as unknown as DistrictResult['dressing']) : null,
      facts: Object.entries(facts ?? {}),
    };
  }
}
function file<K, V>(map: Map<K, V[]>, key: K, v: V): void {
  const list = map.get(key);
  if (list) list.push(v);
  else map.set(key, [v]);
}
