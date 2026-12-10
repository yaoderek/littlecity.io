// What sails on the open sea (design 8.3, 9.5): the player's skiff, cog and galleon, the traders and
// the raiders' longship, at sea positions, with wakes and lanterns. Nothing else is drawn on the water:
// the floating things (crates, barrels, rocks, fog banks, gulls, whales, serpents) are gone, and a list
// of them handed over is ignored, so the sea stays calm and clean. The ships are the game's own parts (src/parts/actors/ships, boats, src/parts/raid): hull,
// sails and yards as the harbour draws them. Each piece has a slot, so the fleet moves them every
// frame without touching a vertex; they ride the swell a little.
//
// At the chart's zoom a ship is a mark on the paper (models.ts chartMarkMesh), as big on the page as a
// thumbnail, so it can be seen and followed along its dotted line.

import type * as THREE from 'three';
import { SEA_Y } from '@/core/grid';
import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Mat4, type Mat4Like } from '@/core/mat4';
import type { Vessel } from '@/empire/api';
import type { MeshData } from '@/gen/mesh';
import type { Actor } from '@/resolve/plan';
import { sailboatRig } from '@/parts/actors/boats/rig';
import { lateenFrame } from '@/parts/actors/ships/sail.part';
import { rigOf, shipIndex, type ShipKind as PartShip } from '@/parts/actors/ships/rig';
import { LONGSHIP, longshipMesh, longshipSailMesh, longshipYardMesh, oarBankMesh } from '@/parts/raid/longship';
import type { PoolMesh } from '../poolmesh';
import { registriesFor } from '../registries';
import type { SeaHost } from './index';
import { chartMarkMesh, wakeMesh } from './models';

const DEG = Math.PI / 180;

/** One piece of a ship: a mesh in a slot, at a frame relative to its owner. */
interface Piece {
  key: string;
  slot: number;
  /** Where it sits on its owner; recomputed each frame for the moving ones. */
  local: Mat4;
  /** A sail's cloth: furled by squashing toward its yard. */
  cloth?: boolean;
  wake?: boolean;
  mark?: boolean;
}
interface Owner {
  pieces: Piece[];
  pose: Vessel;
}

export interface Fleet {
  setVessels(v: readonly Vessel[]): void;
  /** Once a frame: poses, the swell, wakes, lanterns; `chart` 0 to 1 turns ships into marks; `zoom` sizes the marks. */
  /** `pxPerCol`: CSS pixels a column of the sea spans on screen now. */
  frame(seconds: number, chart: number, pxPerCol: number): void;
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

  const set = (list: readonly Vessel[]): void => {
    const seen = new Set<string>();
    for (const t of list) {
      const k = `v${t.id}`;
      seen.add(k);
      let o = owners.get(k);
      const kind = o?.pose.kind;
      if (o && kind !== t.kind) {
        drop(o);
        owners.delete(k);
        o = undefined;
      }
      if (!o) {
        o = { pieces: [], pose: t };
        if (build(o, t)) owners.set(k, o);
        else drop(o);
      }
      o.pose = t;
    }
    for (const [k, o] of owners) {
      if (!seen.has(k)) {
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
        set(v);
        pendingVessels = null;
      }
    },
    frame(t, chart, pxPerCol) {
      const zoom = (pxPerCol * 48) / 900;
      if (pendingVessels && host.focusShape()) {
        set(pendingVessels);
        pendingVessels = null;
      }
      const marks = chart > 0.5;
      // A mark is about 26 CSS pixels long whatever the zoom (zoom 1 is 800 px for 48 columns, give or take).
      const markScale = Math.max(1, 0.9 / Math.max(0.02, zoom));
      for (const o of owners.values()) {
        const v = o.pose;
        const seed = v.id * 1.37;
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
