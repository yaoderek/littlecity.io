// (Platform 33) A big world's districts worked out, and their pieces drawn, off the page's thread (./town-work.ts).
import { Looks } from '@/core/rest';
import { createTownHost, type FromTown, type ToTown } from './town-work';

const host = createTownHost();
// (Platform 35) What a district's rules drop piled up to 280 MB while the town came in (src/core/rest.ts).
const looks = new Looks(400);
const post = (self as unknown as { postMessage(m: FromTown, t?: Transferable[]): void }).postMessage.bind(self);
self.onmessage = (e: MessageEvent<ToTown>) => {
  try {
    for (const r of host.handle(e.data)) post(r, r.t === 'pieces' ? [r.r.buffer] : []);
    looks.frame(performance.now());
  } catch (err) {
    post({ t: 'failed', why: String((err as Error)?.stack ?? err).slice(0, 2000) });
  }
};
