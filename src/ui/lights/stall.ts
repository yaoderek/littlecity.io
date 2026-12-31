// The trader's stall as her card shows it (Sea 54). Owner: Towns.
//
//   her goods   drawn large side by side, the price under each: a click buys. What only the traders have lies on a gold cloth
//               with "Only here" on it. Bought, it says so and stays where it lay
//   a sore town (Home 45) one the player fired on asks more: each plain price crossed out beside the dearer one, one line
//               why, and sorry with its price right there
//   your finds  a click each, the gold beside it. What is worth much asks once more on the same row; the small things are one
//               row together, asked for once more too. Nothing on a ship is ever here
//
// What there is, what it costs and what may be done are the rules' (src/life/lights/towns/stall/stall.rules.ts).

import { t } from '@/i18n';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { isItem } from '@/empire/lights/sea/items';
import { RARES, TRADERS, type GearId, type OwnId, type RareId } from '@/empire/lights/sea/gear';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { itemPicture } from '@/life/lights/fighting/wonder-gifts/pictures';
import { itemName } from '@/life/lights/sea/treasure/items.lines';
import { COIN_PICTURE } from '@/life/lights/sea/touch/pictures';
import shopLines from '@/life/lights/sea/shop/shop.lines';
import wreckLines from '@/life/lights/sea/wrecks/wrecks.lines';
import { mapPicture, ownPicture, planPicture } from '@/life/lights/towns/stall/art';
import moodLines from '@/life/lights/towns/mood/mood.lines';
import { STALL } from '@/life/lights/towns/stall/goods';
import lines from '@/life/lights/towns/stall/stall.lines';
import stallRules, { type Good, type Stall } from '@/life/lights/towns/stall/stall.rules';
import { el } from '../dom';
import { dockName, gearName, gearWhat } from './dock';
import { gearIcon, rareIcon } from './gear-icons';
import works from './works/blockworks.lines';
import { goldText, kindName } from './words';
import '@/life/lights/towns/stall/stall.css';

export const stallOf = (e: Empire): Stall | null => contentOf(e, stallRules);

const isOwn = (id: string): id is OwnId => (TRADERS as readonly string[]).includes(id);
const isRare = (id: string): id is RareId => (RARES as readonly string[]).includes(id);
export const ownName = (id: OwnId): string => lines.line(`stall.${id}`);
export const ownWhat = (id: OwnId): string => lines.line(`stall.${id}-what`);
/** Any thing of a stall by its id: its name, and its picture. */
const nameOf = (id: string): string => (isOwn(id) ? ownName(id) : isRare(id) ? wreckLines.line(`wrecks.${id}`) : isItem(id) ? itemName(id) : gearName(id as GearId));
const pictureOf = (id: string, cls: string): string => (isOwn(id) ? ownPicture(id, cls) : isRare(id) ? rareIcon(id, cls) : isItem(id) ? itemPicture(id, cls) : gearIcon(id as GearId, cls));

const SHORT = ['firework', 'spear', 'oars', 'maiden', 'mortar', 'pumps', 'smoke'] as const;
const whatOf = (id: GearId): string => {
  const s = SHORT.find((k) => k === id);
  return s ? lines.line(`stall.short-${s}`) : gearWhat(id);
};

function said(g: Good): { picture: string; name: string; what: string } {
  const P = 'lc-stall-pic';
  if (g.kind === 'map') return { picture: mapPicture(P), name: lines.line('stall.map'), what: lines.line('stall.map-what') };
  if (g.kind === 'own') return { picture: ownPicture(g.id, P), name: ownName(g.id), what: ownWhat(g.id) };
  if (g.kind === 'plan') return { picture: planPicture(g.id, P), name: lines.line('stall.plan', { name: kindName(g.id) }), what: lines.line(`stall.plan-${g.id}`) };
  if (g.kind === 'back') return { picture: pictureOf(g.id, P), name: nameOf(g.id), what: lines.line('stall.back-what') };
  return { picture: gearIcon(g.id, P), name: `${gearName(g.id)}${g.kind === 'lot' ? ` ×${STALL.lot}` : ''}`, what: whatOf(g.id) };
}

