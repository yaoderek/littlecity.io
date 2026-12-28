// A wonder's guns of blocks as they are seen (Slice 02, item 2), from ./wonder-guns.rules.ts. The guns' rings,
// balls and hits are the duel's own drawing (../duel/duel.show.ts: each gun is an armed foe, its ball leaving from
// its muzzle). What is added here is the blast: every ball a gun fires comes down as the one blast by her ship
// (a spout and a hit), and every strike on a gun is a blast on its tower (../blast/blast.show.ts does both). A gun
// whose tower is rubble but whose cannon still sits up there is knocked down with a little blast of its own, so
// the gun is seen to fall with its tower.
//
// (2026-12-15, Derek: "have cannons actually turn to face you") A standing gun within WGUN.sight of her, while she
// is at the helm, swings round to face her at the town cannon's slew, lifted out of the baked world the way
// ../../../cannon/guns.ts lifts a town's gun; once she is gone it swings back to its rest and is baked in again.
// (World 11) A lookout's guns turn at their own sight, farther (`sight`).

import { hyp } from '@/core/hyp';
import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { compose, multiply, rotationY, translation, type Mat4 } from '@/core/mat4';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { gunsOf as cannonsOf, headingTo, type Gun } from '@/life/cannon/fire';
import { empireOf } from '@/life/lights/empire';
import { seaOf } from '@/life/lights/sea/show';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { appView } from '@/life/lights/view';
import { mischiefOf } from '@/life/mischief/director';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { blastsFrom } from '../blast/blast.show';
import duel from '../duel/duel.rules';
import wreckage from '../wreckage/wreckage.rules';
import wonderGuns, { isWonderGun, WGUN } from './wonder-guns.rules';
import lines from './wonder-guns.lines';
import chainLines from '../../lighthouses/chain.lines';
import { lighthouseName } from '../../lighthouses/chain';
import { addTodos, type TodoLine } from '../../todo';
import { lookingFrom } from '../sight';
import { SLOTS } from '@/world/big/chart';

/** The little blast that brings a lost gun's cannon down off its rubble. */
const KNOCK = 0.5;
/** Radians a second a gun turns (the town cannon's slew). */
const SLEW = 1.4;

const gunsOf = (stage: LifeStage) => {
  const e = empireOf(stage);
  return e ? contentOf(e, wonderGuns) : null;
};

// A gun's ball: a blast where it falls (just over the water, by her ship). (Platform 37) Not where that blast would reach the place's
// own stone: under its walls a fort broke itself. There it is the duel's splash, or the hit on her, alone.
blastsFrom((stage) => {
  const e = empireOf(stage);
  const d = e && contentOf(e, duel), g = gunsOf(stage);
  return d ? d.falls.filter((f) => isWonderGun(f.foe) && !f.stop && !g?.ownNear(f)) : [];
});
// A strike on a gun: a blast on its tower.
blastsFrom((stage) => gunsOf(stage)?.blasts ?? [], null);

/** (Platform 37) The wonders held by their guns alone, with no fight of its own to say what is to be done; and how far past its edge its row is up (columns). */
const HELD = ['sea-wall', 'star-fortress', 'babel'], ROW = 50;

/** The Missions' row by such a wonder: its guns, counted; once they are down, its light (unless that is the chain's next, whose row stands already). */
function row(stage: LifeStage): TodoLine[] {
  const e = empireOf(stage) as (ReturnType<typeof empireOf> & Pick<Empire, 'lighthouses' | 'nextLighthouse'>) | null, g = gunsOf(stage), b = lookingFrom(stage);
  if (!e || !g || !b) return [];
  const slot = SLOTS.find((s) => HELD.includes(s.id) && hyp(s.x - b.x, s.z - b.z) <= s.across / 2 + ROW);
  const of = slot ? g.all.filter((q) => q.wonder === slot.id).length : 0;
  if (!slot || !of) return [];
  // (Its gold waits on the water, a coin turning over it: the nearest of it.)
  const gold = (contentOf(e, wreckage)?.afloat ?? []).filter((w) => w.stays && hyp(w.x - slot.x, w.z - slot.z) <= slot.across).sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z))[0];
  const light = e.lighthouses().find((l) => l.id === `wonder-${slot.id}`), up = g.standing(slot.id).length, name = lighthouseName(e, `wonder-${slot.id}`) ?? '';
  const take: TodoLine[] = gold && !up ? [{ id: 'wonder-gold', text: lines.line('wonder-guns.take'), picture: 'goldblock', at: { x: gold.x, z: gold.z }, hint: lines.line('wonder-guns.gold'), lead: true }] : [];
  if (!light || light.state === 'lit') return take;
  if (up) return [{ id: 'wonder-guns', text: lines.line('wonder-guns.row', { name, n: of - up, of }), picture: 'cannon', at: { x: slot.x, z: slot.z }, hint: lines.line(gold ? 'wonder-guns.gold' : 'wonder-guns.hint'), lead: true, siege: true }];
  if (e.nextLighthouse()?.id === light.id) return take;
  return [...take, { id: 'wonder-guns', text: chainLines.line('chain.goal', { name }), picture: 'lighthouse', at: { x: light.x, z: light.z }, hint: lines.line('wonder-guns.light'), lead: true }];
}

