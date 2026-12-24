// `?empire=new&ready=boat-fireship` (Sea 43): at the helm of the fire ship in the open sea, by day.
import { boatScene } from '@/app/ready/boat-at-helm';
import { layPatrol } from '../../../fighting/foes/grey-navy/grey-patrol.scene';

export default boatScene('fireship', 'At the helm of the fire ship', 'By day, at the helm of the fire ship: a black tarred hull full of barrels, torches lit at her bow, and a Grey Court patrol ahead. F lights her; steer into them. W sails, A and D steer.', (kit, her) => layPatrol(kit, her, [
    { kind: 'frigate', across: -3, along: 0 },
    { kind: 'frigate', across: 3, along: 1 },
    { kind: 'frigate', across: 0, along: -6 },
  ], 26));