export interface StallCard {
  /** What stands on the card now, or null: nothing changed since it was last asked. `fresh`: made whatever it was. */
  fill(port: string, fresh: boolean): HTMLElement[] | null;
}

export function createStallCard(o: {
  empire: () => Empire;
  /** Nothing is done now (at the helm, away from her): the reason is said, and true. */
  refused(b: HTMLElement, ev: MouseEvent): boolean;
  far(): boolean;
  /** She is at the helm (a map bought unrolls there). */
  helm(): boolean;
  shake(b: HTMLElement): void;
  say(line: string, x: number, y: number): void;
  short?(): void;
  townName(id: string): string;
  /** It was bought: carried ashore; `map`: unrolled, and the card is put away. */
  bought(map: boolean): void;
  track?(event: string, props: Record<string, string | number>): void;
}): StallCard {
  let key = '';
  /** The row whose first click was made (it asks "for good?"). */
  let asked = '';
  const coin = (): HTMLElement => el('span', { class: 'lc-stall-coin', html: COIN_PICTURE });

  const goodCell = (stall: Stall, port: string, g: Good, i: number): HTMLElement => {
    const s = said(g), price = stall.price(g, port), was = stall.plain(g), gold = o.empire().gold;
    const cell = el('div', { class: `lc-stall-good${g.kind === 'own' ? ' lc-stall-own' : ''}${g.got ? ' lc-stall-got' : ''}`, attrs: { 'data-good': g.kind === 'map' ? 'map' : g.id } }, [
      el('div', { class: 'lc-stall-draw', html: s.picture }, g.kind === 'own' ? [el('em', { class: 'lc-stall-only', text: lines.line('stall.only') })] : []),
      el('b', { text: s.name }),
      el('span', { class: 'lc-stall-what', text: s.what }),
    ]);
    if (g.got || price === null) {
      cell.append(el('p', { class: 'lc-stall-done', text: g.got ? t('Bought') : '' }));
      return cell;
    }
    const b = el('button', { class: 'lc-text-btn lc-stall-buy', attrs: { type: 'button', 'data-ui': `stall-buy-${i}`, 'aria-label': `${s.name}: ${goldText(price)}`, ...(gold < price || o.far() ? { 'aria-disabled': 'true' } : {}) } }, [coin(), ...(was !== null && was < price ? [el('s', { text: goldText(was) })] : []), el('span', { text: goldText(price) })]);
    b.addEventListener('click', (ev) => {
      if (o.refused(b, ev)) return;
      const r = stall.buy(port, i);
      if (r.why === 'gold') {
        const n = Math.ceil((stall.price(g, port) ?? 0) - o.empire().gold);
        o.say(`${t('Not enough gold')} · ${works.line('blockworks.short-gold', { n: goldText(Math.max(1, n)) })}`, ev.clientX, ev.clientY);
        o.short?.();
      }
      if (r.why) return o.shake(b);
      o.track?.('empire_traded', { what: g.kind, id: g.kind === 'map' ? 'map' : g.id, gold: price });
      if (r.on !== undefined) o.say(shopLines.line('shop.fitted', { name: dockName(r.on) }), ev.clientX, ev.clientY);
      else if (g.kind === 'gear' && g.id !== 'dye' && g.id !== 'lanterns') o.say(lines.line('stall.store'), ev.clientX, ev.clientY);
      else if (g.kind === 'plan') o.say(lines.line('stall.plan-got'), ev.clientX, ev.clientY);
      else if (g.kind === 'map' && !o.helm()) o.say(lines.line('stall.map-helm'), ev.clientX, ev.clientY);
      key = '';
      o.bought(g.kind === 'map');
    });
    cell.append(b);
    return cell;
  };

  /** Why it is dearer here, and sorry with its price. */
  const soreRow = (town: string, sorry: number): HTMLElement => {
    const b = el('button', { class: 'lc-text-btn', attrs: { type: 'button', 'data-ui': 'stall-sorry', ...(o.empire().gold < sorry || o.far() ? { 'aria-disabled': 'true' } : {}) }, text: moodLines.line('mood.sorry', { gold: goldText(sorry) }) });
    b.addEventListener('click', (ev) => {
      if (o.refused(b, ev)) return;
      key = '';
      if (neighboursOf(o.empire()).saySorry(town)) return void o.track?.('empire_sorry', { town, gold: sorry });
      o.say(moodLines.line('mood.short', { gold: goldText(sorry), have: goldText(Math.floor(o.empire().gold)) }), ev.clientX, ev.clientY);
      o.short?.();
      o.shake(b);
    });
    return el('div', { class: 'lc-stall-sore', attrs: { 'data-ui': 'stall-sore' } }, [el('p', { text: lines.line('stall.sore', { town: o.townName(town) }) }), b]);
  };

  /** One thing to sell, or the small things together; `sure`: a second click on it sells. */
  const row = (id: string, picture: string, name: string, title: string, gold: number, sure: boolean, sell: () => number): HTMLElement => {
    const asking = asked === id;
    const b = el('button', { class: `lc-stall-find${asking ? ' lc-stall-sure' : ''}`, attrs: { type: 'button', 'data-ui': `stall-sell-${id}`, title, ...(o.far() ? { 'aria-disabled': 'true' } : {}) } }, [
      el('i', { html: picture }),
      el('b', { text: asking ? lines.line('stall.sure') : name }),
      el('em', { text: `+${goldText(gold)}` }),
      coin(),
    ]);
    b.addEventListener('click', (ev) => {
      if (o.refused(b, ev)) return;
      key = '';
      if (sure && !asking) return void (asked = id);
      asked = '';
      if (sell() > 0) o.track?.('empire_sold_find', { id, gold });
      else o.shake(b);
    });
    return b;
  };

  return {
    fill(port, fresh) {
      if (fresh) [key, asked] = ['', ''];
      const stall = stallOf(o.empire());
      if (!stall) return key === '-' ? null : ((key = '-'), []);
      const goods = stall.goods(port), finds = stall.finds(), rest = stall.rest(), gold = o.empire().gold, far = o.far();
      const town = stall.sore(port), sorry = town === null ? null : neighboursOf(o.empire()).sorryPrice(town);
      const k = JSON.stringify([goods, goods.map((g) => [stall.price(g, port), (stall.price(g, port) ?? 0) <= gold]), finds, rest, asked, far, sorry, sorry !== null && sorry <= gold]);
      if (k === key) return null;
      key = k;
      const out: HTMLElement[] = town !== null && sorry !== null ? [soreRow(town, sorry)] : [];
      out.push(el('div', { class: 'lc-stall-goods', attrs: { 'data-n': String(goods.length) } }, goods.map((g, i) => goodCell(stall, port, g, i))));
      if (far) out.push(el('p', { class: 'lc-find-hint', attrs: { 'data-ui': 'trader-far' }, text: t('Sail alongside her to trade') }));
      if (finds.length || rest)
        out.push(
          el('div', { attrs: { 'data-ui': 'stall-finds' } }, [
            el('p', { class: 'lc-stall-word', text: lines.line('stall.sell') }),
            el('div', { class: 'lc-stall-finds' }, [
              ...finds.map((f) => row(f.id, pictureOf(f.id, 'lc-stall-ico'), `${nameOf(f.id)}${f.n > 1 ? ` ×${f.n}` : ''}`, nameOf(f.id), f.gold, f.asks, () => stall.sell(port, f))),
              ...(rest ? [row('rest', gearIcon(rest.ids[0]!, 'lc-stall-ico'), lines.line('stall.rest'), rest.ids.map(gearName).join(', '), rest.gold, true, () => stall.sellRest(port))] : []),
            ]),
          ]),
        );
      // (Said once, on her first stall: her visit is what brings the first raid.)
      if (stall.first) out.push(el('p', { class: 'lc-find-hint lc-stall-raid', attrs: { 'data-ui': 'stall-raid' }, text: lines.line('stall.raid') }));
      return out;
    },
  };
}
