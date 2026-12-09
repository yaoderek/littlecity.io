// The sea in the interface (design 8.3): the wheel over your ship, the helm's bar (sails, the eyes,
// Land), the Land button when she lies off a shore, and the moment an island comes out of the mist.
// Owner: Voyage. startSea is called by main.ts once an empire session exists (never in Free build).
//
//   the wheel    a small round button floating over the flagship whenever she lies in the region in
//                view and nobody holds the camera: tap it (or tap the ship) to take the helm
//   the helm     the jobs owner's frame runs the helm job (src/empire/jobs/helm.ts); its bar here holds
//                the sail button (furled, half, full), the eyes (chase, the helm's own) and Land
//   Land         also in the builder's view when she has sailed herself to an island ("Sail there")
//   found        a new island: its name written on a card, a ship's bell, gulls
//
// Sizes and look copy the existing buttons: the jobs' hand button (30 px, 36 on touch) for the wheel,
// .lc-text-btn for the bar, fly mode's Land corner.

import { requestSpots } from '@/life/empire/requests.system';
import { track } from '@/app/analytics';
import { SEA_Y } from '@/core/grid';
import { createJobFrame, type JobFrame } from '@/empire/jobs/frame';
import { helmJob, type HelmTarget } from '@/empire/jobs/helm';
import type { SessionDriver } from '@/empire/session';
import { createPainter } from '@/empire/sea/painter';
import { pierOf } from '@/empire/sea/start';
import { createVoyage, type Voyage } from '@/empire/sea/voyage';
import { hullFits } from '@/empire/sea/sailing';
import type { SeaThing } from '@/empire/sea/floating';
import type { RegionId } from '@/empire/api';
import { t } from '@/i18n';
import { gullCall, strike } from '@/life/sound/synth';
import { holdAudio, releaseAudio } from '@/life/sound/context';
import { soundOn } from '@/life/sound/volume';
import type { TownView } from '@/render/api';
import type { ShapePlan } from '@/resolve/plan';
import { CELL_H, keyX, keyY, keyZ } from '@/core/grid';
import { addShip, skiffDue } from '@/empire/ships';
import { HOME, type EmpireState, type SeaPos, type ShipKind } from '@/empire/api';
import { el, isCoarsePointer } from '../../dom';
import type { FlyMode, FlySea } from '../../fly';
import { cornerOf, regionAt as seaRegionAt } from '@/empire/chart';
import { inkFromLighthouse } from '@/empire/ships';
import { CHANNEL, REGION, type Bounty, type ChartPicture, type SeaView } from '@/empire/api';
import './sea.css';

export interface SeaUiHost {
  session: SessionDriver;
  view: TownView;
  /** The interface's root: the buttons and cards go in it. */
  parent: HTMLElement;
  /** The jobs owner's frame, if the interface made one; otherwise the sea makes its own for the helm. */
  frame?: JobFrame;
  /** The focus region's shape plan now (a boathouse on home keeps the skiff). */
  shape(): ShapePlan;
  /** Fly mode (src/ui/fly.ts): in Empire its box is the inked sea and the focus follows the eye. */
  fly?: FlyMode;
  /** Fishing from the deck (the jobs owner's startFishingAt): false when it cannot start. */
  fishAt?(at: SeaPos, heading: number): boolean;
  /** The interface's way to put itself away while the helm has the screen. */
  hud?: { hide(on: boolean): void };
  /** Glides the builder's camera to look at a place (the interface's glideTo), and says one line under the coins. */
  show?(target: readonly [number, number, number], line: string): void;
}

export interface SeaUi {
  readonly voyage: Voyage;
  /** Takes the helm (as the wheel does). False: she is not here, or a job is running. */
  helm(): boolean;
  /** "Sail there" (design 8.3; the chart's island card calls it). */
  sailTo(region: RegionId): boolean;
  /** Opens the chart's island card for a region (null closes it): what a tap on the chart does. */
  card(region: RegionId | null): void;
  dispose(): void;
}

