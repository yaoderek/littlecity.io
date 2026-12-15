// The Red Fort with their five longships sunk: `?empire=new&ready=red-fort-landing` (./red-fort.scene.ts says all three).
import { defineScene } from '@/app/ready/scene';
import { setUp } from './red-fort.scene';

export default defineScene({
  id: 'red-fort-landing',
  name: 'The Red Fort: the harbour open',
  sees: "The Red Sails' five longships sunk: \"Their harbour is open: land your squads\". A galleon and three cogs, picked, lie off the landing beach below the fort's gate, spears and ladders aboard. Land here, then storm the gate: twenty men behind a timber wall.",
  from: 'fleet',
  make: (kit) => setUp(kit, 'landing') ?? kit.look,
});
