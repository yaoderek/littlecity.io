// What a building will make, and a block works' card (Home 18). Owner: Home.
//
//   the piece in hand     by the pointer, what this one will make where it would stand: "2 Blocks a minute · deep woods",
//                         "14 a minute", and less for a further one of a kind; a House or a Path, what its customers are worth ("+6/min", Home 43). Where a
//                         works does not go, why, in one line ("Needs 3 trees close by"). Under a finger, which has no
//                         hover, it is said for a moment over what was just laid.
//   a field in hand       (Home 39) what it would pay more with these squares, and their Blocks: "+18/min"; the same while it is drawn
//   the build bar         the same over its tile, for the tile under the pointer
//   a standing works      glows under the pointer with nothing in hand; a click opens its card beside it: its level, what it
//                         makes, what would make it better, and one button that builds it bigger
//
// Nothing here decides anything: what a building makes and what a level costs are the rules'
// (src/empire/lights/home/works.ts), where a works goes is ./stamp.ts.

import { CELL_H, keyX, keyY, keyZ, neighbor, type CellKey, type Dir4 } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { yardAt } from '@/empire/lights/home/ground';
import { isHarbour, type HarbourKind } from '@/core/whole';
import { isWork, topLevel, type WorkKind } from '@/empire/lights/home/works';
import { RATE } from '@/empire/lights/home/tuning';
import { say, t } from '@/i18n';
import { MIST_REFUSAL } from '@/empire/light';
import type { LifeStage } from '@/life/api';
import { yardsOf } from '@/life/lights/pieces/yards';
import { rayBox, YardHover, type Box3 } from '@/life/lights/ships/yard-hover';
import { outline, type Pt } from '@/life/lights/sea/tag-spots';
import { addTapTargets } from '@/life/lights/taps';
import type { ShapePlan } from '@/resolve/plan';
import { el, iconButton } from '../../dom';
import { icon } from '../../icons';
import { trayItem, type ItemId } from '../../pieces';
import type { Empire, Producer, ProducerKind, SpecialPiece } from '../api';
import { blockIcon } from '../block-icon';
import { cardBandIn } from '../bounds';
import { COIN } from '../count';
import { noBlocksText, outOfBlocks, shortText } from '../short';
import { goldText, kindName, rateNumber, rateText, SPECIAL } from '../words';
import { contentOf } from '@/empire/lights/shared/content';
import breadRules from '@/life/lights/home/bread/bread.rules';
import { holds } from '@/life/lights/boxes';
import lines from './blockworks.lines';
import skyLines from '@/life/lights/sky/sky.lines';
import greatLines from './great.lines';
import tellsLines from './tells.lines';
import { joinsRoads } from './roads-ui';
import type { NoWorks, Stamp } from './stamp';
import './works.css';

const BLOCK = blockIcon('lc-works-block');
/** Two places at most, no trailing noughts. */
export const trim = (n: number): number => Math.round(n * 100) / 100;

/** "14 a minute" (gold) or "2 Blocks a minute", with its picture; '' for what makes neither. */
export function makesText(m: { gold: number; blocks: number }): string {
  if (m.blocks > 0) return lines.line('blockworks.blocks', { n: trim(m.blocks) });
  return m.gold > 0 ? lines.line('blockworks.gold', { n: rateNumber(m.gold) }) : '';
}
export function makesHtml(m: { gold: number; blocks: number }): string {
  const s = makesText(m);
  return s && `${m.blocks > 0 ? BLOCK : COIN}<span>${s}</span>`;
}

/** (Home 19) How tall each works laid whole stands, square by square along it (its hover and its glow). */
const TALL: Readonly<Record<WorkKind, readonly number[]>> = { brickworks: [1.95, 0.92], factory: [1.8, 1.8, 0.6], sawpit: [1.05, 1.05], quarry: [0.5, 1.5] };

/** The ground a kind is best on; a Factory has none better than another (Home 19). */
const goodLine = (kind: WorkKind): string | null => (kind === 'factory' ? null : lines.line(`blockworks.good-${kind}`));

