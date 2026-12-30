// The enemy's squadrons as they are seen (Fighting 47), drawn from their rules (./squadrons.rules.ts) and nothing else.
//
//   the ships    the Look's (../../warships/warship.draw.ts), each turret where the rules have turned it
//   the blow     every round a ball will fall in lies on the water and closes in time; its gun kicks and smokes, the ball is
//                seen over and down into its round, into the sea or a hull
//   places       a part shot away is thrown off (the drawing's), and what that does to its ship is said
//   its bar      the one health bar, a pip a ship; a great one's turrets still standing beside its hull
//   the words    seen far off; what this kind asks of her as it turns on her; how it ended. The Missions' row while they fight
//
// The rules are told which of them are on her screen (`seen`): none lays a gun from off it. (`window.__lc.warships`.)

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { cannonBallMesh } from '@/life/cannon/art';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { addTodos } from '@/life/lights/todo';
import { appView } from '@/life/lights/view';
import { fly } from '@/life/motion/pose';
import { WARSHIPS } from '@/parts/actors/ships/warships/plan';
import { bossAt, soundAt } from '../../../sound/hooks';
import { addFoeBar } from '../../bar/bar';
import { hitAt, ownEnd, splashAt, warmHits } from '../../blast/hit';
import { WarshipDrawing, type WarshipLook } from '../../warships/warship.draw';
import { Signs } from '../../wonder-fights/signs';
import { BIG, KINDS } from './plan';
import lines from './squadrons.lines';
import squadrons, { MEET, yawOf, type War, type Warships, type WarTold } from './squadrons.rules';

/** Columns from where she looks within which any of it is drawn; seconds a said line stays. */
const NEAR = 170, SAY = 4;

interface State {
  stage: LifeStage;
  fx: Fx;
  signs: Signs;
  ships: Map<string, WarshipDrawing>;
  told: WeakSet<WarTold>;
  /** The boss's music as it stands (−1: none). */
  music: number;
  unbar: (() => void) | null;
  untodo: (() => void) | null;
}

const caption = (st: State, text: string): void => {
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(st.stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'warships', text, x: 0, y: 0, z: 0, life: SAY }, st.stage);
};
const aside = (st: State, text: string): void => void sayAtSea({ ui: 'warships', text, x: 0, y: 0, z: 0, life: SAY }, st.stage);

const lookOf = (p: Readonly<War>, far: number): WarshipLook => {
  const yaw = yawOf(p.heading);
  return {
    id: p.id, i: p.i, kind: p.kind, side: p.side, x: p.x, z: p.z, heading: p.heading, way: p.way, hurt: p.taken / p.of, gone: p.gone, sunk: p.phase === 'sunk', far,
    guns: WARSHIPS[p.kind].guns.map((g, i) => ({ yaw: g.arc ? yaw + p.guns[i]!.yaw : null, raise: p.guns[i]!.raise })),
  };
};

/** A gun goes: its kick and smoke, and its balls over into their round. */
function gunGoes(st: State, d: WarshipDrawing, tl: WarTold): void {
  const i = tl.gun ?? 0, g = d.plan.guns[i]!, one = (tl.barrel ?? -1) >= 0, great = g.tube > 1.2, size = great ? 1.1 + g.tube * 0.35 : 1.1;
  d.fired(i, one ? tl.barrel : undefined);
  const spread = one ? 0 : (g.at[0] === 0 ? KINDS[d.plan.kind].fires.r : (KINDS[d.plan.kind].light?.r ?? 1)) * 0.5;
  for (let b = 0; b < (one ? 1 : g.barrels); b++) {
    const a = d.muzzle(i, one ? tl.barrel : b), turn = tl.at * 7 + b * 2.2, x = tl.x + (g.barrels > 1 ? Math.sin(turn) * spread : 0), z = tl.z + (g.barrels > 1 ? Math.cos(turn) * spread : 0), dx = x - a.x, dz = z - a.z, D = Math.hypot(dx, dz);
    st.fx.play('ball', cannonBallMesh, MEET.flies, (u, m) => void fly(a.x + dx * u, a.y + (SEA_Y - a.y) * u + Math.sin(u * Math.PI) * (0.6 + D * 0.13), a.z + dz * u, 0, 0, 0, size, m));
  }
  soundAt(st.stage, 'cannon', d.place('middle'), { gain: great ? 1.2 + g.tube * 0.12 : 0.85, rate: great ? 0.95 - g.tube * 0.12 : 1.15 });
}

