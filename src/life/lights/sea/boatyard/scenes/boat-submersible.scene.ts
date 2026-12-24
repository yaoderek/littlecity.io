// `?empire=new&ready=boat-submersible` (Sea 43): at the helm of the submersible in the open sea, by day.
import { boatScene } from '@/app/ready/boat-at-helm';
import { layPatrol } from '../../../fighting/foes/grey-navy/grey-patrol.scene';

export default boatScene('submersible', 'At the helm of the submersible', 'By day, at the helm of the submersible: a copper fish with a lit eye, and a Grey Court patrol ahead. F takes her down; she passes beneath them and leaves charges. W sails, A and D steer.', (kit, her) => layPatrol(kit, her, [
    { kind: 'frigate', across: -3.5, along: 0 },
    { kind: 'frigate', across: 4, along: -5 },
  ], 24));
