// The Red Fort with their five longships sunk: `?empire=new&ready=red-fort-landing` (./red-fort.scene.ts says all three).
import { defineScene } from '@/app/ready/scene';
import { setUp } from './red-fort.scene';

export default defineScene({
  id: 'red-fort-landing',
  name: 'The Red Fort: the harbour open',
  sees: "The Red Sails' five longships sunk: \"Their harbour is open: land your squads\". By day, lights 1 to 5 lit: at her galleon's helm off the landing beach below the fort's gate, three cogs by her, spears and ladders aboard; twenty red-coated men stand in two ranks at the gate (\"Storm the gate: 20 men\"). E lands the squads.",
  from: 'fleet',
  make: (kit) => setUp(kit, 'landing') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
