// What the attack scenes share (Fighting 30): her harbour with its yard and ships, more houses, and what guards it. Shell code's
// helper: it works on the throwaway empire's Stage (src/app/lights-ready.ts). Owner: Fighting.

// eslint-disable-next-line no-restricted-imports -- a scene is shell code; the Stage is a type only
import type { Stage } from '@/app/lights-ready';
import { columnIndex, keyX, keyZ, type CellKey } from '@/core/grid';
import { packRuin } from '@/world/damage';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { skyAt } from '@/empire/lights/sky';
import { raise, spotAt } from '../raiders/scenes';
import rules, { type AttackKind } from './town-attack.rules';

type At = { x: number; z: number };

/** The nearest dry land to `from`, toward the fire: where the shore is. */
export function shoreBy(st: Stage, from: At): At {
  const dx = st.fire.x - from.x, dz = st.fire.z - from.z, d = Math.hypot(dx, dz) || 1;
  for (let k = 0; k <= d; k++) {
    const x = Math.floor(from.x + (dx / d) * k), z = Math.floor(from.z + (dz / d) * k);
    if ((st.g.terrain.height[columnIndex(x, z)] ?? 0) > 0) return { x, z };
  }
  return st.fire;
}

/** Houses round the fire, Cannons along the shore by the pier, a Tower behind them (WRITTEN: the blocks they cost). */
export function guarded(st: Stage, pier: At, o: { houses?: number; cannons?: number; towers?: number }): At {
  const shore = shoreBy(st, pier);
  for (let i = 0; i < (o.cannons ?? 0); i++) raise(st, 'cannon', spotAt(st, shore, 1.5 + i * 1.3, 1, pier));
  for (let i = 0; i < (o.towers ?? 0); i++) raise(st, 'tower', spotAt(st, shore, 4 + i * 5, 1, pier), 4, 1);
  for (let i = 0; i < (o.houses ?? 0); i++) raise(st, 'house', spotAt(st, shore, 5 + i * 0.9, 2), 1 + (i % 2), 2);
  return shore;
}

/** Plays on to the middle of the night. */
export function tillNight(st: Stage): void {
  for (let i = 0; i < 4 * 1200 && !(skyAt(st.play).part === 'night' && skyAt(st.play).progress > 0.1); i++) {
    if (i % 40 === 0) st.e.touched(st.play);
    st.tick(0.25);
    const id = st.e.raiding;
    if (id !== null) st.e.raidOver(id, { repelled: true, burnt: 0, stolen: false });
  }
}

/** In the page, once her town is known to the rules: the attack, `lead` seconds from coming in. */
export function comes(lights: Empire | null | undefined, kind: AttackKind, lead: number, o: { rob?: number; by?: string } = {}): void {
  const api = lights && contentOf(lights, rules);
  if (!api || typeof requestAnimationFrame !== 'function') return;
  const from = performance.now();
  const ask = (): void => {
    if (api.come(kind, lead, { had: 3, near: 0.5, ...o }) || performance.now() - from > 30_000) return;
    requestAnimationFrame(ask);
  };
  ask();
}

/** (Fighting 34) In the page, once her town is known to the rules: a brig off her harbour runs with `gold` of hers. */
export function runs(lights: Empire | null | undefined, gold: number): void {
  const api = lights && contentOf(lights, rules);
  if (!api || typeof requestAnimationFrame !== 'function') return;
  const from = performance.now();
  const ask = (): void => {
    if (api.flee('brig', gold) || performance.now() - from > 30_000) return;
    requestAnimationFrame(ask);
  };
  ask();
}

/** `n` of her places broken, what earns first (WRITTEN: as an attack leaves them: src/world/damage.ts stage 2, nothing gone). */
export function breakSome(st: Stage, n: number): void {
  st.look();
  st.tick(1);
  const { shape } = st.look();
  const broken = new Set<number>();
  for (const p of [...st.e.producers()].sort((a, b) => b.rate - a.rate)) {
    if (broken.size >= n) break;
    if (p.kind === 'route' || Math.hypot(keyX(p.at) - st.fire.x, keyZ(p.at) - st.fire.z) > 40) continue;
    const id = shape.structureAt.get(p.at) ?? shape.structureAt.get(Number(p.key.split('@')[1]) as CellKey);
    const cells = id === undefined ? undefined : shape.structures.get(id)?.cells;
    if (id === undefined || !cells || broken.has(id)) continue;
    broken.add(id);
    for (const cell of cells) st.b.edit({ type: 'setRuin', cell, ruin: packRuin({ stage: 2, cause: 'blast' }) });
  }
  st.look();
  st.tick(1);
}
