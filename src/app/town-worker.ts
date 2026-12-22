// (Platform 33) The page's side of the town worker (./town-work.ts): districts for the resolver
// (src/resolve/district-work.ts), pieces for the view (src/render/pieces.ts). One worker for both, so the plan a district
// was worked out to is there when its pieces are drawn. Should it fail once, the page does all of it itself from then on.

import { SIZE_X } from '@/core/grid';
import { styleVersion } from '@/core/style';
import type { BuiltPiece, PieceMaker } from '@/render/pieces';
import { partViews, styleSnapshot } from '@/render/tiles/tile-build';
import { districtJob, type District, type DistrictJob, type DistrictResult, type DistrictWorker } from '@/resolve/district-work';
import type { StructureId } from '@/resolve/plan';
import { Kept, type DrawnPieces, type FromTown, type ToTown } from './town-work';

/** Jobs of each sort out at once: one being worked out and one waiting, so the worker never idles until the next frame. */
const DEPTH = 2;
/** Pieces drawn a job, and cells in them, at most (a district's shape waits behind a job). */
const PIECES_MOST = 32, CELLS_MOST = 1200;
/** Pieces here and not taken (a chunk that turned back) let go past this many, the oldest first. */
const HERE_MOST = 384;
/**
 * The worker is let go and a fresh one opened once it has done this many jobs and then had none for this many frames.
 * What a district's rules leave behind is only collected as more is made, and a worker at rest makes nothing: after a
 * fight had streamed in it sat on 430 MB with 40 of it in use. It keeps nothing the page does not send again.
 */
const REST_JOBS = 12, REST_FRAMES = 120;

export interface TownWorker {
  districts: DistrictWorker;
  pieces: PieceMaker;
}

/** What the worker is reached by (a Worker; the test hands in its host). */
export interface TownPort {
  post(m: ToTown): void;
  /** Where its answers go: `read` opens one (a message's data is copied into the page only when it is read). */
  onAnswer(fn: (read: () => FromTown) => void): void;
  onError(fn: (why: string) => void): void;
  close(): void;
}

