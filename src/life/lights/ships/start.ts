// The player's shipyards and ships, put together for the shell (CONTRACTS Stage 4). Owner: Ships.
//
// The shell (src/app/main.ts, marked) calls `startShips` once the empire, its jobs, the sea and the interface are
// up, `frame(dt)` once a frame and `dispose()` with the empire. It:
//
//   - tells the base game's shipyard what the player paid for (./hooks.ts, ./director.ts): in Empire a yard builds
//     nothing by itself; the hull grows on the slip at the rules' pace and is launched on their word;
//   - gives the town's life what to draw of the ships afloat (./show.ts, ./fleet.system.ts): her route over open
//     water from the player's quay (the towns' trader's landing) to a friendly town's pier;
//   - registers the taps: a shipyard opens its card, a ship of the player's hers (the Ships owner's cards,
//     src/ui/lights/shipyard.ts, through `openYard` / `openShip`);
//   - (Sea 37) a skiff is a ship like any other: the sea's own voyage has her helm. She had a voyage of her own, a
//     second owner of where she lay, and no mooring at all; an old save's place for her is told to her fleet, once;
//   - marks the map: each ship on a route as a small hull where she is, her route a faint dotted line;
//   - (Sea 22) a launch: her name on a plate as she splashes in and one line offering her helm (./launch-plate.ts);
//     `helm(id)` takes any idle ship's helm, every kind (the sea's own voyage, as her pier's tag does).
//
// Kept with the empire (`state.ships`): where each idle ship lies ('yard' or 'quay') and (an old save) the skiff's place.

import { canvasBox, under } from '@/life/lights/boxes';
import { CELL_H, key, keyX, keyY, keyZ, SEA_Y } from '@/core/grid';
import type { World } from '@/core/world';
import { isBoathouse, type Empire, type Yard } from '@/empire/lights-api';
import { t } from '@/i18n';
import type { EmpireJobs } from '@/empire/jobs';
import { askHelm } from '@/empire/jobs/helm';
import { headingOf, type SeaWind } from '@/empire/voyage/sailing';
import { sweep, type Voyage, type VoyageField } from '@/empire/voyage/voyage';
import { seaBuilt } from '@/empire/voyage/solid';
import type { TownView } from '@/render/api';
import { flatStart } from '@/render/sea/plan';
import { raidsOf } from '@/life/raid/raids';
import { anchorOf, launchedOn, onSlip, type ShipyardChain } from '@/life/town/chains/shipyard';
import type { WorldPlan } from '@/world/big/empire-world';
import { landDistance } from '@/world/big/finds';
import { traderWay } from '@/world/big/towns';
import { addTapTargets, hitSphere, type TapTarget } from '../taps';
import { PART_OF } from '@/empire/lights/sea/yard';
import { rayBox, YardHover, yardBoxes, yardHit, yardOnScreen, type Pointed } from './yard-hover';
import { isGun } from '@/core/guns';
import { landingFor, openBy, type Landing } from '../towns/landing';
import { Director } from './director';
import { fleetOf } from './fleet.system';
import { dockShips, dockSquares, type DockShip } from './dock';
import { contentOf } from '@/empire/lights/shared/content';
import fleetRules from '../fighting/fleet/fleet.rules';
import attackRules from '../fighting/town-attack/town-attack.rules';
import { seaOf } from '../sea/show';
import { hoveredShip, setShipTap } from '../fighting/fleet/pier-helm';
import { attackLamps } from '../fighting/town-attack/acting';
import { startLaunches } from './launch-plate';
import { setYardHooks } from './hooks';
import { pieceYardsOf } from './piece-geo';
import { useShips, type ShipsShow } from './show';
import wayLines from './way.lines';
import { rdp } from '@/render/tiles/rdp';
import { cellsOfKind } from '@/world/standing';

/** Below this zoom (or once the flat map takes over) the view is a map. */
const MAP_ZOOM = 0.5;

