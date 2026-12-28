// The mission she has picked (Home 42), kept with the game: hers until it is done, she picks another, or lets it go. A save
// from before it opens with nothing picked. Its bag: the mission's id. Pure. Owner: Home.

import { defineRules } from '@/empire/lights/shared/content';

export interface Picked {
  readonly id: string | null;
  pick(id: string | null): void;
}

export default defineRules<{ picked: string | null }, Picked>({
  name: 'missions',
  read(saved) {
    const id = (saved as { picked?: unknown } | null | undefined)?.picked;
    return { picked: typeof id === 'string' && id.length < 80 ? id : null };
  },
  install({ ctx, bag }) {
    return {
      api: {
        get id() {
          return bag.picked;
        },
        pick(id) {
          if (bag.picked === id) return;
          bag.picked = id;
          ctx.emit('changed', null);
        },
      },
    };
  },
});
