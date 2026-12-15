// The Iron Wall, by the rules: `?empire=new&ready=squads-bridge` (order 09a; order 11: nothing picked). Three
// squads of hers (two spears, archers) stand where a bridge lands; 12 columns on, a garrison of 20 behind iron on
// every side but theirs, open. They storm it by themselves: they win three times in five (ground.sizing.test.ts).
// WRITTEN: the squads put ashore at the town's edge as if over a bridge (`cross`); the bridge itself is the shell's
// to lay. (No sea lies by its wall: nothing is landed here, they walk over.)

import { defineScene } from '@/app/ready/scene';
import { directionOf } from '@/empire/voyage/sailing';
import { groundOf, overLand, SQUADS_SCENE, writeSquads } from './scenes';

export default defineScene({
  id: 'squads-bridge',
  name: 'Three squads at the Iron Wall',
  sees: 'Three squads (two spears, archers) at the end of a bridge; 12 columns on, 20 men behind iron on every side but the bridge side, which is open. They storm it by themselves.',
  from: 'barracks',
  make({ st, look }) {
    writeSquads(st, [{ kind: 'spears', state: 'ready' }, { kind: 'spears', state: 'ready' }, { kind: 'archers', state: 'ready' }]);
    const g = groundOf(st);
    const from = { x: st.fire.x, z: st.fire.z };
    const h = overLand(st, from.x, from.z, 4, 4 + SQUADS_SCENE.wall + 4);
    if (!g || h === null) return look;
    const [dx, dz] = directionOf(h);
    const end = { x: from.x + dx * 4, z: from.z + dz * 4 };
    [1, 2, 3].forEach((id, i) => g.cross(id, end.x - dz * (i - 1) * 1.5, end.z + dx * (i - 1) * 1.5));
    const gate = { x: end.x + dx * SQUADS_SCENE.wall, z: end.z + dz * SQUADS_SCENE.wall };
    g.lay('iron-wall', { x: gate.x + dx * 3, z: gate.z + dz * 3 }, 20, 'iron', { ...gate, open: true });
    return { ...look, x: (end.x + gate.x) / 2, z: (end.z + gate.z) / 2 };
  },
});