export interface ShipsHost {
  view: TownView;
  parent: HTMLElement;
  plan: WorldPlan;
  height: Uint8Array;
  material: Uint8Array;
  empire: Empire;
  /** The light field (what ships under way explore). */
  field: VoyageField;
  /** Clear by the player's own light (where her crew may step ashore). */
  landClear(x: number, z: number): boolean;
  world(): World;
  /** The record's state: kept in `state.ships`. */
  state: Record<string, unknown>;
  keep(): void;
  /** The jobs' frame: the helm. */
  jobs: EmpireJobs;
  wind(x: number, z: number): SeaWind;
  /** A tap on a shipyard, or on a ship of the player's (the cards'). */
  openYard?(key: string): void;
  openShip?(id: number): void;
  /** (Slice 05) A click on a dock where a ship of hers lies: the dock card on her, beside the dock square. */
  openDock?(ship: 'first' | number, at: { x: number; y: number; z: number } | null): void;
  /** (Home 41) The guide asks her to take the helm now: a finger's tap on a ship does that, not her card. */
  helmAsked?(): boolean;
  /** The interface is put away, or a job has the view. */
  busy(): boolean;
  /** (Home 30) A piece is in hand: the yard does not glow for its card. */
  held?(): boolean;
  /** (Home 30) The guide's note asks for the new ship's helm now (./launch-plate.ts). */
  told?(): boolean;
  /** The visiting trader's cog while she is under way (the Towns owner's), or null. */
  trader?(): { x: number; z: number } | null;
  /**
   * Nations (Stage 5a, marked): other people's ships under way (a nation's longships on an assault): they part the
   * cloud round them as any ship does while near the view, but explore nothing for the player.
   */
  others?(): readonly { x: number; z: number; heading?: number }[];
}

/** Columns either side of a ship's track that she explores for good, and her live clearing's reach. */
export const SHIP_SIGHT = 8;
/** At most this many ships besides the boat have a live clearing (the view's own limit). */
export const LAMPS = 3;
/** (Fighting 34) Columns the ship running off with her gold parts the cloud: wide, so she sees which way it goes. */
const THIEF_SIGHT = 15;

/** The ships to give a live clearing: under way, the nearest the view's middle first, at most LAMPS. */
export function nearestLamps<T extends { x: number; z: number }>(ships: readonly T[], cx: number, cz: number, n = LAMPS): T[] {
  return [...ships].sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)).slice(0, n);
}

export interface Ships {
  readonly director: Director;
  frame(dt: number): void;
  /** Takes a ship's helm (false: not now). */
  helm(id: number): boolean;
  /** Over a yard's slip (its card stands beside it), or null. */
  yardTop(key: string): { x: number; y: number; z: number } | null;
  /** How many cells long a yard's slip is drawn, or null. */
  slip(key: string): number | null;
  /** A ship's masthead, or null. */
  shipTop(id: number): { x: number; y: number; z: number } | null;
  /** (Slice 05) Her ships and where each is (the dock card's list), first boat first. */
  dockShips(): DockShip[];
  /** (Sea 34) How many ships the dock card lists (cheap: not where each lies), for the yard's "Your fleet (3)". */
  fleetCount(): number;
  /** (Slice 05) Over a ship of hers (the first boat too), or null. */
  topOf(ship: 'first' | number): { x: number; y: number; z: number } | null;
  /** (Slice 05) Take any ship's helm, the first boat's too (false: not now). */
  helmOf(ship: 'first' | number): boolean;
  /** (Sea 29) The ship of hers glowing under the pointer in the builder's view (null: none). */
  hovered(): 'first' | number | null;
  /** (Sea 34) The yard glowing under the pointer in the builder's view ('' none). */
  readonly yardHovered: string;
  /** (Sea 34) Where a yard is drawn on the screen with its next part's pale squares (CSS pixels), or null. */
  yardRect(key: string): { x0: number; y0: number; x1: number; y1: number } | null;
  /** (Sea 19c) Her card's line when her route is built across from shore to shore (she waits at her berth), or null. */
  way(id: number): string | null;
  /** The map's marks layer (tests). */
  readonly layer: HTMLElement;
  /** The view is the map now (the cards close). */
  readonly onMap: boolean;
  dispose(): void;
}

interface Kept {
  lying?: Record<number, 'yard' | 'quay'>;
  /** (Sea 47) Exactly where (./show.ts `places`). */
  places?: Record<number, { x: number; z: number; yaw: number; berth: boolean }>;
  /** (A scene's) Ships opened under way: how far along their routes. */
  under?: Record<number, number>;
  /** (An old save's) Where a skiff's own voyage left her. */
  skiff?: { id: number; x: number; z: number; heading: number };
}

