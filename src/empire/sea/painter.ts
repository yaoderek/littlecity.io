// The player's ships on the water (design 8.3). Owner: Voyage.
//
// The sea view (view.sea, src/render/sea) draws every vessel, with its wake and lanterns, from the game's
// own parts: a skiff as the harbour's small open sailboat, a cog, a galleon, the traders, the longships.
// The voyage only hands it where each one is, every frame. A view with no sea (a test page) draws none.

import type { TownView } from '@/render/api';
import type { Floating, Vessel } from '../api';

export interface Painter {
  draw(vessels: readonly Vessel[], floating: readonly Floating[]): void;
  dispose(): void;
}

export function createPainter(view: TownView): Painter {
  return {
    draw(vessels, floating) {
      view.sea?.setVessels(vessels);
      view.sea?.setFloating(floating);
    },
    dispose() {
      view.sea?.setVessels([]);
      view.sea?.setFloating([]);
    },
  };
}
