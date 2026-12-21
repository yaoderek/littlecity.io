// Chapter 4's survivor towns, put together for the shell (CONTRACTS Stage 3). Owner: Towns.
//
// The shell (src/app/main.ts, marked) calls `startTowns` once the empire, its jobs, the sea and the interface
// are up, `frame(dt)` once a frame and `dispose()` with the empire. It:
//
//   - hands the sea's acts the towns (./hail.ts): a town is met by hailing her at her pier (Neighbours 03), with
//     a ship's bell, her name held up over the town, her lines said over her pier, and her banner run up
//     (./towns.system.ts); seen from afar she is not met;
//   - keeps the first town's trader (`TraderBoat`) sailing by the rules' word: `visitDue`, `traderHere()` and
//     the town's `route`; her route made over open water from her town's berth to the player's landing beach;
//   - shows a bubble over her while she lies at the player's shore; a tap opens her card (the Interface
//     owner's: `openTrader`), and until there is one it does her next deal (a stand-in);
//   - does a deal (`deal(index)`): the rules' `deal`, then what it shows: a load's crates carried aboard by
//     the town's people (the rules told at each stop), a lot of blocks carried ashore by her crew;
//   - gives the map every unmet town's smoke (`smoke()`).

import { CELL_H, key, keyX, keyY, keyZ } from '@/core/grid';
import { onPier, type Lie, type Pier } from '@/empire/lights/sea/berths';
import { hullOf, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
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
import { traderWay, type WorldTown } from '@/world/big/towns';
import { drawnTrader } from './towns.system';
import { expectBlockCards, riseTo } from '../gold.system';
import { CARDS_A_CRATE, crateCards, cratesOf } from './crates';
import { landingFor } from './landing';
import { actTag, tagWords } from '../tag/tag';
import { berthApproach, berthRoute, fishSpots, SeaRoute, TraderBoat, traderLie } from './trader';
import { PIER_LIFE, StanceWatch } from './standing-seen';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { pierOfHead } from '../ships/harbour';
import { seaOf } from '../sea/show';
import { useTowns, type TownsShow } from './show';
import { groundAt, noteSighted, pierOf, tickHail, useTownsAtSea, type TownPier } from './hail';
import { forgetJoins, joined, tickJoin } from './join';
import '../sea/sea.css';

/** (Platform 31) Shows or hides an element, writing the DOM only when that changes (most frames it does not). */
function setHidden(el: HTMLElement, hidden: boolean): void {
  if (el.hidden !== hidden) el.hidden = hidden;
}

/** Below this zoom (or once the flat map takes over) the view is a map: no bubble. */
const MAP_ZOOM = 0.5;
/** (Neighbours 04) How far inland of the pier's root her crew set the crates of blocks down (columns). */
/** (Neighbours 04) The crates' pile on the pier, this far shoreward of her plank's foot (a few steps: the tile waits). */
const PILE_BACK = 1.6;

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

/** The player's Flag colour in a world (the world's Flag block's), or null: none placed. */
const flagOf = new WeakMap<World, number | null>();
function flagColour(w: World): number | null {
  if (!flagOf.has(w)) {
    let c: number | null = null;
    for (const b of w.blocks.values()) if (b.kind === 'flag') c = b.color;
    flagOf.set(w, c);
  }
  return flagOf.get(w)!;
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
  const watch = new StanceWatch();
  watch.step(states, () => '');
  let readIn = 0;
  const stateOf = (id: string): TownState | undefined => states.find((s) => s.id === id);

  // ── her route ──
  let world = host.world();
  /** The player's docks at the sea's level (column indices), not a survivor town's. */
  const docksOf = (w: World): Set<number> => {
    const out = new Set<number>();
    for (const [c, b] of w.blocks) if (b.kind === 'dock' && keyY(c) === 0 && !towns.some((t) => Math.hypot(keyX(c) - t.x, keyZ(c) - t.z) <= 14)) out.add(keyX(c) + keyZ(c) * size);
    return out;
  };
  /** Every hull lying at the player's shore but hers: the first boat at her berth (wherever she is now), the craft afloat. */
  const othersNow = (): HullBox[] => {
    const v = seaOf(view.stage)?.voyage;
    const others: HullBox[] = [];
    const fb = empire.pierBerth();
    const [fl, fbm] = hullOf('first');
    if (fb) others.push({ x: fb.x, z: fb.z, heading: fb.heading, long: fl, beam: fbm });
    for (const a of v && typeof v.afloat === 'function' ? v.afloat() : []) if (a.what !== 'trader') others.push(a);
    return others;
  };
  /** What is solid at sea (land, piers, quays): the voyage's, else made from the world. */
  const solidNow = (atSea: ReadonlySet<number> = seaBlocks(world)): Solid => seaOf(view.stage)?.voyage?.solid ?? solidOf(size, host.height, atSea).solid;
  /**
   * (Neighbours 04) Her own berth at the player's pier (Sea's berth rule: `traderLie`), never the first boat's: clear of
   * her berth (the rules' `pierBerth`, wherever she is now), of every craft afloat there, of anything solid, in the
   * light. Null: a beach landing, or no berth alongside fits (the old mooring at the quay's water stands).
   */
  const berthFor = (end: { shore: { x: number; z: number }; pier: boolean }, atSea: ReadonlySet<number>): { pier: Pier; lie: Lie<'trader'> } | null => {
    if (!end.pier) return null;
    const w = world, h = host.height;
    const pier = pierOfHead(end.shore, (x, z) => w.blocks.get(key(x, 0, z))?.kind === 'dock', (x, z) => x >= 0 && z >= 0 && x < size && z < size && h[x + z * size]! > 0);
    if (!pier) return null;
    const lie = traderLie(pier, solidNow(atSea), othersNow());
    return lie ? { pier, lie } : null;
  };
  const makeRoute = (): { route: SeaRoute; shore: { x: number; y: number; z: number }; pier: boolean; berth: Lie<'trader'> | null; pierOf: Pier | null; pennant?: { x: number; y: number; z: number }; landAt?: { x: number; y: number; z: number } } | null => {
    if (!first) return null;
    const atSea = seaBlocks(world);
    const end = landingFor(plan, host.height, atSea, host.landClear, docksOf(world));
    if (!end) return null;
    const from = first.berth.x + first.berth.z * size;
    const at = berthFor(end, atSea);
    if (at) {
      // Her way to where she turns onto her berth's line off the pier's end (else to the quay's open water), then in.
      const [turn] = berthApproach(at.pier, at.lie);
      const tc = Math.floor(turn!.x) + Math.floor(turn!.z) * size;
      const way = traderWay(host.height, size, atSea, from, tc) ?? traderWay(host.height, size, atSea, from, end.open);
      if (way) {
        // Her plank comes down on the pier's deck beside her middle.
        const u = Math.max(0.5, Math.min(at.pier.n - 0.5, at.lie.u));
        const deck = onPier(at.pier, u, 0);
        // Her town's pennant on the pier's end, on her side.
        const flag = onPier(at.pier, Math.max(0.3, at.pier.n - 0.3), at.lie.side * Math.max(0, at.pier.w / 2 - 0.2));
        return { route: berthRoute(SeaRoute.fromColumns(way, size), at.pier, at.lie), shore: { x: deck.x, y: end.shore.y, z: deck.z }, pier: true, berth: at.lie, pierOf: at.pier, pennant: { x: flag.x, y: end.shore.y, z: flag.z }, landAt: end.shore };
      }
    }
    const way = traderWay(host.height, size, atSea, from, end.open);
    if (!way) return null;
    return { route: SeaRoute.fromColumns([...way, end.water], size), shore: end.shore, pier: end.pier, berth: null, pierOf: null };
  };
  const made = makeRoute();
  const boat = new TraderBoat(made?.route.length ?? 1);
  /** (Neighbours 04) Block cards still to fly from crates bought and not yet set down on the shore. */
  let cardsOwed = 0;
  /**
   * Where her crew set the crates of blocks down: at her berth, on the pier's deck a few steps shoreward of her
   * plank's foot (each crate's cards must reach the Blocks tile within its wait: blocks-shown.ts); else by the
   * landing's fire.
   */
  function pileFor(r: { berth: Lie<'trader'> | null; pierOf: Pier | null; shore: { y: number } } | null): TownsShow['pile'] {
    const pier = r?.pierOf;
    if (r?.berth && pier) {
      const u = Math.max(0.3, Math.max(0.5, Math.min(pier.n - 0.5, r.berth.u)) - PILE_BACK);
      const at = onPier(pier, u, 0);
      return { x: at.x, z: at.z, y: r.shore.y, along: { x: pier.dx, z: pier.dz } };
    }
    return { x: plan.landing.fire.x + 0.5 + 1.6, z: plan.landing.fire.z + 0.5 + 1.2 };
  }
  const pileY = (): number => show.pile.y ?? (host.height[Math.floor(show.pile.x) + Math.floor(show.pile.z) * size] ?? 1) * CELL_H;
  const show: TownsShow = {
    towns,
    banner: (id) => {
      const s = stateOf(id);
      return s?.joined ? 'ally' : s?.met ? BAND[s.stance] : null;
    },
    colour: () => flagColour(host.world()),
    own: (id) => TOWN_COLOURS[Math.abs(towns.find((t) => t.id === id)?.seed ?? 0) % TOWN_COLOURS.length]!,
    // (Neighbours 03) Every town not yet met shows her smoke, the first and the far ones alike.
    smoke: (id) => empire.chapter >= 4 && !stateOf(id)?.met,
    trader: made && first ? { boat, route: made.route, town: first, shore: made.shore, pier: made.pier, berth: made.berth, pennant: made.pennant ?? null, landAt: made.landAt ?? null, deck: 0 } : null,
    pierLife: () => {
      const s = first ? stateOf(first.id) : undefined;
      if (!s) return null;
      return neighboursOf(empire).kindOf(s.id)?.pier[s.stance] ?? PIER_LIFE[s.stance];
    },
    fishers: made ? fishSpots(made.route, solidNow(), othersNow()) : [],
    loads: [],
    sold: [],
    pile: pileFor(made),
    carried: (id, stop) => empire.carried(id, stop),
    landed: (n) => {
      // A crate set down (on the pier, or by the fire): its cards rise from the pile to the Blocks tile.
      const cards = Math.min(cardsOwed, n * CARDS_A_CRATE);
      if (cards <= 0) return;
      cardsOwed -= cards;
      const at = show.pile;
      riseTo(view.stage, at.x, pileY() + 0.4, at.z, cards, { card: 'blocks', big: 1.1, up: 0.9, spread: 0.3 });
      expectBlockCards(view.stage, 'trader', cardsOwed);
    },
  };
  useTowns(view.stage, show);

  // ── meeting: by her hail at her pier (./hail.ts, the sea's hail act) ──
  const piers = new Map<string, TownPier>();
  for (const tw of towns) {
    const p = pierOf(tw, world, host.height, size);
    if (p) piers.set(tw.id, p);
  }
  const stand = groundAt(world, host.height, size);
  useTownsAtSea({ empire, towns, piers, stand: (x, z) => stand(Math.floor(x), Math.floor(z)), bell: ringBell });
  const offMet = empire.on('met', () => (readIn = 0));
  const offTraded = empire.on('traded', () => (readIn = 0));
  // (Neighbours 05) A town joins (asked, or a lighthouse relit): her banner changes at the next read, her people
  // cheer on her pier, and her "is yours" is said once (./join.ts).
  forgetJoins();
  const offJoined = empire.on('joined', (p) => {
    readIn = 0;
    joined(p.town);
    ringBell();
  });

  // Her blocks for sale on deck when she comes in.
  const offTrader = empire.on('trader', (p) => {
    readIn = 0;
    if (!show.trader || p.town !== first?.id) return;
    const sell = p.deals.find((d): d is Extract<Deal, { kind: 'sell-blocks' }> => d.kind === 'sell-blocks');
    show.trader.deck = sell ? cratesOf(sell.blocks) : 0;
  });
  const offLeft = empire.on('traderLeft', () => {
    readIn = 0;
    // Crates bought and not yet carried when she went: their cards are not waited for (the tile catches up).
    if (cardsOwed > 0 && show.sold.length === 0) {
      cardsOwed = 0;
      expectBlockCards(view.stage, 'trader', 0);
    }
    // A load bought and never taken up before she went: told in full at once (the gold is not lost).
    for (const l of show.loads.splice(0)) l.g.stops.forEach((_, i) => empire.carried(l.g.id, i));
  });

  // ── the bubble over her ──
  const layer = document.createElement('div');
  layer.className = 'lc-sea';
  layer.dataset.ui = 'towns';
  host.parent.appendChild(layer);
  // (Platform 13) A clickable tag (../tag/tag.ts): its scales, "Trade" and the click mark; it lifts under the pointer.
  const bubble = actTag({
    ui: 'trader',
    picture: SCALES_SVG,
    how: 'click',
    act: () => {
      if (host.openTrader) return host.openTrader();
      // The stand-in until the Interface owner's card: her next deal not yet done.
      const here = empire.traderHere();
      const i = here?.deals.findIndex((d) => !d.done) ?? -1;
      if (i >= 0) {
        const r = deal(i);
        if (!r.ok && r.why === 'gold') host.tell(t('Not enough gold'));
      }
    },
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
    else if (d?.kind === 'sell-blocks') {
      show.sold.push({ blocks: d.blocks });
      // (Neighbours 04) The blocks are the player's the moment they are paid for; the crew carries the crates up
      // from her deck to the pile (on the pier at her berth, else by the fire) one by one, and each crate set down sends its cards to the Blocks
      // tile: the count rises crate by crate (./blocks-shown.ts holds it while cards are still to come).
      cardsOwed += crateCards(d.blocks);
      expectBlockCards(view.stage, 'trader', cardsOwed);
    }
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
        // (Neighbours 04) A change of a met town's stance, told once.
        for (const line of watch.step(states, (id) => towns.find((tw) => tw.id === id)?.name ?? '')) host.tell(line);
        // The towns in sight, not joined, nearest to Home first (the logbook's stop is the first with something to
        // do: ./town-step.ts; Neighbours 09: a town with nothing to do no longer hides the next one's).
        const home = plan.landing.fire;
        const near: { id: string; d: number }[] = [];
        for (const tw of towns) {
          if (stateOf(tw.id)?.joined) continue;
          if (!host.seen(Math.round(tw.x), Math.round(tw.z)) && !host.seen(tw.berth.x, tw.berth.z)) continue;
          near.push({ id: tw.id, d: Math.hypot(tw.x - home.x, tw.z - home.z) });
        }
        noteSighted(near.sort((a, b) => a.d - b.d).map((q) => q.id));
      }
      // Her lines, said one at a time over her pier.
      tickHail(dt);
      tickJoin(dt);
      // Her sailing, by the rules' word. Her route is made again (the player's shore or pier may have changed)
      // only as she sets out from home: never on an edit (it reads the whole sea).
      if (show.trader && first) {
        const s = stateOf(first.id);
        const here = empire.traderHere();
        const wasHome = boat.state === 'home';
        const step = boat.step(dt, { due: s?.visitDue ?? null, here: here?.town === first.id, route: !!s?.route, walled: !!show.trader.walled });
        const w = host.world();
        if (wasHome && boat.state === 'out' && w !== world) {
          world = w;
          const again = makeRoute();
          if (again) {
            show.trader.route = again.route;
            show.trader.shore = again.shore;
            show.trader.pier = again.pier;
            show.trader.berth = again.berth;
            show.trader.pennant = again.pennant ?? null;
            show.trader.landAt = again.landAt ?? null;
            show.fishers = fishSpots(again.route, solidNow(), othersNow());
            show.pile = pileFor(again);
            boat.setLength(again.route.length);
          }
        }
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
      if (!top) setHidden(bubble, true);
      else {
        const [x, y] = view.worldToScreen([top.x, top.y, top.z]);
        if (x < -40 || y < -40 || x > r.width + 40 || y > r.height + 40) setHidden(bubble, true);
        else {
          setHidden(bubble, false);
          bubble.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
          const text = t('Trade');
          if (text !== wordWas) tagWords(bubble, SCALES_SVG, (wordWas = text));
        }
      }
    },
    deal,
    smoke: () => towns.filter((tw) => show.smoke(tw.id)).map((tw) => ({ x: Math.round(tw.x), z: Math.round(tw.z) })),
    dispose() {
      offMet();
      offTraded();
      offJoined();
      forgetJoins();
      offTrader();
      offLeft();
      useTowns(view.stage, null);
      useTownsAtSea(null);
      expectBlockCards(view.stage, 'trader', 0);
      layer.remove();
    },
  };
}
