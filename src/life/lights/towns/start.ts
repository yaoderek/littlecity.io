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
//   - shows a bubble over her while she lies at the player's shore; a tap opens her stall (the Interface
//     owner's: `openTrader`);
//   - plays what was bought of her (`bought`): a crate carried ashore by her crew, a treasure map unrolled (what she sells and
//     buys is her stall's: ./stall, Sea 54);
//   - gives the map every unmet town's smoke (`smoke()`).

import { canvasBox } from '@/life/lights/boxes';
import { keyX, keyY, keyZ } from '@/core/grid';
import { hullOf, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import type { World } from '@/core/world';
import type { Empire, TownState } from '@/empire/lights-api';
import type { TownView } from '@/render/api';
import { flatStart } from '@/render/sea/plan';
import { soundAt } from '@/life/lights/sound/hooks';
import { TOWN_COLOURS, type BannerBand } from '@/parts/lights/towns';
import type { WorldPlan } from '@/world/big/empire-world';
import { ofTown, type WorldTown } from '@/world/big/towns';
import { BOW_OFF, crewAboard, drawnTrader, traderAt } from './towns.system';
import { actTag, tagWords } from '../tag/tag';
import { fishSpots, TraderBoat } from './trader';
import { isBoathouse } from '@/empire/lights-api';
import { standsClear, type Slip } from './any-berth';
import { liesClear, wayIn, type WayIn } from './way-in';
import { ruinUninhabitable } from '@/world/damage';
import { PIER_LIFE, StanceWatch } from './standing-seen';
import rounds, { type Rounds } from './rounds/rounds.rules';
import { portName } from './rounds/ports';
import { areaName } from '../sea/areas/names';
import areasRules from '../sea/areas/areas.rules';
import makersLines from './makers/makers.lines';
import makers from './makers/makers.rules';
import { HOME } from './stall/stall.rules';
import { passLine } from '../tag/passing';
import './rounds/rounds.css';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { seaOf } from '../sea/show';
import { useTowns, type TownsShow } from './show';
import { unrollMap } from '../sea/treasure/treasure.show';
import stallLines from './stall/stall.lines';
import { groundAt, noteSighted, pierOf, tickHail, useTownsAtSea, type TownPier } from './hail';
import { contentOf } from '@/empire/lights/shared/content';
import mood from './mood/mood.rules';
import { forgetJoins, joined, tickJoin } from './join';
import '../sea/sea.css';
import { cellsOfKind, groundCells } from '@/world/standing';

/** (Home 44) Columns from her boat to a town's berth within which its choice is among the Missions. */
const CHOICE = 70;
/** (Platform 31) Shows or hides an element, writing the DOM only when that changes (most frames it does not). */
function setHidden(el: HTMLElement, hidden: boolean): void {
  if (el.hidden !== hidden) el.hidden = hidden;
}

/** Below this zoom (or once the flat map takes over) the view is a map: no bubble. */
const MAP_ZOOM = 0.5;
/** (Sea 53) Seconds between looks for a place for her, and between looks at her berth as she comes in to it. */
const LOOK_AGAIN = 5;
const LOOK_BERTH = 1;
/** She stays this long after her card is shut (seconds). */
const LINGER = 8;
/** (Sea 54) A trader at another port is told of with the ship she steers this near (columns). */
const NEAR_PORT = 60;
/** Crates on her deck as she sets out. */
const CRATES = 5;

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
  /** The Interface owner's trader card, opened from the bubble over her, or at the helm beside one at any port (Sea 54). */
  openTrader?(port?: string): void;
  /** (Sea 53) The port whose trader's card is open (she does not leave under it), or null. */
  trading?(): string | null;
  /** (Sea 54) The player is at a helm. */
  atHelm?(): boolean;
}

