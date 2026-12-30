// What the last battle's scenes share (Fighting 52): her full late fleet at the ring, its waters open, the wonders lit that wake
// the Great Lighthouse (WRITTEN), and as much of the ring broken as the scene begins with.
// eslint-disable-next-line no-restricted-imports
import type { SceneKit } from '@/app/ready/scene';
import { below, NO_CELL } from '@/core/grid';
import { GEAR } from '@/empire/lights/sea/gear';
import { contentOf } from '@/empire/lights/shared/content';
import { seeWonder } from '@/life/lights/sea/first-sight/first-sight';
import shop from '@/life/lights/sea/shop/shop.rules';
import planesRules, { PLANE_LIST } from '@/life/lights/sky/planes.rules';
import { MID, OUTER, placeOf, type Spot } from '@/life/lights/wonders/great-lighthouse.plan';
import { packRuin } from '@/world/damage';
import { helmScene, type Ups } from '../foes/grey-navy/grey-patrol.scene';
import lastBattle, { WARDS, WAVES } from './last-battle.rules';
import { LAST_WORKS } from './last-guns';
import { cellsOf, THINGS } from './things';

/** Her late fleet, the first at the helm: every way through the wall is among them (guns, a mortar, planes, a missile). */
export const LATE = ['ironclad', 'carrier', 'submersible', 'ironclad', 'galleon', 'frigate', 'frigate'] as const;
export const LATE_UP: Ups = { hull: 3, guns: 3, sails: 3 };
/** Works silenced, by their plan's ids, as the save names their guns. */
export const gunsOfWorks = (ids: readonly string[]): string[] => LAST_WORKS.filter((w) => ids.includes(w.id)).flatMap((w) => w.guns.map((_, i) => `${w.id}-${i}`));

export function lastScene(kit: SceneKit, id: string, at: Spot, o: { kinds?: readonly string[]; up?: Ups; broken?: readonly string[]; toward?: Spot; won?: true } = {}): SceneKit['look'] {
  const { st } = kit;
  kit.state.seaWondersSeen = (st.g.plan.wonders ?? []).map((w) => w.id);
  // (Met before: it stands in its colours.)
  const great = st.g.plan.wonders?.find((w) => w.id === 'great-lighthouse');
  if (great) seeWonder(st.field, great);
  const s = st.e.snapshot() as unknown as { relit: { id: string; x: number; z: number }[]; content: Record<string, unknown> };
  for (const l of st.e.lighthouses().filter((q) => q.id.startsWith('wonder-')).slice(0, st.e.lightsLit().need)) if (!s.relit.some((r) => r.id === l.id)) s.relit.push({ id: l.id, x: l.x, z: l.z });
  // (The ring's own squadrons are sunk too: only the light is left.)
  // (And by then every lighthouse she came by is lit and every town has met her: what the ending's light passes.)
  if (o.won) {
    s.content['last-battle'] = { act: 4, broken: [], hurt: {}, waves: WAVES.length, wards: WARDS.length };
    for (const l of st.e.lighthouses()) if (l.id !== 'great' && !s.relit.some((r) => r.id === l.id)) s.relit.push({ id: l.id, x: l.x, z: l.z });
    for (const t of Object.values((s as unknown as { towns?: Record<string, { met: boolean; standing: number }> }).towns ?? {})) Object.assign(t, { met: true, standing: Math.max(60, t.standing) });
  }
  // (A captain so far on has met the kraken.)
  s.content.kraken = { ...(s.content.kraken as object), sails: 9, warned: true };
  st.e = st.fresh(s as unknown as Record<string, unknown>);
  const p = placeOf(at), kinds = asked('fleet') ?? o.kinds ?? LATE;
  const r = helmScene(kit, id, kinds, p, o.toward ? placeOf(o.toward) : MID, o.up ?? LATE_UP);
  if (!r) return kit.look;
  st.field.look(MID.x, MID.z, OUTER.out + 70);
  st.e.addSeaLight({ id: 'wonder:great-lighthouse', x: MID.x, z: MID.z, reach: OUTER.out + 70 });
  st.look();
  st.grant({ gold: GEAR.mortar.unlock + GEAR.mortar.price * 4 + 60000, blocks: 4000 });
  const sh = contentOf(st.e, shop);
  sh?.unlock('mortar');
  for (const q of st.e.ships()) if (q.kind === 'ironclad') sh?.buy('mortar', q.id);
  if (kinds.includes('carrier')) {
    for (const k of PLANE_LIST) contentOf(st.e, planesRules)!.build(k);
    contentOf(st.e, planesRules)!.choose('biplane');
    contentOf(st.e, planesRules)!.learnt();
  }
  const b = contentOf(st.e, lastBattle)!;
  if (o.broken) b.down([...gunsOfWorks(o.broken), ...o.broken.filter((q) => THINGS.some((g) => g.id === q))]);
  // (Down in the world too from the first: the page would take each out one after another.)
  st.look();
  const left = b.again(), rubble = packRuin({ stage: 3, cause: 'blast' });
  for (const cell of [...left.things.flatMap((t) => cellsOf(st.b.world, t)), ...left.guns.flatMap((g) => [g.cell, below(g.cell)].filter((c) => c !== NO_CELL))]) st.b.edit({ type: 'setRuin', cell, ruin: rubble });
  st.look();
  return r.look;
}
/** A list in the page's address (`&broken=citadel-195,citadel-255`), for looking at the battle further on. */
export const asked = (name: string): string[] | undefined => new URLSearchParams(globalThis.location?.search ?? '').get(name)?.split(',').filter(Boolean);
