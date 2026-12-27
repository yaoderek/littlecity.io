// Take them aboard: the castaways' raft adrift within reach of her (../met/castaways/castaways.rules.ts). A free
// act: they come aboard, and step ashore at the home pier as settlers.

import { contentOf } from '@/empire/lights/shared/content';
import lines from '../met/castaways/castaways.lines';
import castaways, { CAST } from '../met/castaways/castaways.rules';
import { defineAct } from './act';

export default defineAct({
  name: 'castaways',
  first: true,
  targets: (w) => {
    const r = contentOf(w.empire, castaways)?.raft;
    return r ? [{ id: 'castaways', x: r.x, z: r.z, reach: CAST.reach, r: 1.6 }] : [];
  },
  word: () => lines.line('castaways.take'),
  can: (w) => !!contentOf(w.empire, castaways)?.raft,
  do: (w) => contentOf(w.empire, castaways)?.take() ?? false,
});