/** A gun turned off its rest: its cannon, where it points now, and its lifted instance. */
interface Turned {
  gun: Gun;
  heading: number;
  h: InstanceHandle | null;
  id: StructureId | null;
}

interface State {
  stage: LifeStage;
  untodo: () => void;
  knocked: WeakSet<object>;
  shape: ShapePlan | null;
  /** The world's cannons by cell (read again when the town changes). */
  cannons: Map<CellKey, Gun> | null;
  turned: Map<CellKey, Turned>;
  m: Mat4;
}

/** Turns `t` toward `want` at the slew; true once it is there. */
function swing(t: Turned, want: number, dt: number): boolean {
  const d = Math.atan2(Math.sin(want - t.heading), Math.cos(want - t.heading));
  const step = SLEW * dt;
  if (Math.abs(d) <= step) {
    t.heading = want;
    return true;
  }
  t.heading += Math.sign(d) * step;
  return false;
}

function bake(t: Turned): void {
  if (!t.h) return;
  t.h.setMatrix(t.h.base);
  t.h.release();
  t.h = null;
  t.id = null;
}

function pose(st: State, t: Turned): void {
  if (!t.h || t.id !== t.gun.id) {
    if (t.h) bake(t);
    t.h = st.stage.liftStructure(t.gun.id);
    t.id = t.h ? t.gun.id : null;
    if (!t.h) return;
  }
  const c = t.gun;
  compose(translation(c.x, 0, c.z), rotationY(c.rest - t.heading), translation(-c.x, 0, -c.z)).forEach((v, i) => (st.m[i] = v));
  t.h.setMatrix(multiply(st.m, t.h.base));
}

export default defineSystem<State>({
  id: 'lights.fighting.wonder-guns',
  order: 45,
  create: (ctx) => ({ stage: ctx.stage, untodo: addTodos(ctx.stage, () => row(ctx.stage)), knocked: new WeakSet(), shape: null, cannons: null, turned: new Map(), m: new Array<number>(16).fill(0) }),
  sync(st, next) {
    // The town changed: every turned gun is baked back (its structure may be a new one) and lifted again next frame.
    st.shape = next.shape;
    st.cannons = null;
    for (const t of st.turned.values()) bake(t);
  },
  update(st, dt) {
    const g = gunsOf(st.stage);
    if (!g) return;
    // (The page handle, for scripts that aim as she does: `window.__lc.wonderGunsOnScreen()`, each standing gun near her
    // on the screen, its tower's strikes taken and armour.)
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.wonderGuns !== g) {
      lc.wonderGuns = g;
      lc.wonderGunsOnScreen = () => {
        const view = appView() as Parameters<typeof seenOnScreen>[0] | undefined;
        const b = seaOf(st.stage)?.voyage.boat;
        return view && b ? g.standing().filter((x) => hyp(x.x - b.x, x.z - b.z) < 40).map((x) => ({ id: x.id, ...g.struck(x.id), p: seenOnScreen(view, [x.x, x.muzzle, x.z]) })) : [];
      };
    }
    for (const l of g.lost) {
      if (st.knocked.has(l)) continue;
      st.knocked.add(l);
      if (l.up !== null) mischiefOf(st.stage).blastNow([keyX(l.up) + 0.5, (keyY(l.up) + 0.5) * CELL_H, keyZ(l.up) + 0.5], KNOCK);
    }
    turn(st, g.standing(), dt);
  },
  dispose(st) {
    st.untodo();
    for (const t of st.turned.values()) bake(t);
    st.turned.clear();
  },
});

/** The standing guns near her turn to her; the rest swing back to their rest and are baked in. */
function turn(st: State, standing: readonly { cell: CellKey; x: number; z: number; sight?: number }[], dt: number): void {
  if (!st.shape) return;
  const voyage = seaOf(st.stage)?.voyage;
  const her = voyage?.helm ? voyage.boat : null;
  if (!her && !st.turned.size) return;
  st.cannons ??= new Map(cannonsOf(st.shape).map((c) => [c.cell, c]));
  const seen = new Set<CellKey>();
  if (her)
    for (const w of standing) {
      if (hyp(w.x - her.x, w.z - her.z) > (w.sight ?? WGUN.sight)) continue;
      const gun = st.cannons.get(w.cell);
      if (!gun) continue;
      seen.add(w.cell);
      let t = st.turned.get(w.cell);
      if (!t) st.turned.set(w.cell, (t = { gun, heading: gun.rest, h: null, id: null }));
      t.gun = gun;
      swing(t, headingTo(gun, her.x, her.z), dt);
      pose(st, t);
    }
  for (const [cell, t] of st.turned) {
    if (seen.has(cell)) continue;
    const gun = st.cannons.get(cell);
    // Fallen, or no longer a cannon: let the world draw what is there.
    if (!gun || !standing.some((w) => w.cell === cell)) {
      bake(t);
      st.turned.delete(cell);
      continue;
    }
    t.gun = gun;
    if (swing(t, gun.rest, dt)) {
      bake(t);
      st.turned.delete(cell);
    } else pose(st, t);
  }
}