const NO: Record<'flat' | 'room' | 'woods' | 'rock' | 'beach', Parameters<typeof lines.line>[0]> = {
  flat: 'blockworks.no-flat',
  room: 'blockworks.no-room',
  woods: 'blockworks.no-woods',
  rock: 'blockworks.no-rock',
  beach: 'blockworks.no-shore',
};
/** Why a works does not go here, in the player's words; null: the game's own reason (`refusal`). */
export const noWorksLine = (no: NoWorks | null): string | null => (!no || no === 'rule' ? null : no in NO ? lines.line(NO[no as keyof typeof NO]) : greatLines.line(`great.no-${no as 'water'}`));

/** (Home 30) What one more of a building of her harbour does for her, with those that stand. */
export function givesText(kind: HarbourKind, stand: number): string {
  if (kind === 'marketpost' && stand > 0) return greatLines.line('great.marketpost-more', { n: stand + 1 });
  return greatLines.line(`great.${kind}`, { n: stand + 2 });
}

/** A finger's screen: no hover, so what a piece makes is said once it is laid. */
const finger = (): boolean => holds('(pointer: coarse)');

/** The kinds on the build bar that make something. */
const earns = (id: string): id is ProducerKind => id in RATE || isWork(id);

export interface WorksUi {
  readonly el: HTMLElement;
  /** The piece in hand over the town: the item, the square it would stand on, and for a works its stamp, how many of it are laid at once; null: none. */
  /** (Home 36) `dark`: no light reaches the square: why, in the refusal's own words. */
  /** (Home 39) `cells`: every square it would be laid on. */
  placing(at: { item: ItemId; cell: CellKey; stamp?: Stamp | null; n?: number; dark?: boolean; cells?: readonly CellKey[] } | null): void;
  /** (Home 39) A field drawn with the pointer held down, now at (x, y): what it has come to pay more, and cost; null: let go. */
  painting(item: ItemId | null, x?: number, y?: number): void;
  /** Laid by a finger: what it makes is said over it for a moment. */
  laid(item: ItemId, cell: CellKey, good?: boolean): void;
  /** The pointer over the town (canvas pixels), or gone. */
  at(x: number | null, y?: number): void;
  /** A works under canvas pixels (x, y) that a click opens. */
  over(x: number, y: number): boolean;
  readonly open: string | null;
  openWorks(key: string): boolean;
  close(): boolean;
  /** Once a frame. `free`: nothing in hand, the town in view. */
  frame(o: { map: boolean; free: boolean }): void;
  /** The build bar, for the tags over its tiles. */
  attach(trayEl: HTMLElement): void;
  debug(): { tag: string | null; tip: string | null; card: string[] };
  dispose(): void;
}

