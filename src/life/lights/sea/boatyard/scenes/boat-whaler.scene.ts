// `?empire=new&ready=boat-whaler` (Sea 43): at the helm of the harpoon longboat in the open sea, by day.
import { boatScene } from '@/app/ready/boat-at-helm';
import { layPatrol } from '../../../fighting/foes/grey-navy/grey-patrol.scene';

export default boatScene('whaler', 'At the helm of the harpoon longboat', 'By day, at the helm of the harpoon longboat: a long low yellow boat, five oars a side, a harpoon gun at her bow. F throws it at a ship in reach. W sails, A and D steer.', (kit, her) => layPatrol(kit, her, [{ kind: 'frigate', across: 2, along: 0, taken: 5 }], 16));
