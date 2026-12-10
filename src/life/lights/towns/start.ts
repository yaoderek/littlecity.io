// Chapter 4's survivor towns, put together for the shell (CONTRACTS Stage 3). Owner: Towns.
//
// The shell (src/app/main.ts, marked) calls `startTowns` once the empire, its jobs, the sea and the interface
// are up, `frame(dt)` once a frame and `dispose()` with the empire. It:
//
//   - meets a town the first time it is seen (the boat within sight, or clear land within sight: the light
//     field's `seen`): the rules' `meet(id)`, a ship's bell, its name held up (the helm's caption at the helm,
//     else one line), and its banner run up (./towns.system.ts);
//   - keeps the first town's trader (`TraderBoat`) sailing by the rules' word: `visitDue`, `traderHere()` and
//     the town's `route`; her route made over open water from her town's berth to the player's landing beach;
//   - shows a bubble over her while she lies at the player's shore; a tap opens her card (the Interface
//     owner's: `openTrader`), and until there is one it does her next deal (a stand-in);
//   - does a deal (`deal(index)`): the rules' `deal`, then what it shows: a load's crates carried aboard by
//     the town's people (the rules told at each stop), a lot of blocks carried ashore by her crew;
//   - gives the map the unmet town's smoke (`smoke()`).

import { keyX, keyY, keyZ } from '@/core/grid';
import type { World } from '@/core/world';
import type { Deal, Empire, TownState } from '@/empire/lights-api';
import { t } from '@/i18n';
import type { TownView } from '@/render/api';
import { flatStart } from '@/render/sea/plan';
import { holdAudio } from '@/life/sound/context';
import { strike } from '@/life/sound/synth';
import { readVolume, soundOn, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_KEY } from '@/life/sound/volume';
import { TOWN_COLOURS, type BannerBand } from '@/parts/lights/towns';
import type { WorldPlan } from '@/world/big/empire-world';
import { distanceToLand } from '@/world/big/finds';
import { TRADER_CLEAR, traderWay, type WorldTown } from '@/world/big/towns';
import { drawnTrader } from './towns.system';
import { SeaRoute, TraderBoat } from './trader';
import { useTowns, type TownsShow } from './show';
import '../sea/sea.css';

/** Below this zoom (or once the flat map takes over) the view is a map: no bubble. */
const MAP_ZOOM = 0.5;

export interface TownsHost {
  view: TownView;
  parent: HTMLElement;
  plan: WorldPlan;
  height: Uint8Array;
  empire: Empire;
  /** The light field's `seen` (the boat's eyes and the land's). */
  seen(x: number, z: number): boolean;
  /** Clear by the player's own light (where her crew may step ashore). */
  landClear(x: number, z: number): boolean;
  world(): World;
  /** One short line to the player (the interface's toast). */
  tell(line: string): void;
  /** The interface is put away, or a job has the view. */
  busy(): boolean;
  /** At the helm: hold a name up in the helm's caption (true if shown there). */
  announce?(name: string): boolean;
  /** The Interface owner's trader card, opened from the bubble over her (absent: the stand-in does her next deal). */
  openTrader?(): void;
}

export interface Towns {
  readonly show: TownsShow;
  frame(dt: number): void;
  /** Does deal `index` of the trader here, and plays it (crates carried aboard, or ashore). The interface's card calls this, never the rules' `deal` directly. */
  deal(index: number): ReturnType<Empire['deal']>;
  /** The unmet towns' smoke for the map (chapter 4 begun). */
  smoke(): { x: number; z: number }[];
  /** A stamp that changes when `smoke()` does. */
  readonly smokeKey: string;
  /** Where her bubble is on screen, or null (tests). */
  readonly bubble: HTMLButtonElement;
  dispose(): void;
}

const SCALES_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v15M7 20h10M5 7h14"/><path d="M5 7l-3 6h6zM19 7l-3 6h6z"/><circle cx="12" cy="4" r="1"/></svg>';

/** The ship's bell, two strokes (as the finds' found bell). Off when the player turned sound off. */
let bellAc: AudioContext | null = null;
let bellOut: GainNode | null = null;
function ringBell(): void {
  if (!soundOn() || typeof AudioContext === 'undefined') return;
  if (!bellAc) {
    bellAc = holdAudio();
    bellOut = bellAc.createGain();
    bellOut.connect(bellAc.destination);
  }
  bellOut!.gain.value = 0.7 * readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT);
  if (bellAc.state === 'suspended') void bellAc.resume();
  const now = bellAc.currentTime;
  strike(bellAc, bellOut!, 659, 'bell', 0.09, now);
  strike(bellAc, bellOut!, 784, 'bell', 0.08, now + 0.4);
}

const BAND: Record<TownState['stance'], BannerBand> = { wary: 'wary', neutral: 'neutral', friendly: 'friendly' };

/**
 * Where her route ends at the player's shore: a column of water touching the player's lit land, as near the
 * landing's fire as a boat with her clearance can come (reached from the open sea), and the land she lies off.
 */