function sayTold(st: State, h: Warships): void {
  for (const tl of h.told) {
    if (st.told.has(tl)) continue;
    st.told.add(tl);
    const at = { x: tl.x, z: tl.z }, d = tl.id ? st.ships.get(tl.id) : undefined, great = tl.kind === 'battleship' || tl.kind === 'cruiser';
    switch (tl.what) {
      case 'sail':
        aside(st, lines.line(h.now?.side === 'iron' ? 'warships.sail-iron' : 'warships.sail-red'));
        break;
      case 'horn': {
        // (Of all that sail together, the greatest is what she must know of.)
        // (Fighting 54: what casts off to join them is a horn only.)
        const joins = !!h.now?.ships.some((p) => p.berth && p.id === tl.id) && h.now.ships[0]!.id !== tl.id, lead = joins ? tl.kind! : (h.now?.ships[0]?.kind ?? tl.kind!);
        soundAt(st.stage, 'horn', at, { gain: 1.4, rate: lead === 'battleship' ? 0.6 : lead === 'cruiser' ? 0.75 : BIG.has(lead) ? 0.9 : 1.3 });
        if (!joins) caption(st, lines.line(`warships.horn-${lead}`));
        break;
      }
      case 'blow':
        if (tl.her && tl.first) caption(st, lines.line('warships.blow'));
        break;
      case 'gun':
        if (d) gunGoes(st, d, tl);
        break;
      case 'ball':
        hitAt(st.fx, st.stage, at.x, SEA_Y + 0.6, at.z, great ? { kill: true } : {});
        soundAt(st.stage, 'hit-wood', at, { gain: great ? 1.4 : 1 });
        break;
      case 'splash':
        splashAt(st.fx, st.stage, at.x, at.z, tl.kind === 'battleship' ? 2.2 : great ? 1.6 : 1);
        soundAt(st.stage, 'splash', at, { gain: great ? 1.1 : 0.7, rate: great ? 0.8 : 1 });
        break;
      case 'part': {
        // (Its blast, and how the part comes off, are the drawing's: ../../warships/warship.draw.ts.)
        soundAt(st.stage, 'crumble', at, { gain: 1.2 });
        const what = tl.part!.startsWith('funnel') ? 'funnel' : tl.part!.startsWith('mast') ? 'mast' : tl.part === 'bridge' ? 'bridge' : tl.part!.startsWith('turret') ? 'turret' : null;
        if (what) caption(st, lines.line(`warships.${what}`));
        break;
      }
      case 'sunk':
        soundAt(st.stage, 'sinking', at, { gain: BIG.has(tl.kind!) ? 1.3 : 0.7 });
        // (Its end is the drawing's own, blasts and all: ../../warships/death.ts.)
        break;
      case 'won':
        caption(st, lines.line('warships.won'));
        break;
      case 'fled':
        aside(st, lines.line('warships.fled'));
        break;
      default:
        break;
    }
  }
}

/** Which of them are on her screen now. */
function tellSeen(h: Warships): void {
  const view = appView() as (Parameters<typeof seenOnScreen>[0] & { getEyeCamera?(): unknown }) | undefined, c = view?.canvas;
  if (!h.now || !view || !c) return;
  for (const p of h.now.ships) {
    const [x, y] = seenOnScreen(view, [p.x, SEA_Y + 0.8, p.z]);
    h.seen(p.id, !view.getEyeCamera?.() || (x > -40 && y > -60 && x < c.clientWidth + 40 && y < c.clientHeight + 40));
  }
}

