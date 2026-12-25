// The opening film alone on a page, without the game (Slice 07): tools/film/shot.mjs pictures it. `?at=<s>` holds a moment.
import { BOARDS } from './boards';
import { Trailer } from '../../src/life/lights/opening/trailer/trailer';

const q = new URLSearchParams(location.search);
const film = new Trailer(document.body, Number(q.get('seed') ?? 7));
Object.assign(window, { film });
let at = Number(q.get('at') ?? 0);
const t0 = performance.now();
const ms: number[] = [];
let play = -1;
const frame = (): void => {
  try {
    film.behind();
    if (film.whole()) {
      if (play >= 0) at = (performance.now() - play) / 1000;
      const b = (window as unknown as { board?: string }).board;
      if (b) film.ink.end(BOARDS[b]!(film));
      else film.draw(at);
      Object.assign(window, { up: (performance.now() - t0) | 0 });
    }
  } catch (e) {
    Object.assign(window, { broke: String(e) });
    throw e;
  }
  requestAnimationFrame(frame);
};
Object.assign(window, { seek: (t: number) => ((at = t), (play = -1)), play: (from = 0) => (play = performance.now() - from * 1000), ms });
frame();