export function landingFor(plan: WorldPlan, height: Uint8Array, atSea: ReadonlySet<number>, landClear: (x: number, z: number) => boolean): { open: number; water: number; shore: { x: number; z: number } } | null {
  const size = plan.size;
  const dl = distanceToLand(height, size);
  const start = plan.seaway[0];
  if (!start) return null;
  // The open sea a cog may reach (TRADER_CLEAR off land), from the seaway's start.
  const reach = new Uint8Array(size * size);
  const q = [start.x + start.z * size];
  reach[q[0]!] = 1;
  for (let h = 0; h < q.length; h++) {
    const c = q[h]!;
    const x = c % size;
    for (const m of [x > 0 ? c - 1 : -1, x < size - 1 ? c + 1 : -1, c - size, c + size]) {
      if (m < 0 || m >= size * size || reach[m] || height[m] !== 0 || dl[m]! < TRADER_CLEAR || atSea.has(m)) continue;
      reach[m] = 1;
      q.push(m);
    }
  }
  const fire = plan.landing.fire;
  let best: { open: number; water: number; shore: { x: number; z: number }; d: number } | null = null;
  for (let dz = -18; dz <= 18; dz++) for (let dx = -18; dx <= 18; dx++) {
    const x = fire.x + dx, z = fire.z + dz;
    if (x < 1 || z < 1 || x >= size - 1 || z >= size - 1) continue;
    const c = x + z * size;
    if (height[c] !== 0 || atSea.has(c) || dl[c] !== 1) continue;
    // Beside the open sea she can reach…
    let open = -1;
    for (const m of [c - 1, c + 1, c - size, c + size, c - size - 1, c - size + 1, c + size - 1, c + size + 1]) if (reach[m]) open = m;
    if (open < 0) continue;
    // …and touching the player's own lit land (where her crew step ashore).
    let shore: { x: number; z: number } | null = null;
    for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const lx = x + ox, lz = z + oz;
      if (height[lx + lz * size]! > 0 && landClear(lx, lz)) shore = { x: lx + 0.5, z: lz + 0.5 };
    }
    if (!shore) continue;
    // Room to lie: open water round the place she comes in (not squeezed into the head of a cove).
    let wet = 0, all = 0;
    const ox = open % size, oz = Math.floor(open / size);
    for (let rz = -4; rz <= 4; rz++) for (let rx = -4; rx <= 4; rx++) {
      if (rx * rx + rz * rz > 16) continue;
      all++;
      if (height[ox + rx + (oz + rz) * size] === 0) wet++;
    }
    const d = Math.hypot(x - fire.x, z - fire.z) + (wet / all < 0.72 ? 30 : 0);
    if (!best || d < best.d) best = { open, water: c, shore, d };
  }
  return best ? { open: best.open, water: best.water, shore: best.shore } : null;
}

