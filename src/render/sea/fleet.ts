// What sails and floats on the open sea (design 8.3, 9.5): the player's skiff, cog and galleon, the
// traders and the raiders' longship, at sea positions, with wakes and lanterns; and the floating
// things. The ships are the game's own parts (src/parts/actors/ships, boats, src/parts/raid): hull,
// sails and yards as the harbour draws them. Each piece has a slot, so the fleet moves them every
// frame without touching a vertex; they ride the swell a little.
//
// At the chart's zoom a ship is a mark on the paper (models.ts chartMarkMesh), as big on the page as a
// thumbnail, so it can be seen and followed along its dotted line.

import type * as THREE from 'three';
import { SEA_Y } from '@/core/grid';
import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Mat4, type Mat4Like } from '@/core/mat4';
import type { Floating, Vessel } from '@/empire/api';
import type { MeshData } from '@/gen/mesh';
import type { Actor } from '@/resolve/plan';
import { sailboatRig } from '@/parts/actors/boats/rig';
import { lateenFrame } from '@/parts/actors/ships/sail.part';
import { rigOf, shipIndex, type ShipKind as PartShip } from '@/parts/actors/ships/rig';
import { LONGSHIP, longshipMesh, longshipSailMesh, longshipYardMesh, oarBankMesh } from '@/parts/raid/longship';
import type { PoolMesh } from '../poolmesh';
import { registriesFor } from '../registries';
import type { SeaHost } from './index';
import { barrelMesh, bottleMesh, chartMarkMesh, coilMesh, crateMesh, fogMesh, gullMesh, rockMesh, sackMesh, serpentHeadMesh, shoalMesh, spoutMesh, whaleMesh, wakeMesh } from './models';

const DEG = Math.PI / 180;
/** Floating things from this id up are the sea's own banks of mist along the edge of the known sea. */
export const MIST_BANK = 1_000_000;

/** One piece of a ship or a floating thing: a mesh in a slot, at a frame relative to its owner. */
interface Piece {
  key: string;
  slot: number;
  /** Where it sits on its owner; recomputed each frame for the moving ones. */
  local: Mat4;
  /** A sail's cloth: furled by squashing toward its yard. */
  cloth?: boolean;
  wake?: boolean;
  mark?: boolean;
  /** Animated by its owner's kind (gulls, the whale's spout, the serpent's coils). */
  role?: string;
  index?: number;
}
interface Owner {
  pieces: Piece[];
  pose: Vessel | Floating;
  ship: boolean;
}

export interface Fleet {
  setVessels(v: readonly Vessel[]): void;
  setFloating(f: readonly Floating[]): void;
  /** Once a frame: poses, the swell, wakes, lanterns; `chart` 0 to 1 turns ships into marks; `zoom` sizes the marks. */
  /** `pxPerCol`: CSS pixels a column of the sea spans on screen now (tiny things are not drawn below a few). */
  frame(seconds: number, chart: number, pxPerCol: number, misty?: (x: number, z: number) => boolean): void;
  dress(fly: boolean): void;
  show(on: boolean): void;
  dispose(): void;
}

/** A ship of the sea as the parts know it: which hull, look and rig. */
function partShip(kind: Vessel['kind']): { ship: PartShip; look: number } | null {
  if (kind === 'cog') return { ship: 'cog', look: 0 };
  if (kind === 'galleon') return { ship: 'galleon', look: 1 };
  if (kind === 'trader') return { ship: 'cog', look: 3 };
  return null;
}