export function startShips(host: ShipsHost): Ships {
  const { view, empire, plan } = host;
  const size = plan.size;
  const kept: Kept = (host.state.ships && typeof host.state.ships === 'object' ? host.state.ships : (host.state.ships = {})) as Kept;
  kept.lying ??= {};
  if (!kept.places || typeof kept.places !== 'object') kept.places = {};
  const director = new Director(empire);
  setYardHooks(view.stage, director.hooks);

  // ── the sea: what stands at the water's level, the quay ──
  let world = host.world();
  let atSea: Set<number> | null = null, atSeaFrom: readonly number[] | null = null;
  const builtNow = seaBuilt(host.height, size, false);
  let quayAt: { world: World; q: Landing | null } | null = null;
  const seaBlocks = (): Set<number> => {
    const w = host.world();
    if (atSea && w === world) return atSea;
    world = w;
    quayAt = null;
    // (Platform 33) The same set while nothing on the water changed: the ways are not worked out again for a house.
    const from = builtNow(w);
    if (atSea && from === atSeaFrom) return atSea;
    atSeaFrom = from;
    // (Sea 19) Everything built on the water, at any height: kept off by the ways.
    atSea = new Set(from);
    return atSea;
  };
  const towns = plan.towns ?? [];
  const docks = (): Set<number> => {
    const out = new Set<number>();
    for (const c of cellsOfKind(host.world(), 'dock')) if (keyY(c) === 0 && !towns.some((t) => Math.hypot(keyX(c) - t.x, keyZ(c) - t.z) <= 14)) out.add(keyX(c) + keyZ(c) * size);
    return out;
  };
  // (Worked out only when a ship sets out on a route: it reads the whole sea, never on an edit.)
  const quay = (): Landing | null => {
    const sea = seaBlocks();
    if (quayAt && quayAt.world === world) return quayAt.q;
    quayAt = { world, q: landingFor(plan, host.height, sea, host.landClear, docks(), undefined, (towns[0] && openBy(size, host.height, sea, towns[0].berth)) ?? undefined) };
    return quayAt.q;
  };

  /** (Home 18) Off the end of a settlement's pier: the water beside its Docks with the most open water round it. */
  const pierEnd = (id: string): { x: number; z: number } | null => {
    const h = empire.realm?.harbours().find((x) => x.id === id);
    if (!h) return null;
    const sea = seaBlocks(), all = docks();
    const open = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size && host.height[x + z * size] === 0 && !sea.has(x + z * size);
    const from = [...all].map((c) => ({ x: c % size, z: Math.floor(c / size) })).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
    if (!from) return null;
    const seen = new Set([from.x + from.z * size]), q = [from];
    let best: { x: number; z: number } | null = null, most = 0;
    for (let i = 0; i < q.length && i < 80; i++)
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const x = q[i]!.x + dx, z = q[i]!.z + dz, c = x + z * size;
        if (seen.has(c)) continue;
        seen.add(c);
        if (all.has(c)) q.push({ x, z });
        else if (open(x, z)) {
          let n = 0;
          for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (open(x + a, z + b)) n++;
          if (n > most) [most, best] = [n, { x: x + 0.5, z: z + 0.5 }];
        }
      }
    return best;
  };

  // ── ships under way part the cloud: their tracks explored for good, a live clearing round the nearest three ──
  const tracks = new Map<string, { x: number; z: number }>();
  let exploredAt = 0;
  let lampsKey = '';
  const partCloud = (dt: number): void => {
    const movers: { id: string; x: number; z: number; heading?: number }[] = [];
    for (const s of fleetOf(view.stage)) {
      if (s.doing === 'lying') continue;
      movers.push({ id: `s${s.id}`, x: s.x, z: s.z, heading: headingOf(Math.sin(s.yaw), Math.cos(s.yaw)) });
    }
    // Down the ways and coming to rest (the yard's own drawing until she is handed over).
    for (const l of launchedOn(view.stage)) if (l.ship >= 0 && l.phase !== 'gone') movers.push({ id: `l${l.ship}`, x: l.pose.x, z: l.pose.z, heading: headingOf(Math.sin(l.pose.yaw), Math.cos(l.pose.yaw)) });
    const tr = host.trader?.();
    if (tr) movers.push({ id: 'trader', x: tr.x, z: tr.z });
    const v0 = host.field.version;
    // (Nations, Stage 5a: their ships part the cloud while near, never sweep the player's explored ground.)
    const theirs = (host.others?.() ?? []).map((m, i) => ({ id: `n${i}`, ...m }));
    for (const m of movers) {
      const was = tracks.get(m.id) ?? null;
      if (was && Math.hypot(m.x - was.x, m.z - was.z) < 1) continue;
      sweep(host.field, was, m, SHIP_SIGHT);
      tracks.set(m.id, { x: m.x, z: m.z });
    }
    for (const id of [...tracks.keys()]) if (!movers.some((m) => m.id === id)) tracks.delete(id);
    // Kept with the empire's seen mask (as the boat's track is), every few seconds while it grows.
    exploredAt += dt;
    if (host.field.version !== v0 && exploredAt > 3) {
      exploredAt = 0;
      host.keep();
    }
    const [cx, , cz] = view.getCamera().target;
      // (Slice 08: those of an attack on her town before any other.)
    const near: { x: number; z: number; reach: number; heading?: number }[] = [...attackLamps(view.stage), ...nearestLamps([...movers, ...theirs].filter((m) => Math.hypot(m.x - cx, m.z - cz) < 140), cx, cz).map((m) => ({ x: m.x, z: m.z, ...(m.heading !== undefined ? { heading: m.heading } : {}), reach: SHIP_SIGHT }))].slice(0, LAMPS);
    // The ship that has her gold comes first, wherever the view is: never lost in the cloud while it runs, nor as it sinks.
    const loot = empire ? contentOf(empire, attackRules)?.now?.loot : null;
    if (loot?.ship && loot.end !== 'lost') {
      near.unshift({ x: loot.x, z: loot.z, heading: loot.heading, reach: THIEF_SIGHT });
      near.length = Math.min(LAMPS, near.length);
    }
    const key = near.map((m) => `${m.x.toFixed(2)},${m.z.toFixed(2)}`).join('|');
    if (key !== lampsKey) {
      lampsKey = key;
      view.setLamps?.(near);
    }
  };

  // (Sea 37) An older save's skiff, left lying where her own voyage had her: her fleet has her there, moored, so she stays.
  if (kept.skiff) {
    const k = kept.skiff, f = contentOf(empire, fleetRules);
    if (f?.ships().some((x) => x.ship === k.id && !x.out)) f.tie(k.id, k.x, k.z, k.heading);
    delete kept.skiff;
  }

  const pieceYards = pieceYardsOf();
  const show: ShipsShow = {
    director,
    berthOf: (id) => towns.find((t) => t.id === id)?.berth ?? pierEnd(id),
    quay,
    way: (from, to) => traderWay(host.height, size, seaBlocks(), from, to, landDistance(host.height, size)),
    open: (x, z) => x >= 0 && z >= 0 && x < size && z < size && host.height[x + z * size]! <= 0,
    size,
    lit: (x, z) => host.landClear(Math.floor(x), Math.floor(z)),
    lying: kept.lying,
    places: kept.places,
    ...(kept.under ? { under: kept.under } : {}),
    keep: () => host.keep(),
    pieceYards: () => pieceYards(director.yards),
  };
  useShips(view.stage, show);

  // ── the yards as the base game's chain has them ──
  const yardGeo = (key: string) => {
    const anchor = Number(key.slice(key.indexOf('@') + 1));
    const chain = raidsOf(view.stage).board?.chains.find((c) => c.id === 'shipyard') as ShipyardChain | undefined;
    return chain?.yards.find((o) => !o.dead && anchorOf(o.geo) === anchor)?.geo ?? show.pieceYards().find((y) => y.key === key)?.geo ?? null;
  };
  const yardTop = (key: string): { x: number; y: number; z: number } | null => {
    const g = yardGeo(key);
    if (!g) {
      // (Sea 43) A Boatyard whose slip is missing a Dock: over its house.
      const y = director.yards.find((x) => x.key === key);
      return y && isBoathouse(y) ? { x: keyX(y.house) + 0.5, y: 2.2, z: keyZ(y.house) + 0.5 } : null;
    }
    const p = onSlip(g, 0, g.n * 0.5);
    return { x: p.x, y: 2.2, z: p.z };
  };
  const shipTop = (id: number): { x: number; y: number; z: number } | null => fleetOf(view.stage).find((s) => s.id === id)?.top ?? null;

  // ── taps: a yard opens its card ──
  // (Sea 27, Derek 2026-12-16: "taking control shouldn't be a separate action: click to take control." A click on a
  // ship of hers takes her helm, as she glows under the pointer: src/life/lights/fighting/fleet/pier-helm.ts. Her card
  // is the Fleet tab's and her dock's.)
  // (Sea 34) A yard of pieces is met on its own pieces (./yard-hover.ts), and a click there opens its card with an
  // empty hand (Home 30: a Dock or a House in hand is built onto it, src/ui/lights/onto-yard.ts). A yard of the base game's: its slip's sphere.
  const offTaps = addTapTargets(view.stage, () => {
    if (host.busy()) return [];
    const out: TapTarget[] = [];
    for (const y of director.yards) {
      if (y.pieces?.length || 'house' in y) {
        out.push({ hit: (o, d) => yardMet(y, o, d), act: () => host.openYard?.(y.key), card: true, shows: true });
        continue;
      }
      const g = yardGeo(y.key);
      if (!g) continue;
      const p = onSlip(g, 0, g.n * 0.5);
      const c = { x: p.x, y: 1.1, z: p.z };
      out.push({ hit: (o, d) => hitSphere(o, d, c, Math.max(1.8, g.n * 0.45)), act: () => host.openYard?.(y.key), card: true });
    }
    return out;
  });
  // (Fighting 40) A gun of hers on a yard's roof is met before the yard: its own tag and its own click.
  function yardMet(y: Pointed & Pick<Yard, 'grow'>, o: Parameters<typeof rayBox>[0], d: Parameters<typeof rayBox>[1]): number | null {
    const k = yardHit(y, o, d);
    if (k === null) return null;
    const blocks = host.world().blocks;
    const gun = yardBoxes(y).some((b) => {
      // (The square on top of the piece: a box's top is its last storey's, and the roof's room.)
      const at = Math.floor(b.y1 / CELL_H + 1e-6);
      return [at - 1, at].some((l) => isGun(blocks.get(key(b.x0, l, b.z0))?.kind) && rayBox(o, d, { ...b, y0: l * CELL_H, y1: (l + 1) * CELL_H }) !== null);
    });
    return gun ? null : k;
  }
  // (Sea 34) The yard under the pointer in the builder's view glows, with its tag (a ship of hers under it glows instead).
  const yardHover = new YardHover(host.parent);
  let pointer: { x: number; y: number } | null = null;
  const onMove = (e: PointerEvent): void => void (e.pointerType !== 'touch' && (pointer = { x: e.clientX, y: e.clientY }));
  // (Look 04) A finger's tap on a ship of hers: her card.
  if (host.openDock) setShipTap(view.stage, (ship, trading) => (!trading && host.helmAsked?.() ? false : host.openDock!(ship, null)));
  window.addEventListener('pointermove', onMove, { passive: true });
  const hoverFrame = (): void => {
    const canvas = view.canvas as HTMLCanvasElement;
    let key: string | null = null;
    let shape: ReturnType<typeof yardOnScreen> = null;
    if (pointer && under(pointer.x, pointer.y) === canvas && !host.busy() && !host.held?.() && !onMap && hoveredShip(view.stage) === null) {
      const r = canvasBox(canvas);
      const ray = view.screenToRay?.(pointer.x - r.left, pointer.y - r.top);
      if (ray) {
        const o = { x: ray.origin[0], y: ray.origin[1], z: ray.origin[2] };
        const l = Math.hypot(ray.dir[0], ray.dir[1], ray.dir[2]) || 1;
        const d = { x: ray.dir[0] / l, y: ray.dir[1] / l, z: ray.dir[2] / l };
        let best = Infinity;
        for (const y of director.yards) {
          const k = y.pieces?.length || 'house' in y ? yardMet(y, o, d) : null;
          if (k !== null && k < best) [best, key] = [k, y.key];
        }
        const y = key ? director.yards.find((x) => x.key === key) : null;
        shape = y ? yardOnScreen(y, (p) => view.worldToScreen(p)) : null;
      }
    }
    yardHover.paint(key, shape, t('Shipyard'));
  };
  // (Sea 29) The dock no longer opens a card: a ship's card is her own, a right click on her (../../../ui/lights/dock.ts).

  // ── the map: her route a faint dotted line, a small hull where she is ──
  const NS = 'http://www.w3.org/2000/svg';
  const layer = document.createElement('div');
  layer.className = 'lc-ships-map';
  layer.dataset.ui = 'ships-map';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'lc-ships-map-svg');
  layer.appendChild(svg);
  layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .4s linear,visibility .4s;';
  svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible;';
  host.parent.appendChild(layer);
  const marks = new Map<number, { line: SVGPolylineElement; hull: SVGPathElement; key: string }>();
  const drawMap = (on: boolean): void => {
    layer.style.opacity = on ? '1' : '0';
    // (Platform 35) Faded out it leaves the page: seen through, it kept a layer of the whole screen on the card.
    layer.style.visibility = on ? 'visible' : 'hidden';
    if (!on) return;
    const list = fleetOf(view.stage).filter((s) => s.line && s.town);
    const ids = new Set(list.map((s) => s.id));
    for (const [id, m] of marks) {
      if (ids.has(id)) continue;
      m.line.remove();
      m.hull.remove();
      marks.delete(id);
    }
    for (const s of list) {
      let m = marks.get(s.id);
      if (!m) {
        const line = document.createElementNS(NS, 'polyline');
        line.setAttribute('fill', 'none');
        line.setAttribute('stroke', '#3a2f2a');
        line.setAttribute('stroke-opacity', '0.42');
        line.setAttribute('stroke-width', '1.6');
        line.setAttribute('stroke-dasharray', '1.5 5');
        line.setAttribute('stroke-linecap', 'round');
        const hull = document.createElementNS(NS, 'path');
        // A small hull and her sail, bow up (turned to her heading).
        hull.setAttribute('d', 'M0 -7 C3 -4 3.5 2 2.6 6 L-2.6 6 C-3.5 2 -3 -4 0 -7Z M-4.5 -1.5 L4.5 -1.5 L3.8 2.2 L-3.8 2.2Z');
        hull.setAttribute('fill', '#efe7d6');
        hull.setAttribute('stroke', '#3a2f2a');
        hull.setAttribute('stroke-width', '0.9');
        hull.setAttribute('stroke-linejoin', 'round');
        svg.append(line, hull);
        marks.set(s.id, (m = { line, hull, key: '' }));
      }
      // (Platform 31) Her route simplified to a pixel at this zoom (Ramer-Douglas-Peucker): a column a point was hundreds
      // of points a pixel at the whole chart. Written only when it changed.
      const pts = rdp(s.line!.map((p) => view.worldToScreen([p.x, SEA_Y, p.z]) as [number, number]), 1);
      const key = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
      if (key !== m.key) {
        m.key = key;
        m.line.setAttribute('points', key);
      }
      const [hx, hy] = view.worldToScreen([s.x, SEA_Y, s.z]);
      const [ax, ay] = view.worldToScreen([s.x + Math.sin(s.yaw), SEA_Y, s.z + Math.cos(s.yaw)]);
      const deg = (Math.atan2(ax - hx, -(ay - hy)) * 180) / Math.PI;
      m.hull.setAttribute('transform', `translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${deg.toFixed(0)}) scale(1.6)`);
    }
  };

  // (Sea 22) A ship of any kind: the sea's voyage takes her (`askHelm` and the sea's wheel, as her
  // pier's tag does); at a helm already, the voyage goes over to her at once (the ship left lies or follows as now).
  const seaHelm = (id: number): boolean => {
    const sea = (globalThis as { __lc?: { sea?: { voyage?: Voyage | null; takeHelm?(): boolean } | null } }).__lc?.sea;
    const v = sea?.voyage;
    if (!v || !sea?.takeHelm) return false;
    if (v.helm) return v.takeHelm(id);
    return askHelm(v, id) && sea.takeHelm();
  };
  const helm = (id: number): boolean => {
    const s = director.ships.find((x) => x.id === id);
    if (!s || s.state === 'building') return false;
    return seaHelm(id);
  };
  /** (Slice 05) The first boat's helm: at a helm, the voyage goes over to her; else the sea's wheel takes her. */
  const firstHelm = (): boolean => {
    const sea = (globalThis as { __lc?: { sea?: { voyage?: Voyage | null; takeHelm?(): boolean } | null } }).__lc?.sea;
    const v = sea?.voyage;
    if (!v || !sea?.takeHelm) return false;
    if (v.helm) return v.takeHelm(true);
    // (The helm job takes the craft asked for, true being the first boat: src/empire/jobs/helm.ts takeHerHelm.)
    if (v.craft.ship !== null) askHelm(v, true as unknown as number);
    return sea.takeHelm();
  };
  show.helm = (ship) => (ship === 'first' ? firstHelm() : helm(ship));
  const launches = startLaunches({
    view,
    parent: host.parent,
    stage: view.stage,
    kindOf: (id) => director.ships.find((x) => x.id === id)?.kind ?? null,
    helm,
    busy: () => host.busy(),
    told: () => host.told?.() ?? false,
  });

  let onMap = false;
  return {
    director,
    layer,
    get onMap() {
      return onMap;
    },
    frame(dt) {
      director.refresh();
      const cam = view.getCamera();
      const r = canvasBox(view.canvas);
      onMap = !view.getEyeCamera() && cam.zoom < Math.max(MAP_ZOOM, flatStart(r.width / Math.max(1, r.height)));
      drawMap(!host.busy() && onMap);
      partCloud(dt);
      launches.frame(dt);
      hoverFrame();
    },
    yardRect(key) {
      const y = director.yards.find((x) => x.key === key);
      if (!y || (!y.pieces?.length && !('house' in y))) return null;
      const pts: (readonly [number, number])[] = [];
      for (const b of yardBoxes(y)) for (const [x, yy, z] of [[b.x0, b.y0, b.z0], [b.x1, b.y0, b.z1], [b.x0, b.y1, b.z1], [b.x1, b.y1, b.z0], [b.x1, b.y0, b.z0], [b.x0, b.y0, b.z1], [b.x0, b.y1, b.z0], [b.x1, b.y1, b.z1]] as const) pts.push(view.worldToScreen([x, yy, z]));
      // Its next part's squares, where the card must not stand either.
      const g = y.grow;
      if (g) {
        const top = PART_OF[g.part].piece === 'house' ? (g.y + PART_OF[g.part].storeys) * CELL_H : SEA_Y;
        for (const c of g.cols) for (const [x, z] of [[c.x, c.z], [c.x + 1, c.z + 1], [c.x + 1, c.z], [c.x, c.z + 1]] as const) pts.push(view.worldToScreen([x, top, z]), view.worldToScreen([x, SEA_Y, z]));
      }
      const ok = pts.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
      if (!ok.length) return null;
      const r = canvasBox(view.canvas);
      const host0 = canvasBox(host.parent);
      const dx = r.left - host0.left, dy = r.top - host0.top;
      return { x0: Math.min(...ok.map((p) => p[0])) + dx, y0: Math.min(...ok.map((p) => p[1])) + dy, x1: Math.max(...ok.map((p) => p[0])) + dx, y1: Math.max(...ok.map((p) => p[1])) + dy };
    },
    /** (Sea 34) The yard glowing under the pointer now ('' none), for tests and pictures. */
    get yardHovered() {
      return yardHover.on;
    },
    helm,
    yardTop,
    shipTop,
    dockShips: () => dockShips(empire, dockSquares(host.world())),
    fleetCount: () => dockShips(empire, null).length,
    topOf: (ship) => {
      if (ship !== 'first') return shipTop(ship);
      // (Home 36: not out with the fleet, she lies where the voyage has her, as she is drawn; the rules' mooring is a spot by the pier.)
      const out = contentOf(empire, fleetRules)?.ships().find((x) => x.ship === 'first')?.out;
      const f = !out ? seaOf(view.stage)?.voyage.first : dockShips(empire, null).find((x) => x.ship === 'first');
      return f && Number.isFinite(f.x) ? { x: f.x, y: SEA_Y + 2.4, z: f.z } : null;
    },
    helmOf: (ship) => show.helm!(ship),
    // (Home 32) Not while the first boat makes her way out after the mend: her card came up over her as she moved and took the click meant for her helm.
    hovered: () => (host.busy() || seaOf(view.stage)?.voyage.launching ? null : hoveredShip(view.stage)),
    way: (id) => (fleetOf(view.stage).find((s) => s.id === id)?.walled ? wayLines.line('way.walled') : null),
    // (Sea 24) A yard of pieces: its tier as it is drawn (../../../empire/lights/sea/yard.ts), what a ship needs; the
    // base game's yard, the rules' own word.
    slip: (key) => show.pieceYards().find((y) => y.key === key)?.yard.tier ?? null,
    dispose() {
      offTaps();
      window.removeEventListener('pointermove', onMove);
      setShipTap(view.stage, null);
      yardHover.dispose();
      launches.dispose();
      view.setLamps?.([]);
      setYardHooks(view.stage, null);
      useShips(view.stage, null);
      director.dispose();
      layer.remove();
    },
  };
}