function workerPort(): TownPort | null {
  if (typeof Worker !== 'function') return null;
  let w: Worker;
  try {
    w = new Worker(new URL('./town.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
  return {
    post: (m) => w.postMessage(m),
    onAnswer(fn) {
      w.onmessage = (e: MessageEvent<FromTown>) => fn(() => e.data);
    },
    onError(fn) {
      w.onerror = (e) => fn(e.message || 'the worker did not start');
      w.onmessageerror = () => fn('an answer could not be read');
    },
    close: () => w.terminate(),
  };
}

/** The town worker, or null where there is none (an old browser). `districtOf`: the district a structure stands in. */
export function createTownWorker(districtOf: (id: StructureId) => District | null, openPort: () => TownPort | null = workerPort): TownWorker | null {
  const first = openPort();
  if (!first) return null;
  let port = first;
  /** Jobs this worker has been given, and frames it has had none. */
  let jobs = 0, idle = 0;
  let broken = false;
  let style = -1;
  /** The districts whose plans the worker keeps, as it keeps them. */
  let kept = new Kept<true>();
  /** The jobs out, in the order they were posted (they are answered in that order), and the answers not opened yet. */
  const out: ('district' | 'pieces')[] = [];
  const came = { district: [] as (() => FromTown)[], pieces: [] as (() => FromTown)[] };
  let lastId = 0;
  /** Pieces asked for this frame, being drawn, and here. */
  const asked = new Map<StructureId, { hash: number; cells: number; d: District }>();
  const drawing = new Map<StructureId, number>();
  const here = new Map<StructureId, BuiltPiece>();
  const sent = new Map<number, readonly StructureId[]>();
  /** Pieces the worker's plan has otherwise than the page's (it should not be): drawn on the page. */
  const never = new Set<string>();

  const giveUp = (why: string): void => {
    if (broken) return;
    broken = true;
    port.close();
    out.length = came.district.length = came.pieces.length = 0;
    asked.clear();
    drawing.clear();
    here.clear();
    sent.clear();
    console.warn(`towns are worked out and drawn on the page: ${why}`);
  };
  const listen = (p: TownPort): void => {
    p.onAnswer((read) => {
      if (p !== port) return;
      const what = out.shift();
      if (what) came[what].push(read);
    });
    p.onError((why) => {
      if (p === port) giveUp(why);
    });
  };
  listen(port);
  /** A frame gone by: a worker that has worked and rests is changed for a fresh one, open before it is wanted. */
  const rest = (): void => {
    if (out.length > 0 || came.district.length > 0 || came.pieces.length > 0 || asked.size > 0) idle = 0;
    else if (++idle >= REST_FRAMES && jobs >= REST_JOBS) {
      const next = openPort();
      if (!next) return;
      port.close();
      port = next;
      listen(port);
      kept = new Kept<true>();
      style = -1;
      jobs = idle = 0;
    }
  };

  const syncStyle = (): void => {
    const v = styleVersion();
    if (v === style) return;
    style = v;
    port.post({ t: 'style', values: styleSnapshot() });
  };
  /** A district's inputs, or null when the worker has its plan. */
  const inputs = (d: District, opts: Parameters<DistrictWorker['post']>[3]): DistrictJob | null => {
    if (kept.get(d.no)) return null;
    kept.put(d.no, true);
    return districtJob(0, false, SIZE_X, d, opts);
  };
  const busy = (what: 'district' | 'pieces'): number => {
    let n = came[what].length;
    for (const o of out) if (o === what) n++;
    return n;
  };
  const open = (what: 'district' | 'pieces'): FromTown | null => {
    const read = came[what].shift();
    if (!read) return null;
    const m = read();
    if (m.t !== 'failed') return m;
    giveUp(m.why);
    return null;
  };
  let lastOpts: Parameters<DistrictWorker['post']>[3] = {};

  const takePieces = (r: DrawnPieces): void => {
    const ids = sent.get(r.id);
    sent.delete(r.id);
    ids?.forEach((id, i) => {
      const hash = drawing.get(id), p = r.pieces[i];
      drawing.delete(id);
      if (!p || p.hash !== hash) {
        never.add(`${id}:${hash}`);
        return;
      }
      const { part } = p;
      here.delete(id);
      here.set(id, { hash: p.hash, anchors: p.anchors, ms: p.ms, packed: { count: part.count, ...partViews(r.buffer, part.at, part.count), mist: part.mist, min: part.min, max: part.max } });
    });
    while (here.size > HERE_MOST) here.delete(here.keys().next().value!);
  };

  return {
    districts: {
      get broken() {
        return broken;
      },
      free: () => (broken ? 0 : DEPTH - busy('district')),
      post(id, dress, d, opts) {
        if (broken) return;
        lastOpts = opts;
        jobs++;
        out.push('district');
        port.post({ t: 'district', id, no: d.no, dress, of: inputs(d, opts) });
      },
      take(): DistrictResult | null {
        const m = open('district');
        return m?.t === 'district' ? m.r : null;
      },
      giveUp,
    },
    pieces: {
      ask(s) {
        if (broken) return 'no';
        if (here.get(s.id)?.hash === s.hash) return 'here';
        if (drawing.get(s.id) === s.hash || asked.get(s.id)?.hash === s.hash) return 'waits';
        // (Being drawn as it was: asked for again once that is back.)
        if (drawing.has(s.id)) return 'waits';
        if (never.size > 0 && never.has(`${s.id}:${s.hash}`)) return 'no';
        const d = districtOf(s.id);
        if (!d) return 'no';
        asked.set(s.id, { hash: s.hash, cells: s.cells.length, d });
        return 'waits';
      },
      take(s) {
        const p = here.get(s.id);
        if (!p || p.hash !== s.hash) return null;
        here.delete(s.id);
        return p;
      },
      step() {
        if (broken) return;
        rest();
        const m = open('pieces');
        if (m?.t === 'pieces') takePieces(m.r);
        // The first asked for, and with it others of its district.
        while (!broken && asked.size > 0 && busy('pieces') < DEPTH) {
          syncStyle();
          const ids: StructureId[] = [];
          let of: District | null = null, cells = 0;
          for (const [id, a] of asked) {
            of ??= a.d;
            if (a.d !== of || (ids.length > 0 && cells + a.cells > CELLS_MOST)) continue;
            ids.push(id);
            cells += a.cells;
            drawing.set(id, a.hash);
            asked.delete(id);
            if (ids.length >= PIECES_MOST) break;
          }
          sent.set(++lastId, ids);
          jobs++;
          out.push('pieces');
          port.post({ t: 'pieces', id: lastId, no: of!.no, ids, of: inputs(of!, lastOpts) });
        }
        // (What still waits asks again next frame; what no longer does is forgotten.)
        asked.clear();
      },
    },
  };
}
