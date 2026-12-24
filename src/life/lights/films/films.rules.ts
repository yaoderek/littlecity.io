// The films she has seen (Slice 06), and the moment's grace after one. Pure. Owner: Slice.
//
// Its bag (`state.content.films`): for each film seen, where it happened (the Almanac shows it again there). A save from
// before has none: the next great thing of its kind is its film's first.

import { defineRules } from '@/empire/lights/shared/content';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { spare } from '@/empire/lights/shared/spared';

export interface SeenAt {
  x: number;
  z: number;
  heading: number;
  /** The ship she had then (its kind, the seed of its paint): seen again, she has it again. */
  kind?: CraftKind;
  look?: number;
}

interface FilmsBag {
  seen: Record<string, SeenAt>;
}

export const FILMS = {
  /** Seconds after a film in which nothing hurts her. */
  grace: 3,
  /** Seconds of play from one film's end to the next one's start: never two in a row. */
  apart: 40,
} as const;

export interface Films {
  seen(id: string): SeenAt | null;
  /** Every film seen, in the order seen. */
  readonly all: readonly string[];
  /** It plays now, for the first time, here. */
  begin(id: string, at: SeenAt): void;
  /** One has ended: the grace begins. */
  ended(): void;
  /** Another may begin (none just before). */
  readonly may: boolean;
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export default defineRules<FilmsBag, Films>({
  name: 'films',
  read(saved) {
    const seen: Record<string, SeenAt> = {};
    const o = saved && typeof saved === 'object' ? (saved as { seen?: unknown }).seen : null;
    if (o && typeof o === 'object')
      for (const [id, v] of Object.entries(o as Record<string, Partial<SeenAt> | null>)) if (v && num(v.x) && num(v.z) && num(v.heading)) seen[id] = { x: v.x, z: v.z, heading: v.heading, ...(typeof v.kind === 'string' && v.kind in CRAFT ? { kind: v.kind, look: num(v.look) ? v.look : 0 } : {}) };
    return { seen };
  },
  install({ ctx, bag }) {
    let last = -Infinity;
    return {
      api: {
        seen: (id) => bag.seen[id] ?? null,
        get all() {
          return Object.keys(bag.seen);
        },
        begin(id, at) {
          bag.seen[id] = { x: at.x, z: at.z, heading: at.heading, ...(at.kind ? { kind: at.kind, look: at.look ?? 0 } : {}) };
          ctx.emit('changed', null);
        },
        ended() {
          last = ctx.s.played;
          spare(ctx, last + FILMS.grace);
        },
        get may() {
          return ctx.s.played - last >= FILMS.apart;
        },
      },
    };
  },
});
