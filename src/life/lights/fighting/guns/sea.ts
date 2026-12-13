// A sea for the weapons' tests (order 08a): her gun's rules and one target foe, her boat mended, ten ticks a second
// with her told where she is before each. Tests only.
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, defineRules, type ContentRules } from '@/empire/lights/shared/content';
import gun, { type GunHer } from '@/life/lights/sea/acts/gun.rules';

export const HER = { x: 100, z: 100 };

/** A point `d` columns from her at `deg` off her bow (heading 0: her bow to −z). */
export const off = (deg: number, d: number, heading = 0): { x: number; z: number } => {
  const a = ((heading + deg) * Math.PI) / 180;
  return { x: HER.x - Math.sin(a) * d, z: HER.z - Math.cos(a) * d };
};

export function gunSea(o: { gun?: Record<string, unknown>; craft?: GunHer['craft']; seed?: number; saved?: Record<string, unknown>; more?: readonly ContentRules[] } = {}) {
  const seed = o.seed ?? 3;
  const target = { x: 0, z: 0, heading: 0 as number | null, taken: 0, hits: 99 };
  const struck: string[] = [];
  const foe = defineRules({
    name: 'target',
    read: () => ({}),
    install({ ctx }) {
      ctx.claimFoes('target', () => [{ id: 'target-1', x: target.x, z: target.z, hits: target.hits, taken: target.taken, afloat: true, heading: target.heading }], (id) => {
        struck.push(id);
        target.taken++;
      });
      return {};
    },
  });
  const rules = [gun, foe, ...(o.more ?? [])];
  const base = createEmpire(seed, null, 0, rules).snapshot() as Record<string, unknown>;
  const content = { gun: { fitted: true, shots: 0, ...o.gun }, ...((o.saved?.content as object) ?? {}) };
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, gold: 1000, ...o.saved, content }, 0, rules);
  const g = contentOf(e, gun)!;
  const her = { ...HER, heading: 0, craft: o.craft ?? ({ kind: 'first', ship: null } as GunHer['craft']) };
  let play = 0;
  e.tick(0, 0);
  /** Seconds of play, ten ticks a second, her told where she is before each. */
  const run = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      g.her(her);
      play = Math.round((play + 0.1) * 10) / 10;
      e.tick(play * 1000, play);
    }
    g.her(her);
  };
  const put = (p: { x: number; z: number }): void => void Object.assign(target, p);
  g.her(her);
  return { e, g, her, target, struck, run, put };
}

/** She lies on her berth (a made-up one: the rule is `offPier`'s, tested in gun.test.ts against the game's own berth). */
export const atPier = { x: 50, z: 50, helm: false, berth: { x: 50, z: 50 } };