export interface Towns {
  readonly show: TownsShow;
  frame(dt: number): void;
  /** Something was bought of the trader here (the interface's card says so): it is carried ashore; `map`: it is unrolled. */
  bought(map: boolean): void;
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

const BAND: Record<TownState['stance'], BannerBand> = { wary: 'wary', neutral: 'neutral', friendly: 'friendly' };

/** The player's Flag colour in a world (the world's Flag block's), or null: none placed. */
const flagOf = new WeakMap<World, number | null>();
function flagColour(w: World): number | null {
  if (!flagOf.has(w)) {
    let c: number | null = null;
    for (const cell of cellsOfKind(w, 'flag')) c = w.blocks.get(cell)!.color;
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
    for (const c of groundCells(w)) out.add(keyX(c) + keyZ(c) * size);
    return out;
  };

  // ── standing, read a few times a second ──
  let states: readonly TownState[] = empire.towns();
  const watch = new StanceWatch();
  watch.step(states, () => '');
  let readIn = 0;
  const stateOf = (id: string): TownState | undefined => states.find((s) => s.id === id);

  // ── her route ──
  /** The player's sound Docks at the sea's level a visitor may lie at (column indices): not a survivor town's. */
  const docksOf = (w: World): Set<number> => {
    const out = new Set<number>();
    for (const c of cellsOfKind(w, 'dock')) {
      if (keyY(c) !== 0 || towns.some((t) => ofTown(t, keyX(c), keyZ(c)))) continue;
      if (!ruinUninhabitable(w.blocks.get(c)?.ruin)) out.add(keyX(c) + keyZ(c) * size);
    }
    return out;
  };
  /** (Sea 53) The shipyards' slips, whose launches need the water off them, and every Dock that is a yard's own. */
  const yardsNow = (): { slips: Slip[]; own: Set<number> } => {
    const slips: Slip[] = [], own = new Set<number>();
    for (const y of empire.yards()) {
      for (const q of y.pieces ?? []) {
        for (const c of q.cols) own.add(c.x + c.z * size);
        if (q.kind !== 'slip' || q.cols.length === 0) continue;
        // Its middle line, from its land end out: across it, the middle of its columns.
        const across = q.cols.map((c) => (c.x + 0.5) * Math.abs(q.dz) + (c.z + 0.5) * Math.abs(q.dx));
        const lo = Math.min(...across), hi = Math.max(...across), mid = (lo + hi) / 2;
        slips.push({ x: q.dx ? q.x + 0.5 - q.dx / 2 : mid, z: q.dz ? q.z + 0.5 - q.dz / 2 : mid, dx: q.dx, dz: q.dz, n: q.n, w: hi - lo + 1 });
      }
      if (isBoathouse(y)) for (const c of y.onto) own.add(keyX(c) + keyZ(c) * size);
    }
    return { slips, own };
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
  /** The world's columns built on at the sea's level, the same set while the world is the same. */
  let built: { w: World; atSea: Set<number> } | null = null;
  const atSeaNow = (): Set<number> => {
    const w = host.world();
    if (built?.w !== w) built = { w, atSea: seaBlocks(w) };
    return built.atSea;
  };
  /** What is solid at sea (land, piers, quays): the voyage's, else made from the world. */
  const solidNow = (): Solid => seaOf(view.stage)?.voyage?.solid ?? solidOf(size, host.height, atSeaNow()).solid;
  /** Her way from her town to the player's shore, and how she lies there (./way-in.ts). Null: no place for her now. */
  const makeRoute = (): WayIn | null => {
    if (!first) return null;
    const { slips, own } = yardsNow();
    return wayIn({ plan, height: host.height, from: first.berth, atSea: atSeaNow(), docks: docksOf(host.world()), yards: own, slips, lit: host.landClear, solid: solidNow(), others: othersNow() });
  };
  const rules = neighboursOf(empire);
  rules.traderSails();
  const boat = new TraderBoat(1);
  /** (Sea 53) Seconds till a place for her is looked for again, and till her berth is looked at as she comes in. */
  let again = 0, look = 0, wait = LOOK_AGAIN;
  /** The world her way was last laid in (or looked for in). */
  let laidIn: World | null = null;
  /** Looks in a row her berth was found taken; seconds she has made no way close in. */
  let taken = 0, stuck = 0, wasAlong = 0;
  /** No place for her: she waits at home, or outward bound comes about. */
  let noPlace = false;
  /**
   * Where her crew set the crates down: at her berth, on the pier's deck a few steps shoreward of her
   * plank's foot; else by the
   * landing's fire.
   */
  function pileFor(r: WayIn | null): TownsShow['pile'] {
    return r?.pile ?? { x: plan.landing.fire.x + 0.5 + 1.6, z: plan.landing.fire.z + 0.5 + 1.2 };
  }
  const show: TownsShow = {
    towns,
    banner: (id) => {
      const s = stateOf(id);
      // (Neighbours 10) Fired on: red.
      return s?.joined ? 'ally' : neighboursOf(empire).grudge(id) === 'hostile' ? 'hostile' : s?.met || neighboursOf(empire).grudge(id) ? BAND[s!.stance] : null;
    },
    colour: () => flagColour(host.world()),
    own: (id) => TOWN_COLOURS[Math.abs(towns.find((t) => t.id === id)?.seed ?? 0) % TOWN_COLOURS.length]!,
    // (Neighbours 03) Every town not yet met shows her smoke, the first and the far ones alike.
    smoke: (id) => empire.chapter >= 4 && !stateOf(id)?.met,
    trader: null,
    pierLife: () => {
      const s = first ? stateOf(first.id) : undefined;
      if (!s) return null;
      return neighboursOf(empire).kindOf(s.id)?.pier[s.stance] ?? PIER_LIFE[s.stance];
    },
    fishers: [],
    bought: 0,
    pile: pileFor(null),
  };
  useTowns(view.stage, show);
  /** A way for her laid (or laid again): from home, or (Sea 53) under way, from where along it she is nearest. False: no place. */
  const lay = (): boolean => {
    laidIn = host.world();
    const w = first ? makeRoute() : null;
    if (!w || !first) return false;
    const was = show.trader;
    show.trader = { boat, route: w.route, town: first, shore: w.shore, berth: w.berth, pennant: w.pennant ?? null, deck: was?.deck ?? 0 };
    show.fishers = fishSpots(w.route, solidNow(), othersNow());
    show.pile = pileFor(w);
    boat.setLength(w.route.length);
    const at = was && boat.p > 0 ? traderAt(view.stage) : null;
    if (at) {
      let best = Infinity;
      for (let d = 0; d <= w.route.length; d += 0.5) {
        const q = w.route.at(d), off = Math.hypot(q.x - at.x, q.z - at.z);
        if (off < best) [best, boat.p] = [off, d / w.route.length];
      }
    }
    return true;
  };
  noPlace = !lay();

  // ── meeting: by her hail at her pier (./hail.ts, the sea's hail act) ──
  const piers = new Map<string, TownPier>();
  for (const tw of towns) {
    const p = pierOf(tw, host.world(), host.height, size);
    if (p) piers.set(tw.id, p);
  }
  // (Sea 54) The traders at her other ports: where towns and forts stand is told to their rules.
  const round: Rounds | null = contentOf(empire, rounds);
  round?.know({ towns: towns.map((q) => ({ id: q.id, x: q.berth.x, z: q.berth.z, ...(q.trader ? { trader: q.trader } : {}) })), forts: (plan.nations ?? []).map((n) => ({ id: n.id, x: n.x, z: n.z })) });
  /** Every trader lying at a port of hers now. */
  function tradersNow(): { port: string; x: number; z: number; heading: number }[] {
    const out: { port: string; x: number; z: number; heading: number }[] = [], home = boat.state === 'moored' && empire.traderHere() ? traderAt(view.stage) : null;
    if (home) out.push({ port: HOME, x: home.x, z: home.z, heading: home.heading });
    for (const r of round?.lying() ?? []) out.push({ port: r.port, x: r.x, z: r.z, heading: round!.rovers.find((q) => q.at === r.port)?.heading ?? 0 });
    return out;
  }
  const stand = groundAt(host.world(), host.height, size);
  useTownsAtSea({ empire, towns, piers, stand: (x, z) => stand(Math.floor(x), Math.floor(z)), bell: () => soundAt(view.stage, 'bell'), traders: tradersNow, stall: (port) => host.openTrader?.(port) });
  const offMet = empire.on('met', () => (readIn = 0));
  const offTraded = empire.on('traded', () => (readIn = 0));
  // (Neighbours 05) A town joins (asked, or a lighthouse relit): her banner changes at the next read, her people
  // cheer on her pier, and her "is yours" is said once (./join.ts).
  forgetJoins();
  const offJoined = empire.on('joined', (p) => {
    readIn = 0;
    // (Taken by force: nobody cheers; ./mood says it.)
    if (!contentOf(empire, mood)?.fell().includes(p.town)) joined(p.town);
  });

  const offTrader = empire.on('trader', () => (readIn = 0));
  const offLeft = empire.on('traderLeft', () => (readIn = 0));

  // ── the bubble over her ──
  const layer = document.createElement('div');
  layer.className = 'lc-sea';
  layer.dataset.ui = 'towns';
  host.parent.appendChild(layer);
  // (Platform 13) A clickable tag (../tag/tag.ts): its scales, "Trader" and the click mark; it lifts under the pointer.
  const bubble = actTag({
    ui: 'trader',
    picture: SCALES_SVG,
    how: 'click',
    act: () => host.openTrader?.(),
  });
  layer.appendChild(bubble);
  let wordWas = '';
  // (Sea 54) At the helm: home's trader is in, and how long yet. One small word over the chart.
  const homeWord = document.createElement('p');
  homeWord.className = 'lc-trader-home';
  homeWord.dataset.ui = 'trader-home';
  homeWord.hidden = true;
  // (Of the page itself, kept while the town's own things are put away at a helm.)
  homeWord.dataset.uiKeep = '';
  host.parent.appendChild(homeWord);
  let homeWas = '';
  /** The ports whose trader was told of (the bell and a line, once a call, with her within NEAR_PORT). */
  const toldOf = new Set<string>();
  const stepPorts = (): void => {
    const open = host.trading?.() ?? null, lying = round?.lying() ?? [], helm = host.atHelm?.() ?? false;
    if (open !== null && open !== HOME) round?.stays(open, LINGER);
    const here = empire.traderHere();
    setHidden(homeWord, !(helm && here && boat.state === 'moored'));
    if (helm && here) {
      const text = stallLines.line('stall.home', { n: Math.max(1, Math.ceil(here.leaves / 60)) });
      if (text !== homeWas) homeWord.textContent = homeWas = text;
    }
    for (const id of toldOf) if (!lying.some((q) => q.port === id)) toldOf.delete(id);
    const her = helm ? seaOf(view.stage)?.voyage?.boat : null;
    for (const q of lying) {
      if (!her || toldOf.has(q.port) || Math.hypot(q.x - her.x, q.z - her.z) > NEAR_PORT) continue;
      toldOf.add(q.port);
      soundAt(view.stage, 'bell');
      passLine(view.stage, { key: 'trader-here', text: stallLines.line('stall.here', { place: portName(empire, towns, q.port) }), life: 5 });
    }
  };

  /** (Sea 54) What her buildings made for her ships is told: the first of each kind, and every chart. */
  const stepMakers = (): void => {
    const m = contentOf(empire, makers)?.told();
    if (!m) return;
    const a = m.area === undefined ? null : contentOf(empire, areasRules)?.map?.list[m.area];
    passLine(view.stage, { key: 'makers', text: makersLines.line(`makers.made-${m.kind}`, { place: a ? areaName(a) : '' }), life: 6 });
  };

  /**
   * Her sailing (Sea 53). A place for her is looked for till there is one; her way is laid afresh as she sets out (Docks,
   * light and ships move), and her berth looked at as she comes in: taken since, she takes another. Made fast, and only
   * then, the rules have her here; she stays while her card is open.
   */
  const stepTrader = (dt: number, town: WorldTown): void => {
    again -= dt;
    look -= dt;
    let here = empire.traderHere()?.town === town.id;
    const due = states.find((s) => s.id === town.id)?.visitDue ?? null;
    if (noPlace && host.world() !== laidIn) again = Math.min(again, LOOK_AGAIN);
    if (noPlace && again <= 0 && (here || (due !== null && due < 90))) {
      wait = Math.min(60, host.world() === laidIn ? wait * 2 : LOOK_AGAIN);
      again = wait;
      if (boat.state === 'home') noPlace = !lay();
    }
    // (A save that has her here, and nowhere for her to lie: she is on her way still.)
    if (here && noPlace && boat.state === 'home') {
      rules.traderNotIn();
      readIn = 0;
      here = false;
    }
    const tr = show.trader;
    if (!tr) return;
    const barred = !here && rules.traderBarred();
    // Under way, close in: is her berth still free, and does she get on?
    const left = (1 - boat.p) * boat.length;
    if (boat.state === 'out' && left < 45 && look <= 0 && !barred) {
      look = LOOK_BERTH;
      const others = othersNow();
      const free = tr.berth ? standsClear(tr.berth, solidNow(), others) : liesClear(tr.route, atSeaNow(), size, others);
      taken = free ? 0 : taken + 1;
      stuck = left < 30 && Math.abs(boat.along - wasAlong) < 0.1 ? stuck + 1 : 0;
      wasAlong = boat.along;
      if (taken >= 3 || stuck >= 7) {
        taken = stuck = 0;
        noPlace = !lay();
      }
    }
    const now = show.trader ?? tr;
    const end = now.route.at(now.route.length - (now.berth ? 0 : BOW_OFF)), at = boat.p >= 1 ? traderAt(view.stage) : null;
    const wasHome = boat.state === 'home';
    if (here && host.trading?.() === HOME) rules.traderStays(LINGER);
    const step = boat.step(dt, { due, here, walled: !!now.walled || noPlace || barred, in: !at || Math.hypot(at.x - end.x, at.z - end.z) < 2.2, aboard: crewAboard(view.stage) });
    // (Laid afresh as she sets out, but where nothing has moved and her berth is free: a search over the sea.)
    if (wasHome && boat.state === 'out' && !(laidIn === host.world() && now.berth && standsClear(now.berth, solidNow(), othersNow()))) {
      noPlace = !lay();
      if (noPlace && show.trader) {
        [boat.state, boat.p, boat.speed] = ['home', 0, 0];
        again = LOOK_AGAIN;
      }
    }
    if (boat.state === 'out' && show.trader && show.trader.deck === 0) show.trader.deck = CRATES;
    if (step.moored && !here) rules.traderFast();
    if (step.home && show.trader) show.trader.deck = 0;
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
        // (Neighbours 10) Not one it is saying itself just now, in its own words (./mood).
        const says = neighboursOf(empire).deeds();
        for (const line of watch.step(states, (id) => towns.find((tw) => tw.id === id)?.name ?? '', (id) => says.some((d) => d.town === id))) host.tell(line);
        // The towns in sight, not joined, near her boat (Home 44), the nearest first (the Missions' is the first with a choice to
        // make: ./town-step.ts; Neighbours 09: a town with nothing to do no longer hides the next one's).
        const her = seaOf(view.stage)?.voyage?.boat ?? plan.landing.fire;
        const near: { id: string; d: number }[] = [];
        for (const tw of towns) {
          if (stateOf(tw.id)?.joined) continue;
          if (!host.seen(Math.round(tw.x), Math.round(tw.z)) && !host.seen(tw.berth.x, tw.berth.z)) continue;
          const d = Math.hypot(tw.berth.x - her.x, tw.berth.z - her.z);
          if (d <= CHOICE) near.push({ id: tw.id, d });
        }
        noteSighted(near.sort((a, b) => a.d - b.d).map((q) => q.id));
      }
      // Her lines, said one at a time over her pier.
      tickHail(dt);
      tickJoin(dt);
      if (first) stepTrader(dt, first);
      stepPorts();
      stepMakers();
      smokeKey = towns.filter((tw) => show.smoke(tw.id)).map((tw) => tw.id).join(',');
      // The bubble over her while she lies at the player's shore and the rules have her here.
      const cam = view.getCamera();
      const r = canvasBox(view.canvas);
      const away = host.busy() || view.getEyeCamera() !== null || cam.zoom < Math.max(MAP_ZOOM, flatStart(r.width / Math.max(1, r.height)));
      const here = empire.traderHere();
      const on = !away && boat.state === 'moored' && here !== null;
      const top = on ? drawnTrader(view.stage) : null;
      if (!top) setHidden(bubble, true);
      else {
        const [x, y] = view.worldToScreen([top.x, top.y, top.z]);
        if (x < -40 || y < -40 || x > r.width + 40 || y > r.height + 40) setHidden(bubble, true);
        else {
          setHidden(bubble, false);
          bubble.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
          const text = stallLines.line('stall.trader');
          if (text !== wordWas) tagWords(bubble, SCALES_SVG, (wordWas = text));
        }
      }
    },
    bought(map) {
      if ((host.trading?.() ?? HOME) === HOME) show.bought++;
      if (map) unrollMap(view.stage);
    },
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
      layer.remove();
      homeWord.remove();
    },
  };
}