export function createFleet(host: SeaHost): Fleet {
  const materials = new Map<boolean, { mesh: THREE.RawShaderMaterial; overlay: THREE.RawShaderMaterial }>();
  const mats = (fly: boolean) => {
    let m = materials.get(fly);
    if (!m) materials.set(fly, (m = { mesh: host.twin('movers', fly), overlay: host.twin('overlay', fly) }));
    return m;
  };
  const pool: PoolMesh = host.pool(mats(host.wearing().fly).mesh, mats(host.wearing().fly).overlay, false);
  const owners = new Map<string, Owner>();
  const meshes = new Map<string, MeshData>();
  let shown = true;

  const actorMesh = (type: string, variant: string | undefined, params: Record<string, number>): MeshData | null => {
    const k = `a:${type}:${variant}:${JSON.stringify(params)}`;
    let m = meshes.get(k);
    if (m) return m;
    const plan = host.focusShape();
    if (!plan) return null;
    const item = { id: `sea:${k}`, type, variant, params, at: null, rule: 'sea', hash: 0 } as unknown as Actor;
    m = registriesFor(plan).parts.actor(item, { plan }).mesh;
    meshes.set(k, m);
    return m;
  };
  const own = (k: string, make: () => MeshData): MeshData => {
    let m = meshes.get(k);
    if (!m) meshes.set(k, (m = make()));
    return m;
  };

  const add = (o: Owner, key: string, mesh: MeshData, local: Mat4, extra: Partial<Piece> = {}): void => {
    const slot = host.slots.alloc(true);
    pool.pool.put(key, 0, mesh, slot);
    o.pieces.push({ key, slot, local, ...extra });
  };
  const drop = (o: Owner): void => {
    for (const p of o.pieces) {
      pool.pool.remove(p.key);
      host.slots.release(p.slot);
    }
    o.pieces = [];
  };

  /** The pieces of a ship: its hull, its sails and yards, its wake, its chart mark. */
  const build = (o: Owner, v: Vessel): boolean => {
    const id = `v${v.id}`;
    const pieces: [string, MeshData | null, Mat4, Partial<Piece>?][] = [];
    const ps = partShip(v.kind);
    let beam = 0.5;
    if (ps) {
      const rig = rigOf(ps.ship, ps.look);
      beam = rig.halfBeam;
      pieces.push([`${id}:hull`, actorMesh(ps.ship, undefined, { look: ps.look }), translation(0, 0, 0)]);
      rig.sails.forEach((sail, i) => {
        const params = { ship: shipIndex(ps.ship), look: ps.look, sail: i };
        const at = sail.kind === 'lateen' ? compose(translation(...sail.at), lateenFrame(sail)) : translation(...sail.at);
        pieces.push([`${id}:yard${i}`, actorMesh('ship-sail', 'yard', params), at]);
        pieces.push([`${id}:cloth${i}`, actorMesh('ship-sail', 'cloth', { ...params, side: 1 }), at, { cloth: true }]);
      });
    } else if (v.kind === 'skiff') {
      const rig = sailboatRig();
      const k = 1.6;
      beam = 0.25 * k;
      pieces.push([`${id}:hull`, actorMesh('sailboat', undefined, { look: 2 }), scaling(k)]);
      pieces.push([`${id}:main`, actorMesh('boat-sail', 'main', { side: 1, look: 2 }), compose(scaling(k), translation(...rig.gooseneck)), { cloth: true }]);
      pieces.push([`${id}:jib`, actorMesh('boat-sail', 'jib', { side: 1, look: 2 }), compose(scaling(k), translation(...rig.jibTack), rotationX(-rig.jibSlant)), { cloth: true }]);
    } else {
      // The raiders' longship: hull, striped sail on its yard, a bank of oars each side.
      beam = LONGSHIP.halfBeam;
      pieces.push([`${id}:hull`, own('longship', () => longshipMesh(1, 0)), translation(0, 0, 0)]);
      pieces.push([`${id}:yard`, own('longship-yard', () => longshipYardMesh(1)), translation(0, LONGSHIP.yardY, LONGSHIP.mastZ)]);
      pieces.push([`${id}:cloth`, own('longship-sail', () => longshipSailMesh(1)), translation(0, LONGSHIP.yardY, LONGSHIP.mastZ), { cloth: true }]);
      pieces.push([`${id}:oars+`, own('oars+', () => oarBankMesh(1)), translation(0, 0, 0)]);
      pieces.push([`${id}:oars-`, own('oars-', () => oarBankMesh(-1)), translation(0, 0, 0)]);
    }
    if (pieces.some(([, m]) => m === null)) return false;
    pieces.push([`${id}:wake`, own(`wake${beam.toFixed(2)}`, () => wakeMesh(beam)), translation(0, 0, 0), { wake: true }]);
    pieces.push([`${id}:mark`, own(`mark${v.kind}`, () => chartMarkMesh(v.kind !== 'longship' && v.kind !== 'trader')), translation(0, 0, 0), { mark: true }]);
    for (const [key, mesh, local, extra] of pieces) add(o, key, mesh!, local, extra);
    return true;
  };

  /** The pieces of a floating thing. */
  const buildFloat = (o: Owner, f: Floating): void => {
    const id = `f${f.id}`;
    const I = translation(0, 0, 0);
    switch (f.kind) {
      case 'crate': add(o, `${id}`, own('crate', crateMesh), I); break;
      case 'barrel': add(o, `${id}`, own('barrel', barrelMesh), I); break;
      case 'bottle': add(o, `${id}`, own('bottle', bottleMesh), I); break;
      case 'sack': add(o, `${id}`, own('sack', sackMesh), I); break;
      case 'rock': add(o, `${id}`, own('rock', rockMesh), I); break;
      case 'fog': add(o, `${id}`, own('fog', fogMesh), I); break;
      case 'gulls':
        add(o, `${id}:shoal`, own('shoal', shoalMesh), I);
        for (let i = 0; i < 6; i++) add(o, `${id}:gull${i}`, own('gull', gullMesh), I, { role: 'gull', index: i });
        break;
      case 'whale':
        add(o, `${id}`, own('whale', whaleMesh), I, { role: 'whale' });
        add(o, `${id}:spout`, own('spout', spoutMesh), I, { role: 'spout' });
        break;
      case 'serpent':
        add(o, `${id}:head`, own('serpent-head', serpentHeadMesh), I, { role: 'head' });
        for (let i = 0; i < 3; i++) add(o, `${id}:coil${i}`, own('coil', coilMesh), I, { role: 'coil', index: i });
        break;
    }
  };

  const set = (list: readonly (Vessel | Floating)[], ship: boolean): void => {
    const seen = new Set<string>();
    for (const t of list) {
      const k = `${ship ? 'v' : 'f'}${t.id}`;
      seen.add(k);
      let o = owners.get(k);
      const kind = o?.pose.kind;
      if (o && kind !== t.kind) {
        drop(o);
        owners.delete(k);
        o = undefined;
      }
      if (!o) {
        o = { pieces: [], pose: t, ship };
        if (ship ? build(o, t as Vessel) : (buildFloat(o, t as Floating), true)) owners.set(k, o);
        else drop(o);
      }
      o.pose = t;
    }
    for (const [k, o] of owners) {
      if (o.ship === ship && !seen.has(k)) {
        drop(o);
        owners.delete(k);
      }
    }
  };
  // Ships asked for before a plan was there (parts are drawn against one) are built when it is.
  let pendingVessels: readonly Vessel[] | null = null;

  const put = (p: Piece, m: Mat4Like): void => host.slots.setMatrix(p.slot, m);

  return {
    setVessels(v) {
      pendingVessels = v;
      if (host.focusShape()) {
        set(v, true);
        pendingVessels = null;
      }
    },
    setFloating(f) {
      set(f, false);
    },
    frame(t, chart, pxPerCol, misty) {
      const zoom = (pxPerCol * 48) / 900;
      // Below a couple of pixels a column, a barrel or a rock is a speck whose outline crawls as the view moves.
      const specks = pxPerCol < 2.6;
      if (pendingVessels && host.focusShape()) {
        set(pendingVessels, true);
        pendingVessels = null;
      }
      const marks = chart > 0.5;
      // A mark is about 26 CSS pixels long whatever the zoom (zoom 1 is 800 px for 48 columns, give or take).
      const markScale = Math.max(1, 0.9 / Math.max(0.02, zoom));
      for (const o of owners.values()) {
        const pose = o.pose;
        const seed = pose.id * 1.37;
        if (o.ship) {
          const v = pose as Vessel;
          const heave = Math.sin(t * 1.1 + seed) * 0.04;
          const roll = Math.sin(t * 0.8 + seed * 2) * 0.035 * (0.4 + 0.6 * v.sail);
          const pitch = Math.sin(t * 0.95 + seed * 3) * 0.018;
          const base = compose(translation(v.x, SEA_Y + heave, v.z), rotationY(v.heading * DEG + Math.PI), rotationZ(roll), rotationX(pitch));
          const flat = compose(translation(v.x, SEA_Y, v.z), rotationY(v.heading * DEG + Math.PI));
          for (const p of o.pieces) {
            if (p.mark) {
              host.slots.setVisible(p.slot, marks);
              if (marks) put(p, compose(translation(v.x, SEA_Y + 0.3, v.z), rotationY(v.heading * DEG + Math.PI), scaling(markScale)));
              continue;
            }
            host.slots.setVisible(p.slot, !marks && (!p.cloth || v.sail > 0.04) && (!p.wake || v.speed > 0.2));
            if (marks) continue;
            if (p.wake) {
              // Longer the faster she goes; it lies flat on the water.
              put(p, compose(flat, translation(0, 0, -0.6), scaling(1, 1, Math.min(14, 1.2 + v.speed * 1.1))));
              continue;
            }
            // A sail's cloth hangs from its yard: squashed up toward it as it is furled.
            put(p, p.cloth ? compose(base, p.local, scaling(1, Math.max(0.05, v.sail), 1)) : compose(base, p.local));
            host.slots.setParams(p.slot, v.lit === false ? 0 : 1);
          }
          continue;
        }
        const f = pose as Floating;
        // A gentle heave only, no roll: its ring of foam (a hair over the water) must never dip under it.
        const still = f.kind === 'rock' || f.kind === 'gulls' || f.kind === 'fog';
        const bob = still ? 0 : Math.sin(t * 1.4 + seed) * 0.02;
        for (const p of o.pieces) {
          // Nothing afloat shows in the mist (a bank of it, id MIST_BANK and up, is the mist itself).
          const bank = f.id >= MIST_BANK;
          host.slots.setVisible(p.slot, !marks && (bank || (!specks && !misty?.(f.x, f.z))));
          let m: Mat4;
          switch (p.role) {
            case 'gull': {
              const a = t * 0.55 + (p.index! / 6) * Math.PI * 2;
              const r = 2.2 + (p.index! % 2) * 0.9;
              const y = 2.6 + Math.sin(t * 1.3 + p.index!) * 0.35 + (p.index! % 3) * 0.4;
              m = compose(translation(f.x + Math.cos(a) * r, y, f.z + Math.sin(a) * r), rotationY(-a), rotationZ(0.35 + Math.sin(t * 6 + p.index!) * 0.15));
              break;
            }
            case 'whale':
            case 'spout': {
              // Up for a breath, down again: a cycle of sixteen seconds, the spout at the top of it.
              const c = ((t + seed * 5) % 16) / 16;
              const up = Math.sin(Math.min(1, c / 0.6) * Math.PI);
              const y = SEA_Y - 0.9 + up * 1.15;
              const yaw = seed * 0.7 + t * 0.02;
              if (p.role === 'spout') {
                host.slots.setVisible(p.slot, !marks && c > 0.2 && c < 0.42);
                host.slots.setParams(p.slot, 0.55 * Math.sin(((c - 0.2) / 0.22) * Math.PI));
                m = compose(translation(f.x, y + 0.3, f.z), rotationY(yaw), translation(0, 0, 1.4));
              } else m = compose(translation(f.x, y, f.z), rotationY(yaw));
              break;
            }
            case 'coil':
            case 'head': {
              // Three coils and the head along a slow wave, swimming round in a wide circle.
              const k = p.role === 'head' ? -1 : p.index!;
              const along = (k + 1) * 1.7;
              const a = t * 0.05 + seed - along / 9;
              const cx = f.x + Math.cos(a) * 9, cz = f.z + Math.sin(a) * 9;
              const rise = p.role === 'head' ? 0 : Math.sin(t * 1.6 - k * 1.3) * 0.25;
              m = compose(translation(cx, SEA_Y - 0.1 + rise, cz), rotationY(-a));
              break;
            }
            default:
              m = compose(translation(f.x, SEA_Y + bob, f.z), rotationY(seed));
              if (f.kind === 'fog') {
                // A bank of the sea's mist stands tall on the water: from the helm a wall of fog to sail into.
                m = compose(translation(f.x + Math.sin(t * 0.03 + seed) * 2, SEA_Y - 0.3, f.z), rotationY(seed), bank ? scaling(2.4, 3.2, 2.4) : scaling(1));
                host.slots.setParams(p.slot, bank ? 0.5 : 0.62, seed, bank ? 0 : 1, 0);
              }
          }
          put(p, m);
        }
      }
      pool.sync();
      pool.mesh.visible = pool.mesh.visible && shown;
      pool.overlay.visible = pool.overlay.visible && shown;
    },
    dress(fly) {
      pool.mesh.material = mats(fly).mesh;
      pool.overlay.material = mats(fly).overlay;
    },
    show(on) {
      shown = on;
      if (!on) pool.mesh.visible = pool.overlay.visible = false;
    },
    dispose() {
      for (const o of owners.values()) drop(o);
      owners.clear();
      pool.dispose();
      for (const m of materials.values()) {
        m.mesh.dispose();
        m.overlay.dispose();
      }
    },
  };
}
