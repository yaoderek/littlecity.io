// What the Sirens are heard to do (Sea 55): the song (../../sound/song.ts), out of which a voice truly falls; and over it a breath
// drawn, a ring let go, the shriek. The calm music makes way for theirs.
import type { LifeStage } from '@/life/api';
import { hushAt, songAt, soonAt, soundAt } from '../../sound/hooks';
import type { Sirens, SirensTold } from './sirens.rules';
import { SIRENS } from './sirens.rules';

export function toldSounds(stage: LifeStage, tl: Readonly<SirensTold>): void {
  const at = { x: tl.x, z: tl.z, y: 6 }, low = { x: tl.x, z: tl.z }, pitch = tl.by === 0 ? 0.86 : tl.by === 2 ? 1.12 : 1;
  switch (tl.what) {
    case 'edge':
    case 'begin':
      soonAt(stage, 'sirens');
      soonAt(stage, 'hits');
      break;
    case 'rise':
      soundAt(stage, 'crumble', low, { rate: 0.6, gain: 1.4 });
      soundAt(stage, 'whale', low, { rate: 0.5, gain: 1.4, wait: 1.4 });
      break;
    case 'dream':
      soundAt(stage, 'siren-wakes', low, { rate: 0.6, gain: 0.8 });
      break;
    case 'wake':
      soundAt(stage, 'bell', low, { gain: 1.2 });
      soundAt(stage, 'siren-wakes', low);
      break;
    case 'sign':
      soundAt(stage, 'siren-breath', at, { rate: pitch });
      break;
    case 'loose':
      if (tl.act === 'shriek' || tl.act === 'stones') soundAt(stage, 'siren-shriek', at, { rate: pitch, gain: 1.2 });
      else if (tl.act !== 'lullaby') soundAt(stage, 'siren-ring', at, { rate: pitch, gain: 1.2 });
      break;
    case 'struck':
      soundAt(stage, tl.act === 'shriek' ? 'sail' : 'her-hit', low, { gain: tl.hers ? 1.3 : 0.8 });
      break;
    case 'crash':
      soundAt(stage, 'ship-break', low, { gain: 0.9 });
      soundAt(stage, 'bell', low, { wait: 0.6 });
      break;
    case 'scrape':
      soundAt(stage, 'creak', low, { rate: 0.8, gain: 1.6 });
      soundAt(stage, 'hit-wood', low, { gain: 1.2 });
      break;
    case 'stone':
      soundAt(stage, 'splash-big', low, { rate: 1.1 });
      break;
    case 'crack':
      soundAt(stage, 'hit-stone', at, { rate: 0.8, gain: 1.4 });
      break;
    case 'choke':
      soundAt(stage, 'siren-falls', at, { rate: pitch * 1.3, gain: 0.8 });
      break;
    case 'down':
      soundAt(stage, 'siren-falls', at, { rate: pitch, gain: 1.4 });
      soundAt(stage, 'crumble', at, { gain: 1.5 });
      soundAt(stage, 'splash-big', low, { rate: 0.8, gain: 1.3, wait: 1.1 });
      break;
    case 'alone':
      soundAt(stage, 'siren-shriek', at, { rate: pitch * 0.92, gain: 1.5 });
      break;
    default:
      break;
  }
}

/** Their song as they stand now; `far`: how far her ship is (null: nobody sings). */
export function sing(stage: LifeStage, api: Sirens | null, far: number | null): void {
  const k = api?.now, at = api?.at;
  if (!api || !at || far === null) {
    songAt(stage, null);
    hushAt(stage, 'sirens', false);
    return;
  }
  const near = Math.max(0, Math.min(1, (SIRENS.heard + 12 - far) / (SIRENS.heard + 12 - SIRENS.fights))), left = k ? k.sirens.flatMap((q, i) => (q.down === null ? [i] : [])) : [0, 1, 2];
  hushAt(stage, 'sirens', near > 0.05);
  songAt(stage, {
    key: k ?? api, near,
    // (She who draws breath to strike does not sing on: the song waits for her.)
    voices: [0, 1, 2].map((i) => {
      const q = k?.sirens[i], a = k?.act, breath = !!a && a.kind !== 'lullaby' && a.by.includes(i) && k!.at < a.sign + (a.cone || a.stones.length ? 1.2 : 0);
      return { x: q?.x ?? at.x, z: q?.z ?? at.z, on: !q || (q.down === null && q.choked <= k!.t), loud: breath && k!.phase !== 'alone' ? 0.25 : 1 };
    }),
    few: left.length < 3, last: k && (k.phase === 'alone' || k.phase === 'hush') ? left[0] ?? null : null, hush: k?.phase === 'hush', won: k?.phase === 'won',
  });
}
