// The first light: `?empire=new&ready=light-first` (./light-tower.scene.ts and the rest: ../scenes.ts lays them).
import { defineScene } from '@/app/ready/scene';
import { lieOff } from '../scenes';
import { N } from './firstlight.rules';

export default defineScene({
  id: 'light-first',
  name: 'Light 1: Firstlight',
  sees: 'At the helm off Firstlight, a dead lighthouse, gulls wheeling round its dark lamp: "Light it". E: the lamp catches, the beam swings round, the mist rolls back, and what it gives comes up: "Your chart fills in wider".',
  from: 'voyage',
  make: (kit) => lieOff(kit, { n: N }),
  up: (lc) => void lc.sea?.takeHelm(),
});