export default defineSystem<State>({
  id: 'lights.fighting.warships',
  order: 45,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), signs: new Signs(ctx.stage), ships: new Map(), told: new WeakSet(), music: -1, unbar: null, untodo: null }),
  update(st, dt, signals) {
    const e = empireOf(st.stage), h = e ? contentOf(e, squadrons) : null;
    if (!h) return;
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.warships !== h) {
      lc.warships = h;
      warmHits(st.fx);
      ownEnd(st.stage, 'warships', (x, z) => !!h.now?.ships.some((p) => p.phase === 'sunk' && Math.hypot(p.x - x, p.z - z) < WARSHIPS[p.kind].long / 2 + 1));
    }
    const now = h.now, her = seaOf(st.stage)?.voyage.boat;
    tellSeen(h);
    st.signs.begin();
    const live = new Set<string>();
    for (const p of [...(now?.ships ?? []), ...h.asleep]) {
      const far = her ? Math.hypot(p.x - her.x, p.z - her.z) : 0;
      if (far > NEAR) continue;
      let d = st.ships.get(p.id);
      if (p.phase === 'sunk' && (!d || d.sink >= 1)) continue;
      const look = lookOf(p, far);
      if (!d) st.ships.set(p.id, (d = new WarshipDrawing(st.stage, look)));
      live.add(p.id);
      d.draw(look, dt, signals);
      for (const b of [p.blow, p.light]) if (b) for (const f of b.falls) if (!f.down) st.signs.mark(f.x, f.z, f.r, Math.min(1, b.pt / f.at));
    }
    sayTold(st, h);
    for (const [id, d] of st.ships) {
      if (live.has(id)) continue;
      d.release();
      st.ships.delete(id);
    }
    st.signs.end();
    st.fx.step(dt);

    // (The boss's music for the great ones, once a shot has told.)
    const great = now?.roused && !now.ending ? now.ships.find((p) => BIG.has(p.kind) && p.phase !== 'sunk' && p.taken > 0) : undefined, up = great ? great.taken : -1;
    if (up !== st.music) {
      if (great) bossAt(st.stage, 'warships', { nearly: great.taken / great.of });
      else bossAt(st.stage, 'warships', null, now?.ending === 'won');
      st.music = up;
    }
    // (Fighting 55: of ships sent out by a great battle, its own line speaks.)
    st.untodo ??= addTodos(st.stage, () => {
      const q = h.now, p = q?.roused && !q.ending && !q.sent ? q.ships.find((x) => x.phase !== 'sunk') : undefined;
      return p ? [{ id: 'warships', text: lines.line('warships.mission'), picture: 'cannon', at: { x: p.x, z: p.z }, hint: lines.line(BIG.has(p.kind) ? 'warships.hint' : 'warships.hint-fast'), lead: true }] : [];
    });
    st.unbar ??= addFoeBar(st.stage, () => {
      const q = h.now;
      if (!q?.roused || q.ending === 'fled') return null;
      return {
        id: 'warships',
        ships: q.ships.map((p) => {
          const turrets = Object.keys(p.parts).filter((k) => k.startsWith('turret')), left = turrets.filter((k) => !p.gone.includes(k)).length;
          return {
            id: p.id, name: lines.line(`warships.${p.kind}`), x: p.x, z: p.z, left: p.of - p.taken, of: p.of, sunk: p.phase === 'sunk', away: p.phase === 'run',
            ...(turrets.length ? { part: { id: 'turrets', left, of: turrets.length, gone: left === 0 } } : {}),
          };
        }),
      };
    });
  },
  dispose(st) {
    for (const d of st.ships.values()) d.release();
    st.ships.clear();
    st.signs.release();
    st.fx.release();
    bossAt(st.stage, 'warships', null);
    st.unbar?.();
    st.untodo?.();
  },
});
