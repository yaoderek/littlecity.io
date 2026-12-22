// (Platform 33) Districts worked out off the page's thread (./district-work.ts says why and how).
import { runDistrict, type DistrictJob } from './district-work';

const post = (self as unknown as { postMessage(m: unknown): void }).postMessage.bind(self);
self.onmessage = (e: MessageEvent<DistrictJob>) => {
  try {
    post(runDistrict(e.data));
  } catch (err) {
    post({ id: e.data.id, hash: NaN, shape: null, dressing: null, facts: [], failed: String((err as Error)?.stack ?? err).slice(0, 2000) });
  }
};
