// Empire's interface, put together (design 6, CONTRACTS 3.3). Owner: Interface.
//
// ../interface.ts makes one of these only when it is given an EmpireStage (`host.empire`); every Empire path
// of the interface hangs off it, so with none Free build is exactly as it was. What it adds to the screen is
// what the design allows and no more: the coins, people and rank (./hud.ts), the counts on the tray and their
// price tags (./counts.ts), "The town asks" (./asks.ts), and a few passing words (./moments.ts).

import type { Game } from '@/app/game';
import { track } from '@/app/analytics';
import type { CellKey } from '@/core/grid';
import type { Edit, World } from '@/core/world';
import type { EmpireStage, OpenRequest, Refusal } from '@/empire/api';
import { t } from '@/i18n';
import { applyEdits } from '@/world/world';
import type { Feedback } from '../feedback';
import type { Run } from '../length';
import type { Pick } from '../pick';
import type { MischiefToolId } from '../pieces';
import type { Tray } from '../tray';
import { createAsks, type Asks } from './asks';
import { createStockTray, type StockTray } from './counts';
import { gatedGame, refusalLine } from './gate';
import type { SessionDriver } from '@/empire/session';
import type { EmpireSessionExtras } from './host';
import { createHud, type EmpireHud } from './hud';
import { createKeelTag, islandName, nameIsland, rankWords, type KeelTag } from './moments';
import { HOME } from '@/empire/api';
import { powerOfItem } from './stock';

export type { EmpireSessionExtras, ModeHost } from './host';

/** Coins collected from purses within this long of each other are one `empire_collected` event, ms. */
const COLLECT_GAP = 1500;

export interface EmpireUi {
  readonly stage: EmpireStage;
  readonly counts: StockTray;
  readonly hud: EmpireHud;
  readonly asks: Asks;
  readonly keel: KeelTag;
  /** The game the player's hand edits through (the gate first). */
  readonly handGame: Game;
  /** The tray, once it is made (the counts need it). */
  attach(tray: Tray, root: HTMLElement): void;
  /** If the last refused edit was the gate's, shows it as design 6.1 says and returns true. */
  showRefusal(x: number, y: number): boolean;
  /** A held run cut to what the stock allows (the ghost and its count show only that much). */
  fitRun(run: Run, world: World, game: Game): Run;
  /**
   * A power about to be used (design 6.7): false (and why, by the cursor) when the rank has not brought it,
   * there are no charges left or the coins are not there. `pay` is called once it has done something.
   */
  power(item: MischiefToolId, pick: Pick | null, x: number, y: number): { ok: false } | { ok: true; pay(): void };
  /** Opens the one-line field to name a settled island (the focus one by default); nothing without the session's rename. */
  rename(id?: number): void;
  /** Whether "Rename this island" makes sense now (the focus is the player's and the session can rename). */
  readonly canRename: boolean;
  /** Closes the price tags and the card; true if any was open. */
  closeAll(): boolean;
  /** The town changed: the counts again (stock is a census of the town). */
  changed(): void;
  /** Once a frame. */
  frame(): void;
  /** What is on screen (tests, the console). */
  debug(): { coins: number; people: number; rank: number; tag: boolean; asks: boolean; counts: Record<string, string> };
  dispose(): void;
}

