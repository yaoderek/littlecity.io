// The landing's fire, tapped (discovery-a proposals 1 and 5). Owner: Shore (src/ui/lights).
//
// No panel: a tap on the fire puts one small pill on it, in the manner of the tray's special pieces' prices
// (a coin and the price, in ink; in the refusal colour when the gold is short). A tap on the pill pays: the
// rules' `feedFire()` answers the fire's new great light, which the shell gives to the light field (the clear
// land eases outward, the mist drawing back) and the town builds the fire up a size. Short of gold, it is
// refused plainly: the pill shakes, the count shakes, "Not enough gold". Through the first night, with blocks
// held, the pill offers a block to throw on instead (`feedBlock()`: bright all night). It closes on a tap
// anywhere else, after a few seconds left alone, or when it has been used.
//
//          ┌──────────┐
//          │ ● 60     │        the pill, its tail on the top of the flames
//          └────╲╱────┘

import { blockIcon } from './block-icon';
import type { Vec3 } from '@/core/mat4';
import type { Light } from '@/empire/light';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { fireOffer, firePoint, onFireTap, type FireEmpire, type FireOffer } from '@/life/lights/shore/fire';
import { el } from '../dom';
import { COIN } from './count';
import { goldText } from './words';

/** A pill left alone goes after this long, ms. */
const LINGER_MS = 6000;

/** A block, drawn in ink like the tray's icons (small). */
const BLOCK = blockIcon('lc-fire-block');

export interface FirePill {
  readonly el: HTMLElement;
  /** What the pill offers now, or null (closed). */
  readonly offer: FireOffer;
  /** Once a frame: follows the fire. */
  frame(): void;
  /** Opens on the fire with what it offers now (the town's tap). False: nothing to offer. */
  open(): boolean;
  /** Pays (a tap on the pill). */
  use(): void;
  close(): boolean;
  dispose(): void;
}

export function createFirePill(o: {
  stage: LifeStage;
  empire(): FireEmpire;
  worldToScreen(p: Vec3): readonly [number, number];
  /** The fire was built up: its new great light, for the shell to give to the light field. */
  fed(light: Light): void;
  /** Refused for want of gold: the count shakes and the words are said by the pointer. */
  short(x: number, y: number): void;
  /** A block was thrown on (the tray's Blocks count moves). */
  burnt?(): void;
  track?(event: string, props: Record<string, string | number>): void;
  /**
   * (Home 06b5) The guide's note asks for the fire ("Tap the fire to build it up"): a tap on it builds it up at
   * once, whatever is in her hand, as the note says. Otherwise a tap opens the pill and a tap on the pill pays.
   */
  asked?(): boolean;
}): FirePill {
  const pill = el('button', { class: 'lc-fire-pill', attrs: { type: 'button', 'data-ui': 'fire-pill', hidden: '' } });
  let offer: FireOffer = null;
  let until = 0;
  let shownKey = '';
  const outside = (e: Event): void => {
    const target = e.target instanceof Element ? e.target : null;
    if (target && pill.contains(target)) return;
    api.close();
  };
  const paint = (): void => {
    const key = offer === null ? '' : offer.kind === 'block' ? 'block' : `feed|${offer.price}|${offer.short}`;
    if (key === shownKey) return;
    shownKey = key;
    if (offer === null) return;
    if (offer.kind === 'block') {
      pill.innerHTML = `${BLOCK}<span>${t('Throw a block on')}</span>`;
      pill.setAttribute('aria-label', t('Throw a block on the fire: it burns bright all night'));
      pill.classList.remove('lc-price-short');
    } else {
      pill.innerHTML = `${COIN}<span>${goldText(offer.price)}</span>`;
      pill.setAttribute('aria-label', t('Build up the fire for {gold} gold: its light reaches further', { gold: goldText(offer.price) }));
      pill.classList.toggle('lc-price-short', offer.short);
    }
  };
  const shake = (): void => {
    pill.classList.remove('lc-shake');
    void pill.offsetWidth;
    pill.classList.add('lc-shake');
  };
  pill.addEventListener('pointerdown', (e) => e.stopPropagation());
  pill.addEventListener('click', (e) => {
    e.stopPropagation();
    api.use();
  });
  const unlisten = onFireTap(o.stage, () => {
    if (o.asked?.() && fireOffer(o.empire())?.kind === 'feed') {
      // (Home 06b5) The note said tap the fire to build it up: the tap does it (the pill shows the price paid).
      if (!offer) api.open();
      api.use();
      return;
    }
    if (offer) api.close();
    else api.open();
  });

  const api: FirePill = {
    el: pill,
    get offer() {
      return offer;
    },
    open() {
      offer = fireOffer(o.empire());
      if (!offer) return false;
      paint();
      pill.hidden = false;
      until = performance.now() + LINGER_MS;
      api.frame();
      window.addEventListener('pointerdown', outside, true);
      return true;
    },
    use() {
      const e = o.empire();
      const now = fireOffer(e);
      if (!now) return void api.close();
      if (now.kind === 'block') {
        if (e.feedBlock?.()) {
          o.burnt?.();
          o.track?.('empire_fire_block', {});
        }
        return void api.close();
      }
      if (now.short) {
        offer = now;
        paint();
        shake();
        const r = pill.getBoundingClientRect();
        o.short(r.left + r.width / 2, r.top);
        until = performance.now() + LINGER_MS;
        return;
      }
      const level = e.fire?.level ?? 0;
      const light = e.feedFire?.() ?? null;
      if (!light) {
        shake();
        return;
      }
      o.fed(light);
      o.track?.('empire_fire_fed', { level: level + 1, coins: now.price });
      api.close();
    },
    frame() {
      if (!offer) return;
      if (performance.now() > until) return void api.close();
      // What it offers follows the rules (the night ends, the gold comes in): closed if nothing now.
      const now = fireOffer(o.empire());
      if (!now || now.kind !== offer.kind) return void api.close();
      offer = now;
      paint();
      const p = firePoint(o.stage);
      if (!p) return void api.close();
      const [x, y] = o.worldToScreen([p.x, p.y, p.z]);
      pill.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, calc(-100% - 6px))`;
    },
    close() {
      if (!offer) return false;
      offer = null;
      shownKey = '';
      pill.hidden = true;
      window.removeEventListener('pointerdown', outside, true);
      return true;
    },
    dispose() {
      api.close();
      unlisten();
      pill.remove();
    },
  };
  return api;
}