export function createWorksUi(o: {
  empire(): Empire;
  /** (Platform 33) Has it look at the town since the last edit (../gate.ts). */
  looked?(): void;
  shape(): ShapePlan;
  stage: LifeStage;
  worldToScreen(p: Vec3): readonly [number, number];
  screenToRay?(x: number, y: number): { origin: Vec3; dir: Vec3 } | undefined;
  /** Its card opens: the other cards close. */
  only(): void;
  shortGold(): void;
  shortBlocks(): void;
  track(event: string, props: Record<string, string | number>): void;
  /** (Home 43) What a house, or road, on these squares would earn by the customers it brings: gold a second (./roads-ui.ts). */
  customers?(item: string, cells: readonly CellKey[]): number;
  /** (Home 43) The piece in hand was laid (./roads-ui.ts). */
  laid?(): void;
}): WorksUi {
  const root = el('div', { class: 'lc-survivors lc-works', attrs: { 'data-ui': 'works' } });
  const tag = el('div', { class: 'lc-fire-pill lc-mend-pill lc-pays-tag', attrs: { 'data-ui': 'pays-tag', 'aria-hidden': 'true', hidden: '' } });
  const said = el('div', { class: 'lc-fire-pill lc-mend-pill lc-pays-tag lc-pays-said', attrs: { 'data-ui': 'pays-said', role: 'status', hidden: '' } });
  const tip = el('div', { class: 'lc-fire-pill lc-mend-pill lc-pays-tag lc-pays-tip', attrs: { 'data-ui': 'pays-tip', 'aria-hidden': 'true', hidden: '' } });
  const title = el('strong', { attrs: { id: 'lc-works-title' } });
  const body = el('div', { class: 'lc-lights-card-body' });
  const shut = iconButton('close', t('Close'), { class: 'lc-welcome-close' });
  const card = el('div', { class: 'lc-card lc-welcome lc-lights-card lc-trade-card lc-works-card', attrs: { role: 'dialog', 'aria-labelledby': 'lc-works-title', 'data-ui': 'works-card', hidden: '' } }, [title, shut, body]);
  root.append(tag, said, card);
  let trayEl: HTMLElement | null = null;
  let pointer: { x: number; y: number } | null = null;
  let open: string | null = null;
  let drawn = '';
  const hoverGlow = new YardHover(root);

  // ── the works as they stand: their boxes, from the resolved town ──
  let ofShape: ShapePlan | null = null;
  let boxes = new Map<string, Box3[]>();
  const standing = (): Map<string, Box3[]> => {
    const shape = o.shape();
    if (shape === ofShape) return boxes;
    ofShape = shape;
    boxes = new Map();
    for (const y of yardsOf(shape)) {
      const s = shape.structures.get(y.structure);
      if (!s) continue;
      const list: Box3[] = [];
      if (y.whole) {
        // (Home 19: the furnace and its shed; the hall, and its low bay. 19b: the saw shed; the rail, and the cut face.)
        const { x, z, yaw } = y.at, dx = Math.sin(yaw), dz = Math.cos(yaw);
        for (const c of s.cells) {
          const along = Math.round((keyX(c) + 0.5 - x) * dx + (keyZ(c) + 0.5 - z) * dz);
          const tall = TALL[y.kind][along] ?? 0.92;
          list.push({ x0: keyX(c), y0: keyY(c) * CELL_H, z0: keyZ(c), x1: keyX(c) + 1, y1: keyY(c) * CELL_H + tall, z1: keyZ(c) + 1 });
        }
        boxes.set(y.key, list);
        continue;
      }
      const top = Math.max(...s.cells.map((c) => keyY(c)));
      for (const c of s.cells) list.push({ x0: keyX(c), y0: keyY(c) * CELL_H, z0: keyZ(c), x1: keyX(c) + 1, y1: (keyY(c) + 1) * CELL_H + (keyY(c) === top ? 0.6 : 0), z1: keyZ(c) + 1 });
      const yard = yardAt(shape, s, y.cell);
      for (const c of yard) list.push({ x0: keyX(c), y0: keyY(c) * CELL_H, z0: keyZ(c), x1: keyX(c) + 1, y1: keyY(c) * CELL_H + 0.85, z1: keyZ(c) + 1 });
      // (A brickworks' kiln: the tower beside its yard.)
      const beside = new Set(yard.flatMap((c) => ([0, 1, 2, 3] as Dir4[]).map((d) => shape.structureAt.get(neighbor(c, d)))));
      for (const id of beside) {
        const kiln = id !== undefined && shape.roles.get(id)?.role === 'brick-kiln' ? shape.structures.get(id) : undefined;
        if (!kiln) continue;
        const up = Math.max(...kiln.cells.map(keyY));
        for (const c of kiln.cells) list.push({ x0: keyX(c), y0: keyY(c) * CELL_H, z0: keyZ(c), x1: keyX(c) + 1, y1: (keyY(c) + 1) * CELL_H + (keyY(c) === up ? 0.9 : 0), z1: keyZ(c) + 1 });
      }
      boxes.set(y.key, list);
    }
    return boxes;
  };
  const works = (): (Producer & { work: NonNullable<Producer['work']> })[] => o.empire().producers().filter((p): p is Producer & { work: NonNullable<Producer['work']> } => !!p.work && !p.work.of);
  const byKey = (key: string) => works().find((p) => p.key === key);
  const hitOf = (key: string, ro: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }): number | null => {
    let best: number | null = null;
    for (const b of standing().get(key) ?? []) {
      const k = rayBox(ro, d, b);
      if (k !== null && (best === null || k < best)) best = k;
    }
    return best;
  };
  const under = (x: number, y: number): string | null => {
    const r = o.screenToRay?.(x, y);
    if (!r) return null;
    const l = Math.hypot(...r.dir) || 1;
    const ro = { x: r.origin[0], y: r.origin[1], z: r.origin[2] }, d = { x: r.dir[0] / l, y: r.dir[1] / l, z: r.dir[2] / l };
    let best = Infinity, key: string | null = null;
    for (const k of standing().keys()) {
      const at = hitOf(k, ro, d);
      if (at !== null && at < best) [best, key] = [at, k];
    }
    // (Home 30: one that stands with others of its kind opens the card of them all.)
    key = (key !== null && o.empire().producers().find((p) => p.key === key)?.work?.of) || key;
    return key !== null && byKey(key) ? key : null;
  };
  /** (Home 31) Its name and what it makes: "Sawpit · 2 Blocks a minute". */
  const named = (p: Producer): string => {
    const name = trayItem(p.kind as ItemId, true).label;
    return p.work?.blocks ? `${name} · ${makesText({ gold: 0, blocks: p.work.blocks })}` : p.rate > 0 ? `${name} · ${tellsLines.line('tells.gold', { n: rateNumber(p.rate) })}` : name;
  };
  const screenOf = (key: string): { shapes: Pt[][]; tag: Pt } | null => {
    const list = [...(standing().get(key) ?? []), ...o.empire().producers().flatMap((p) => (p.work?.of === key ? (standing().get(p.key) ?? []) : []))];
    if (!list.length) return null;
    const pts: Pt[] = [];
    // (The glow lies on the house and the ground of its yard.)
    for (const b of list) for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) pts.push(o.worldToScreen([x, y, z]) as Pt);
    if (pts.some((q) => !Number.isFinite(q[0]) || !Number.isFinite(q[1]))) return null;
    const shape = outline(pts);
    return { shapes: [shape], tag: shape.reduce((a, q) => (q[1] < a[1] ? q : a), shape[0]!) };
  };
  const offTaps = addTapTargets(o.stage, () =>
    works().map((p) => ({ hit: (ro: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }) => hitOf(p.key, ro, d), act: () => void api.openWorks(p.key), card: true })),
  );

  // ── the tags ──
  const put = (n: HTMLElement, html: string, no: boolean): void => {
    if (n.innerHTML !== html) n.innerHTML = html;
    if (n.classList.contains('lc-price-short') !== no) n.classList.toggle('lc-price-short', no);
    if (n.hidden) n.hidden = false;
  };
  const hide = (n: HTMLElement): void => {
    if (!n.hidden) n.hidden = true;
  };
  /** What the piece makes at a square, with why it is more or less. */
  const paysHtml = (item: ItemId, at: { x: number; z: number } | null, good: boolean, cells: readonly CellKey[] = []): string => {
    const e = o.empire();
    if (item === 'runway') return `<span>${skyLines.line('sky.runway-for')}</span>`;
    if (isHarbour(item)) return `<span>${givesText(item, e.realm?.count(item) ?? 0)}</span>`;
    if (!earns(item)) return '';
    if (!isWork(item) && !e.knows('gold')) return '';
    const m = e.paysNext(item, at, good, cells);
    let html = makesHtml(m);
    if (!html) return '';
    if (good && isWork(item) && goodLine(item)) html += `<i>${goodLine(item)}</i>`;
    return html;
  };
  /** (Home 30) Held beside a works or a dock of hers: what the two are together. */
  const joinsHtml = (item: ItemId, cells: readonly CellKey[], n = 1): string => {
    const e = o.empire(), j = item === 'dock' && !e.knows('gold') ? null : e.joins?.(item, cells, n);
    if (!j) return '';
    const name = trayItem(item, true).label;
    return j.more > 0 ? `<span>${lines.line('blockworks.becomes-more', { k: j.more, name, n: j.level })}</span>` : `<span>${lines.line('blockworks.becomes', { name, n: j.level })}</span>${makesHtml(j)}`;
  };
  /** (Home 39) What a field or an orchard is with these squares: "+18/min" and the Blocks they cost. */
  const growsHtml = (gold: number, blocks: number): string =>
    (gold > 0 ? `${COIN}<span>${rateText(gold)}</span>` : '') + (blocks > 0 ? `${BLOCK}<span>${blocks}</span>` : '');
  const fieldHtml = (item: ItemId, cells: readonly CellKey[]): string => {
    // (Home 43) A house, or a road: what the customers it brings are worth.
    if (joinsRoads(item)) {
      const gold = o.customers?.(item, cells) ?? 0;
      return gold < 0 ? `${COIN}<span class="lc-pays-less">−${rateText(-gold).replace(/^\+/, '')}</span>` : growsHtml(gold, 0);
    }
    if (item !== 'garden' && item !== 'tree') return '';
    const e = o.empire(), gold = e.wouldGrow?.(cells, item) ?? 0;
    return item === 'garden' ? growsHtml(gold, contentOf(e, breadRules)?.costOf(cells.length) ?? 0) : gold > 0 ? growsHtml(gold, 0) : '';
  };
  /** All her fields' and orchards' pay now. */
  const grown = (): number => o.empire().producers().reduce((n, p) => (p.kind === 'wheat-field' || p.kind === 'herb-garden' || p.kind === 'orchard' ? n + p.rate : n), 0);
  let paint: { item: ItemId; x: number; y: number; gold: number; blocks: number } | null = null;
  let hovered: HTMLElement | null = null;
  const onTray = (ev: PointerEvent): void => {
    if (ev.pointerType === 'touch') return;
    hovered = ev.type === 'pointerleave' ? null : ((ev.target as Element | null)?.closest<HTMLElement>('.lc-item[data-item]') ?? null);
  };
  const paintTip = (): void => {
    if (!trayEl) return;
    // (Under a finger, the piece picked up.)
    const n = hovered?.isConnected ? hovered : trayEl.closest('.lc-touch') ? trayEl.querySelector<HTMLElement>('.lc-item[aria-pressed="true"]') : null;
    // (Home 41: too dear for now: how much more gold, and about how long the town takes to earn it.)
    const price = n?.classList.contains('lc-price-short') ? o.empire().specials().find((s) => s.piece === n.dataset.item && s.held === 0)?.price : undefined;
    const dear = price !== undefined && o.empire().priceInBlocks?.(n!.dataset.item as SpecialPiece) == null && o.empire().gold < price ? `<em>${shortText(o.empire(), price)}</em>` : '';
    // (A building with a price has it where its name would be: its name, and what it is for, are said here.)
    const pays = n ? paysHtml(n.dataset.item as ItemId, null, false) : '', priced = !!n?.querySelector(':scope > .lc-price') && SPECIAL.has(n.dataset.item!);
    const named = n && !pays && priced ? `<span>${trayItem(n.dataset.item as ItemId, true).hint}</span>` : '';
    const html = pays + named + dear;
    if (!n || !html) return hide(tip);
    // (Home 30: its name first. On a phone it stands over the tile already.)
    put(tip, (named || trayEl.closest('.lc-touch') ? '' : `<b>${n.dataset.item === 'stall' || n.dataset.item === 'windmill' ? kindName(n.dataset.item) : trayItem(n.dataset.item as ItemId, true).label}</b>`) + html, false);
    const a = n.getBoundingClientRect(), b = trayEl.getBoundingClientRect();
    if (a.right < b.left + 8 || a.left > b.right - 8) return hide(tip);
    const w = tip.offsetWidth;
    const x = Math.min(Math.max(4, a.left - b.left + a.width / 2 - w / 2), Math.max(4, b.width - w - 4));
    // (On a phone a picked tile's name stands over it, phone/phone.ts: what it makes goes over the name.)
    const name = root.closest('.lc-ui')?.querySelector('.lc-phone-name:not([hidden])')?.getBoundingClientRect();
    const top = name && name.height > 0 ? Math.min(a.top, name.top) : a.top;
    const to = `translate(${x.toFixed(0)}px, ${(top - b.top - tip.offsetHeight - 6).toFixed(0)}px)`;
    if (tip.style.transform !== to) tip.style.transform = to;
  };
  /** (Home 41) Where the pointer was as a piece was laid, till it goes on. */
  let laidAt: { x: number; y: number } | null = null, last: { x: number; y: number } | null = null;
  let saidAt: { p: Vec3; until: number } | null = null;

  // ── the card ──
  const fill = (key: string): void => {
    const p = byKey(key);
    if (!p) return void api.close();
    const e = o.empire(), kind = p.kind as WorkKind, w = p.work, next = w.next;
    const short = next ? { gold: Math.max(0, Math.ceil(next.gold - e.gold)), blocks: Math.max(0, next.blocks - e.blocks) } : null;
    const k = `${key}|${w.level}|${w.blocks}|${w.good}|${p.share}|${next?.gold}|${next?.blocks}|${next?.makes}|${short ? short.gold > 0 : ''}|${short ? short.blocks > 0 : ''}`;
    if (k === drawn) return;
    drawn = k;
    title.replaceChildren(el('span', { class: 'lc-works-pic', html: icon(kind), attrs: { 'aria-hidden': 'true' } }), el('span', { text: lines.line('blockworks.level', { name: trayItem(kind, true).label, n: w.level, of: topLevel(kind) }) }));
    const rows: HTMLElement[] = [
      el('p', { class: 'lc-works-makes', html: makesHtml({ gold: 0, blocks: w.blocks }) }),
      el('div', { class: 'lc-works-pips', attrs: { 'aria-hidden': 'true' } }, Array.from({ length: topLevel(kind) }, (_, i) => i + 1).map((n) => el('i', { class: n <= w.level ? 'lc-pip-on' : '' }))),
    ];
    const why = kind === 'factory' ? null : w.good ? goodLine(kind) : lines.line(`blockworks.more-${kind}`);
    if (why) rows.push(el('p', { class: `lc-works-ground${w.good ? ' lc-works-good' : ''}`, text: why }));
    if (next) {
      const lacks = short!.gold > 0 || short!.blocks > 0;
      const b = el('button', { class: 'lc-text-btn lc-primary lc-works-grow', attrs: { type: 'button', 'data-act': 'grow', 'aria-disabled': String(lacks) } }, [
        el('span', { text: lines.line('blockworks.grow', { n: trim(next.makes) }) }),
        el('span', { class: 'lc-works-price', html: `${COIN}<b${short!.gold > 0 ? ' class="lc-short"' : ''}>${goldText(next.gold)}</b>${next.blocks > 0 ? `${BLOCK}<b${short!.blocks > 0 ? ' class="lc-short"' : ''}>${goldText(next.blocks)}</b>` : ''}` }),
      ]);
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        grow(key, b);
      });
      rows.push(el('div', { class: 'lc-find-acts' }, [b]), lack);
      lack.textContent = '';
    } else rows.push(el('p', { class: 'lc-works-top', text: lines.line('blockworks.top') }));
    body.replaceChildren(...rows);
  };
  const lack = el('p', { class: 'lc-works-lack', attrs: { role: 'status' } });
  const grow = (key: string, b: HTMLElement): void => {
    const e = o.empire(), p = byKey(key), next = p?.work.next;
    if (!p || !next) return;
    const gold = Math.ceil(next.gold - e.gold), blocks = next.blocks - e.blocks;
    if (e.growWork(key)) {
      o.track('empire_works_grown', { kind: p.kind, level: p.work.level + 1 });
      fill(key);
      return;
    }
    const s = [gold > 0 ? lines.line('blockworks.short-gold', { n: gold }) : '', blocks > 0 ? lines.line('blockworks.short-blocks', { n: Math.ceil(blocks) }) : ''].filter(Boolean).join(' · ');
    lack.textContent = s;
    const price = b.querySelector<HTMLElement>('.lc-works-price')!;
    price.classList.remove('lc-shake');
    void price.offsetWidth;
    price.classList.add('lc-shake');
    if (gold > 0) o.shortGold();
    if (blocks > 0) o.shortBlocks();
  };
  /** Beside the works, never over it: on the side with room. */
  const place = (key: string): void => {
    const s = screenOf(key);
    if (!s) return;
    card.classList.add('lc-trade-card-beside');
    const pts = s.shapes.flat();
    const x0 = Math.min(...pts.map((q) => q[0])), x1 = Math.max(...pts.map((q) => q[0]));
    const y0 = Math.min(...pts.map((q) => q[1])), y1 = Math.max(...pts.map((q) => q[1]));
    const W = root.clientWidth || window.innerWidth, w = card.offsetWidth || 264, h = card.offsetHeight || 160, gap = 20;
    const { ceiling, floor } = cardBandIn(root);
    const right = x1 + gap + w <= W - 10;
    const left = right ? x1 + gap : Math.max(10, x0 - gap - w);
    const top = Math.min(Math.max(ceiling, (y0 + y1) / 2 - h / 2), floor - h);
    const to = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
    if (card.style.transform !== to) card.style.transform = to;
  };
  shut.addEventListener('click', (ev) => {
    ev.stopPropagation();
    api.close();
  });
  card.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  card.addEventListener('click', (ev) => ev.stopPropagation());
  const onKey = (ev: KeyboardEvent): void => {
    if (ev.key !== 'Escape' || !open) return;
    ev.stopImmediatePropagation();
    api.close();
  };
  window.addEventListener('keydown', onKey, true);

  const api: WorksUi = {
    el: root,
    placing(p) {
      if (!p || !pointer) return hide(tag);
      const at = { x: keyX(p.cell) + 0.5, z: keyZ(p.cell) + 0.5 };
      if (p.dark) put(tag, `<span>${say(MIST_REFUSAL)}</span>`, true);
      // (Home 41: none left: why the square says no, before the click.)
      else if (outOfBlocks(o.empire(), p.item)) put(tag, `<span>${noBlocksText(!!trayEl?.querySelector('.lc-blocks.lc-priced'))}</span>`, true);
      else if (p.stamp?.no) {
        const why = noWorksLine(p.stamp.no);
        // (The game's own reasons, the mist's among them, show as they do for any piece.)
        if (!why) return hide(tag);
        put(tag, `<span>${why}</span>`, true);
      } else {
        const html = joinsHtml(p.item, p.stamp ? [p.stamp.house, ...p.stamp.yard] : [p.cell], p.n) || fieldHtml(p.item, p.cells ?? []) || ((p.n ?? 1) > 1 ? '' : paysHtml(p.item, at, p.stamp?.good ?? false, p.stamp ? [p.stamp.house, ...p.stamp.yard] : (p.cells ?? [p.cell])));
        // (Home 41: one just laid: nothing of the next till the pointer goes on. "4 more: Dock level 2" lay over her first Dock.)
        if (laidAt && Math.hypot(pointer.x - laidAt.x, pointer.y - laidAt.y) < 14) return hide(tag);
        laidAt = null;
        if (!html) return hide(tag);
        put(tag, html, false);
      }
      const room = (root.parentElement?.clientWidth ?? Infinity) - tag.offsetWidth - 8;
      const to = `translate(${Math.max(8, Math.min(pointer.x + 16, room)).toFixed(0)}px, ${(pointer.y + 18).toFixed(0)}px)`;
      if (tag.style.transform !== to) tag.style.transform = to;
    },
    painting(item, x = 0, y = 0) {
      if (item !== 'garden' && item !== 'tree') paint = null;
      else if (paint?.item === item) [paint.x, paint.y] = [x, y];
      else paint = { item, x, y, gold: grown(), blocks: o.empire().blocks };
      if (!paint) hide(tag);
    },
    laid(item, cell, good = false) {
      laidAt = last;
      o.laid?.();
      const e = o.empire();
      if (!earns(item) || !finger()) return;
      o.looked?.();
      // (Read once it stands: what it makes, not what a further one would.)
      const p = [...e.producers()].reverse().find((q) => q.kind === item && Math.abs(keyX(q.at) - keyX(cell)) <= 2 && Math.abs(keyZ(q.at) - keyZ(cell)) <= 2);
      const html = makesHtml(p?.work ? { gold: 0, blocks: p.work.blocks } : p ? { gold: p.rate, blocks: 0 } : { gold: 0, blocks: 0 }) || '';
      if (!html) return;
      put(said, html + (good && isWork(item) && goodLine(item) ? `<i>${goodLine(item)}</i>` : ''), false);
      saidAt = { p: [keyX(cell) + 0.5, (keyY(cell) + 1) * CELL_H + 0.7, keyZ(cell) + 0.5], until: performance.now() + 2600 };
    },
    at(x, y) {
      pointer = x === null ? null : { x, y: y ?? 0 };
      // (Kept: a press ends the hover before the click is taken.)
      last = pointer ?? last;
      if (!pointer) hide(tag);
    },
    over: (x, y) => under(x, y) !== null,
    get open() {
      return open;
    },
    openWorks(key) {
      if (!byKey(key)) return false;
      o.only();
      open = key;
      drawn = '';
      card.hidden = false;
      fill(key);
      if (open) place(key);
      return open !== null;
    },
    close() {
      if (!open) return false;
      open = null;
      card.hidden = true;
      return true;
    },
    frame({ map, free }) {
      paintTip();
      if (saidAt) {
        if (map || performance.now() > saidAt.until) {
          saidAt = null;
          hide(said);
        } else {
          const [x, y] = o.worldToScreen(saidAt.p);
          said.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
        }
      }
      if (map) hide(tag);
      else if (paint) {
        const html = growsHtml(Math.max(0, grown() - paint.gold), paint.blocks - o.empire().blocks);
        if (html) {
          put(tag, html, false);
          tag.style.transform = `translate(${(paint.x + 16).toFixed(0)}px, ${(paint.y + 18).toFixed(0)}px)`;
        } else hide(tag);
      }
      const key = free && !map && pointer && !open ? under(pointer.x, pointer.y) : open;
      hoverGlow.paint(map ? null : key, key && !map ? screenOf(key) : null, key && !open ? named(byKey(key)!) : '');
      if (!open) return;
      if (map || root.parentElement?.querySelector('.lc-lights-card:not([hidden]):not(.lc-works-card)')) return void api.close();
      fill(open);
      if (open) place(open);
    },
    attach(n) {
      trayEl = n;
      n.append(tip);
      n.addEventListener('pointerover', onTray);
      n.addEventListener('pointerleave', onTray);
    },
    debug: () => ({ tag: tag.hidden ? null : tag.textContent, tip: tip.hidden ? null : tip.textContent, card: open ? [title.textContent ?? '', ...[...body.children].map((n) => n.textContent ?? '')] : [] }),
    dispose() {
      window.removeEventListener('keydown', onKey, true);
      trayEl?.removeEventListener('pointerover', onTray);
      trayEl?.removeEventListener('pointerleave', onTray);
      offTaps();
      hoverGlow.dispose();
      tip.remove();
      root.remove();
    },
  };
  return api;
}
