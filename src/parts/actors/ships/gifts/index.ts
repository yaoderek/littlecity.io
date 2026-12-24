// The wonders' ships as drawn (Fighting 31): one folder a ship. Owner: Fighting.
import { definePart, type Part } from '@/gen/api';
import { livery, type Livery } from '../empire/livery';
import { EMPIRE_STYLE } from '../empire/style';
import { rigOf } from '../rig';
import { bellship } from './bellship/bellship';
import type { GiftDrawing } from './define';
import { greenship } from './greenship/greenship';
import { isleship } from './isleship/isleship';

export const GIFT_HULLS = ['bellship', 'isleship', 'greenship'] as const;
export type GiftHull = (typeof GIFT_HULLS)[number];
export const GIFTS_DRAWN: Readonly<Record<GiftHull, GiftDrawing>> = { bellship, isleship, greenship };
export const isGiftHull = (kind: string): kind is GiftHull => (GIFT_HULLS as readonly string[]).includes(kind);

/** Her paint: her own over the Empire's. */
export const giftLivery = (kind: GiftHull): Livery => GIFTS_DRAWN[kind].livery(livery(EMPIRE_STYLE.hers));

/** The part of one ship (./<ship>/<ship>.part.ts). */
export function giftPart(kind: GiftHull): Part {
  return definePart({
    actor: kind,
    build(item, ctx) {
      const b = ctx.mesh();
      GIFTS_DRAWN[kind].draw(b, rigOf(kind, Math.abs(Math.round(item.params?.look ?? 0))), giftLivery(kind));
      return { mesh: b.build(), animated: true };
    },
  });
}