export function createEmpireUi(o: {
  stage: EmpireStage;
  /** The session's driver (src/empire/session), read as it now is; absent with the stand-in. */
  session(): (Partial<SessionDriver> & EmpireSessionExtras) | undefined;
  game: Game;
  feedback: Feedback;
  /** Why not, at the pointer (the interface's refuse, for lines of its own). */
  say(line: string, x: number, y: number): void;
  /** The canvas and the view's sea (when it has one): the chart's furniture is kept clear of the interface. */
  canvas?: HTMLCanvasElement;
  sea?: () => { setSafeArea?(insets: { top: number; right: number; bottom: number; left: number }): void } | undefined;
}): EmpireUi {
  const { stage, game } = o;
  let tray: Tray | null = null;
  let root: HTMLElement | null = null;
  let refusal: Refusal | null = null;
  const offs: (() => void)[] = [];

  const counts = createStockTray({
    stage,
    trayEl: () => tray!.el,
    bought(stock, n, cost) {
      track('empire_bought', { stock, n, coins: cost, rank: stage.state.rank });
    },
    opened: () => void tray?.closePopups(),
  });
  const asks = createAsks(stage, {
    taken: (r: OpenRequest) => track('empire_request_done', { kind: r.want.type, n: r.n, rank: stage.state.rank }),
  });
  const hud = createHud(stage, {
    openAsks: () => {
      counts.close();
      if (asks.isOpen) asks.close();
      else asks.open();
    },
  });
  const keel = createKeelTag(stage, {
    laid: (kind, cost) => track('empire_keel', { kind, coins: cost }),
    short: () => hud.bump(false),
  });
  const handGame = gatedGame(game, stage.gate, (r) => (refusal = r));

  // ── the empire's news ──────────────────────────────────────────────────
  let collected = 0;
  let collectTimer = 0;
  const flushCollected = (): void => {
    if (collected > 0) track('empire_collected', { coins: collected, rank: stage.state.rank });
    collected = 0;
  };
  offs.push(
    stage.on('coins', (c) => {
      hud.show();
      if (c.delta > 0) hud.bump(true);
      // A raid: a sack filled from the treasury, or one tapped and brought back (design 6.6).
      if (c.why === 'raid' || c.why === 'sack') hud.tick(c.delta);
      if (c.why === 'purse' && c.delta > 0) {
        collected += c.delta;
        window.clearTimeout(collectTimer);
        collectTimer = window.setTimeout(flushCollected, COLLECT_GAP);
      }
      counts.paint();
    }),
    stage.on('stock', () => {
      // The settlers' crates have opened: a House in hand, for the first request (homes). Only on an island
      // that is the player's: on one that is not, the Flag is the one thing to hold, none left or not (a House
      // held there is on no button, and a plain scroll set its length instead of zooming).
      if (tray && !tray.state.idle && tray.state.item === 'flag' && stage.settled && stage.gate.left('blocks') > 0 && stage.gate.left('flag') === 0) tray.select('house');
      tray?.refresh();
      putDownHidden();
      counts.paint();
      fitRow();
    }),
    // A raid's end in one line under the coins (design 6.6): what the raiders got away with, or the prize.
    stage.on('raid', (r) => {
      track('empire_raid', { how: r.lost > 0 ? 'looted' : r.how === 'cut' ? 'cut' : 'repelled', coins_lost: r.lost });
      if (r.lost > 0) hud.line(t({ one: 'Raiders took {n} coin', other: 'Raiders took {n} coins' }, { n: r.lost }), 'loss');
      else if (r.prize > 0) hud.line(t({ one: 'Raid repelled: a prize of {n} coin', other: 'Raid repelled: a prize of {n} coins' }, { n: r.prize }), 'gain');
    }),
    stage.on('requests', () => asks.refresh()),
    stage.on('earners', () => asks.refresh()),
    stage.on('rank', (rank) => {
      hud.show();
      if (root) rankWords(root, rank);
      track('empire_rank', { rank, play_minutes: Math.round(stage.play / 60) });
      tray?.refresh();
      fitRow();
      asks.refresh();
    }),
  );
  // A region that has become the player's: one line to name it (design 8.3).
  let settled = stage.settled;
  let region = stage.region.id;
  /** The line asking for a Flag on an island not yet the player's is up. */
  let flagHint = false;
  const watchSettled = (): void => {
    if (stage.region.id !== region) {
      region = stage.region.id;
      settled = stage.settled;
      // Another island: its own tray. One not yet the player's: the Flag in hand, the one thing to place there (design 8.3).
      tray?.refresh();
      if (!settled && tray) {
        tray.select('flag');
        hud.line(t('Plant a Flag to make this island yours'), 'hint', true);
        flagHint = true;
      } else if (flagHint) {
        hud.line(null);
        flagHint = false;
      }
      putDownHidden();
      counts.paint();
      fitRow();
      return;
    }
    if (settled || !stage.settled) return;
    settled = true;
    track('empire_settled', { bounty: stage.region.bounty, home: region === HOME });
    // Founded: the crates come ashore (the tray fills as they open), and a House in hand for the first request.
    hud.line(null);
    tray?.refresh();
    fitRow();
    // Home is never asked about; a colony's name is written over the town for a moment, and a tap renames it.
    if (region === HOME || !root) return;
    const id = region;
    islandName(root, islandNameOf(id), () => api.rename(id));
  };
  /** A piece in hand whose button is not on the tray (it is not on this island's tray) is put down. */
  const putDownHidden = (): void => {
    if (tray && !tray.state.idle && counts.shows && !counts.shows(tray.state.item)) tray.setIdle(true);
  };
  /** An island's name: the player's, or the chart's. */
  const islandNameOf = (id: number): string => stage.state.regions[id]?.name ?? t(stage.chart.regions[id]?.name ?? '');

  // ── the phone's tray row: whole buttons only (no count ever cut or faded at rest) ──
  let disposed = false;
  const rowOf = (): HTMLElement | null => tray?.el.querySelector<HTMLElement>('.lc-row') ?? null;
  /** The row fades at its right only while there is more to scroll to (empire.css). */
  const markMore = (): void => {
    const row = rowOf();
    row?.classList.toggle('lc-row-more', row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
  };
  const fitRow = (): void => {
    const row = rowOf();
    if (!row) return;
    row.style.removeProperty('flex');
    row.style.removeProperty('width');
    row.style.removeProperty('padding-right');
    if (!disposed && matchMedia('(pointer: coarse), (max-width: 640px)').matches) {
      // As wide as the whole buttons that fit, and no gutter after the last: the next one starts off the row.
      row.style.paddingRight = '0px';
      const box = row.getBoundingClientRect();
      const padL = parseFloat(getComputedStyle(row).paddingLeft) || 0;
      const items = [...row.querySelectorAll<HTMLElement>('.lc-item')];
      const ends = items.map((b) => b.getBoundingClientRect().right - box.left + row.scrollLeft);
      const fits = ends.filter((e) => e <= row.clientWidth + 0.5).length;
      if (fits > 0 && fits < items.length) {
        row.style.flex = 'none';
        row.style.width = `${Math.floor(ends[fits - 1]! - padL)}px`;
      }
    }
    markMore();
  };
  // ── the sea's safe area (SeaView.setSafeArea): what the interface covers at the top and the bottom ──
  let safeWas = '';
  let cardWas = false;
  let safeIn = 0;
  const fitSafe = (): void => {
    const sea = o.sea?.();
    if (!sea?.setSafeArea || !root || !o.canvas) return;
    const c = o.canvas.getBoundingClientRect();
    if (c.height <= 0) return;
    let top = 0;
    let bottom = 0;
    // (The chart's island card too: the compass rose stood under it on a phone.)
    const parts = [hud.el, tray?.el, ...root.querySelectorAll<HTMLElement>(':scope > .lc-corner, :scope > .lc-tip, :scope > .lc-keys, .lc-sea-card:not([hidden])')];
    for (const e of parts) {
      if (!e) continue;
      const r = e.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || getComputedStyle(e).visibility === 'hidden') continue;
      if ((r.top + r.bottom) / 2 < c.top + c.height / 2) top = Math.max(top, r.bottom - c.top);
      else bottom = Math.max(bottom, c.bottom - r.top);
    }
    const insets = { top: Math.round(top) + 8, right: 24, bottom: Math.round(bottom) + 8, left: 24 };
    const key = `${insets.top},${insets.bottom}`;
    if (key === safeWas) return;
    safeWas = key;
    sea.setSafeArea(insets);
  };
  const onResize = (): void => {
    fitRow();
    fitSafe();
  };
  window.addEventListener('resize', onResize);

  let cratesShown = false;

  // Time away (design 6.5): the session's word, or (the stand-in) the record as it was before this visit's first tick.
  const savedAt = stage.state.updated;
  let awayShown = false;
  const away = (): { ms: number; coins: number } | null => {
    const s = o.session();
    if (s?.away) return s.away();
    return { ms: stage.now - savedAt, coins: stage.purses().reduce((sum, p) => sum + p.amount, 0) };
  };

  const api: EmpireUi = {
    stage,
    counts,
    hud,
    asks,
    keel,
    handGame,
    attach(t0, r) {
      tray = t0;
      root = r;
      tray.el.append(counts.tag);
      root.classList.add('lc-empire');
      root.append(hud.el, asks.el, keel.el);
      tray.refresh();
      hud.show();
      // Not settled yet: the Flag in hand, and one line saying what it is for, until it is planted.
      if (!stage.settled) {
        tray.select('flag');
        hud.line(t('Plant your Flag where your town begins'), 'hint', true);
      }
      rowOf()?.addEventListener('scroll', markMore, { passive: true });
      tray.onChange(() => {
        fitRow();
        fitSafe();
      });
      fitRow();
      fitSafe();
    },
    rename(id = stage.region.id) {
      const s = o.session();
      if (!s?.rename) return;
      nameIsland(o.feedback.el, islandNameOf(id), (name) => s.rename!(id, name));
    },
    get canRename() {
      return stage.settled && typeof o.session()?.rename === 'function';
    },
    showRefusal(x, y) {
      const r = refusal;
      refusal = null;
      if (!r) return false;
      if (r.why === 'stock') {
        // Design 6.1: the ghost is crossed out (the ghost asks the same gate), the count shakes, its tag opens.
        counts.shake(r.stock);
        counts.openTag(r.stock);
        track('empire_refused', { why: r.why, stock: r.stock });
        return true;
      }
      o.say(refusalLine(r), x, y);
      track('empire_refused', { why: r.why });
      return true;
    },
    fitRun(run, world, g) {
      if (run.edits.length === 0) return run;
      const answer = stage.gate.allows(run.edits);
      if (!answer.ok) return { ...run, edits: [], placed: 0, world, refusal: '' };
      if (answer.edits.length === run.edits.length) return run;
      const edits = [...answer.edits] as Edit[];
      const placed = edits.filter((e) => e.type === 'placeBlock' || e.type === 'placeFloor' || e.type === 'placeEdge').length - edits.filter((e) => e.type === 'eraseBlock').length;
      return { ...run, edits, placed: Math.max(1, placed), world: applyEdits(world, g.terrain, edits).world };
    },
    power(item, pick, x, y) {
      const id = powerOfItem(item);
      if (!id) {
        o.say(t('Not in Empire'), x, y);
        return { ok: false };
      }
      const p = stage.gate.power(id);
      // Mend costs by the damaged squares it mends at once.
      let squares = 1;
      if (id === 'mend' && pick?.hit === 'block') {
        const sid = game.shape.structureAt.get(pick.cell);
        const cells: readonly CellKey[] = (sid !== undefined ? game.shape.structures.get(sid)?.cells : undefined) ?? [pick.cell];
        squares = Math.max(1, cells.filter((c) => (game.world.blocks.get(c)?.ruin ?? 0) !== 0).length);
      }
      const cost = id === 'mend' ? p.cost * squares : p.cost;
      if (!p.known) {
        o.say(refusalLine({ why: 'rank' }), x, y);
        return { ok: false };
      }
      if (p.charges !== undefined && p.charges <= 0) {
        o.say(t('No lightning left: it comes back in a while'), x, y);
        return { ok: false };
      }
      if (cost > stage.state.coins) {
        o.say(t('Not enough coins'), x, y);
        hud.bump(false);
        return { ok: false };
      }
      return {
        ok: true,
        pay: () => {
          // Paid as it happens (CONTRACTS 3.3's spend, after the checks above made sure it can be): a click
          // that did nothing (lightning on bare ground) costs nothing.
          if (stage.gate.spend(id, squares)) track('empire_power', { power: id, coins: cost });
          counts.paint();
        },
      };
    },
    changed() {
      counts.paint();
      hud.show();
    },
    closeAll() {
      const a = counts.close();
      const b = keel.close();
      return asks.close() || a || b;
    },
    frame() {
      hud.show();
      watchSettled();
      // The chart's card opening or closing moves the compass rose clear of it in the same frame.
      const card = !!root?.querySelector('.lc-sea-card:not([hidden])');
      if (card !== cardWas) {
        cardWas = card;
        fitSafe();
      }
      // The layout can move without a resize (a line under the coins, the phone's tray): looked at twice a second.
      if (++safeIn >= 30) {
        safeIn = 0;
        fitSafe();
        // Dusk and night: the words over the town get a paper backing (empire.css), since the day's soft outline
        // is lost on dark ground. Read from the app's signals as the life systems read the view (window.__lc).
        const time = (globalThis as { __lc?: { signals?: { time?: { isNight?: boolean; isDusk?: boolean } } } }).__lc?.signals?.time;
        root?.classList.toggle('lc-empire-dark', !!(time?.isNight || time?.isDusk));
      }
      // The settlers' crates on their way to the flag: one line says so until they open (the tray is empty till then).
      const crates = stage.settled && stage.state.giftDue === 0;
      if (crates !== cratesShown) {
        cratesShown = crates;
        hud.line(crates ? t('The settlers are carrying their crates ashore') : null, 'hint', true);
      }
      if (!awayShown) {
        awayShown = true;
        const a = away();
        if (a && hud.away(a.ms, a.coins)) track('empire_returned', { hours: Math.round((a.ms / 3_600_000) * 10) / 10, waiting: a.coins });
        // Saved by a newer Little City: played, never written (design 11). Said once.
        if (o.session()?.readOnly) o.feedback.toast(t('This empire was saved by a newer Little City, so it will not be saved here.'));
      }
    },
    debug() {
      const shown: Record<string, string> = {};
      for (const b of tray?.el.querySelectorAll<HTMLElement>('.lc-item[data-item]') ?? []) shown[b.dataset.item!] = b.querySelector('.lc-stock')?.textContent ?? '';
      return { coins: stage.state.coins, people: stage.people, rank: stage.state.rank, tag: counts.isOpen, asks: asks.isOpen, counts: shown };
    },
    dispose() {
      window.clearTimeout(collectTimer);
      flushCollected();
      for (const off of offs) off();
      root?.classList.remove('lc-empire', 'lc-empire-dark');
      for (const node of [hud.el, asks.el, keel.el, counts.tag]) node.remove();
      disposed = true;
      window.removeEventListener('resize', onResize);
      rowOf()?.removeEventListener('scroll', markMore);
      fitRow();
      rowOf()?.classList.remove('lc-row-more');
    },
  };
  return api;
}