export function startTowns(host: TownsHost): Towns {
  const { view, empire, plan } = host;
  const towns: readonly WorldTown[] = plan.towns ?? [];
  const size = plan.size;
  const first = towns[0] ?? null;
  /** Columns where a piece stands at the sea's level (docks): no way for her there. */
  const seaBlocks = (w: World): Set<number> => {
    const out = new Set<number>();
    for (const c of w.blocks.keys()) if (keyY(c) === 0) out.add(keyX(c) + keyZ(c) * size);
    return out;
  };

  // ── standing, read a few times a second ──
  let states: readonly TownState[] = empire.towns();
  let readIn = 0;
  const stateOf = (id: string): TownState | undefined => states.find((s) => s.id === id);

  // ── her route ──
  let world = host.world();
  const makeRoute = (): { route: SeaRoute; shore: { x: number; z: number } } | null => {
    if (!first) return null;
    const atSea = seaBlocks(world);
    const end = landingFor(plan, host.height, atSea, host.landClear);
    if (!end) return null;
    const way = traderWay(host.height, size, atSea, first.berth.x + first.berth.z * size, end.open);
    if (!way) return null;
    return { route: SeaRoute.fromColumns([...way, end.water], size), shore: end.shore };
  };
  const made = makeRoute();
  const boat = new TraderBoat(made?.route.length ?? 1);
  const show: TownsShow = {
    towns,
    banner: (id) => {
      const s = stateOf(id);
      return s?.met ? BAND[s.stance] : null;
    },
    own: (id) => TOWN_COLOURS[Math.abs(towns.find((t) => t.id === id)?.seed ?? 0) % TOWN_COLOURS.length]!,
    smoke: (id) => id === first?.id && empire.chapter >= 4 && !stateOf(id)?.met,
    trader: made && first ? { boat, route: made.route, town: first, shore: made.shore, deck: 0 } : null,
    loads: [],
    sold: [],
    pile: { x: plan.landing.fire.x + 0.5 + 1.6, z: plan.landing.fire.z + 0.5 + 1.2 },
    carried: (id, stop) => empire.carried(id, stop),
  };
  useTowns(view.stage, show);

  // ── meeting ──
  const meet = (tw: WorldTown): void => {
    if (!empire.meet(tw.id)) return;
    ringBell();
    const line = t('A town of survivors: {name}', { name: tw.name });
    if (!host.announce?.(line)) host.tell(line);
  };
  const offMet = empire.on('met', () => (readIn = 0));
  const offTraded = empire.on('traded', () => (readIn = 0));

  // Her blocks for sale on deck when she comes in.
  const offTrader = empire.on('trader', (p) => {
    readIn = 0;
    if (!show.trader || p.town !== first?.id) return;
    const sell = p.deals.find((d): d is Extract<Deal, { kind: 'sell-blocks' }> => d.kind === 'sell-blocks');
    show.trader.deck = sell ? Math.max(1, Math.min(4, Math.ceil(sell.blocks / 5))) : 0;
  });
  const offLeft = empire.on('traderLeft', () => {
    readIn = 0;
    // A load bought and never taken up before she went: told in full at once (the gold is not lost).
    for (const l of show.loads.splice(0)) l.g.stops.forEach((_, i) => empire.carried(l.g.id, i));
  });

  // ── the bubble over her ──
  const layer = document.createElement('div');
  layer.className = 'lc-sea';
  layer.dataset.ui = 'towns';
  host.parent.appendChild(layer);
  const bubble = document.createElement('button');
  bubble.type = 'button';
  bubble.className = 'lc-sea-bubble';
  bubble.dataset.ui = 'trader';
  bubble.hidden = true;
  bubble.innerHTML = SCALES_SVG;
  const word = document.createElement('b');
  bubble.appendChild(word);
  bubble.addEventListener('pointerdown', (e) => e.stopPropagation());
  bubble.addEventListener('click', (e) => {
    e.stopPropagation();
    if (host.openTrader) return host.openTrader();
    // The stand-in until the Interface owner's card: her next deal not yet done.
    const here = empire.traderHere();
    const i = here?.deals.findIndex((d) => !d.done) ?? -1;
    if (i >= 0) {
      const r = deal(i);
      if (!r.ok && r.why === 'gold') host.tell(t('Not enough gold'));
    }
  });
  layer.appendChild(bubble);
  let wordWas = '';

  const deal = (index: number): ReturnType<Empire['deal']> => {
    const here = empire.traderHere();
    const town = here?.town ?? first?.id ?? '';
    const d = here?.deals[index];
    const r = empire.deal(town, index);
    if (!r.ok) return r;
    if (r.gathering) show.loads.push({ g: r.gathering, from: r.gathering.stops[0] ?? 0 });
    else if (d?.kind === 'sell-blocks') show.sold.push({ blocks: d.blocks });
    readIn = 0;
    return r;
  };

  let smokeKey = '';
  return {
    show,
    get bubble() {
      return bubble;
    },
    get smokeKey() {
      return smokeKey;
    },
    frame(dt) {
      readIn -= dt;
      if (readIn <= 0) {
        readIn = 0.25;
        states = empire.towns();
      }
      // A town seen for the first time is met.
      for (const tw of towns) {
        const s = stateOf(tw.id);
        if (s && !s.met && host.seen(Math.round(tw.x), Math.round(tw.z))) meet(tw);
      }
      // Her route made again once she is home, if the player's shore changed.
      const w = host.world();
      if (w !== world && boat.state === 'home' && show.trader) {
        world = w;
        const again = makeRoute();
        if (again) {
          show.trader.route = again.route;
          show.trader.shore = again.shore;
          boat.setLength(again.route.length);
        }
      }
      // Her sailing, by the rules' word.
      if (show.trader && first) {
        const s = stateOf(first.id);
        const here = empire.traderHere();
        const step = boat.step(dt, { due: s?.visitDue ?? null, here: here?.town === first.id, route: !!s?.route });
        if (step.home) show.trader.deck = 0;
      }
      smokeKey = towns.filter((tw) => show.smoke(tw.id)).map((tw) => tw.id).join(',');
      // The bubble over her while she lies at the player's shore and the rules have her here.
      const cam = view.getCamera();
      const r = view.canvas.getBoundingClientRect();
      const away = host.busy() || view.getEyeCamera() !== null || cam.zoom < Math.max(MAP_ZOOM, flatStart(r.width / Math.max(1, r.height)));
      const here = empire.traderHere();
      const on = !away && boat.state === 'moored' && here !== null && here.deals.some((d) => !d.done);
      const top = on ? drawnTrader(view.stage) : null;
      if (!top) bubble.hidden = true;
      else {
        const [x, y] = view.worldToScreen([top.x, top.y, top.z]);
        if (x < -40 || y < -40 || x > r.width + 40 || y > r.height + 40) bubble.hidden = true;
        else {
          bubble.hidden = false;
          bubble.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
          const text = t('Trade');
          if (text !== wordWas) word.textContent = wordWas = text;
        }
      }
    },
    deal,
    smoke: () => towns.filter((tw) => show.smoke(tw.id)).map((tw) => ({ x: Math.round(tw.x), z: Math.round(tw.z) })),
    dispose() {
      offMet();
      offTraded();
      offTrader();
      offLeft();
      useTowns(view.stage, null);
      layer.remove();
    },
  };
}
