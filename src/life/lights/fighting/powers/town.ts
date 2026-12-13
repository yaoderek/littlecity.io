// A town for the powers' tests (order 08a): the powers' rules, raiders' boats that are struck and carried, an armed
// foe, a stone claimed, and (if asked) a shore: land east of `shore`. Tests only.
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, defineRules, type ContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import powers from './powers.rules';

export interface Boat {
  id: string;
  x: number;
  z: number;
  taken: number;
}

export function powersTown(o: { gold?: number; saved?: Record<string, unknown>; shore?: number; boats?: { id: string; x: number; z: number }[]; stone?: { x: number; z: number }; more?: readonly ContentRules[] } = {}) {
  const boats: Boat[] = (o.boats ?? []).map((b) => ({ ...b, taken: 0 }));
  const box: { ctx: Ctx | null } = { ctx: null };
  const probe = defineRules({
    name: 'probe',
    read: () => ({}),
    install({ ctx }) {
      box.ctx = ctx;
      if (o.shore !== undefined) {
        const shore = o.shore;
        ctx.isWater = (x) => x < shore;
      }
      ctx.claimFoes(
        'raider',
        () => boats.map((b) => ({ id: b.id, x: b.x, z: b.z, hits: 9, taken: b.taken, afloat: true, heading: 0 })),
        (id) => void (boats.find((b) => b.id === id)!.taken += 1),
        { moved: (id, x, z) => void Object.assign(boats.find((b) => b.id === id)!, { x, z }) },
      );
      if (o.stone) ctx.claimStone('sealed', o.stone);
      return {};
    },
  });
  const rules = [powers, probe, ...(o.more ?? [])];
  const base = createEmpire(3, null, 0, rules).snapshot() as Record<string, unknown>;
  const e = createEmpire(3, { ...base, chapter: 4, gold: o.gold ?? 5000, ...o.saved }, 0, rules);
  const p = contentOf(e, powers)!;
  const ctx = box.ctx!;
  return { e, p, ctx, boats };
}