const WHEEL_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="1.6"/>${Array.from({ length: 8 }, (_, k) => {
  const a = (k * Math.PI) / 4;
  const c = Math.cos(a), s = Math.sin(a);
  return `<line x1="${(12 + c * 1.6).toFixed(2)}" y1="${(12 + s * 1.6).toFixed(2)}" x2="${(12 + c * 10).toFixed(2)}" y2="${(12 + s * 10).toFixed(2)}"/>`;
}).join('')}</svg>`;

/** Off the head of home's pier, pointing out to sea. */
function pierBerth(session: SessionDriver): { at: SeaPos; heading: number } | null {
  const r = session.region(HOME);
  const p = pierOf(r.terrain);
  if (!p) return null;
  const at = session.toSea(p.head[0] + p.dx * 2 + 0.5, p.head[1] + p.dz * 2 + 0.5);
  return { at, heading: ((Math.atan2(-p.dx, -p.dz) * 180) / Math.PI + 360) % 360 };
}

/** What a bounty is called on the chart's island card (literal lines, so the languages tool finds them). */
function bountyWords(b: Bounty): string {
  switch (b) {
    case 'forest': return t('A forest');
    case 'plain': return t('A fertile plain');
    case 'shoals': return t('Rich shoals');
    case 'marble': return t('Marble quarry');
    case 'ruins': return t('Old ruins');
    case 'snow': return t('Snow all year');
    case 'port': return t('A foreign port');
    case 'nest': return t("A raiders' nest");
    case 'skerry': return t('A skerry');
    case 'island': return t('An island');
  }
}

const SAIL_LINES = (): string[] => [t('Sails furled'), t('Half sail'), t('Full sail')];

/** A boathouse on home: the water beside it, where the skiff lies (design 8.2), or null. */
function boathouseBerth(shape: ShapePlan, session: SessionDriver, voyageSolid: (sx: number, sz: number) => boolean): SeaPos | null {
  for (const [id, r] of shape.roles) {
    if (r.role !== 'boathouse') continue;
    const s = shape.structures.get(id);
    if (!s) continue;
    for (const cell of s.cells) {
      for (const [dx, dz] of [[0, 2], [0, -2], [2, 0], [-2, 0], [0, 3], [0, -3], [3, 0], [-3, 0]] as const) {
        const p = session.toSea(keyX(cell) + dx + 0.5, keyZ(cell) + dz + 0.5);
        if (!voyageSolid(p.sx, p.sz)) return p;
      }
    }
  }
  return null;
}

/** Writes into the ledger's record (docs/empire/requests/voyage.md asks for a method). */
const mutable = (s: Readonly<EmpireState>): EmpireState => s as EmpireState;

/** `?empire=new&ship=skiff|cog|galleon`: a fresh empire whose flagship lies off home's pier (tests, pictures). */
function askedShip(): ShipKind | null {
  const p = new URLSearchParams(location.search);
  const ship = p.get('ship');
  return p.get('empire') === 'new' && (ship === 'skiff' || ship === 'cog' || ship === 'galleon') ? ship : null;
}

export function startSea(host: SeaUiHost): SeaUi {
  const { session, view } = host;
  const state = mutable(session.empire.state);
  const asked = askedShip();
  if (asked && !state.ships.length) {
    const pier = session.empire.state.at === HOME ? pierBerth(session) : null;
    addShip(state, asked, HOME, pier?.at ?? session.toSea(24, 4), pier?.heading ?? 0);
  }
  const voyage = createVoyage(session);
  // The test address's flagship lies well off the pier (the settlers' cog comes alongside it), clear all round.
  if (asked && voyage.boat && voyage.flagship) {
    const b = voyage.boat;
    const from = { ...b.pos };
    find: for (let r = 6; r <= 16; r++) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const p = { sx: from.sx + Math.cos(a) * r, sz: from.sz + Math.sin(a) * r };
        if (hullFits(voyage.solid, voyage.flagship.kind, p, b.heading) && hullFits(voyage.solid, voyage.flagship.kind, p, (b.heading + 90) % 360)) {
          b.pos = p;
          voyage.flagship.at = { ...p };
          break find;
        }
      }
    }
  }
  const painter = createPainter(view);
  const ownFrame = !host.frame;
  const frame = host.frame ?? createJobFrame({ view, session, parent: host.parent, ...(host.hud ? { hud: host.hud } : {}) });
  const helm = helmJob();
  frame.register(helm as never);
  const touch = isCoarsePointer();
  /** The town's request bubbles, in render space (src/life/empire/requests.system.ts). */
  const bubbles = (): [number, number, number][] => requestSpots(view.stage).map((b) => [b.x, b.y, b.z]);

  // ── the wheel over the ship ────────────────────────────────────────────
  const wheel = el('button', { class: 'lc-sea-wheel', html: WHEEL_SVG, attrs: { type: 'button', 'aria-label': t('Take the helm'), title: t('Take the helm'), 'data-ui': 'sea-wheel', hidden: '' } });
  const layer = el('div', { class: 'lc-sea-layer' }, [wheel]);
  host.parent.appendChild(layer);
  const stop = (e: Event): void => e.stopPropagation();

  // ── the helm's bar (inside the frame's layer, over the town) ─────────────
  const sailBtn = el('button', { class: 'lc-card lc-text-btn', attrs: { type: 'button', 'data-ui': 'sea-sail' } });
  const eyesBtn = el('button', { class: 'lc-card lc-text-btn', attrs: { type: 'button', 'data-ui': 'sea-eyes' } });
  const landBtn = el('button', { class: 'lc-card lc-text-btn lc-primary', text: t('Go ashore'), attrs: { type: 'button', 'data-ui': 'sea-land', hidden: '' } });
  const fishBtn = el('button', { class: 'lc-card lc-text-btn lc-primary', text: t('Fish'), attrs: { type: 'button', 'data-ui': 'sea-fish', hidden: '' } });
  const bar = el('div', { class: 'lc-sea-bar', attrs: { hidden: '' } }, [fishBtn, sailBtn, eyesBtn, landBtn]);
  frame.el.appendChild(bar);
  for (const b of [sailBtn, eyesBtn, landBtn, fishBtn]) {
    // The frame's layer takes every press for the job; the bar's are the bar's.
    for (const type of ['pointerdown', 'touchstart', 'mousedown'] as const) b.addEventListener(type, stop);
  }
  sailBtn.addEventListener('click', () => helm.sail());
  eyesBtn.addEventListener('click', () => helm.eyes());
  /**
   * She has been out since she last landed (the helm, or "Sail there"): only then does the builder's view offer
   * Land. A skiff lying at her boathouse, or a ship at her berth, is not off a shore waiting to land.
   */
  let sailed = false;
  landBtn.addEventListener('click', () => {
    // The view becomes the builder's, over the island landed on (design 8.3), not over the one she left.
    const l = voyage.landing();
    if (helm.land() && l) {
      sailed = false;
      const [x, z] = session.toRender(l.shore);
      view.setCamera({ target: [x, 1, z] });
    }
  });
  fishBtn.addEventListener('click', () => fishHere());
  const barApi: NonNullable<HelmTarget['bar']> = {
    show(on) {
      bar.hidden = !on;
    },
    update(s) {
      const sail = SAIL_LINES()[s.sail]!;
      if (sailBtn.textContent !== sail) sailBtn.textContent = sail;
      const eyes = s.eyes === 'chase' ? t('At the wheel') : t('Behind her');
      if (eyesBtn.textContent !== eyes) eyesBtn.textContent = eyes;
      landBtn.hidden = !s.land;
    },
  };

  // ── Land from the builder's view ───────────────────────────────────────
  const shoreBtn = el('button', { class: 'lc-card lc-text-btn lc-primary lc-sea-shore', text: t('Go ashore'), attrs: { type: 'button', 'data-ui': 'sea-shore', hidden: '' } });
  layer.appendChild(shoreBtn);
  const fishShore = el('button', { class: 'lc-card lc-text-btn lc-primary lc-sea-fish', text: t('Fish'), attrs: { type: 'button', 'data-ui': 'sea-fish-builder', hidden: '' } });
  layer.appendChild(fishShore);
  fishShore.addEventListener('click', () => fishHere());
  shoreBtn.addEventListener('click', () => landHere());

  // ── an island found ────────────────────────────────────────────────────
  const found = el('div', { class: 'lc-card lc-sea-found', attrs: { 'data-ui': 'sea-found', hidden: '' } });
  layer.appendChild(found);
  let foundLeft = 0;
  const queue: RegionId[] = [];

  const aspect = (): number => view.canvas.clientWidth / Math.max(1, view.canvas.clientHeight);
  const takeHelm = (): boolean => {
    if (frame.active || !voyage.flagshipHere()) return false;
    const ok = frame.start('helm', { voyage, aspect, bar: barApi } satisfies HelmTarget);
    if (ok) track('empire_sailed', { how: 'helm' });
    return ok;
  };
  // "Sail there": the view follows her until the player looks elsewhere; then she sails on by herself, and a
  // tap on her (or her wheel) follows her again. (The view was held on her for the whole voyage.)
  let following = false;
  /** Where the view was put on her last frame (sea columns): moved from there, the player has looked away. */
  let followedAt: { sx: number; sz: number } | null = null;
  const followHer = (): void => {
    following = true;
    followedAt = null;
    voyage.watched = true;
  };
  /** She is sailing herself somewhere and the view has left her: a tap on her follows her again. */
  const unwatched = (): boolean => voyage.course !== null && !following;
  wheel.addEventListener('click', () => {
    if (unwatched()) followHer();
    else void takeHelm();
  });
  for (const type of ['pointerdown', 'mousedown', 'touchstart'] as const) wheel.addEventListener(type, stop);

  // Tapping the ship itself takes the helm too: a real tap only (short, still, one finger), never the end of a
  // pinch or a drag that happened to lift over her (zooming out near the boathouse took the helm).
  const downs = new Map<number, { x: number; y: number; at: number }>();
  let multi = false;
  const onDown = (e: PointerEvent): void => {
    downs.set(e.pointerId, { x: e.clientX, y: e.clientY, at: performance.now() });
    if (downs.size > 1) multi = true;
  };
  const onCancel = (e: PointerEvent): void => void downs.delete(e.pointerId);
  const onTap = (e: PointerEvent): void => {
    const d = downs.get(e.pointerId);
    downs.delete(e.pointerId);
    const wasMulti = multi;
    if (downs.size === 0) multi = false;
    if (!d || wasMulti || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12 || performance.now() - d.at > 600) return;
    if (frame.active || session.empire.raid.on || (!voyage.flagshipHere() && !unwatched())) return;
    const pose = voyage.renderPose();
    if (!pose) return;
    const r = view.canvas.getBoundingClientRect();
    const [sx, sy] = view.worldToScreen([pose.x, SEA_Y + 0.8, pose.z]);
    if (Math.hypot(e.clientX - r.left - sx, e.clientY - r.top - sy) < (touch ? 34 : 26)) {
      if (unwatched()) followHer();
      else takeHelm();
    }
  };
  view.canvas.addEventListener('pointerdown', onDown);
  view.canvas.addEventListener('pointerup', onTap);
  view.canvas.addEventListener('pointercancel', onCancel);

  const landHere = (): void => {
    const l = voyage.land();
    if (!l) return;
    sailed = false;
    const [x, z] = session.toRender(l.shore);
    view.setCamera({ target: [x, 1, z] });
  };

  let audio: AudioContext | null = null;
  const sound = (what: 'bell' | 'gulls'): void => {
    if (!soundOn()) return;
    try {
      audio ??= holdAudio();
      if (what === 'bell') {
        strike(audio, audio.destination, 523, 'bell', 0.16);
        strike(audio, audio.destination, 523, 'bell', 0.12, audio.currentTime + 0.42);
      } else gullCall(audio, audio.destination, 0.05, 3);
    } catch {
      // No sound on this page: the card says it all.
    }
  };
  const showFound = (id: RegionId): void => {
    const r = session.empire.chart.regions[id]!;
    found.replaceChildren(el('span', { text: t('Land ho!') }), el('b', { text: t(r.name) }));
    found.hidden = false;
    found.classList.remove('lc-sea-pop');
    void found.offsetWidth;
    found.classList.add('lc-sea-pop');
    foundLeft = 4.5;
    sound('bell');
    setTimeout(() => sound('gulls'), 700);
  };
  const offs = [
    voyage.on('found', (id) => {
      queue.push(id);
      track('empire_island_found', { bounty: session.empire.chart.regions[id]?.bounty ?? '' });
    }),
  ];

  // ── fly mode over the whole inked sea (design 8.5) ──────────────────────
  let flyAt = session.empire.state.at;
  const flySea: FlySea = {
    box() {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const id of session.empire.state.inked) {
        const [x, z] = session.toRender(cornerOf(id));
        x0 = Math.min(x0, x);
        z0 = Math.min(z0, z);
        x1 = Math.max(x1, x + REGION);
        z1 = Math.max(z1, z + REGION);
      }
      return { lo: [x0, SEA_Y + 0.16, z0], hi: [x1, 40, z1] };
    },
    follow(eye) {
      // The focus may have moved by anybody's hand (the session follows the eye too): fly mode shifts by
      // whatever it moved since the last frame.
      const was = flyAt;
      let at = session.empire.state.at;
      if (at === was) {
        const p = session.toSea(eye[0], eye[2]);
        const id = seaRegionAt(p);
        if (id !== null && id !== at && session.empire.mayLeave()) {
          const c = cornerOf(id);
          const lx = p.sx - c.sx, lz = p.sz - c.sz;
          if (lx >= CHANNEL && lz >= CHANNEL && lx <= REGION - CHANNEL && lz <= REGION - CHANNEL && session.focus(id)) at = session.empire.state.at;
        }
      }
      flyAt = at;
      if (at === was) return null;
      const a = cornerOf(was), b = cornerOf(at);
      return [b.sx - a.sx, b.sz - a.sz];
    },
  };
  host.fly?.setSea(flySea);

  // ── the chart's picture, for the sea view (design 8.3) ──────────────────
  const seaView = (view as TownView & { sea?: SeaView }).sea ?? null;
  const chartPicture = (): ChartPicture => {
    const s = session.empire.state;
    const inked = new Set(s.inked);
    const origin = session.toRender({ sx: 0, sz: 0 });
    const routes: (readonly [number, number])[][] = [];
    for (const ship of s.ships) {
      if (!ship.route) continue;
      const a = session.toRender(cornerOf(ship.from)), b = session.toRender(cornerOf(ship.route.to));
      routes.push([[a[0] + REGION / 2, a[1] + REGION / 2], [b[0] + REGION / 2, b[1] + REGION / 2]]);
    }
    if (voyage.course !== null && voyage.boat) {
      const a = session.toRender(voyage.boat.pos), b = session.toRender(cornerOf(voyage.course));
      routes.push([[a[0], a[1]], [b[0] + REGION / 2, b[1] + REGION / 2]]);
    }
    return {
      origin,
      regions: session.empire.chart.regions.map((r) => ({
        id: r.id,
        bounty: r.bounty,
        name: s.regions[r.id]?.name ?? t(r.name),
        yours: !!s.regions[r.id] && (r.id !== HOME || s.founded !== undefined),
        inked: inked.has(r.id),
      })),
      routes,
    };
  };
  let chartFor = '';
  const feedChart = (): void => {
    if (!seaView) return;
    const s = session.empire.state;
    const key = `${s.at}|${s.inked.length}|${s.ships.map((x) => x.route?.to ?? -1).join(',')}|${voyage.course}`;
    if (key === chartFor) return;
    chartFor = key;
    seaView.setChart(chartPicture());
    seaView.setInked(new Set(s.inked));
  };

  // ── the chart's island card: Go there, Sail there (design 8.3) ──────────
  const cardName = el('b');
  const cardWhat = el('span');
  const goBtn = el('button', { class: 'lc-card lc-text-btn lc-primary', text: t('Go there'), attrs: { type: 'button', 'data-ui': 'sea-go' } });
  const sailBtnCard = el('button', { class: 'lc-card lc-text-btn lc-primary', text: t('Sail there'), attrs: { type: 'button', 'data-ui': 'sea-sail-there' } });
  const card = el('div', { class: 'lc-card lc-sea-card', attrs: { 'data-ui': 'sea-card', hidden: '' } }, [cardName, cardWhat, el('div', { class: 'lc-sea-card-row' }, [goBtn, sailBtnCard])]);
  layer.appendChild(card);
  let cardFor: RegionId | null = null;
  const openCard = (id: RegionId | null): void => {
    cardFor = id;
    card.hidden = id === null;
    if (id === null) return;
    const s = session.empire.state;
    const r = session.empire.chart.regions[id]!;
    cardName.textContent = s.regions[id]?.name ?? t(r.name);
    cardWhat.textContent = bountyWords(r.bounty);
    const yours = !!s.regions[id] && (id !== HOME || s.founded !== undefined);
    goBtn.hidden = !yours || id === s.at;
    sailBtnCard.hidden = !voyage.flagship || id === s.at && voyage.flagshipHere();
  };
  goBtn.addEventListener('click', () => {
    if (cardFor === null) return;
    const id = cardFor;
    openCard(null);
    // "Flying round the empire": the view goes there, no ship needed.
    if (!session.focus(id)) return;
    view.setCamera({ target: [REGION / 2, 1, REGION / 2], zoom: 1.4 });
  });
  sailBtnCard.addEventListener('click', () => {
    if (cardFor === null) return;
    const id = cardFor;
    openCard(null);
    if (voyage.sailTo(id)) {
      followHer();
      track('empire_sailed', { how: 'course', bounty: session.empire.chart.regions[id]?.bounty ?? '' });
    }
  });
  for (const b of [goBtn, sailBtnCard]) for (const type of ['pointerdown', 'mousedown', 'touchstart'] as const) b.addEventListener(type, stop);
  // A tap on the chart, a real one (short, still, one finger): the end of a pan, a turn or a pinch over the
  // chart opened the card of whatever island the pointer lifted over.
  const chartDowns = new Map<number, { x: number; y: number; at: number }>();
  let chartMulti = false;
  const onChartDown = (e: PointerEvent): void => {
    chartDowns.set(e.pointerId, { x: e.clientX, y: e.clientY, at: performance.now() });
    if (chartDowns.size > 1) chartMulti = true;
  };
  const onChartCancel = (e: PointerEvent): void => void chartDowns.delete(e.pointerId);
  const onChartTap = (e: PointerEvent): void => {
    const d = chartDowns.get(e.pointerId);
    chartDowns.delete(e.pointerId);
    const wasMulti = chartMulti;
    if (chartDowns.size === 0) chartMulti = false;
    if (!seaView?.charting) return;
    if (!d || wasMulti || e.button !== 0 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12 || performance.now() - d.at > 600) return;
    const r = view.canvas.getBoundingClientRect();
    const p = seaView.pick(e.clientX - r.left, e.clientY - r.top);
    openCard(p && session.empire.state.inked.includes(p.region) ? p.region : null);
  };
  view.canvas.addEventListener('pointerdown', onChartDown);
  view.canvas.addEventListener('pointercancel', onChartCancel);
  view.canvas.addEventListener('pointerup', onChartTap);

  // ── what the water gave ────────────────────────────────────────────────
  const took = el('div', { class: 'lc-card lc-sea-took', attrs: { 'data-ui': 'sea-took', hidden: '' } });
  layer.appendChild(took);
  let tookLeft = 0;
  offs.push(
    voyage.on('took', (r) => {
      if (r.inked !== undefined) return; // a bottle's island is the found card's
      const words = r.coins !== undefined ? t('A barrel: {n} coins', { n: String(r.coins) }) : t('A crate of pieces');
      took.textContent = words;
      took.hidden = false;
      tookLeft = 2.2;
      sound('gulls');
    }),
  );

  /**
   * Where the wheel goes: over the ship, unless a purse's coins or a request's bubble is there, then a step
   * to one side or the other, or higher: whichever is clear.
   */
  const crowd: [number, number][] = [];
  let crowdAge = 0;
  const clearSpot = (sx: number, sy: number): [number, number] => {
    if ((crowdAge -= 1) <= 0) {
      crowdAge = 10;
      crowd.length = 0;
      for (const p of session.empire.purses()) crowd.push(view.worldToScreen([keyX(p.at) + 0.5, keyY(p.at) * CELL_H + 0.7, keyZ(p.at) + 0.5]));
      for (const b of bubbles()) crowd.push(view.worldToScreen(b));
    }
    const room = touch ? 44 : 36;
    for (const [dx, dy] of [[0, 0], [-38, 10], [38, 10], [0, -34], [-64, 18], [64, 18]] as const) {
      const x = sx + dx, y = sy + dy;
      if (crowd.every(([cx, cy]) => Math.hypot(cx - x, cy - y) > room)) return [x, y];
    }
    return [sx, sy - 34];
  };

  // ── fishing from the deck at a shoal (the jobs owner's fishing) ─────────
  let shoal: SeaThing | null = null;
  offs.push(voyage.on('shoal', (s) => (shoal = s)));
  const fishHere = (): void => {
    const b = voyage.boat;
    if (!shoal || !b || !host.fishAt) return;
    if (frame.active === 'helm') frame.leave();
    const heading = ((Math.atan2(-(shoal.at.sx - b.pos.sx), -(shoal.at.sz - b.pos.sz)) * 180) / Math.PI + 360) % 360;
    host.fishAt(b.pos, heading);
  };

  let skiffCheck = 0;
  const offFrame = session.onFrame((dt, real) => {
    // A boathouse on home at Hamlet keeps a skiff (design 8.2): she is the first flagship.
    if ((skiffCheck -= real) <= 0) {
      skiffCheck = 1;
      if (session.empire.state.at === HOME && skiffDue(session.empire.state, true)) {
        const berth = boathouseBerth(host.shape(), session, voyage.solid);
        if (berth) {
          addShip(state, 'skiff', HOME, berth, 0);
          voyage.refresh();
          session.changed();
          // She arrives once: the view glides to her (on a phone the boathouse is often off the screen) and
          // one line says what she is for.
          if (!frame.active && session.cameraHeldBy === null) {
            const [x, z] = session.toRender(berth);
            host.show?.([x, 0.6, z], t('A skiff at your boathouse: tap her wheel to sail out and find new islands'));
          }
        }
      }
      // A lighthouse in a region of yours inks the regions within two of it (design 8.1).
      const at = session.empire.state.at;
      if (session.empire.settled && [...host.shape().roles.values()].some((r) => r.role === 'lighthouse')) {
        const fresh = inkFromLighthouse(state, at);
        if (fresh.length) session.changed();
      }
      feedChart();
    }
    voyage.frame(dt);
    if (host.fly?.phase !== 'flying') flyAt = session.empire.state.at;
    const vessels = voyage.vessels();
    painter.draw(vessels, voyage.floating());
    if (tookLeft > 0 && (tookLeft -= real) <= 0) took.hidden = true;
    const pose = voyage.renderPose();
    const free = !frame.active && session.cameraHeldBy === null;
    // While she sails herself somewhere and the player is watching, the builder's camera keeps her in the
    // middle; moved by the player (a drag, a zoom to a point), it lets her go.
    if (voyage.course === null) following = false;
    if (pose && free && voyage.course !== null && following && !seaView?.charting) {
      const c = view.getCamera().target;
      const now = session.toSea(c[0], c[2]);
      if (followedAt && Math.hypot(now.sx - followedAt.sx, now.sz - followedAt.sz) > 0.75) {
        following = false;
        followedAt = null;
        voyage.watched = false;
      } else {
        view.setCamera({ target: [pose.x, 0.6, pose.z] });
        const set = view.getCamera().target;
        followedAt = session.toSea(set[0], set[2]);
      }
    } else followedAt = null;
    // The wheel over her (and over her on a voyage the view has left, to follow her again).
    const here = pose && free && (voyage.flagshipHere() || unwatched()) && !session.empire.raid.on && !seaView?.charting;
    if (here) {
      const [sx, sy] = view.worldToScreen([pose.x, SEA_Y + 2.6, pose.z]);
      const [wx, wy] = clearSpot(sx, sy);
      wheel.style.left = `${wx.toFixed(1)}px`;
      wheel.style.top = `${wy.toFixed(1)}px`;
    }
    wheel.hidden = !here;
    // Land from the builder's view: she lies within reach of a shore but not yet at a landing.
    if (voyage.helm || voyage.course !== null) sailed = true;
    const l = free && sailed && voyage.boat ? voyage.landing() : null;
    const canFish = !!shoal && !!host.fishAt && (voyage.boat?.speed ?? 1) < 0.6;
    fishBtn.hidden = !canFish;
    // Not over the chart: there the player looks at the whole sea, not at her.
    const charting = seaView?.charting === true;
    // The chart's card belongs to the chart: back down in the builder's view it goes (it stayed, pinned over
    // whatever the view showed).
    if (!charting && cardFor !== null) openCard(null);
    fishShore.hidden = !(canFish && free) || charting;
    shoreBtn.hidden = !(l && voyage.boat && voyage.course === null && Math.hypot(l.at.sx - voyage.boat.pos.sx, l.at.sz - voyage.boat.pos.sz) > 1.5) || charting;
    // One island at a time comes out of the mist.
    if (foundLeft > 0) {
      foundLeft -= real;
      if (foundLeft <= 0) found.hidden = true;
    } else if (queue.length) showFound(queue.shift()!);
  });

  const ui: SeaUi = {
    voyage,
    helm: takeHelm,
    sailTo: (region) => {
      const ok = voyage.sailTo(region);
      if (ok) followHer();
      return ok;
    },
    card: (region) => openCard(region),
    dispose() {
      host.fly?.setSea(null);
      offFrame();
      for (const off of offs) off();
      view.canvas.removeEventListener('pointerdown', onDown);
      view.canvas.removeEventListener('pointercancel', onCancel);
      view.canvas.removeEventListener('pointerup', onTap);
      view.canvas.removeEventListener('pointerup', onChartTap);
      view.canvas.removeEventListener('pointerdown', onChartDown);
      view.canvas.removeEventListener('pointercancel', onChartCancel);
      if (frame.active === 'helm') frame.leave();
      painter.dispose();
      voyage.dispose();
      layer.remove();
      bar.remove();
      if (ownFrame) frame.dispose();
      if (audio) releaseAudio();
    },
  };
  return ui;
}
