// What the last battle's scenes share (Fighting 52, 55): her full late fleet at the walled city, its waters open, the wonders lit that
// wake the Great Lighthouse (WRITTEN), and as much of the city broken as the scene begins with.
// eslint-disable-next-line no-restricted-imports
import type { SceneKit } from '@/app/ready/scene';
import { below, inColumnBounds, key, NO_CELL, type CellKey } from '@/core/grid';
import { GEAR } from '@/empire/lights/sea/gear';
import { contentOf } from '@/empire/lights/shared/content';
import { seeWonder } from '@/life/lights/sea/first-sight/first-sight';
import shop from '@/life/lights/sea/shop/shop.rules';
import planesRules, { PLANE_LIST } from '@/life/lights/sky/planes.rules';
import { MID, OUTER, placeOf, type Spot } from '@/life/lights/wonders/great-lighthouse.plan';
import { packRuin } from '@/world/damage';
import fleet from '../fleet/fleet.rules';
import { helmScene, type Ups } from '../foes/grey-navy/grey-patrol.scene';
import { buildingAt, levelsOf, onChart, stands } from './city';
import lastBattle, { FLAGSHIP, WAVES } from './last-battle.rules';
import { LAST_WORKS } from './last-guns';

/** Her late fleet, the first at the helm: guns, a mortar, planes, a missile. */
export const LATE = ['ironclad', 'carrier', 'submersible', 'ironclad', 'galleon', 'frigate', 'frigate'] as const;
export const LATE_UP: Ups = { hull: 3, guns: 3, sails: 3 };
/** Works silenced, by their plan's ids, as the save names their guns. */
export const gunsOfWorks = (ids: readonly string[]): string[] => LAST_WORKS.filter((w) => ids.includes(w.id)).flatMap((w) => w.guns.map((_, i) => `${w.id}-${i}`));
/** A place of the city's own columns, by its bearing and columns from the middle. */
export const cityPlace = (x: number, z: number): Spot => {
  const p = onChart({ x, z });
  return { bearing: (Math.atan2(p.z - MID.z, p.x - MID.x) * 180) / Math.PI, r: Math.hypot(p.x - MID.x, p.z - MID.z) };
};
export interface LastSceneOptions {
  kinds?: readonly string[];
  up?: Ups;
  toward?: Spot;
  won?: true;
  /** Down already: towers and outposts by their ids, the generator, ships by their names. */
  broken?: readonly string[];
  /** Holes blasted through the walls: the city's own columns, and how wide. */
  holes?: readonly (readonly [number, number, number])[];
  /** Where the rest of her fleet lies (the city's own columns); left out: astern of her. */
  lie?: readonly (readonly [number, number])[];
}

export function lastScene(kit: SceneKit, id: string, at: Spot, o: LastSceneOptions = {}): SceneKit['look'] {
  const { st } = kit;
  kit.state.seaWondersSeen = (st.g.plan.wonders ?? []).map((w) => w.id);
  // (Met before: it stands in its colours.)
  const great = st.g.plan.wonders?.find((w) => w.id === 'great-lighthouse');
  if (great) seeWonder(st.field, great);
  const s = st.e.snapshot() as unknown as { relit: { id: string; x: number; z: number }[]; content: Record<string, unknown> };
  for (const l of st.e.lighthouses().filter((q) => q.id.startsWith('wonder-')).slice(0, st.e.lightsLit().need)) if (!s.relit.some((r) => r.id === l.id)) s.relit.push({ id: l.id, x: l.x, z: l.z });
  // (And by then every lighthouse she came by is lit and every town has met her: what the ending's light passes.)
  if (o.won) {
    s.content['last-battle'] = { v: 2, broken: [...WAVES.flatMap((w, n) => w.ships.map((_, i) => `wave-${n}-${i}`)), FLAGSHIP], won: true };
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
  const b = contentOf(st.e, lastBattle)!, gone = o.broken ?? [];
  if (o.lie) {
    const f = contentOf(st.e, fleet), rest = st.e.ships().filter((q) => q.kind !== 'dinghy').slice(1);
    rest.forEach((q, i) => {
      const l = o.lie![i];
      if (l) f?.lay(q.id, onChart({ x: l[0], z: l[1] }).x, onChart({ x: l[0], z: l[1] }).z, r.her.heading);
    });
  }
  b.down([...gunsOfWorks(gone), ...gone.filter((q) => !LAST_WORKS.some((w) => w.id === q))]);
  // (Down in the world too from the first: the page would take each out one after another.)
  st.look();
  const rubble = packRuin({ stage: 3, cause: 'blast' }), w = st.b.world, cells = new Set<CellKey>();
  for (const id of gone) for (const c of (buildingAt(id) ? levelsOf(buildingAt(id)!) : []).flat()) if (stands(w, c)) cells.add(c);
  for (const g of b.again()) for (const c of [g.cell, below(g.cell)]) if (c !== NO_CELL) cells.add(c);
  for (const [hx, hz, wide] of o.holes ?? []) {
    const p = onChart({ x: hx, z: hz }), n = Math.ceil(wide);
    for (let z = Math.floor(p.z) - n; z <= p.z + n; z++) for (let x = Math.floor(p.x) - n; x <= p.x + n; x++) {
      if (!inColumnBounds(x, z) || Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) > wide) continue;
      for (let y = 0; y < 20; y++) if (stands(w, key(x, y, z))) cells.add(key(x, y, z));
    }
  }
  for (const cell of cells) st.b.edit({ type: 'setRuin', cell, ruin: rubble });
  st.look();
  return r.look;
}
/** A list in the page's address (`&broken=citadel-195,citadel-255`), for looking at the battle further on. */
export const asked = (name: string): string[] | undefined => new URLSearchParams(globalThis.location?.search ?? '').get(name)?.split(',').filter(Boolean);
