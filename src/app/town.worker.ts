// (Platform 33) A big world's districts worked out, and their pieces drawn, off the page's thread (./town-work.ts).
import { createTownHost, type FromTown, type ToTown } from './town-work';

const host = createTownHost();
const post = (self as unknown as { postMessage(m: FromTown, t?: Transferable[]): void }).postMessage.bind(self);
self.onmessage = (e: MessageEvent<ToTown>) => {
  try {
    const r = host.handle(e.data);
    if (r) post(r, r.t === 'pieces' ? [r.r.buffer] : []);
  } catch (err) {
    post({ t: 'failed', why: String((err as Error)?.stack ?? err).slice(0, 2000) });
  }
};
